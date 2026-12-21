import {
  BACKGROUND_ITEMS,
  BACKGROUND_TIERS,
  canUserAccessGame,
  COMING_SOON_GAMES,
  FISHING_CONFIG,
  FISHING_FISH,
  FISHING_LOCATIONS,
  FISHING_RARITIES,
  FISHING_RODS,
  FURNITURE_ITEMS,
  GAMES_BY_FOLDER,
  isXmasJumbleActive,
  NOTE_STYLE_ITEMS,
  SAFARI_BIOMES,
  SAFARI_CONFIG,
  SAFARI_RARITIES,
  SAFARI_ROSTER,
  SHOP_CATEGORIES,
  SHOP_ITEMS,
  SHOP_TIERS,
  WARDROBE_ITEMS,
  XMAS_JUMBLE_CONFIG,
  XMAS_JUMBLE_WORDS
} from "./lib/catalog.js";
import {
  adminAdjustPoints,
  adminForceLogout,
  adminManageClassPet,
  adminSetAccountLock,
  adminUnlockLogins,
  awardGamePoints,
  buildHouseOnPlot,
  bumpUserSessionVersion,
  buyCityPlot,
  buyShopItem,
  careForClassPet,
  catchFishingBite,
  checkLoginLockout,
  claimWordwallReward,
  clearAccountLoginFailures,
  clearUserPresence,
  donateToClassPetPiggyBank,
  ensureHubTables,
  equipClassPetCosmetic,
  equipShopItem,
  finishFishingSession,
  getActiveSafariSession,
  getCityState,
  getClassPetState,
  getFishingState,
  getHubBootstrap,
  getLeaderboardData,
  getUserRecentScores,
  getStudentActivityLog,
  getClassActivityLog,
  getWeeklyClassExport,
  getStudentDirectory,
  getStudentSafariDex,
  getStudentShowroomProfile,
  getUserAuthState,
  getUserProfile,
  getAdminOverview,
  isFeatureLockedForUser,
  isGameLockedForUser,
  isLoginLockoutExempt,
  recordFailedLogin,
  recordSafariCatch,
  recordStudentLoginEvent,
  renameClassPet,
  resolveSafariTargetUser,
  rollFishingBite,
  saveWardrobeStyles,
  selectFishingLoadout,
  setClassFeatureLock,
  setGameSetting,
  solveXmasJumbleWord,
  startFishingAdmission,
  startSafariExpedition,
  touchUserPresence,
  triggerAntiSpamTimeout,
  updateHouseInterior
} from "./lib/db.js";
import {
  buildSessionCookie,
  createSessionToken,
  getCookieValue,
  hashPassword,
  hasSessionSecret,
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  timingSafeEqualStrings,
  verifyPassword,
  verifySessionToken
} from "./lib/session.js";
import {
  createMpRoom,
  getSharedMpStateSnapshot,
  joinMpRoom,
  listMpConfigs,
  listMpLobby,
  lockMpRoomsForLiveClasses,
  mpAction,
  mpCreateRoom,
  mpGetState,
  mpJoinRoom,
  mpPing,
  mpStartRoom,
  personalizeMpState,
  saveMpConfig,
  startMpRoom,
  submitMpProgress
} from "./lib/mp.js";
import { createReviewDeckFromMissed, getMpReports } from "./lib/mp-reports.js";
import { getLiveReports } from "./lib/live-reports.js";
import {
  addPokemonToPohMenagerie,
  getPohDirectory,
  getPohHouse,
  likePohHouse,
  savePohHouse,
  signPohGuestbook
} from "./lib/poh.js";
import { STAFF_CHANGELOG } from "./lib/changelog.js";
import {
  buildGreenhouseSharedSnapshot,
  composeGreenhouseState,
  crossPollinateGreenhouse,
  fetchHkoWeather,
  getGreenhousePrivateState,
  interactGreenhouseEvent,
  plantGreenhouseSeed,
  resolveGreenhouseClass,
  rollGreenhouseEvent,
  tendGreenhousePlot,
  withLiveTimeOfDay
} from "./lib/greenhouse.js";
import {
  createPlaygroundParty,
  finishPlaygroundMatch,
  getPlaygroundLobby,
  joinPlaygroundParty,
  leavePlaygroundParty,
  pingPlaygroundLobby,
  respondPlaygroundInvite,
  sendPlaygroundInvite,
  startPlaygroundMatch,
  tickPlaygroundMatch,
  updatePlaygroundPartyReady
} from "./lib/playground.js";
import {
  admitSnowmanPass,
  contributeSnowman,
  getSnowmanState,
  startNewSnowmanRound
} from "./lib/snowman.js";
import {
  adminManageWarfare,
  buildOrUpgradeWarfareItem,
  getAllClassesWarfareOverview,
  getClassWarfareState,
  getUserWarfareContribution,
  recordWarfareWaveResult,
  resolveWarfareClass
} from "./lib/warfare.js";
import { STUDENT_WARFARE_CLASSES, WARFARE_CLASSES } from "./public/defend/defend-units.js";
import {
  claimPadletMinigameReward,
  createPadletBoards,
  createPadletComment,
  createPadletPost,
  deletePadletBoard,
  duplicatePinboardBoard,
  endPinboardSession,
  exportPinboardToQuizDeck,
  fetchKidSafeImages,
  getActivePinboardSessionSnapshot,
  getHallOfFameSnapshot,
  getSharedPadletBoardSnapshot,
  handlePinboardProofreadSlip,
  hasClaimedPadletMinigame,
  listPadletBoards,
  listPadletTemplates,
  moderatePadletItem,
  personalizeHallOfFamePayload,
  personalizePadletBoardPayload,
  revealPinboardPosts,
  saveOrLaunchPadletTemplate,
  setPinboardSpotlight,
  startPinboardSession,
  togglePadletLike,
  togglePadletReaction,
  togglePinboardDotVote,
  togglePinboardMasterySeal,
  updatePadletBoard,
  updatePadletPost,
  updatePadletPostLayout,
  updatePinboardConnectors,
  validateKidSafeImageQuery
} from "./lib/padlet.js";
import {
  createMessage,
  deleteMessage,
  getMessageThread,
  listMessages,
  markMessageRead,
  postMessageReply,
  updateMessageSettings
} from "./lib/messages.js";
import {
  LIVE_ADMIN_CLASSES,
  LIVE_CLASSES,
  controlLiveRoom,
  createLiveRoom,
  getActiveLiveRoomSnapshot,
  getSharedLiveStateSnapshot,
  joinLiveRoom,
  listLiveQuestionSets,
  personalizeLiveState,
  saveLiveQuestionSet,
  submitLiveAnswer,
  submitLiveModeAction,
  submitLiveVote
} from "./lib/live.js";
import {
  cacheDedupeResponseBody,
  evaluateMutationGuard,
  getMutationBucketKey,
  isKnownNonAdminLogin,
  rememberVerifiedUserRole
} from "./lib/rate-limit.js";
import {
  exportPastTrialCsv,
  getPastTrialHubSummary,
  getPastTrialLeaderboard,
  submitPastTrialRun
} from "./lib/past-trial.js";
import {
  controlSpellRoom,
  createSpellRoom,
  getSharedSpellRoomSnapshot,
  joinSpellRoom,
  personalizeSpellRoomState,
  submitSpellRoomAttempt
} from "./lib/spell.js";

export { createSessionToken, hashPassword, verifyPassword, verifySessionToken };

const PUBLIC_ASSET_PATHS = new Set(["/", "/index.html", "/favicon.ico", "/session-guard.js"]);

function isPublicAssetPath(pathname) {
  if (PUBLIC_ASSET_PATHS.has(pathname)) return true;
  if (pathname.includes("..")) return false;
  if (pathname === "/shop-sprites.js") return true;
  if (pathname.startsWith("/hub/")) return true;
  if (pathname.startsWith("/sprites/") && pathname.endsWith(".js")) return true;
  if (pathname.startsWith("/safari/") && (pathname.endsWith(".js") || pathname.endsWith(".css"))) return true;
  if (pathname.startsWith("/defend/") && (pathname.endsWith(".js") || pathname.endsWith(".css"))) return true;
  if (pathname.startsWith("/greenhouse/") && (pathname.endsWith(".js") || pathname.endsWith(".css"))) return true;
  if (pathname.startsWith("/playground/") && (pathname.endsWith(".js") || pathname.endsWith(".css"))) return true;
  if (pathname.startsWith("/padlet/") && (pathname.endsWith(".js") || pathname.endsWith(".css"))) return true;
  if (pathname.startsWith("/pinboard/") && (pathname.endsWith(".js") || pathname.endsWith(".css"))) return true;
  if (pathname.startsWith("/inbox/") && (pathname.endsWith(".js") || pathname.endsWith(".css"))) return true;
  if (pathname.startsWith("/live/") && (pathname.endsWith(".js") || pathname.endsWith(".css"))) return true;
  if (pathname.startsWith("/mp/") && (pathname.endsWith(".js") || pathname.endsWith(".css"))) return true;
  if (pathname.startsWith("/past-trial/") && (pathname.endsWith(".js") || pathname.endsWith(".css"))) return true;
  if (pathname.startsWith("/shared/pixel32/") && (pathname.endsWith(".js") || pathname.endsWith(".css"))) return true;
  if (pathname.startsWith("/shared3d/") && (pathname.endsWith(".js") || pathname.endsWith(".css"))) return true;
  if (pathname.startsWith("/city3d/") && (pathname.endsWith(".js") || pathname.endsWith(".css"))) return true;
  if (pathname.startsWith("/house3d/") && (pathname.endsWith(".js") || pathname.endsWith(".css"))) return true;
  if (pathname.startsWith("/spell/") && (pathname.endsWith(".js") || pathname.endsWith(".css") || pathname.endsWith(".json"))) return true;
  return pathname.startsWith("/poh/") && (pathname.endsWith(".js") || pathname.endsWith(".css"));
}
const USER_SELECT_SQL =
  "SELECT login_id, display_name, full_name, class, class_number, role, points FROM users";

function applySecurityHeaders(headers, isHttps = true) {
  headers.set("X-Frame-Options", "DENY");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Permissions-Policy", "camera=(), microphone=(self), geolocation=(), payment=()");
  headers.set(
    "Content-Security-Policy",
    "frame-src 'self' https://wordwall.net https://*.wordwall.net https://www.youtube.com https://www.youtube-nocookie.com"
  );
  if (isHttps) {
    headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  return headers;
}

function jsonResponse(body, status = 200, extraHeaders = {}, isHttps = true) {
  const headers = new Headers({
    "Cache-Control": "no-store",
    ...extraHeaders
  });
  applySecurityHeaders(headers, isHttps);
  return Response.json(body, { status, headers });
}

function isAllowedSameOriginPost(request, url) {
  if (request.method !== "POST" && request.method !== "PATCH" && request.method !== "DELETE") return true;
  const fetchSite = (request.headers.get("Sec-Fetch-Site") || "").trim().toLowerCase();
  if (fetchSite === "cross-site") {
    return false;
  }
  const origin = request.headers.get("Origin");
  if (origin) {
    return origin === url.origin;
  }
  const referer = request.headers.get("Referer");
  if (referer) {
    try {
      return new URL(referer).origin === url.origin;
    } catch {
      return false;
    }
  }
  return true;
}

function getClientIp(request) {
  const cfIp = request.headers.get("CF-Connecting-IP");
  if (cfIp && cfIp.trim()) return cfIp.trim();
  const xff = request.headers.get("X-Forwarded-For");
  if (xff && xff.trim()) return xff.split(",")[0].trim();
  return "";
}

async function withSharedEdgeCache(cacheKeyPath, maxAgeSec, producer) {
  const cache = typeof caches !== "undefined" ? caches.default : null;
  const cacheReq = cache ? new Request(`https://edge-cache.funenggames.uk${cacheKeyPath}`, { method: "GET" }) : null;
  if (cache && cacheReq) {
    try {
      const hit = await cache.match(cacheReq);
      if (hit) {
        return await hit.json();
      }
    } catch {
      // Cache read miss/error: fall through to D1
    }
  }
  const fresh = await producer();
  if (cache && cacheReq && fresh && fresh.ok !== false) {
    try {
      await cache.put(
        cacheReq,
        new Response(JSON.stringify(fresh), {
          status: 200,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": `public, max-age=${maxAgeSec}`
          }
        })
      );
    } catch {
      // Ignore cache put errors
    }
  }
  return fresh;
}

async function purgeSharedEdgeCache(cacheKeyPath) {
  const cache = typeof caches !== "undefined" ? caches.default : null;
  if (!cache) return;
  try {
    await cache.delete(new Request(`https://edge-cache.funenggames.uk${cacheKeyPath}`, { method: "GET" }));
  } catch {
    // ignore
  }
}

const _rawBodyByRequest = new WeakMap();
const _parsedBodyByRequest = new WeakMap();
const _dedupeMetaByRequest = new WeakMap();
const _guardEvaluatedRequests = new WeakSet();

async function readRawBodyOnce(request) {
  if (_rawBodyByRequest.has(request)) {
    return _rawBodyByRequest.get(request);
  }
  try {
    const text = await request.text();
    _rawBodyByRequest.set(request, text);
    return text;
  } catch {
    _rawBodyByRequest.set(request, "");
    return "";
  }
}

async function parseJsonBody(request) {
  if (_parsedBodyByRequest.has(request)) {
    return _parsedBodyByRequest.get(request);
  }
  try {
    const raw = await readRawBodyOnce(request);
    if (!raw) {
      _parsedBodyByRequest.set(request, null);
      return null;
    }
    const data = JSON.parse(raw);
    const obj = data && typeof data === "object" ? data : null;
    _parsedBodyByRequest.set(request, obj);
    return obj;
  } catch {
    _parsedBodyByRequest.set(request, null);
    return null;
  }
}

function buildRateLimitedResponse(retryAfterMs = 1500) {
  const retrySec = Math.max(1, Math.ceil((Number(retryAfterMs) || 1500) / 1000));
  return jsonResponse(
    {
      ok: false,
      rate_limited: true,
      retry_after_ms: Number(retryAfterMs) || 1500,
      error: "Too fast—please wait a moment."
    },
    429,
    { "Retry-After": String(retrySec) }
  );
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

function buildLoginRedirect(url, extraHeaders = {}) {
  const target = `${url.pathname}${url.search}`;
  const loginUrl = new URL("/", url.origin);
  if (target && target !== "/" && target.startsWith("/") && !target.startsWith("//") && !target.startsWith("/\\")) {
    loginUrl.searchParams.set("next", target);
  }
  const headers = new Headers({
    Location: loginUrl.toString(),
    "Cache-Control": "no-store",
    ...extraHeaders
  });
  applySecurityHeaders(headers, url.protocol === "https:");
  return new Response(null, { status: 302, headers });
}

function isStaffRole(role) {
  const r = String(role || "").toLowerCase();
  return r === "admin" || r === "teacher";
}

const USER_WITH_AUTH_SELECT_SQL = `SELECT
  u.login_id,
  u.display_name,
  u.full_name,
  u.class,
  u.class_number,
  u.role,
  u.points,
  COALESCE(up.session_version, 1) AS session_version,
  COALESCE(up.account_locked, 0) AS account_locked,
  COALESCE(up.timeout_until_ms, 0) AS timeout_until_ms,
  COALESCE(u.force_logout_ms, 0) AS force_logout_ms
FROM users u
LEFT JOIN user_profiles up ON LOWER(up.login_id) = LOWER(u.login_id)
WHERE LOWER(u.login_id) = LOWER(?)`;

async function queryUserWithAuthState(db, loginId) {
  try {
    return await db.prepare(USER_WITH_AUTH_SELECT_SQL).bind(loginId).first();
  } catch (err) {
    const msg = String(err?.message || err || "").toLowerCase();
    if (msg.includes("no such table") || msg.includes("no such column")) {
      await ensureHubTables(db);
      return await db.prepare(USER_WITH_AUTH_SELECT_SQL).bind(loginId).first();
    }
    throw err;
  }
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

  // Fast in-memory token bucket + 1,000ms double-tap dedupe for known non-admin sessions (saves D1 reads on floods)
  const mutationBucket = getMutationBucketKey(url.pathname, request.method);
  if (mutationBucket && isKnownNonAdminLogin(session.sub)) {
    _guardEvaluatedRequests.add(request);
    const rawBody = await readRawBodyOnce(request);
    const guard = evaluateMutationGuard({
      loginId: session.sub,
      pathname: url.pathname,
      method: request.method,
      rawBody
    });
    if (guard.deduplicated) {
      return { errorResponse: jsonResponse(guard.body, 200) };
    }
    if (!guard.allowed) {
      return { errorResponse: buildRateLimitedResponse(guard.retryAfterMs) };
    }
    if (guard.dedupeKey) {
      _dedupeMetaByRequest.set(request, guard);
    }
  }

  const row = await queryUserWithAuthState(env.DB, session.sub);

  if (!row) {
    return {
      errorResponse: jsonResponse({ ok: false, error: "Account not found." }, 401, {
        "Set-Cookie": clearCookie
      })
    };
  }

  const user = {
    login_id: row.login_id,
    display_name: row.display_name,
    full_name: row.full_name,
    class: row.class,
    class_number: row.class_number,
    role: row.role,
    points: row.points
  };

  rememberVerifiedUserRole(user);

  const sv = Number(row.session_version);
  const authState = {
    sessionVersion: Number.isInteger(sv) && sv >= 1 ? sv : 1,
    accountLocked: Boolean(row.account_locked),
    forceLogoutMs: Number(row.force_logout_ms || 0)
  };
  if (authState.accountLocked && !isStaffRole(user.role)) {
    return {
      errorResponse: jsonResponse(
        { ok: false, accountLocked: true, error: "Your account has been locked by your teacher." },
        403,
        { "Set-Cookie": clearCookie }
      )
    };
  }
  const sessionIssuedMs = Number(session.lms || (session.iat ? session.iat * 1000 : 0));
  const revokedByTimestamp = authState.forceLogoutMs > 0 && sessionIssuedMs <= authState.forceLogoutMs;
  if ((session.sv ?? 1) !== authState.sessionVersion || revokedByTimestamp) {
    return {
      errorResponse: jsonResponse(
        {
          ok: false,
          force_logout: true,
          timedOut: true,
          reason: "Teacher forced a timeout.",
          error: "Teacher forced a timeout. Please log in again."
        },
        401,
        { "Set-Cookie": clearCookie }
      )
    };
  }

  // First-seen non-admin mutating POST check (admins/staff are unconditionally exempt)
  if (mutationBucket && !_guardEvaluatedRequests.has(request) && !isStaffUser(user)) {
    _guardEvaluatedRequests.add(request);
    const rawBody = await readRawBodyOnce(request);
    const guard = evaluateMutationGuard({
      user,
      pathname: url.pathname,
      method: request.method,
      rawBody
    });
    if (guard.deduplicated) {
      return { errorResponse: jsonResponse(guard.body, 200) };
    }
    if (!guard.allowed) {
      return { errorResponse: buildRateLimitedResponse(guard.retryAfterMs) };
    }
    if (guard.dedupeKey) {
      _dedupeMetaByRequest.set(request, guard);
    }
  }

  if (!isStaffUser(user)) {
    await touchUserPresence(env.DB, user.login_id);
  }

  return { user, loginIssuedMs: sessionIssuedMs };
}

function isStaffUser(user) {
  const r = String(user?.role || "").toLowerCase();
  const c = String(user?.class || "").trim().toLowerCase();
  return r === "admin" || r === "teacher" || c === "staff";
}

async function requireAdminUser(request, env, url) {
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) {
    return { errorResponse };
  }
  if (!isStaffUser(user)) {
    return { errorResponse: jsonResponse({ ok: false, error: "Teacher admin access required." }, 403) };
  }
  return { user };
}

async function handleLogin(request, env, url) {
  const isHttps = url.protocol === "https:";
  const loginJson = (body, status = 200, extraHeaders = {}) =>
    jsonResponse(
      body,
      status,
      {
        "Cache-Control": "no-store, no-cache, must-revalidate",
        Pragma: "no-cache",
        Expires: "0",
        Vary: "Cookie",
        ...extraHeaders
      },
      isHttps
    );

  if (request.method !== "POST") {
    return loginJson({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  if (!hasSessionSecret(env)) {
    console.error(JSON.stringify({ event: "config_error", message: "SESSION_SECRET is not configured" }));
    return loginJson({ ok: false, error: "Server authentication is not configured." }, 500);
  }

  const startedAt = Date.now();
  try {
    const body = await parseJsonBody(request);
    if (!body) {
      return loginJson({ ok: false, error: "Invalid request payload." }, 400);
    }

    const loginId = typeof body.loginId === "string" ? body.loginId.trim() : "";
    const password = typeof body.password === "string" ? body.password.trim() : "";
    if (!loginId || !password) {
      return loginJson({ ok: false, error: "Please enter Login ID and Password." }, 400);
    }

    const normalizedLoginId = loginId.toLowerCase();
    const userRow = await env.DB.prepare(
      "SELECT login_id, password, display_name, full_name, class, class_number, role, points FROM users WHERE LOWER(login_id) = LOWER(?)"
    )
      .bind(normalizedLoginId)
      .first();

    const lockoutExempt = isLoginLockoutExempt(normalizedLoginId, userRow?.role);
    if (!lockoutExempt) {
      const lockout = await checkLoginLockout(env.DB, normalizedLoginId);
      if (lockout.locked) {
        const mins = Math.max(1, Math.ceil(lockout.retryAfterSeconds / 60));
        console.log(JSON.stringify({ event: "login_locked", loginId: normalizedLoginId, scope: "account" }));
        return loginJson(
          {
            ok: false,
            locked: true,
            retryAfterSeconds: lockout.retryAfterSeconds,
            error: `Too many wrong password attempts. Account locked for ${mins} minute(s).`
          },
          429,
          { "Retry-After": String(lockout.retryAfterSeconds) }
        );
      }
    }

    const check = userRow ? await verifyPassword(password, userRow.password) : { valid: false, needsRehash: false };

    if (!userRow || !check.valid) {
      if (!lockoutExempt) {
        const failStatus = await recordFailedLogin(env.DB, normalizedLoginId);
        console.log(JSON.stringify({ event: "login_failed", loginId: normalizedLoginId, locked: failStatus.locked }));
        if (failStatus.locked) {
          const mins = Math.max(1, Math.ceil(failStatus.retryAfterSeconds / 60));
          return loginJson(
            {
              ok: false,
              locked: true,
              retryAfterSeconds: failStatus.retryAfterSeconds,
              error: `Too many wrong password attempts. Account locked for ${mins} minute(s).`
            },
            429,
            { "Retry-After": String(failStatus.retryAfterSeconds) }
          );
        }
      } else {
        console.log(JSON.stringify({ event: "login_failed", loginId: normalizedLoginId, locked: false, exempt: true }));
      }
      return loginJson({ ok: false, error: "Invalid Login ID or Password." }, 401);
    }

    // Automatically upgrade legacy plaintext passwords in D1 to PBKDF2-SHA256
    if (check.needsRehash) {
      try {
        const hashed = await hashPassword(password);
        await env.DB.prepare("UPDATE users SET password = ? WHERE LOWER(login_id) = LOWER(?)")
          .bind(hashed, userRow.login_id)
          .run();
      } catch (err) {
        console.error(JSON.stringify({ event: "password_rehash_error", loginId: userRow.login_id, error: String(err) }));
      }
    }

    try {
      await clearAccountLoginFailures(env.DB, userRow.login_id);
    } catch (err) {
      console.error(JSON.stringify({ event: "clear_login_failures_error", loginId: userRow.login_id, error: String(err) }));
    }

    const authState = await getUserAuthState(env.DB, userRow.login_id);
    if (authState.accountLocked && !isStaffRole(userRow.role)) {
      console.log(JSON.stringify({ event: "login_account_locked", loginId: userRow.login_id }));
      return loginJson(
        {
          ok: false,
          accountLocked: true,
          error: "Your account has been locked by your teacher. Please ask your teacher to unlock it."
        },
        403
      );
    }
    const sessionVersion = authState.sessionVersion;
    const loginIssuedMs = Math.max(Date.now(), (authState.forceLogoutMs || 0) + 1);
    const token = await createSessionToken(
      userRow.login_id,
      env.SESSION_SECRET,
      Math.floor(loginIssuedMs / 1000),
      sessionVersion,
      loginIssuedMs
    );
    const user = {
      login_id: userRow.login_id,
      display_name: userRow.display_name,
      full_name: userRow.full_name,
      class: userRow.class,
      class_number: userRow.class_number,
      role: userRow.role,
      points: userRow.points
    };
    if (!isStaffRole(user.role)) {
      const loginTs = Date.now();
      const telemetryResults = await Promise.allSettled([
        touchUserPresence(env.DB, user.login_id, loginTs, { force: true }),
        recordStudentLoginEvent(env.DB, user.login_id, loginTs)
      ]);
      for (const r of telemetryResults) {
        if (r.status === "rejected") {
          console.error(
            JSON.stringify({
              event: "login_telemetry_error",
              loginId: user.login_id,
              error: String(r.reason)
            })
          );
        }
      }
    }
    console.log(
      JSON.stringify({
        event: "login_success",
        loginId: user.login_id,
        role: user.role,
        elapsed_ms: Math.max(0, Date.now() - startedAt)
      })
    );

    return loginJson({ ok: true, user, login_issued_ms: loginIssuedMs }, 200, {
      "Set-Cookie": buildSessionCookie(token, SESSION_TTL_SECONDS, isHttps)
    });
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : String(err);
    console.error(
      JSON.stringify({
        event: "login_unhandled_error",
        error: errMsg,
        elapsed_ms: Math.max(0, Date.now() - startedAt)
      })
    );
    if (errMsg.includes("daily row read limit") || errMsg.includes("exceeded D1")) {
      return loginJson(
        { ok: false, error: "Database daily read limit reached. It resets automatically at 08:00 HKT." },
        503
      );
    }
    return loginJson({ ok: false, error: "Login service temporarily unavailable. Please try again." }, 500);
  }
}

async function handleLogout(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  try {
    const token = getCookieValue(request, SESSION_COOKIE_NAME);
    if (token && hasSessionSecret(env)) {
      const session = await verifySessionToken(token, env.SESSION_SECRET);
      if (session?.sub) {
        await clearUserPresence(env.DB, session.sub);
      }
    }
  } catch {
    // Ignore presence clear failure on logout
  }
  return jsonResponse({ ok: true }, 200, {
    "Set-Cookie": buildSessionCookie("", 0, url.protocol === "https:")
  });
}

async function handleLogoutAll(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) {
    return errorResponse;
  }
  const sessionVersion = await bumpUserSessionVersion(env.DB, user.login_id);
  console.log(JSON.stringify({ event: "logout_all", loginId: user.login_id, sessionVersion }));
  return jsonResponse({ ok: true, signedOutAll: true, sessionVersion }, 200, {
    "Set-Cookie": buildSessionCookie("", 0, url.protocol === "https:")
  });
}

async function handleAdminForceLogout(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { errorResponse } = await requireAdminUser(request, env, url);
  if (errorResponse) {
    return errorResponse;
  }
  const body = await parseJsonBody(request);
  const result = await adminForceLogout(env.DB, {
    loginId: body?.loginId,
    classPrefix: body?.classPrefix
  });
  if (result.body?.ok) {
    await Promise.all([
      purgeSharedEdgeCache("/shared/leaderboard"),
      purgePohDirectoryCaches(),
      purgeAllLiveActiveEdgeCaches()
    ]);
    console.log(
      JSON.stringify({
        event: "admin_force_logout",
        scope: result.body.scope,
        targetLoginId: result.body.loginId || null,
        classPrefix: result.body.classPrefix || null,
        affectedCount: result.body.affectedCount
      })
    );
  }
  return jsonResponse(result.body, result.status);
}

async function handleAdminAccountLock(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { errorResponse } = await requireAdminUser(request, env, url);
  if (errorResponse) {
    return errorResponse;
  }
  const body = await parseJsonBody(request);
  const result = await adminSetAccountLock(env.DB, {
    loginId: body?.loginId,
    classPrefix: body?.classPrefix,
    locked: body?.locked
  });
  if (result.body?.ok) {
    console.log(
      JSON.stringify({
        event: "admin_account_lock",
        scope: result.body.scope,
        targetLoginId: result.body.loginId || null,
        classPrefix: result.body.classPrefix || null,
        locked: result.body.locked,
        affectedCount: result.body.affectedCount
      })
    );
  }
  return jsonResponse(result.body, result.status);
}

async function handleAdminUnlockLogins(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) {
    return errorResponse;
  }
  if (String(user?.role || "").trim().toLowerCase() !== "admin") {
    return jsonResponse({ ok: false, error: "Admin access required." }, 403);
  }
  const body = await parseJsonBody(request);
  if (!body) {
    return jsonResponse({ ok: false, error: "Invalid request payload." }, 400);
  }
  const result = await adminUnlockLogins(env.DB, {
    loginId: body?.login_id ?? body?.loginId,
    unlockAll: body?.unlock_all === true || body?.unlockAll === true
  });
  if (result.body?.ok) {
    console.log(
      JSON.stringify({
        event: "admin_unlock_logins",
        scope: result.body.scope,
        targetLoginId: result.body.login_id || null,
        clearedCount: result.body.clearedCount
      })
    );
  }
  return jsonResponse(result.body, result.status);
}

async function handleAdminStudentActivity(request, env, url) {
  if (request.method !== "GET") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET" });
  }
  const { errorResponse } = await requireAdminUser(request, env, url);
  if (errorResponse) {
    return errorResponse;
  }
  const loginId = url.searchParams.get("loginId") || "";
  const result = await getStudentActivityLog(env.DB, loginId);
  return jsonResponse(result.body, result.status);
}

async function checkFeatureLockResponse(env, user, featureId, label) {
  if (await isFeatureLockedForUser(env.DB, user, featureId)) {
    if (featureId === "padlet" && !isStaffUser(user)) {
      const studentCls = String(user?.class || "").trim().toUpperCase();
      if (studentCls) {
        const pbSnap = await withSharedEdgeCache(pinboardActiveCachePath(studentCls), 2, () =>
          getActivePinboardSessionSnapshot(env.DB, studentCls)
        ).catch(() => null);
        if (pbSnap?.active) return null;
      }
    }
    return jsonResponse(
      { ok: false, featureLocked: true, feature: featureId, error: `🔒 ${label} is currently locked for your class by your teacher.` },
      403
    );
  }
  return null;
}

async function handleAdminClassLock(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { errorResponse } = await requireAdminUser(request, env, url);
  if (errorResponse) return errorResponse;
  const body = (await parseJsonBody(request)) || {};
  const result = await setClassFeatureLock(env.DB, body);
  return jsonResponse(result.body, result.status);
}

async function handleAdminClassActivity(request, env, url) {
  if (request.method !== "GET") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET" });
  }
  const { errorResponse } = await requireAdminUser(request, env, url);
  if (errorResponse) {
    return errorResponse;
  }
  const classFilter = url.searchParams.get("class") || "All";
  const limit = url.searchParams.get("limit") || "50";
  const type = url.searchParams.get("type") || "all";
  const days = url.searchParams.get("days") || "0";
  const search = url.searchParams.get("search") || "";
  const result = await getClassActivityLog(env.DB, classFilter, { limit, type, days, search });
  return jsonResponse(result.body, result.status);
}

async function isValidExportKey(env, suppliedKey) {
  return timingSafeEqualStrings(suppliedKey, env?.EXPORT_SECRET);
}

async function handleAdminWeeklyExport(request, env, url) {
  if (request.method !== "GET") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET" });
  }
  const hasKeyParam = url.searchParams.has("key");
  const suppliedKey = url.searchParams.get("key") || "";
  const hasValidKey = hasKeyParam && suppliedKey ? await isValidExportKey(env, suppliedKey) : false;
  if (!hasValidKey) {
    if (hasKeyParam) {
      return jsonResponse({ ok: false, error: "Invalid export key." }, 403);
    }
    const { errorResponse } = await requireAdminUser(request, env, url);
    if (errorResponse) {
      return errorResponse;
    }
  }
  const classParam = url.searchParams.get("class") || "4A";
  const daysParam = url.searchParams.get("days") || "7";
  const result = await getWeeklyClassExport(env.DB, classParam, daysParam);
  return jsonResponse(result.body, result.status);
}

function withMeHeaders(res, startedAt) {
  const headers = new Headers(res.headers);
  headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
  headers.set("Pragma", "no-cache");
  headers.set("Expires", "0");
  headers.set("Vary", "Cookie");
  headers.set("Server-Timing", `total;dur=${Math.max(0, Date.now() - startedAt)}`);
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}

async function handleMe(request, env, url) {
  const startedAt = Date.now();
  if (request.method !== "GET") {
    return withMeHeaders(
      jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET" }),
      startedAt
    );
  }
  const { user, loginIssuedMs, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) {
    return withMeHeaders(errorResponse, startedAt);
  }
  // Heartbeat checks only need active session validation; avoid extra D1 writes/reads unless full=1
  if (url.searchParams.get("full") !== "1") {
    return withMeHeaders(
      jsonResponse({ ok: true, user, login_issued_ms: loginIssuedMs }, 200),
      startedAt
    );
  }
  await ensureHubTables(env.DB);
  const profile = await getUserProfile(env.DB, user.login_id);
  return withMeHeaders(
    jsonResponse(
      {
        ok: true,
        user: {
          ...user,
          streak_days: profile.streak_days,
          equipped_avatar: profile.equipped_avatar,
          equipped_frame: profile.equipped_frame,
          equipped_title: profile.equipped_title,
          equipped_note_style: profile.equipped_note_style
        }
      },
      200
    ),
    startedAt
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
  const isStaff = isStaffUser(user);
  return jsonResponse({
    ok: true,
    ...bootstrap,
    ...(isStaff ? { changelog: STAFF_CHANGELOG } : {}),
    comingSoon: COMING_SOON_GAMES,
    shopItems: SHOP_ITEMS,
    shopTiers: SHOP_TIERS,
    shopCategories: SHOP_CATEGORIES,
    furnitureItems: FURNITURE_ITEMS,
    noteStyleItems: NOTE_STYLE_ITEMS,
    wardrobeItems: WARDROBE_ITEMS,
    backgroundItems: BACKGROUND_ITEMS,
    backgroundTiers: BACKGROUND_TIERS,
    fishingConfig: FISHING_CONFIG,
    fishingRods: FISHING_RODS,
    fishingLocations: FISHING_LOCATIONS,
    fishingRarities: FISHING_RARITIES,
    fishingFish: FISHING_FISH,
    safariConfig: SAFARI_CONFIG,
    safariBiomes: SAFARI_BIOMES,
    safariRarities: SAFARI_RARITIES,
    safariRoster: SAFARI_ROSTER,
    xmasJumble: {
      active: isXmasJumbleActive(),
      expiresAtMs: XMAS_JUMBLE_CONFIG.expiresAtMs,
      coinsPerWord: XMAS_JUMBLE_CONFIG.coinsPerWord,
      words: XMAS_JUMBLE_WORDS
    }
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
  const rawAccuracy = body.accuracy === undefined || body.accuracy === null || body.accuracy === "" ? null : Number(body.accuracy);
  const accuracy = Number.isFinite(rawAccuracy) ? Math.max(0, Math.min(100, rawAccuracy)) : null;
  const result = await awardGamePoints(env.DB, user, { game, points, score, runId, kind, accuracy });
  if (result.body?.ok && result.body.pointsAwarded > 0) {
    if (result.body.bondClass) {
      void purgeSharedEdgeCache(`/shared/warfare?class=${encodeURIComponent(result.body.bondClass)}`);
    }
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

async function handleWordwallClaim(request, env, url) {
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

  const suppliedLoginId = typeof (body.login_id ?? body.loginId) === "string" ? (body.login_id ?? body.loginId).trim() : "";
  if (suppliedLoginId && suppliedLoginId.toLowerCase() !== String(user.login_id || "").toLowerCase()) {
    return jsonResponse({ ok: false, error: "Login ID does not match active session." }, 403);
  }

  const gameId = typeof (body.game_id ?? body.gameId) === "string" ? (body.game_id ?? body.gameId).trim() : "";
  const tier = typeof body.tier === "string" ? body.tier.trim().toLowerCase() : "";
  const activeSeconds = Number(body.active_seconds ?? body.activeSeconds);

  const result = await claimWordwallReward(env.DB, user, { gameId, tier, activeSeconds });
  if (result.body?.ok && !result.body.alreadyClaimed && result.body.pointsAwarded > 0) {
    if (result.body.bondClass) {
      void purgeSharedEdgeCache(`/shared/warfare?class=${encodeURIComponent(result.body.bondClass)}`);
    }
    console.log(
      JSON.stringify({
        event: "wordwall_claimed",
        loginId: user.login_id,
        gameId,
        tier: result.body.tier,
        coins: result.body.pointsAwarded,
        bonds: result.body.bondsAwarded ?? 0,
        total: result.body.points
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
  const [data, recentScores] = await Promise.all([
    withSharedEdgeCache("/shared/leaderboard", 15, () =>
      getLeaderboardData(env.DB, user, { includeRecent: false })
    ),
    getUserRecentScores(env.DB, user.login_id)
  ]);
  const isStaff = isStaffRole(user.role);
  const viewerClass = String(user.class || "").trim().toUpperCase();
  const viewerNum = Number(user.class_number);
  const remapSelf = (rows) =>
    Array.isArray(rows)
      ? rows.map((entry) => ({
          ...entry,
          isSelf:
            !isStaff &&
            String(entry.class || "").trim().toUpperCase() === viewerClass &&
            Number(entry.class_number) === viewerNum
        }))
      : [];
  const class3ATop = remapSelf(data.class3ATop);
  const class4ATop = remapSelf(data.class4ATop);
  const classTopByClass = data.classTopByClass
    ? Object.fromEntries(Object.entries(data.classTopByClass).map(([cls, rows]) => [cls, remapSelf(rows)]))
    : {};
  const isClass3 = /^3/i.test(user.class || "");
  return jsonResponse(
    {
      ...data,
      userPoints: user.points ?? 0,
      className: user.class,
      class3ATop,
      class4ATop,
      classTopByClass,
      classLeaderboard: isClass3 ? class3ATop : class4ATop,
      recentScores
    },
    200
  );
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
  if (result.status === 200) void purgePohDirectoryCaches();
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

async function handleCityState(request, env, url) {
  if (request.method !== "GET") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) {
    return errorResponse;
  }
  const lockedRes = await checkFeatureLockResponse(env, user, "city", "Arcade City");
  if (lockedRes) return lockedRes;
  const data = await getCityState(env.DB, user);
  return jsonResponse(data, 200);
}

async function handleCityBuyPlot(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) {
    return errorResponse;
  }
  const body = await parseJsonBody(request);
  const plotId = typeof body?.plotId === "string" ? body.plotId.trim() : "";
  if (!plotId) {
    return jsonResponse({ ok: false, error: "Missing plotId." }, 400);
  }
  const result = await buyCityPlot(env.DB, user, plotId);
  return jsonResponse(result.body, result.status);
}

async function handleCityBuildHouse(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) {
    return errorResponse;
  }
  const body = await parseJsonBody(request);
  const plotId = typeof body?.plotId === "string" ? body.plotId.trim() : "";
  const blueprintId = typeof body?.blueprintId === "string" ? body.blueprintId.trim() : "";
  if (!plotId || !blueprintId) {
    return jsonResponse({ ok: false, error: "plotId and blueprintId are required." }, 400);
  }
  const result = await buildHouseOnPlot(env.DB, user, { plotId, blueprintId });
  return jsonResponse(result.body, result.status);
}

async function handleCityFurnish(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) {
    return errorResponse;
  }
  const body = await parseJsonBody(request);
  const plotId = typeof body?.plotId === "string" ? body.plotId.trim() : "";
  if (!plotId || !Array.isArray(body?.placedItems)) {
    return jsonResponse({ ok: false, error: "plotId and placedItems array are required." }, 400);
  }
  const result = await updateHouseInterior(env.DB, user, { plotId, placedItems: body.placedItems });
  return jsonResponse(result.body, result.status);
}

async function handleFishingState(request, env, url) {
  if (request.method !== "GET") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) {
    return errorResponse;
  }
  const lockedRes = await checkFeatureLockResponse(env, user, "fishing", "Fishing Zone");
  if (lockedRes) return lockedRes;
  const data = await getFishingState(env.DB, user);
  return jsonResponse(data, 200);
}

async function handleFishingEnter(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) {
    return errorResponse;
  }
  const body = (await parseJsonBody(request)) || {};
  const locationId = typeof body.locationId === "string" ? body.locationId.trim() : undefined;
  const rodId = typeof body.rodId === "string" ? body.rodId.trim() : undefined;
  const result = await startFishingAdmission(env.DB, user, { locationId, rodId });
  return jsonResponse(result.body, result.status);
}

async function handleFishingLoadout(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) {
    return errorResponse;
  }
  const body = (await parseJsonBody(request)) || {};
  const locationId = typeof body.locationId === "string" ? body.locationId.trim() : undefined;
  const rodId = typeof body.rodId === "string" ? body.rodId.trim() : undefined;
  const result = await selectFishingLoadout(env.DB, user, { locationId, rodId });
  return jsonResponse(result.body, result.status);
}

async function handleFishingBite(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) {
    return errorResponse;
  }
  const result = await rollFishingBite(env.DB, user);
  return jsonResponse(result.body, result.status);
}

async function handleFishingCatch(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) {
    return errorResponse;
  }
  const body = (await parseJsonBody(request)) || {};
  const result = await catchFishingBite(env.DB, user, { escaped: Boolean(body.escaped) });
  return jsonResponse(result.body, result.status);
}

async function handleFishingFinish(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) {
    return errorResponse;
  }
  const result = await finishFishingSession(env.DB, user);
  return jsonResponse(result.body, result.status);
}

async function handleClassPetState(request, env, url) {
  if (request.method !== "GET") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) {
    return errorResponse;
  }
  const lockedRes = await checkFeatureLockResponse(env, user, "pet", "Class Pet");
  if (lockedRes) return lockedRes;
  const reqClass = url.searchParams.get("class") || "";
  const isStaff = isStaffUser(user);
  const rawKey = (isStaff && reqClass ? reqClass : user.class || "4A").trim().toUpperCase();
  const classKey = ["3A", "3B", "3C", "3D", "4A", "4B", "4C"].includes(rawKey) ? rawKey : "4A";
  const data = await withSharedEdgeCache(`/shared/pet?class=${encodeURIComponent(classKey)}`, 15, () =>
    getClassPetState(env.DB, user, reqClass || null)
  );
  return jsonResponse(
    {
      ...data,
      userPoints: Number(user.points ?? data.userPoints ?? 0),
      canSwitchClass: isStaff,
      isAdmin: isStaff
    },
    200
  );
}

async function handleClassPetCare(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) {
    return errorResponse;
  }
  const body = (await parseJsonBody(request)) || {};
  const itemId = typeof body.itemId === "string" ? body.itemId.trim() : "";
  const className = typeof body.className === "string" ? body.className.trim() : undefined;
  const result = await careForClassPet(env.DB, user, { itemId, className });
  if (result.status === 200) {
    const cls = (result.body?.pet?.className || className || user.class || "4A").trim().toUpperCase();
    void purgeSharedEdgeCache(`/shared/pet?class=${encodeURIComponent(cls)}`);
  }
  return jsonResponse(result.body, result.status);
}

async function handleClassPetDonate(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  const body = (await parseJsonBody(request)) || {};
  const result = await donateToClassPetPiggyBank(env.DB, user, {
    amount: body.amount,
    className: typeof body.className === "string" ? body.className.trim() : undefined
  });
  if (result.status === 200) {
    const cls = (result.body?.pet?.className || body.className || user.class || "4A").trim().toUpperCase();
    void purgeSharedEdgeCache(`/shared/pet?class=${encodeURIComponent(cls)}`);
  }
  return jsonResponse(result.body, result.status);
}

async function handleClassPetEquip(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  const body = (await parseJsonBody(request)) || {};
  const result = await equipClassPetCosmetic(env.DB, user, {
    habitatId: typeof body.habitatId === "string" ? body.habitatId.trim() : undefined,
    costumeId: typeof body.costumeId === "string" ? body.costumeId.trim() : undefined,
    className: typeof body.className === "string" ? body.className.trim() : undefined
  });
  if (result.status === 200) {
    const cls = (result.body?.pet?.className || body.className || user.class || "4A").trim().toUpperCase();
    void purgeSharedEdgeCache(`/shared/pet?class=${encodeURIComponent(cls)}`);
  }
  return jsonResponse(result.body, result.status);
}

async function handleClassPetAdmin(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAdminUser(request, env, url);
  if (errorResponse) return errorResponse;
  const body = (await parseJsonBody(request)) || {};
  const result = await adminManageClassPet(env.DB, user, {
    action: typeof body.action === "string" ? body.action.trim() : "",
    className: typeof body.className === "string" ? body.className.trim() : undefined,
    amount: body.amount,
    petName: body.petName,
    habitatId: typeof body.habitatId === "string" ? body.habitatId.trim() : undefined,
    costumeId: typeof body.costumeId === "string" ? body.costumeId.trim() : undefined
  });
  return jsonResponse(result.body, result.status);
}

async function handleAdminPetRename(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { errorResponse } = await requireAdminUser(request, env, url);
  if (errorResponse) {
    return errorResponse;
  }
  const body = (await parseJsonBody(request)) || {};
  const result = await renameClassPet(env.DB, { className: body.className, petName: body.petName });
  return jsonResponse(result.body, result.status);
}

async function handleXmasJumbleSolve(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) {
    return errorResponse;
  }
  const body = (await parseJsonBody(request)) || {};
  const result = await solveXmasJumbleWord(env.DB, user, {
    wordId: typeof body.wordId === "string" ? body.wordId.trim() : "",
    attempt: typeof body.attempt === "string" ? body.attempt : "",
    roundId: typeof body.roundId === "string" ? body.roundId.trim() : ""
  });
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
      `<div id="funeng-hub-bar" data-game="${safeGame}"></div><script src="/session-guard.js?v=2" defer></script><script src="/hub-bridge.js?v=2" defer></script><script src="/live/live-watchdog.js?v=3" defer></script>`,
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

    const authState = await getUserAuthState(env.DB, session.sub);
    if (authState.accountLocked) {
      const roleRow = await env.DB.prepare("SELECT role FROM users WHERE LOWER(login_id) = LOWER(?)")
        .bind(session.sub)
        .first();
      if (!isStaffRole(roleRow?.role)) {
        const clearCookie = buildSessionCookie("", 0, url.protocol === "https:");
        if (isPageNavigation(request, url.pathname)) {
          const lockedUrl = new URL("/", url.origin);
          lockedUrl.searchParams.set("account_locked", "1");
          const headers = new Headers({
            Location: lockedUrl.toString(),
            "Cache-Control": "no-store",
            "Set-Cookie": clearCookie
          });
          applySecurityHeaders(headers, url.protocol === "https:");
          return new Response(null, { status: 302, headers });
        }
        return jsonResponse(
          { ok: false, accountLocked: true, error: "Your account has been locked by your teacher." },
          403,
          { "Set-Cookie": clearCookie }
        );
      }
    }
    const sessionIssuedMs = Number(session.lms || (session.iat ? session.iat * 1000 : 0));
    const revokedByTimestamp = authState.forceLogoutMs > 0 && sessionIssuedMs <= authState.forceLogoutMs;
    if ((session.sv ?? 1) !== authState.sessionVersion || revokedByTimestamp) {
      const clearCookie = buildSessionCookie("", 0, url.protocol === "https:");
      if (isPageNavigation(request, url.pathname)) {
        const timeoutUrl = new URL("/", url.origin);
        timeoutUrl.searchParams.set("reason", "timeout");
        const headers = new Headers({
          Location: timeoutUrl.toString(),
          "Cache-Control": "no-store",
          "Set-Cookie": clearCookie
        });
        applySecurityHeaders(headers, url.protocol === "https:");
        return new Response(null, { status: 302, headers });
      }
      return jsonResponse(
        { ok: false, force_logout: true, timedOut: true, reason: "Teacher forced a timeout.", error: "Session signed out." },
        401,
        { "Set-Cookie": clearCookie }
      );
    }

    const firstSegment = url.pathname.split("/").filter(Boolean)[0];
    const targetGame = firstSegment ? GAMES_BY_FOLDER[firstSegment] : null;
    if (!targetGame && isGreenhousePagePath(url.pathname) && isPageNavigation(request, url.pathname)) {
      const ghRedirect = await getGreenhousePageRedirect(env, url, session.sub);
      if (ghRedirect) return ghRedirect;
    }
    if (!targetGame && isPlaygroundPagePath(url.pathname) && isPageNavigation(request, url.pathname)) {
      const pgRedirect = await getPlaygroundPageRedirect(env, url, session.sub);
      if (pgRedirect) return pgRedirect;
    }
    if (!targetGame && isPinboardPagePath(url.pathname) && isPageNavigation(request, url.pathname)) {
      const pbRedirect = await getPinboardPageRedirect(env, url, session.sub);
      if (pbRedirect) return pbRedirect;
    }
    if (!targetGame && isSafariPagePath(url.pathname) && isPageNavigation(request, url.pathname)) {
      const sfRedirect = await getSafariPageRedirect(env, url, session.sub);
      if (sfRedirect) return sfRedirect;
    }
    if (!targetGame && isPastTrialPagePath(url.pathname) && isPageNavigation(request, url.pathname)) {
      const ptRedirect = await getPastTrialPageRedirect(env, url, session.sub);
      if (ptRedirect) return ptRedirect;
    }
    if (!targetGame && isSpellPagePath(url.pathname) && isPageNavigation(request, url.pathname)) {
      const spRedirect = await getSpellPageRedirect(env, url, session.sub);
      if (spRedirect) return spRedirect;
    }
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

      let locked = false;
      try {
        locked = await isGameLockedForUser(env.DB, firstSegment, userRow?.role, userRow?.class);
      } catch {
        locked = false;
      }
      if (locked && url.searchParams.has("mp_pin")) {
        try {
          const mpPin = String(url.searchParams.get("mp_pin") || "").trim().toUpperCase();
          if (mpPin) {
            const mpRow = await env.DB
              .prepare("SELECT game_id, status FROM mp_rooms WHERE pin = ? AND status IN ('lobby', 'playing')")
              .bind(mpPin)
              .first();
            if (mpRow && mpRow.game_id === firstSegment) {
              locked = false;
            }
          }
        } catch {
          // Keep locked=true on lookup error
        }
      }
      if (locked) {
        if (isPageNavigation(request, url.pathname)) {
          const lockedUrl = new URL("/", url.origin);
          lockedUrl.searchParams.set("locked", firstSegment);
          return new Response(null, {
            status: 302,
            headers: { Location: lockedUrl.toString(), "Cache-Control": "no-store" }
          });
        }
        return jsonResponse({ ok: false, error: "Game is locked for your class by teacher." }, 403);
      }
    }

    if (
      (targetGame || url.pathname === "/mp.html" || url.pathname === "/mp" || isStagesPagePath(url.pathname)) &&
      isPageNavigation(request, url.pathname)
    ) {
      try {
        const userRow = await env.DB.prepare("SELECT role, class FROM users WHERE LOWER(login_id) = LOWER(?)")
          .bind(session.sub)
          .first();
        if (!isStaffRole(userRow?.role)) {
          const studentCls = String(userRow?.class || "").trim().toUpperCase();
          if (studentCls) {
            const liveSnap = await withSharedEdgeCache(
              liveActiveCachePath(studentCls),
              2,
              () => getActiveLiveRoomSnapshot(env.DB, studentCls)
            );
            if (liveSnap?.active && liveSnap?.room?.pin) {
              const liveUrl = new URL("/live.html", url.origin);
              liveUrl.searchParams.set("pin", liveSnap.room.pin);
              return new Response(null, {
                status: 302,
                headers: { Location: liveUrl.toString(), "Cache-Control": "no-store" }
              });
            }
            const pbSnap = await withSharedEdgeCache(
              pinboardActiveCachePath(studentCls),
              2,
              () => getActivePinboardSessionSnapshot(env.DB, studentCls)
            );
            if (pbSnap?.active && pbSnap?.session?.board_id) {
              const pbUrl = new URL("/pinboard", url.origin);
              pbUrl.searchParams.set("boardId", String(pbSnap.session.board_id));
              return new Response(null, {
                status: 302,
                headers: { Location: pbUrl.toString(), "Cache-Control": "no-store" }
              });
            }
          }
        }
      } catch {
        // Ignore transient live lookup failure during asset navigation
      }
    }
  }

  const assetFetchRequest =
    isPinboardPagePath(url.pathname) && url.pathname !== "/pinboard"
      ? new Request(new URL(`/pinboard${url.search}`, url.origin).toString(), {
          method: request.method,
          headers: request.headers
        })
      : isSafariPagePath(url.pathname) && url.pathname !== "/safari"
        ? new Request(new URL(`/safari${url.search}`, url.origin).toString(), {
            method: request.method,
            headers: request.headers
          })
        : isPastTrialPagePath(url.pathname) && url.pathname !== "/past-trial.html"
          ? new Request(new URL(`/past-trial.html${url.search}`, url.origin).toString(), {
              method: request.method,
              headers: request.headers
            })
          : isStagesPagePath(url.pathname) && url.pathname !== "/stages.html"
            ? new Request(new URL(`/stages.html${url.search}`, url.origin).toString(), {
                method: request.method,
                headers: request.headers
              })
            : isSpellPagePath(url.pathname) && url.pathname !== "/spell/index.html"
              ? new Request(new URL(`/spell/index.html${url.search}`, url.origin).toString(), {
                  method: request.method,
                  headers: request.headers
                })
              : request;
  let assetResponse = await env.ASSETS.fetch(assetFetchRequest);
  if (
    isPinboardPagePath(url.pathname) ||
    isSafariPagePath(url.pathname) ||
    isPastTrialPagePath(url.pathname) ||
    isStagesPagePath(url.pathname) ||
    isSpellPagePath(url.pathname)
  ) {
    const triedPaths = new Set([new URL(assetFetchRequest.url).pathname]);
    while ([301, 302, 307, 308].includes(assetResponse.status)) {
      const loc = assetResponse.headers.get("Location");
      if (!loc) break;
      const nextUrl = new URL(loc, url.origin);
      if (triedPaths.has(nextUrl.pathname)) break;
      triedPaths.add(nextUrl.pathname);
      if (assetResponse.body) await assetResponse.body.cancel();
      assetResponse = await env.ASSETS.fetch(
        new Request(nextUrl.toString(), {
          method: request.method,
          headers: request.headers
        })
      );
    }
    const fallbackHtml = isSpellPagePath(url.pathname)
      ? "/spell/index.html"
      : isStagesPagePath(url.pathname)
        ? "/stages.html"
        : isPastTrialPagePath(url.pathname)
          ? "/past-trial.html"
          : isSafariPagePath(url.pathname)
            ? "/safari.html"
            : "/pinboard.html";
    if (assetResponse.status === 404 && !triedPaths.has(fallbackHtml)) {
      if (assetResponse.body) await assetResponse.body.cancel();
      assetResponse = await env.ASSETS.fetch(
        new Request(new URL(`${fallbackHtml}${url.search}`, url.origin).toString(), {
          method: request.method,
          headers: request.headers
        })
      );
    }
  }
  const headers = new Headers(assetResponse.headers);
  applySecurityHeaders(headers, url.protocol === "https:");
  const contentType = headers.get("Content-Type") || "";
  const isGameHtml =
    !isPublic &&
    url.pathname !== "/telex.html" &&
    url.pathname !== "/telex" &&
    url.pathname !== "/live.html" &&
    url.pathname !== "/live" &&
    url.pathname !== "/mp.html" &&
    url.pathname !== "/mp" &&
    !isGreenhousePagePath(url.pathname) &&
    !isPlaygroundPagePath(url.pathname) &&
    !isPinboardPagePath(url.pathname) &&
    !isSafariPagePath(url.pathname) &&
    !isPastTrialPagePath(url.pathname) &&
    !isStagesPagePath(url.pathname) &&
    !isSpellPagePath(url.pathname) &&
    assetResponse.status === 200 &&
    request.method === "GET" &&
    contentType.includes("text/html");

  if (!isPublic) {
    headers.set("Cache-Control", contentType.includes("text/html") ? "private, no-store" : "private, no-cache");
  } else if (url.pathname.startsWith("/hub/assets/")) {
    headers.set("Cache-Control", "public, max-age=604800");
  } else if (
    contentType.includes("text/html") ||
    url.pathname.startsWith("/hub/") ||
    url.pathname.startsWith("/poh/") ||
    url.pathname.startsWith("/shared3d/") ||
    url.pathname.startsWith("/city3d/") ||
    url.pathname.startsWith("/house3d/") ||
    url.pathname.startsWith("/safari/") ||
    url.pathname.startsWith("/defend/") ||
    url.pathname.startsWith("/greenhouse/") ||
    url.pathname.startsWith("/playground/") ||
    url.pathname.startsWith("/padlet/") ||
    url.pathname.startsWith("/pinboard/") ||
    url.pathname.startsWith("/inbox/") ||
    url.pathname.startsWith("/live/") ||
    url.pathname.startsWith("/mp/") ||
    url.pathname.startsWith("/past-trial/") ||
    url.pathname.startsWith("/shared/pixel32/") ||
    url.pathname.startsWith("/spell/") ||
    url.pathname.startsWith("/sprites/") ||
    url.pathname === "/session-guard.js" ||
    url.pathname === "/shop-sprites.js"
  ) {
    headers.set("Cache-Control", "no-cache");
  }

  const isNullBodyStatus = assetResponse.status === 204 || assetResponse.status === 205 || assetResponse.status === 304;
  if (isNullBodyStatus && assetResponse.body) {
    await assetResponse.body.cancel();
  }

  if (isGameHtml) {
    if (url.searchParams.has("mp_pin")) {
      headers.set("X-Frame-Options", "SAMEORIGIN");
      headers.delete("Content-Length");
      return new Response(assetResponse.body, {
        status: assetResponse.status,
        statusText: assetResponse.statusText,
        headers
      });
    }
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

async function handleAntiSpamTimeout(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  if (isStaffUser(user)) {
    return jsonResponse({ ok: true, skippedAdmin: true }, 200);
  }
  // Non-destructive 429 cooldown response (never revokes session or touches force_logout_ms)
  return buildRateLimitedResponse(1500);
}

async function handleSaveWardrobeStyles(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  const body = (await parseJsonBody(request)) || {};
  const result = await saveWardrobeStyles(env.DB, user, body.styles || {});
  return jsonResponse(result.body, result.status);
}

function mpStateCachePath(pin) {
  return `/shared/mp/state?pin=${encodeURIComponent(String(pin || "").trim().toUpperCase())}`;
}

async function withMpStateEdgeCache(pin, producer, nowMs = Date.now()) {
  const cache = typeof caches !== "undefined" ? caches.default : null;
  const cachePath = mpStateCachePath(pin);
  const cacheReq = cache ? new Request(`https://edge-cache.funenggames.uk${cachePath}`, { method: "GET" }) : null;
  if (cache && cacheReq) {
    try {
      const hit = await cache.match(cacheReq);
      if (hit) {
        const wrapper = await hit.json();
        if (wrapper && Number(wrapper.cached_at_ms) > 0 && nowMs - Number(wrapper.cached_at_ms) < 1500 && wrapper.payload) {
          return wrapper.payload;
        }
      }
    } catch {
      // Cache miss/error: fall through to D1
    }
  }
  const fresh = await producer();
  if (cache && cacheReq && fresh && fresh.ok !== false) {
    try {
      await cache.put(
        cacheReq,
        new Response(JSON.stringify({ cached_at_ms: nowMs, payload: fresh }), {
          status: 200,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "public, max-age=2"
          }
        })
      );
    } catch {
      // Ignore cache put errors
    }
  }
  return fresh;
}

async function handleMpPing() {
  const r = await mpPing();
  return jsonResponse(r.body, r.status);
}

async function handleMpConfig(request, env, url) {
  if (request.method === "GET") {
    const { user, errorResponse } = await requireAdminUser(request, env, url);
    if (errorResponse) return errorResponse;
    const r = await listMpConfigs(env.DB, user);
    return jsonResponse(r.body, r.status);
  }
  if (request.method === "POST") {
    const { user, errorResponse } = await requireAdminUser(request, env, url);
    if (errorResponse) return errorResponse;
    const body = (await parseJsonBody(request)) || {};
    const r = await saveMpConfig(env.DB, user, body);
    if (r.body?.ok) {
      const tasks = [purgeAllLiveActiveEdgeCaches()];
      for (const closedPin of r.body.closedPins || []) {
        tasks.push(purgeSharedEdgeCache(mpStateCachePath(closedPin)));
      }
      await Promise.all(tasks);
    }
    return jsonResponse(r.body, r.status);
  }
  return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET, POST" });
}

async function handleMpRooms(request, env, url) {
  if (request.method !== "GET") return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET" });
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  const r = await listMpLobby(env.DB, user, url.searchParams.get("class") || "");
  return jsonResponse(r.body, r.status);
}

async function handleMpRoomCreate(request, env, url) {
  if (request.method !== "POST") return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  const body = (await parseJsonBody(request)) || {};
  const r = await createMpRoom(env.DB, user, body);
  if (r.body?.ok && r.body.pin) {
    await purgeSharedEdgeCache(mpStateCachePath(r.body.pin));
  }
  return jsonResponse(r.body, r.status);
}

async function handleMpCreate(request, env, url) {
  if (request.method !== "POST") return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  const body = (await parseJsonBody(request)) || {};
  if (body.config_id !== undefined || body.configId !== undefined) {
    const r = await createMpRoom(env.DB, user, body);
    return jsonResponse(r.body, r.status);
  }
  const r = await mpCreateRoom(env.DB, user, body);
  return jsonResponse(r.body, r.status);
}

async function handleMpJoin(request, env, url) {
  if (request.method === "GET") {
    const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
    if (errorResponse) return errorResponse;
    const pin = url.searchParams.get("pin") || "";
    const r = await joinMpRoom(env.DB, user, { pin });
    if (r.body?.ok && r.body.pin) {
      await purgeSharedEdgeCache(mpStateCachePath(r.body.pin));
    }
    return jsonResponse(r.body, r.status);
  }
  if (request.method === "POST") {
    const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
    if (errorResponse) return errorResponse;
    const body = (await parseJsonBody(request)) || {};
    if (body.roomCode && !body.pin) {
      const r = await mpJoinRoom(env.DB, user, body);
      return jsonResponse(r.body, r.status);
    }
    const r = await joinMpRoom(env.DB, user, body);
    if (r.body?.ok && r.body.pin) {
      await purgeSharedEdgeCache(mpStateCachePath(r.body.pin));
    }
    return jsonResponse(r.body, r.status);
  }
  return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET, POST" });
}

async function handleMpStart(request, env, url) {
  if (request.method !== "POST") return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  const body = (await parseJsonBody(request)) || {};
  if (body.roomCode && !body.pin) {
    const r = await mpStartRoom(env.DB, user, body);
    return jsonResponse(r.body, r.status);
  }
  const r = await startMpRoom(env.DB, user, body);
  if (r.body?.ok && r.body.pin) {
    await purgeSharedEdgeCache(mpStateCachePath(r.body.pin));
  }
  return jsonResponse(r.body, r.status);
}

async function handleMpState(request, env, url) {
  if (request.method !== "GET") return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET" });
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  const pin = (url.searchParams.get("pin") || "").trim().toUpperCase();
  if (pin) {
    const snapshot = await withMpStateEdgeCache(pin, () => getSharedMpStateSnapshot(env.DB, pin));
    const personalized = personalizeMpState(snapshot, user);
    return jsonResponse(personalized.body, personalized.status);
  }
  const r = await mpGetState(env.DB, url.searchParams.get("roomCode") || "");
  return jsonResponse(r.body, r.status);
}

async function handleMpProgress(request, env, url) {
  if (request.method !== "POST") return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  const body = (await parseJsonBody(request)) || {};
  const r = await submitMpProgress(env.DB, user, body);
  if (r.body?.ok && body.pin) {
    const tasks = [purgeSharedEdgeCache(mpStateCachePath(body.pin))];
    for (const cls of r.body.bondClasses || []) {
      if (cls) tasks.push(purgeSharedEdgeCache(`/shared/warfare?class=${encodeURIComponent(cls)}`));
    }
    await Promise.all(tasks);
  }
  return jsonResponse(r.body, r.status);
}

async function handleMpAction(request, env, url) {
  if (request.method !== "POST") return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  const r = await mpAction(env.DB, user, (await parseJsonBody(request)) || {});
  return jsonResponse(r.body, r.status);
}

async function handleMpReports(request, env, url) {
  if (request.method !== "GET") return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET" });
  const { user, errorResponse } = await requireAdminUser(request, env, url);
  if (errorResponse) return errorResponse;
  const r = await getMpReports(env.DB, user, {
    classFilter: url.searchParams.get("class") || "",
    configId: url.searchParams.get("configId") || url.searchParams.get("config_id") || "",
    pin: url.searchParams.get("pin") || ""
  });
  return jsonResponse(r.body, r.status);
}

async function handleLiveReports(request, env, url) {
  if (request.method !== "GET") return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET" });
  const { user, errorResponse } = await requireAdminUser(request, env, url);
  if (errorResponse) return errorResponse;
  const r = await getLiveReports(env.DB, user, {
    classFilter: url.searchParams.get("class") || "",
    setId: url.searchParams.get("setId") || url.searchParams.get("set_id") || "",
    pin: url.searchParams.get("pin") || ""
  });
  return jsonResponse(r.body, r.status);
}

async function handleMpReviewDeck(request, env, url) {
  if (request.method !== "POST") return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  const { user, errorResponse } = await requireAdminUser(request, env, url);
  if (errorResponse) return errorResponse;
  const body = (await parseJsonBody(request)) || {};
  const r = await createReviewDeckFromMissed(env.DB, user, body);
  return jsonResponse(r.body, r.status);
}

async function handlePohGet(request, env, url) {
  if (request.method !== "GET") return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET" });
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  const lockedRes = await checkFeatureLockResponse(env, user, "poh", "My House");
  if (lockedRes) return lockedRes;
  const r = await getPohHouse(
    env.DB,
    user,
    url.searchParams.get("login_id") || "",
    url.searchParams.get("class") || "",
    url.searchParams.get("class_number") || ""
  );
  return jsonResponse(r.body, r.status);
}

function pohDirectoryCachePath(user) {
  const role = String(user?.role || "").trim().toLowerCase();
  const cls = String(user?.class || "").trim().toUpperCase();
  if (role === "admin" || role === "teacher" || cls === "STAFF") return "/shared/poh-directory?scope=staff";
  if (cls === "4D") return "/shared/poh-directory?scope=4d";
  return "/shared/poh-directory";
}

function purgePohDirectoryCaches() {
  return Promise.all([
    purgeSharedEdgeCache("/shared/poh-directory"),
    purgeSharedEdgeCache("/shared/poh-directory?scope=4d"),
    purgeSharedEdgeCache("/shared/poh-directory?scope=staff")
  ]);
}

async function handlePohSave(request, env, url) {
  if (request.method !== "POST") return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  const r = await savePohHouse(env.DB, user, (await parseJsonBody(request)) || {});
  if (r.status === 200) void purgePohDirectoryCaches();
  return jsonResponse(r.body, r.status);
}

async function handlePohDirectory(request, env, url) {
  if (request.method !== "GET") return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET" });
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  const shared = await withSharedEdgeCache(pohDirectoryCachePath(user), 15, async () => {
    const r = await getPohDirectory(env.DB, user);
    return { ok: r.status === 200, status: r.status, ...r.body };
  });
  const meLower = String(user.login_id || "").toLowerCase();
  const houses = Array.isArray(shared.houses)
    ? shared.houses.map((h) => ({ ...h, isSelf: String(h.login_id || "").toLowerCase() === meLower }))
    : [];
  return jsonResponse({ ok: true, houses }, shared.status || 200);
}

async function handlePohLike(request, env, url) {
  if (request.method !== "POST") return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  const r = await likePohHouse(env.DB, user, (await parseJsonBody(request)) || {});
  return jsonResponse(r.body, r.status);
}

async function handlePohGuestbook(request, env, url) {
  if (request.method !== "POST") return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  const r = await signPohGuestbook(env.DB, user, (await parseJsonBody(request)) || {});
  return jsonResponse(r.body, r.status);
}

async function handlePohMenagerieAdd(request, env, url) {
  if (request.method !== "POST") return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  const lockedRes = await checkFeatureLockResponse(env, user, "poh", "My House");
  if (lockedRes) return lockedRes;
  const r = await addPokemonToPohMenagerie(env.DB, user, (await parseJsonBody(request)) || {});
  if (r.status === 200) void purgePohDirectoryCaches();
  return jsonResponse(r.body, r.status);
}

async function handleSafariEnter(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  const lockedRes = await checkFeatureLockResponse(env, user, "safari", "Safari Zone");
  if (lockedRes) return lockedRes;
  const body = (await parseJsonBody(request)) || {};
  const result = await startSafariExpedition(env.DB, user, { resume: Boolean(body.resume) });
  return jsonResponse(result.body, result.status);
}

async function handleSafariCatch(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  const lockedRes = await checkFeatureLockResponse(env, user, "safari", "Safari Zone");
  if (lockedRes) return lockedRes;
  const body = (await parseJsonBody(request)) || {};
  const result = await recordSafariCatch(env.DB, user, {
    dexId: body.dexId ?? body.dex_id,
    isShiny: Boolean(body.isShiny ?? body.is_shiny),
    ballsUsed: body.ballsUsed ?? 1,
    stepsRemaining: body.stepsRemaining ?? null
  });
  if (result.status === 200) {
    void purgeSharedEdgeCache(`/shared/safari-dex/${encodeURIComponent(String(user.login_id).toLowerCase())}`);
  }
  return jsonResponse(result.body, result.status);
}

async function handleSafariDex(request, env, url) {
  if (request.method !== "GET") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;

  const reqLoginId = (url.searchParams.get("login_id") || "").trim();
  const reqClass = (url.searchParams.get("class") || "").trim();
  const reqNum = (url.searchParams.get("num") || "").trim();

  const targetUser = await resolveSafariTargetUser(
    env.DB,
    { loginId: reqLoginId, className: reqClass, classNumber: reqNum },
    user
  );
  if (!targetUser) {
    return jsonResponse({ ok: false, error: "Student not found." }, 404);
  }

  const isSelf = String(targetUser.login_id).toLowerCase() === String(user.login_id).toLowerCase();
  const targetCls = String(targetUser.class || "").trim().toUpperCase();
  const viewerCls = String(user.class || "").trim().toUpperCase();
  if (!isSelf && targetCls === "4D" && !isStaffRole(user.role) && viewerCls !== "4D") {
    return jsonResponse({ ok: false, error: "Student not found." }, 404);
  }
  if (isSelf) {
    const [dexData, activeSession] = await Promise.all([
      getStudentSafariDex(env.DB, user.login_id),
      getActiveSafariSession(env.DB, user.login_id)
    ]);
    return jsonResponse({
      ok: true,
      isSelf: true,
      activeSession,
      ...dexData
    });
  }

  const cacheKey = `/shared/safari-dex/${encodeURIComponent(String(targetUser.login_id).toLowerCase())}`;
  const cached = await withSharedEdgeCache(cacheKey, 20, async () => {
    const dexData = await getStudentSafariDex(env.DB, targetUser.login_id);
    return {
      ok: true,
      isSelf: false,
      display_name: targetUser.display_name,
      class: targetUser.class,
      class_number: targetUser.class_number,
      ...dexData
    };
  });
  return jsonResponse(cached, 200);
}

async function handleWarfareGet(request, env, url) {
  if (request.method !== "GET") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  const lockedRes = await checkFeatureLockResponse(env, user, "defend", "DEFEND!");
  if (lockedRes) return lockedRes;

  const isStaff = isStaffUser(user);
  if (isStaff && url.searchParams.get("overview") === "1") {
    const overview = await getAllClassesWarfareOverview(env.DB);
    return jsonResponse(overview, 200);
  }

  const reqClass = url.searchParams.get("class") || "";
  const classKey = resolveWarfareClass(user, reqClass);
  const cachePath = `/shared/warfare?class=${encodeURIComponent(classKey)}`;
  let shared = await withSharedEdgeCache(cachePath, 15, () =>
    getClassWarfareState(env.DB, user, classKey)
  );
  const nowMs = Date.now();
  const wf = shared?.warfare;
  if (
    wf &&
    ((wf.status === "rebuilding" && wf.rebuildEndMs > 0 && nowMs >= wf.rebuildEndMs) ||
      (wf.status === "grace_period" && wf.invasionStartMs > 0 && nowMs >= wf.invasionStartMs))
  ) {
    await purgeSharedEdgeCache(cachePath);
    shared = await getClassWarfareState(env.DB, user, classKey, nowMs);
  }
  const myBondsContributed = shared?.warfare?.campaignKey
    ? await getUserWarfareContribution(env.DB, shared.warfare.campaignKey, classKey, user.login_id)
    : 0;

  const viewerCls = String(user.class || "").trim().toUpperCase();
  const availableClasses = isStaff
    ? WARFARE_CLASSES
    : viewerCls === "4D"
      ? ["4D"]
      : STUDENT_WARFARE_CLASSES;
  return jsonResponse(
    {
      ...shared,
      isAdmin: isStaff,
      canSwitchClass: isStaff,
      availableClasses,
      myBondsContributed
    },
    shared?.ok === false ? 404 : 200
  );
}

async function handleWarfareBuild(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  const lockedRes = await checkFeatureLockResponse(env, user, "defend", "DEFEND!");
  if (lockedRes) return lockedRes;

  const body = (await parseJsonBody(request)) || {};
  const result = await buildOrUpgradeWarfareItem(env.DB, user, body);
  if (result.status === 200) {
    const classKey = result.body?.warfare?.className || resolveWarfareClass(user, body.className || "");
    void purgeSharedEdgeCache(`/shared/warfare?class=${encodeURIComponent(classKey)}`);
  }
  return jsonResponse(result.body, result.status);
}

async function handleWarfareWaveResult(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  const lockedRes = await checkFeatureLockResponse(env, user, "defend", "DEFEND!");
  if (lockedRes) return lockedRes;

  const body = (await parseJsonBody(request)) || {};
  const result = await recordWarfareWaveResult(env.DB, user, body);
  if (result.status === 200) {
    const classKey = result.body?.warfare?.className || resolveWarfareClass(user, body.className || "");
    void purgeSharedEdgeCache(`/shared/warfare?class=${encodeURIComponent(classKey)}`);
  }
  return jsonResponse(result.body, result.status);
}

async function handleWarfareAdmin(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAdminUser(request, env, url);
  if (errorResponse) return errorResponse;

  const body = (await parseJsonBody(request)) || {};
  const result = await adminManageWarfare(env.DB, user, body);
  if (result.status === 200) {
    const classKey = result.body?.warfare?.className || resolveWarfareClass(user, body.className || "");
    void purgeSharedEdgeCache(`/shared/warfare?class=${encodeURIComponent(classKey)}`);
  }
  return jsonResponse(result.body, result.status);
}

/* =========================================================
   CLASS PINBOARD (PADLET COLLABORATIVE WALL) HANDLERS
   ========================================================= */
function padletBoardCachePath(boardId) {
  return `/shared/padlet/board?id=${encodeURIComponent(String(Number(boardId)))}`;
}

async function handlePadletBoards(request, env, url) {
  if (request.method === "GET") {
    const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
    if (errorResponse) return errorResponse;
    const lockedRes = await checkFeatureLockResponse(env, user, "padlet", "Class Pinboard");
    if (lockedRes) return lockedRes;
    const result = await listPadletBoards(env.DB, user, {
      className: url.searchParams.get("class") || "",
      status: url.searchParams.get("status") || ""
    });
    return jsonResponse(result.body, result.status);
  }

  if (request.method === "POST") {
    const { user, errorResponse } = await requireAdminUser(request, env, url);
    if (errorResponse) return errorResponse;
    const body = (await parseJsonBody(request)) || {};
    const result = await createPadletBoards(env.DB, user, body);
    if (result.body?.ok && Array.isArray(result.body.boards)) {
      for (const b of result.body.boards) {
        if (b?.id) void purgeSharedEdgeCache(padletBoardCachePath(b.id));
      }
    }
    return jsonResponse(result.body, result.status);
  }

  return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET, POST" });
}

async function handlePadletBoardPatch(request, env, url, boardId) {
  if (request.method !== "PATCH" && request.method !== "DELETE") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "PATCH, DELETE" });
  }
  const { user, errorResponse } = await requireAdminUser(request, env, url);
  if (errorResponse) return errorResponse;

  if (request.method === "DELETE") {
    const result = await deletePadletBoard(env.DB, user, boardId);
    if (result.body?.ok) {
      await purgeSharedEdgeCache(padletBoardCachePath(boardId));
      const cls = String(result.body.className || "").trim().toUpperCase();
      if (cls) {
        await purgeSharedEdgeCache(pinboardActiveCachePath(cls));
        await purgeSharedEdgeCache(liveActiveCachePath(cls));
      }
    }
    return jsonResponse(result.body, result.status);
  }

  const body = (await parseJsonBody(request)) || {};
  const result = await updatePadletBoard(env.DB, user, boardId, body);
  if (result.body?.ok) {
    await purgeSharedEdgeCache(padletBoardCachePath(boardId));
    if (Array.isArray(result.body.boards)) {
      for (const b of result.body.boards) {
        if (b?.id) void purgeSharedEdgeCache(padletBoardCachePath(b.id));
      }
    }
  }
  return jsonResponse(result.body, result.status);
}

async function handlePadletBoardGet(request, env, url) {
  if (request.method !== "GET") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  const lockedRes = await checkFeatureLockResponse(env, user, "padlet", "Class Pinboard");
  if (lockedRes) return lockedRes;

  const boardId = Number(url.searchParams.get("boardId") || url.searchParams.get("id") || 0);
  if (!Number.isInteger(boardId) || boardId <= 0) {
    return jsonResponse({ ok: false, error: "Missing or invalid boardId." }, 400);
  }

  const cachePath = padletBoardCachePath(boardId);
  const forceFresh = isStaffUser(user) && url.searchParams.get("sync") === "1";
  if (forceFresh) {
    await purgeSharedEdgeCache(cachePath);
  }

  // Edge-cached for 6 seconds so all 30 classroom iPads share 1 D1 read per cycle
  const snapshot = await withSharedEdgeCache(cachePath, 6, () => getSharedPadletBoardSnapshot(env.DB, boardId));

  let minigameClaimed = false;
  if (snapshot?.ok && !isStaffUser(user) && url.searchParams.get("poll") !== "1") {
    minigameClaimed = await hasClaimedPadletMinigame(env.DB, user.login_id, boardId);
  }

  const personalized = personalizePadletBoardPayload(snapshot, user, { minigameClaimed });
  return jsonResponse(personalized.body, personalized.status);
}

async function handlePadletHallOfFame(request, env, url) {
  if (request.method !== "GET") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  const lockedRes = await checkFeatureLockResponse(env, user, "padlet", "Class Pinboard");
  if (lockedRes) return lockedRes;

  const snapshot = await withSharedEdgeCache("/shared/padlet/hof", 15, () => getHallOfFameSnapshot(env.DB));
  return jsonResponse(personalizeHallOfFamePayload(snapshot, user), 200);
}

async function handlePadletTemplates(request, env, url) {
  if (request.method === "GET") {
    const { errorResponse } = await requireAdminUser(request, env, url);
    if (errorResponse) return errorResponse;
    const result = await listPadletTemplates(env.DB);
    return jsonResponse(result.body, result.status);
  }
  if (request.method === "POST") {
    const { user, errorResponse } = await requireAdminUser(request, env, url);
    if (errorResponse) return errorResponse;
    const body = (await parseJsonBody(request)) || {};
    const result = await saveOrLaunchPadletTemplate(env.DB, user, body);
    if (result.body?.ok && Array.isArray(result.body.boards)) {
      for (const b of result.body.boards) {
        if (b?.id) void purgeSharedEdgeCache(padletBoardCachePath(b.id));
      }
    }
    return jsonResponse(result.body, result.status);
  }
  return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET, POST" });
}

async function handlePadletPost(request, env, url) {
  if (request.method !== "POST" && request.method !== "PUT" && request.method !== "PATCH") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST, PUT, PATCH" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  const lockedRes = await checkFeatureLockResponse(env, user, "padlet", "Class Pinboard");
  if (lockedRes) return lockedRes;

  const body = (await parseJsonBody(request)) || {};
  const result =
    request.method === "POST"
      ? await createPadletPost(env.DB, user, body)
      : await updatePadletPost(env.DB, user, body);
  if (result.body?.ok && result.body.boardId) {
    await purgeSharedEdgeCache(padletBoardCachePath(result.body.boardId));
    if (result.body.bondClass) {
      void purgeSharedEdgeCache(`/shared/warfare?class=${encodeURIComponent(result.body.bondClass)}`);
    }
  }
  return jsonResponse(result.body, result.status);
}

async function handlePadletModerate(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAdminUser(request, env, url);
  if (errorResponse) return errorResponse;

  const body = (await parseJsonBody(request)) || {};
  const result = await moderatePadletItem(env.DB, user, body);
  if (result.body?.ok) {
    if (result.body.boardId) {
      await purgeSharedEdgeCache(padletBoardCachePath(result.body.boardId));
    }
    if (result.body.purgeHof) {
      await purgeSharedEdgeCache("/shared/padlet/hof");
    }
    if (result.body.bondClass) {
      void purgeSharedEdgeCache(`/shared/warfare?class=${encodeURIComponent(result.body.bondClass)}`);
    }
    if (Array.isArray(result.body.bondClasses)) {
      for (const cls of result.body.bondClasses) {
        if (cls) void purgeSharedEdgeCache(`/shared/warfare?class=${encodeURIComponent(cls)}`);
      }
    }
  }
  return jsonResponse(result.body, result.status);
}

async function handlePadletLike(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  const lockedRes = await checkFeatureLockResponse(env, user, "padlet", "Class Pinboard");
  if (lockedRes) return lockedRes;

  const body = (await parseJsonBody(request)) || {};
  const result = await togglePadletLike(env.DB, user, body);
  if (result.body?.ok) {
    if (result.body.boardId) {
      await purgeSharedEdgeCache(padletBoardCachePath(result.body.boardId));
    }
    if (result.body.purgeHof) {
      await purgeSharedEdgeCache("/shared/padlet/hof");
    }
  }
  return jsonResponse(result.body, result.status);
}

async function handlePadletComment(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  const lockedRes = await checkFeatureLockResponse(env, user, "padlet", "Class Pinboard");
  if (lockedRes) return lockedRes;

  const body = (await parseJsonBody(request)) || {};
  const result = await createPadletComment(env.DB, user, body);
  if (result.body?.ok && result.body.boardId) {
    await purgeSharedEdgeCache(padletBoardCachePath(result.body.boardId));
  }
  return jsonResponse(result.body, result.status);
}

async function handlePadletMinigameClaim(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  const lockedRes = await checkFeatureLockResponse(env, user, "padlet", "Class Pinboard");
  if (lockedRes) return lockedRes;

  const body = (await parseJsonBody(request)) || {};
  const result = await claimPadletMinigameReward(env.DB, user, body);
  if (result.body?.ok && result.body.bondClass) {
    void purgeSharedEdgeCache(`/shared/warfare?class=${encodeURIComponent(result.body.bondClass)}`);
  }
  return jsonResponse(result.body, result.status);
}

async function handlePadletImageSearch(request, env, url) {
  if (request.method !== "GET") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  const lockedRes = await checkFeatureLockResponse(env, user, "padlet", "Class Pinboard");
  if (lockedRes) return lockedRes;

  const rawQ = url.searchParams.get("q") || "";
  const validated = validateKidSafeImageQuery(rawQ);
  if (!validated.ok) {
    return jsonResponse({ ok: false, blocked: Boolean(validated.blocked), error: validated.error }, 400);
  }

  const cacheKey = `/shared/padlet/img/v2?q=${encodeURIComponent(validated.normalizedQuery.toLowerCase())}`;
  const data = await withSharedEdgeCache(cacheKey, 86400, () =>
    fetchKidSafeImages(validated.normalizedQuery, env)
  );
  return jsonResponse(data, data?.ok === false ? 503 : 200);
}

function pinboardActiveCachePath(classKey) {
  return `/shared/pinboard/active?class=${encodeURIComponent(String(classKey || "ALL").trim().toUpperCase())}`;
}

async function purgeAllPinboardActiveEdgeCaches() {
  const keys = ["STAFF", "ALL", ...LIVE_ADMIN_CLASSES];
  await Promise.all(keys.map((k) => purgeSharedEdgeCache(pinboardActiveCachePath(k))));
}

async function handlePinboardSessionStart(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAdminUser(request, env, url);
  if (errorResponse) return errorResponse;
  const body = (await parseJsonBody(request)) || {};
  const result = await startPinboardSession(env.DB, user, body);
  if (result.body?.ok) {
    const tasks = [purgeAllPinboardActiveEdgeCaches(), purgeAllLiveActiveEdgeCaches()];
    for (const b of result.body.boards || []) {
      if (b?.id) tasks.push(purgeSharedEdgeCache(padletBoardCachePath(b.id)));
    }
    await Promise.all(tasks);
  }
  return jsonResponse(result.body, result.status);
}

async function handlePinboardSessionEnd(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAdminUser(request, env, url);
  if (errorResponse) return errorResponse;
  const body = (await parseJsonBody(request)) || {};
  const result = await endPinboardSession(env.DB, user, body);
  if (result.body?.ok) {
    const tasks = [purgeAllPinboardActiveEdgeCaches(), purgeAllLiveActiveEdgeCaches()];
    for (const bid of result.body.endedBoardIds || []) {
      if (bid) tasks.push(purgeSharedEdgeCache(padletBoardCachePath(bid)));
    }
    await Promise.all(tasks);
  }
  return jsonResponse(result.body, result.status);
}

async function handlePinboardSessionActive(request, env, url) {
  if (request.method !== "GET") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  const staff = isStaffUser(user);
  const reqClass = (url.searchParams.get("class") || "").trim().toUpperCase();
  const effectiveClass = staff
    ? (LIVE_ADMIN_CLASSES.includes(reqClass) ? reqClass : "STAFF")
    : String(user.class || "").trim().toUpperCase() || "ALL";
  const snap = await withSharedEdgeCache(pinboardActiveCachePath(effectiveClass), 2, () =>
    getActivePinboardSessionSnapshot(env.DB, effectiveClass)
  );
  return jsonResponse({ ok: true, ...snap, role: staff ? "admin" : "student", user_class: String(user.class || "").trim().toUpperCase() }, 200);
}

async function handlePinboardSpotlight(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAdminUser(request, env, url);
  if (errorResponse) return errorResponse;
  const body = (await parseJsonBody(request)) || {};
  const result = await setPinboardSpotlight(env.DB, user, body);
  if (result.body?.ok) {
    await Promise.all([
      purgeSharedEdgeCache(padletBoardCachePath(result.body.boardId)),
      purgeAllPinboardActiveEdgeCaches(),
      purgeAllLiveActiveEdgeCaches()
    ]);
  }
  return jsonResponse(result.body, result.status);
}

async function handlePinboardReact(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  const lockedRes = await checkFeatureLockResponse(env, user, "padlet", "Class Pinboard");
  if (lockedRes) return lockedRes;
  const body = (await parseJsonBody(request)) || {};
  const result = await togglePadletReaction(env.DB, user, body);
  if (result.body?.ok && result.body.boardId) {
    await purgeSharedEdgeCache(padletBoardCachePath(result.body.boardId));
  }
  return jsonResponse(result.body, result.status);
}

async function handlePinboardNoteLayout(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  const lockedRes = await checkFeatureLockResponse(env, user, "padlet", "Class Pinboard");
  if (lockedRes) return lockedRes;
  const body = (await parseJsonBody(request)) || {};
  const result = await updatePadletPostLayout(env.DB, user, body);
  if (result.body?.ok && result.body.boardId) {
    await purgeSharedEdgeCache(padletBoardCachePath(result.body.boardId));
  }
  return jsonResponse(result.body, result.status);
}

async function handlePinboardReveal(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAdminUser(request, env, url);
  if (errorResponse) return errorResponse;
  const body = (await parseJsonBody(request)) || {};
  const result = await revealPinboardPosts(env.DB, user, body);
  if (result.body?.ok && result.body.boardId) {
    await purgeSharedEdgeCache(padletBoardCachePath(result.body.boardId));
  }
  return jsonResponse(result.body, result.status);
}

async function handlePinboardProofread(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  const lockedRes = await checkFeatureLockResponse(env, user, "padlet", "Class Pinboard");
  if (lockedRes) return lockedRes;
  const body = (await parseJsonBody(request)) || {};
  const result = await handlePinboardProofreadSlip(env.DB, user, body);
  if (result.body?.ok && result.body.boardId) {
    await purgeSharedEdgeCache(padletBoardCachePath(result.body.boardId));
    if (result.body.bondClass) {
      void purgeSharedEdgeCache(`/shared/warfare?class=${encodeURIComponent(result.body.bondClass)}`);
    }
  }
  return jsonResponse(result.body, result.status);
}

async function handlePinboardDotVote(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  const lockedRes = await checkFeatureLockResponse(env, user, "padlet", "Class Pinboard");
  if (lockedRes) return lockedRes;
  const body = (await parseJsonBody(request)) || {};
  const result = await togglePinboardDotVote(env.DB, user, body);
  if (result.body?.ok && result.body.boardId) {
    await purgeSharedEdgeCache(padletBoardCachePath(result.body.boardId));
  }
  return jsonResponse(result.body, result.status);
}

async function handlePinboardMasterySeal(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAdminUser(request, env, url);
  if (errorResponse) return errorResponse;
  const body = (await parseJsonBody(request)) || {};
  const result = await togglePinboardMasterySeal(env.DB, user, body);
  if (result.body?.ok && result.body.boardId) {
    await purgeSharedEdgeCache(padletBoardCachePath(result.body.boardId));
    if (result.body.bondClass) {
      void purgeSharedEdgeCache(`/shared/warfare?class=${encodeURIComponent(result.body.bondClass)}`);
    }
  }
  return jsonResponse(result.body, result.status);
}

async function handlePinboardConnectors(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  const lockedRes = await checkFeatureLockResponse(env, user, "padlet", "Class Pinboard");
  if (lockedRes) return lockedRes;
  const body = (await parseJsonBody(request)) || {};
  const result = await updatePinboardConnectors(env.DB, user, body);
  if (result.body?.ok && result.body.boardId) {
    await purgeSharedEdgeCache(padletBoardCachePath(result.body.boardId));
  }
  return jsonResponse(result.body, result.status);
}

async function handlePinboardDuplicate(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAdminUser(request, env, url);
  if (errorResponse) return errorResponse;
  const body = (await parseJsonBody(request)) || {};
  const result = await duplicatePinboardBoard(env.DB, user, body);
  return jsonResponse(result.body, result.status);
}

async function handlePinboardExportQuiz(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAdminUser(request, env, url);
  if (errorResponse) return errorResponse;
  const body = (await parseJsonBody(request)) || {};
  const result = await exportPinboardToQuizDeck(env.DB, user, body);
  return jsonResponse(result.body, result.status);
}

/* =========================================================
   TEACHER-STUDENT MESSAGING & 80S TELEX READER HANDLERS
   ========================================================= */
async function handleMessages(request, env, url) {
  if (request.method === "GET") {
    const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
    if (errorResponse) return errorResponse;

    const reqLoginId = (url.searchParams.get("login_id") || "").trim();
    if (!isStaffUser(user) && reqLoginId && reqLoginId.toLowerCase() !== String(user.login_id || "").toLowerCase()) {
      return jsonResponse({ ok: false, error: "Login ID does not match active session." }, 403);
    }

    const includeStudents = url.searchParams.get("poll") !== "1";
    const result = await listMessages(env.DB, user, { includeStudents });
    return jsonResponse(result.body, result.status);
  }

  if (request.method === "POST") {
    const { user, errorResponse } = await requireAdminUser(request, env, url);
    if (errorResponse) return errorResponse;
    const body = (await parseJsonBody(request)) || {};
    const result = await createMessage(env.DB, user, body);
    return jsonResponse(result.body, result.status);
  }

  return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET, POST" });
}

async function handleMessageThread(request, env, url) {
  if (request.method !== "GET") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;

  const reqLoginId = (url.searchParams.get("login_id") || "").trim();
  if (!isStaffUser(user) && reqLoginId && reqLoginId.toLowerCase() !== String(user.login_id || "").toLowerCase()) {
    return jsonResponse({ ok: false, error: "Login ID does not match active session." }, 403);
  }

  const messageId = url.searchParams.get("message_id") || url.searchParams.get("id") || "";
  const result = await getMessageThread(env.DB, user, messageId);
  return jsonResponse(result.body, result.status);
}

async function handleMessageReply(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;

  const body = (await parseJsonBody(request)) || {};
  const result = await postMessageReply(env.DB, user, body);
  return jsonResponse(result.body, result.status);
}

async function handleMessageRead(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;

  const body = (await parseJsonBody(request)) || {};
  const suppliedLoginId = typeof (body.login_id ?? body.loginId) === "string" ? (body.login_id ?? body.loginId).trim() : "";
  if (!isStaffUser(user) && suppliedLoginId && suppliedLoginId.toLowerCase() !== String(user.login_id || "").toLowerCase()) {
    return jsonResponse({ ok: false, error: "Login ID does not match active session." }, 403);
  }

  const result = await markMessageRead(env.DB, user, body);
  return jsonResponse(result.body, result.status);
}

async function handleMessageById(request, env, url, messageId) {
  if (request.method === "PATCH") {
    const { user, errorResponse } = await requireAdminUser(request, env, url);
    if (errorResponse) return errorResponse;
    const body = (await parseJsonBody(request)) || {};
    const result = await updateMessageSettings(env.DB, user, messageId, body);
    return jsonResponse(result.body, result.status);
  }

  if (request.method === "DELETE") {
    const { user, errorResponse } = await requireAdminUser(request, env, url);
    if (errorResponse) return errorResponse;
    const result = await deleteMessage(env.DB, user, messageId);
    return jsonResponse(result.body, result.status);
  }

  return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "PATCH, DELETE" });
}

/* =========================================================
   LIVE WHOLE-CLASS INTERACTIVE QUIZ & PRESENTATION HANDLERS
   ========================================================= */
function liveStateCachePath(pin) {
  return `/shared/live/state?pin=${encodeURIComponent(String(pin || "").trim())}`;
}

function liveActiveCachePath(classKey) {
  return `/shared/live/active?class=${encodeURIComponent(String(classKey || "ALL").trim().toUpperCase())}`;
}

async function putSharedEdgeCache(cacheKeyPath, maxAgeSec, payload) {
  const cache = typeof caches !== "undefined" ? caches.default : null;
  if (!cache || !payload || payload.ok === false) return;
  try {
    const cacheReq = new Request(`https://edge-cache.funenggames.uk${cacheKeyPath}`, { method: "GET" });
    await cache.put(
      cacheReq,
      new Response(JSON.stringify(payload), {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": `public, max-age=${maxAgeSec}`
        }
      })
    );
  } catch {
    // Ignore cache write errors
  }
}

async function refreshLiveStateEdgeCache(env, pin) {
  if (!pin) return null;
  const path = liveStateCachePath(pin);
  const fresh = await getSharedLiveStateSnapshot(env.DB, pin);
  if (fresh && fresh.ok) {
    await putSharedEdgeCache(path, 1, fresh);
  } else {
    await purgeSharedEdgeCache(path);
  }
  return fresh;
}

async function purgeAllLiveActiveEdgeCaches() {
  const keys = ["STAFF", "ALL", ...LIVE_ADMIN_CLASSES];
  await Promise.all(keys.map((k) => purgeSharedEdgeCache(liveActiveCachePath(k))));
}

async function handleLiveSets(request, env, url) {
  if (request.method === "GET") {
    const { errorResponse } = await requireAdminUser(request, env, url);
    if (errorResponse) return errorResponse;
    const setId = url.searchParams.get("id") || url.searchParams.get("setId") || null;
    const result = await listLiveQuestionSets(env.DB, { setId });
    return jsonResponse(result.body, result.status);
  }
  if (request.method === "POST") {
    const { user, errorResponse } = await requireAdminUser(request, env, url);
    if (errorResponse) return errorResponse;
    const body = (await parseJsonBody(request)) || {};
    const result = await saveLiveQuestionSet(env.DB, user, body);
    return jsonResponse(result.body, result.status);
  }
  return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET, POST" });
}

async function handleLiveActive(request, env, url) {
  if (request.method !== "GET") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET" });
  }
  const token = getCookieValue(request, SESSION_COOKIE_NAME);
  if (!token || !hasSessionSecret(env)) {
    return jsonResponse({ ok: true, authenticated: false, active: false, room: null }, 200);
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse || !user) {
    return jsonResponse({ ok: true, authenticated: false, active: false, room: null }, 200);
  }

  const staff = isStaffUser(user);
  const reqClass = (url.searchParams.get("class") || "").trim().toUpperCase();
  const effectiveClass = staff
    ? (LIVE_ADMIN_CLASSES.includes(reqClass) ? reqClass : "STAFF")
    : String(user.class || "").trim().toUpperCase() || "ALL";

  const [snapshot, pinboardSnap] = await Promise.all([
    withSharedEdgeCache(liveActiveCachePath(effectiveClass), 2, () =>
      getActiveLiveRoomSnapshot(env.DB, effectiveClass)
    ),
    withSharedEdgeCache(pinboardActiveCachePath(effectiveClass), 2, () =>
      getActivePinboardSessionSnapshot(env.DB, effectiveClass)
    ).catch(() => ({ active: false, session: null, sessions: [] }))
  ]);

  return jsonResponse(
    {
      ...snapshot,
      pinboard_session: pinboardSnap || { active: false, session: null, sessions: [] },
      authenticated: true,
      role: staff ? "admin" : "student",
      user_class: String(user.class || "").trim().toUpperCase(),
      login_id: user.login_id,
      display_name: user.display_name || user.login_id
    },
    200
  );
}

async function handleLiveCreate(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAdminUser(request, env, url);
  if (errorResponse) return errorResponse;

  const body = (await parseJsonBody(request)) || {};
  const result = await createLiveRoom(env.DB, user, body);
  if (result.body?.ok && result.body.pin) {
    const locked = await lockMpRoomsForLiveClasses(env.DB, body.class_filter || "");
    const tasks = [
      purgeAllLiveActiveEdgeCaches(),
      refreshLiveStateEdgeCache(env, result.body.pin)
    ];
    for (const mpPin of locked.closedPins || []) {
      tasks.push(purgeSharedEdgeCache(mpStateCachePath(mpPin)));
    }
    for (const cls of locked.bondClasses || []) {
      if (cls) tasks.push(purgeSharedEdgeCache(`/shared/warfare?class=${encodeURIComponent(cls)}`));
    }
    await Promise.all(tasks);
  }
  return jsonResponse(result.body, result.status);
}

async function handleLiveJoin(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;

  const body = (await parseJsonBody(request)) || {};
  const result = await joinLiveRoom(env.DB, user, body);
  if (result.body?.ok && result.body.pin && !result.body.isHost) {
    await refreshLiveStateEdgeCache(env, result.body.pin);
  }
  return jsonResponse(result.body, result.status);
}

async function handleLiveControl(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAdminUser(request, env, url);
  if (errorResponse) return errorResponse;

  const body = (await parseJsonBody(request)) || {};
  const result = await controlLiveRoom(env.DB, user, body);
  if (result.body?.ok && result.body.pin) {
    const tasks = [refreshLiveStateEdgeCache(env, result.body.pin), purgeAllLiveActiveEdgeCaches()];
    if (Array.isArray(result.body.bondClasses)) {
      for (const cls of result.body.bondClasses) {
        if (cls) tasks.push(purgeSharedEdgeCache(`/shared/warfare?class=${encodeURIComponent(cls)}`));
      }
    }
    await Promise.all(tasks);
  }
  return jsonResponse(result.body, result.status);
}

async function handleLiveState(request, env, url) {
  if (request.method !== "GET") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;

  const pin = (url.searchParams.get("pin") || "").trim();
  if (!/^\d{6}$/.test(pin)) {
    return jsonResponse({ ok: false, error: "Missing or invalid 6-digit Room PIN." }, 400);
  }

  const cachePath = liveStateCachePath(pin);
  if (isStaffUser(user) && url.searchParams.get("sync") === "1") {
    await purgeSharedEdgeCache(cachePath);
  }

  const snapshot = await withSharedEdgeCache(cachePath, 1, () => getSharedLiveStateSnapshot(env.DB, pin));
  const personalized = personalizeLiveState(snapshot, user);
  return jsonResponse(personalized.body, personalized.status);
}

async function handleLiveAnswer(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;

  const body = (await parseJsonBody(request)) || {};
  const result = await submitLiveAnswer(env.DB, user, body);
  if (result.body?.ok && body.pin) {
    await purgeSharedEdgeCache(liveStateCachePath(body.pin));
  }
  return jsonResponse(result.body, result.status);
}

async function handleLiveVote(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;

  const body = (await parseJsonBody(request)) || {};
  const result = await submitLiveVote(env.DB, user, body);
  if (result.body?.ok && body.pin) {
    await purgeSharedEdgeCache(liveStateCachePath(body.pin));
  }
  return jsonResponse(result.body, result.status);
}

async function handleLiveAction(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;

  const body = (await parseJsonBody(request)) || {};
  const result = await submitLiveModeAction(env.DB, user, body);
  if (result.body?.ok && body.pin) {
    await purgeSharedEdgeCache(liveStateCachePath(body.pin));
  }
  return jsonResponse(result.body, result.status);
}

/* =========================================================
   SKYLINE GREENHOUSE (SHARED 3D CLASS CONSERVATORY) HANDLERS
   ========================================================= */
const GREENHOUSE_WEATHER_CACHE_PATH = "/shared/greenhouse/hko-weather";

function greenhouseStateCachePath(classKey) {
  return `/shared/greenhouse/state?class=${encodeURIComponent(String(classKey || ""))}`;
}

function isGreenhousePagePath(pathname) {
  return pathname === "/greenhouse.html" || pathname === "/greenhouse";
}

function isPlaygroundPagePath(pathname) {
  return pathname === "/playground.html" || pathname === "/playground";
}

function isPinboardPagePath(pathname) {
  return pathname === "/pinboard.html" || pathname === "/pinboard" || pathname === "/pinboard/";
}

function isSafariPagePath(pathname) {
  return pathname === "/safari.html" || pathname === "/safari" || pathname === "/safari/";
}

function isPastTrialPagePath(pathname) {
  return pathname === "/past" || pathname === "/past/" || pathname === "/past-trial" || pathname === "/past-trial.html";
}

function isSpellPagePath(pathname) {
  return pathname === "/spell" || pathname === "/spell/" || pathname === "/spell/index.html" || pathname === "/spell.html";
}

function isStagesPagePath(pathname) {
  return (
    pathname === "/english" ||
    pathname === "/english/" ||
    pathname === "/humanities" ||
    pathname === "/humanities/" ||
    pathname === "/stages" ||
    pathname === "/stages/" ||
    pathname === "/stages.html"
  );
}

async function getClassPageRedirect(env, url, loginId, featureId) {
  const userRow = await env.DB.prepare("SELECT login_id, role, class FROM users WHERE LOWER(login_id) = LOWER(?)")
    .bind(loginId)
    .first();
  if (!userRow || isStaffUser(userRow)) return null;
  try {
    const studentCls = String(userRow.class || "").trim().toUpperCase();
    const pbSnap = studentCls
      ? await withSharedEdgeCache(pinboardActiveCachePath(studentCls), 2, () =>
          getActivePinboardSessionSnapshot(env.DB, studentCls)
        ).catch(() => null)
      : null;

    if (await isFeatureLockedForUser(env.DB, userRow, featureId)) {
      if (!(featureId === "padlet" && pbSnap?.active)) {
        const lockedUrl = new URL("/", url.origin);
        lockedUrl.searchParams.set("locked", featureId);
        return new Response(null, { status: 302, headers: { Location: lockedUrl.toString(), "Cache-Control": "no-store" } });
      }
    }
    if (studentCls) {
      const liveSnap = await withSharedEdgeCache(liveActiveCachePath(studentCls), 2, () =>
        getActiveLiveRoomSnapshot(env.DB, studentCls)
      );
      if (liveSnap?.active && liveSnap?.room?.pin) {
        const liveUrl = new URL("/live.html", url.origin);
        liveUrl.searchParams.set("pin", liveSnap.room.pin);
        return new Response(null, { status: 302, headers: { Location: liveUrl.toString(), "Cache-Control": "no-store" } });
      }
      if (featureId !== "padlet" && pbSnap?.active && pbSnap?.session?.board_id) {
        const pbUrl = new URL("/pinboard", url.origin);
        pbUrl.searchParams.set("boardId", String(pbSnap.session.board_id));
        return new Response(null, { status: 302, headers: { Location: pbUrl.toString(), "Cache-Control": "no-store" } });
      }
    }
  } catch {
    // Ignore transient lookups; the client-side live watchdog still guards the page
  }
  return null;
}

async function getGreenhousePageRedirect(env, url, loginId) {
  return getClassPageRedirect(env, url, loginId, "greenhouse");
}

async function getPlaygroundPageRedirect(env, url, loginId) {
  return getClassPageRedirect(env, url, loginId, "playground");
}

async function getPinboardPageRedirect(env, url, loginId) {
  return getClassPageRedirect(env, url, loginId, "padlet");
}

async function getSafariPageRedirect(env, url, loginId) {
  return getClassPageRedirect(env, url, loginId, "safari");
}

async function getPastTrialPageRedirect(env, url, loginId) {
  return getClassPageRedirect(env, url, loginId, "past-trial");
}

async function getSpellPageRedirect(env, url, loginId) {
  return getClassPageRedirect(env, url, loginId, "spell");
}

function spellRoomCachePath(code) {
  return `/shared/spell/state?code=${encodeURIComponent(String(code || "").trim().toUpperCase())}`;
}

async function handleSpellRoomCreate(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAdminUser(request, env, url);
  if (errorResponse) return errorResponse;
  const body = (await parseJsonBody(request)) || {};
  const res = await createSpellRoom(env.DB, user, body);
  if (res.body?.ok && res.body.room?.code) {
    await purgeSharedEdgeCache(spellRoomCachePath(res.body.room.code));
  }
  return jsonResponse(res.body, res.status);
}

async function handleSpellRoomJoin(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  const body = (await parseJsonBody(request)) || {};
  const res = await joinSpellRoom(env.DB, user, body);
  if (res.body?.ok && res.body.room?.code && !res.body.isHost) {
    await purgeSharedEdgeCache(spellRoomCachePath(res.body.room.code));
  }
  return jsonResponse(res.body, res.status);
}

async function handleSpellRoomState(request, env, url) {
  if (request.method !== "GET") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  const code = (url.searchParams.get("room") || url.searchParams.get("code") || "").trim().toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(code)) {
    return jsonResponse({ ok: false, error: "Missing or invalid 6-character Room Code." }, 400);
  }
  const shared = await withSharedEdgeCache(spellRoomCachePath(code), 1, () =>
    getSharedSpellRoomSnapshot(env.DB, code)
  );
  const personalized = personalizeSpellRoomState(shared, user);
  return jsonResponse(personalized.body, personalized.status);
}

async function handleSpellRoomSubmit(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  const body = (await parseJsonBody(request)) || {};
  const res = await submitSpellRoomAttempt(env.DB, user, body);
  if (res.body?.ok && body.code) {
    await purgeSharedEdgeCache(spellRoomCachePath(body.code));
  }
  return jsonResponse(res.body, res.status);
}

async function handleSpellRoomControl(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAdminUser(request, env, url);
  if (errorResponse) return errorResponse;
  const body = (await parseJsonBody(request)) || {};
  const res = await controlSpellRoom(env.DB, user, body);
  if (res.body?.ok && body.code) {
    await purgeSharedEdgeCache(spellRoomCachePath(body.code));
  }
  return jsonResponse(res.body, res.status);
}

async function handlePastTrialLeaderboard(request, env, url) {
  if (request.method !== "GET") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  const modeId = url.searchParams.get("mode_id") || url.searchParams.get("mode") || "blitz_100";
  const scope = url.searchParams.get("scope") || "class";
  const classFilter = url.searchParams.get("class") || "";
  const data = await getPastTrialLeaderboard(env.DB, user, { modeId, scope, classFilter });
  return jsonResponse(data, 200, {}, url.protocol === "https:");
}

async function handlePastTrialSummary(request, env, url) {
  if (request.method !== "GET") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  const data = await getPastTrialHubSummary(env.DB, user);
  return jsonResponse(data, 200, {}, url.protocol === "https:");
}

async function handlePastTrialSubmit(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  const body = (await parseJsonBody(request)) || {};
  const res = await submitPastTrialRun(env.DB, user, body);
  return jsonResponse(res.body, res.status, {}, url.protocol === "https:");
}

async function handlePastTrialExport(request, env, url) {
  if (request.method !== "GET") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  if (String(user.role || "").trim().toLowerCase() !== "admin") {
    return jsonResponse({ ok: false, error: "Teacher Admin access required." }, 403, {}, url.protocol === "https:");
  }
  const modeId = url.searchParams.get("mode_id") || "blitz_100";
  const include4D = url.searchParams.get("include_4d") === "1";
  const csv = await exportPastTrialCsv(env.DB, { modeId, include4D });
  const headers = new Headers({
    "Content-Type": "text/csv; charset=utf-8",
    "Content-Disposition": `attachment; filename="slsj-past-tense-${modeId}.csv"`,
    "Cache-Control": "no-store"
  });
  applySecurityHeaders(headers, url.protocol === "https:");
  return new Response(csv, { status: 200, headers });
}

// 10-minute edge cache: every classroom iPad shares one HKO fetch and zero D1 reads.
async function getGreenhouseWeather() {
  const cached = await withSharedEdgeCache(GREENHOUSE_WEATHER_CACHE_PATH, 600, () => fetchHkoWeather(fetch, Date.now()));
  return withLiveTimeOfDay(cached?.weather, Date.now());
}

async function handleGreenhouseWeather(request, env, url) {
  if (request.method !== "GET") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET" });
  }
  const { errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  return jsonResponse({ ok: true, weather: await getGreenhouseWeather() }, 200);
}

async function handleGreenhouseState(request, env, url) {
  if (request.method !== "GET") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  const lockedRes = await checkFeatureLockResponse(env, user, "greenhouse", "Skyline Greenhouse");
  if (lockedRes) return lockedRes;

  const className = resolveGreenhouseClass(user, url.searchParams.get("class") || "");
  const weather = await getGreenhouseWeather();
  const shared = await withSharedEdgeCache(greenhouseStateCachePath(className), 6, () =>
    buildGreenhouseSharedSnapshot(env.DB, className, weather)
  );
  const priv = await getGreenhousePrivateState(env.DB, user);
  return jsonResponse(composeGreenhouseState({ ...shared, weather }, priv, user), 200);
}

function makeGreenhouseMutation(engineFn) {
  return async function handleGreenhouseMutation(request, env, url) {
    if (request.method !== "POST") {
      return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
    }
    const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
    if (errorResponse) return errorResponse;
    const lockedRes = await checkFeatureLockResponse(env, user, "greenhouse", "Skyline Greenhouse");
    if (lockedRes) return lockedRes;

    const body = (await parseJsonBody(request)) || {};
    const weather = await getGreenhouseWeather();
    const result = await engineFn(env.DB, user, body, { weather });
    if (result.shared?.className) {
      await putSharedEdgeCache(greenhouseStateCachePath(result.shared.className), 6, result.shared);
    }
    if (result.body?.bondClass) {
      void purgeSharedEdgeCache(`/shared/warfare?class=${encodeURIComponent(result.body.bondClass)}`);
    }
    return jsonResponse(result.body, result.status);
  };
}

/* =========================================================
   CLASS PLAYGROUND (3D COURTYARD LOBBY & PARTY ARENAS)
   ========================================================= */
async function handlePlaygroundLobby(request, env, url) {
  if (request.method !== "GET") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  const lockedRes = await checkFeatureLockResponse(env, user, "playground", "Class Playground");
  if (lockedRes) return lockedRes;

  const className = url.searchParams.get("class") || "";
  const result = await getPlaygroundLobby(env.DB, user, { className });
  return jsonResponse(result.body, result.status);
}

function makePlaygroundPost(engineFn) {
  return async function handlePlaygroundPost(request, env, url) {
    if (request.method !== "POST") {
      return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
    }
    const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
    if (errorResponse) return errorResponse;
    const lockedRes = await checkFeatureLockResponse(env, user, "playground", "Class Playground");
    if (lockedRes) return lockedRes;

    const body = (await parseJsonBody(request)) || {};
    const result = await engineFn(env.DB, user, body);
    return jsonResponse(result.body, result.status);
  };
}

async function handlePlaygroundTick(request, env, url) {
  if (request.method !== "GET" && request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET, POST" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  const lockedRes = await checkFeatureLockResponse(env, user, "playground", "Class Playground");
  if (lockedRes) return lockedRes;

  const body = request.method === "POST"
    ? ((await parseJsonBody(request)) || {})
    : { partyId: url.searchParams.get("partyId") || "" };
  const result = await tickPlaygroundMatch(env.DB, user, body);
  return jsonResponse(result.body, result.status);
}

/* =========================================================
   BUILD A SNOWMAN TOGETHER (CO-OP WINTER PLAZA MODAL)
   ========================================================= */
async function handleSnowmanState(request, env, url) {
  if (request.method !== "GET") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) return errorResponse;
  const lockedRes = await checkFeatureLockResponse(env, user, "snowman", "Build a Snowman Together");
  if (lockedRes) return lockedRes;

  const className = url.searchParams.get("class") || "";
  const result = await getSnowmanState(env.DB, user, { className });
  return jsonResponse(result.body, result.status);
}

function makeSnowmanPost(engineFn) {
  return async function handleSnowmanPost(request, env, url) {
    if (request.method !== "POST") {
      return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
    }
    const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
    if (errorResponse) return errorResponse;
    const lockedRes = await checkFeatureLockResponse(env, user, "snowman", "Build a Snowman Together");
    if (lockedRes) return lockedRes;

    const body = (await parseJsonBody(request)) || {};
    const result = await engineFn(env.DB, user, body);
    return jsonResponse(result.body, result.status);
  };
}

const API_ROUTES = {
  "/api/login": handleLogin,
  "/api/logout": handleLogout,
  "/api/logout-all": handleLogoutAll,
  "/api/me": handleMe,
  "/api/hub": handleHub,
  "/api/points": handlePoints,
  "/api/score": handlePoints,
  "/api/scores": handlePoints,
  "/api/wordwall/claim": handleWordwallClaim,
  "/api/leaderboard": handleLeaderboard,
  "/api/profiles": handleProfilesDirectory,
  "/api/profile": handleProfileShowroom,
  "/api/shop/buy": handleShopBuy,
  "/api/shop/equip": handleShopEquip,
  "/api/city": handleCityState,
  "/api/city/buy-plot": handleCityBuyPlot,
  "/api/city/build-house": handleCityBuildHouse,
  "/api/city/furnish": handleCityFurnish,
  "/api/fishing": handleFishingState,
  "/api/fishing/enter": handleFishingEnter,
  "/api/fishing/loadout": handleFishingLoadout,
  "/api/fishing/bite": handleFishingBite,
  "/api/fishing/catch": handleFishingCatch,
  "/api/fishing/finish": handleFishingFinish,
  "/api/safari/enter": handleSafariEnter,
  "/api/safari/catch": handleSafariCatch,
  "/api/safari/dex": handleSafariDex,
  "/api/pet": handleClassPetState,
  "/api/pet/care": handleClassPetCare,
  "/api/pet/donate": handleClassPetDonate,
  "/api/pet/equip": handleClassPetEquip,
  "/api/pet/admin": handleClassPetAdmin,
  "/api/admin/pet-rename": handleAdminPetRename,
  "/api/xmas-jumble/solve": handleXmasJumbleSolve,
  "/api/admin/overview": handleAdminOverview,
  "/api/admin/game-setting": handleAdminGameSetting,
  "/api/admin/class-lock": handleAdminClassLock,
  "/api/admin/points": handleAdminPoints,
  "/api/admin/force-logout": handleAdminForceLogout,
  "/api/admin/account-lock": handleAdminAccountLock,
  "/api/admin/unlock-logins": handleAdminUnlockLogins,
  "/api/admin/student-activity": handleAdminStudentActivity,
  "/api/admin/class-activity": handleAdminClassActivity,
  "/api/admin/weekly-export": handleAdminWeeklyExport,
  "/api/anti-spam/timeout": handleAntiSpamTimeout,
  "/api/profile/wardrobe-styles": handleSaveWardrobeStyles,
  "/api/mp/ping": handleMpPing,
  "/api/mp/config": handleMpConfig,
  "/api/mp/rooms": handleMpRooms,
  "/api/mp/room/create": handleMpRoomCreate,
  "/api/mp/room/start": handleMpStart,
  "/api/mp/create": handleMpCreate,
  "/api/mp/join": handleMpJoin,
  "/api/mp/start": handleMpStart,
  "/api/mp/state": handleMpState,
  "/api/mp/progress": handleMpProgress,
  "/api/mp/action": handleMpAction,
  "/api/mp/reports": handleMpReports,
  "/api/mp/reports/review-deck": handleMpReviewDeck,
  "/api/poh": handlePohGet,
  "/api/poh/save": handlePohSave,
  "/api/poh/directory": handlePohDirectory,
  "/api/poh/like": handlePohLike,
  "/api/poh/guestbook": handlePohGuestbook,
  "/api/poh/menagerie": handlePohMenagerieAdd,
  "/api/warfare": handleWarfareGet,
  "/api/warfare/build": handleWarfareBuild,
  "/api/warfare/wave-result": handleWarfareWaveResult,
  "/api/warfare/admin": handleWarfareAdmin,
  "/api/padlet/boards": handlePadletBoards,
  "/api/padlet/board": handlePadletBoardGet,
  "/api/padlet/hall-of-fame": handlePadletHallOfFame,
  "/api/padlet/templates": handlePadletTemplates,
  "/api/padlet/post": handlePadletPost,
  "/api/padlet/moderate": handlePadletModerate,
  "/api/padlet/like": handlePadletLike,
  "/api/padlet/comment": handlePadletComment,
  "/api/padlet/minigame-claim": handlePadletMinigameClaim,
  "/api/padlet/image-search": handlePadletImageSearch,
  "/api/pinboard/boards": handlePadletBoards,
  "/api/pinboard/board": handlePadletBoardGet,
  "/api/pinboard/boards/duplicate": handlePinboardDuplicate,
  "/api/pinboard/session/start": handlePinboardSessionStart,
  "/api/pinboard/session/end": handlePinboardSessionEnd,
  "/api/pinboard/session/active": handlePinboardSessionActive,
  "/api/pinboard/session/spotlight": handlePinboardSpotlight,
  "/api/pinboard/react": handlePinboardReact,
  "/api/pinboard/note-layout": handlePinboardNoteLayout,
  "/api/pinboard/reveal": handlePinboardReveal,
  "/api/pinboard/proofread": handlePinboardProofread,
  "/api/pinboard/dot-vote": handlePinboardDotVote,
  "/api/pinboard/mastery-seal": handlePinboardMasterySeal,
  "/api/pinboard/connectors": handlePinboardConnectors,
  "/api/pinboard/export-quiz": handlePinboardExportQuiz,
  "/api/messages": handleMessages,
  "/api/messages/thread": handleMessageThread,
  "/api/messages/reply": handleMessageReply,
  "/api/messages/read": handleMessageRead,
  "/api/live/sets": handleLiveSets,
  "/api/live/active": handleLiveActive,
  "/api/live/create": handleLiveCreate,
  "/api/live/join": handleLiveJoin,
  "/api/live/control": handleLiveControl,
  "/api/live/state": handleLiveState,
  "/api/live/answer": handleLiveAnswer,
  "/api/live/action": handleLiveAction,
  "/api/live/vote": handleLiveVote,
  "/api/live/reports": handleLiveReports,
  "/api/greenhouse/weather": handleGreenhouseWeather,
  "/api/greenhouse/state": handleGreenhouseState,
  "/api/greenhouse/plant": makeGreenhouseMutation(plantGreenhouseSeed),
  "/api/greenhouse/tend": makeGreenhouseMutation(tendGreenhousePlot),
  "/api/greenhouse/pollinate": makeGreenhouseMutation(crossPollinateGreenhouse),
  "/api/greenhouse/event/roll": makeGreenhouseMutation(rollGreenhouseEvent),
  "/api/greenhouse/event/interact": makeGreenhouseMutation(interactGreenhouseEvent),
  "/api/playground/lobby": handlePlaygroundLobby,
  "/api/playground/lobby-ping": makePlaygroundPost(pingPlaygroundLobby),
  "/api/playground/party/create": makePlaygroundPost(createPlaygroundParty),
  "/api/playground/party/join": makePlaygroundPost(joinPlaygroundParty),
  "/api/playground/party/leave": makePlaygroundPost(leavePlaygroundParty),
  "/api/playground/party/ready": makePlaygroundPost(updatePlaygroundPartyReady),
  "/api/playground/invite": makePlaygroundPost(sendPlaygroundInvite),
  "/api/playground/invite/respond": makePlaygroundPost(respondPlaygroundInvite),
  "/api/playground/start": makePlaygroundPost(startPlaygroundMatch),
  "/api/playground/tick": handlePlaygroundTick,
  "/api/playground/finish": makePlaygroundPost(finishPlaygroundMatch),
  "/api/snowman/state": handleSnowmanState,
  "/api/snowman/admit": makeSnowmanPost(admitSnowmanPass),
  "/api/snowman/contribute": makeSnowmanPost(contributeSnowman),
  "/api/snowman/new-round": makeSnowmanPost(startNewSnowmanRound),
  "/api/past-trial/leaderboard": handlePastTrialLeaderboard,
  "/api/past-trial/summary": handlePastTrialSummary,
  "/api/past-trial/submit": handlePastTrialSubmit,
  "/api/past-trial/export": handlePastTrialExport,
  "/api/spell/room/create": handleSpellRoomCreate,
  "/api/spell/room/join": handleSpellRoomJoin,
  "/api/spell/room/state": handleSpellRoomState,
  "/api/spell/room/submit": handleSpellRoomSubmit,
  "/api/spell/room/control": handleSpellRoomControl
};

async function finalizeApiDedupeCache(request, response) {
  const meta = _dedupeMetaByRequest.get(request);
  if (meta && response && response.status >= 200 && response.status < 300) {
    try {
      const payload = await response.clone().json();
      cacheDedupeResponseBody(meta.dedupeKey, meta.payloadSig, payload);
    } catch {
      // Ignore non-JSON bodies
    }
  }
  return response;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    try {
      const apiHandler = API_ROUTES[url.pathname];
      if (apiHandler) {
        if (!isAllowedSameOriginPost(request, url)) {
          return jsonResponse({ ok: false, error: "Cross-site request blocked." }, 403);
        }
        const resp = await apiHandler(request, env, url);
        return await finalizeApiDedupeCache(request, resp);
      }
      const padletPatchMatch = /^\/api\/(?:padlet|pinboard)\/boards\/(\d+)$/.exec(url.pathname);
      if (padletPatchMatch) {
        if (!isAllowedSameOriginPost(request, url)) {
          return jsonResponse({ ok: false, error: "Cross-site request blocked." }, 403);
        }
        const resp = await handlePadletBoardPatch(request, env, url, Number(padletPatchMatch[1]));
        return await finalizeApiDedupeCache(request, resp);
      }
      const messageIdMatch = /^\/api\/messages\/(\d+)$/.exec(url.pathname);
      if (messageIdMatch) {
        if (!isAllowedSameOriginPost(request, url)) {
          return jsonResponse({ ok: false, error: "Cross-site request blocked." }, 403);
        }
        const resp = await handleMessageById(request, env, url, Number(messageIdMatch[1]));
        return await finalizeApiDedupeCache(request, resp);
      }
      if (url.pathname.startsWith("/api/")) {
        return jsonResponse({ ok: false, error: "Not found." }, 404);
      }

      return await serveProtectedOrPublicAsset(request, env, url);
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err);
      console.error(
        JSON.stringify({
          event: "unhandled_error",
          path: url.pathname,
          error: errMsg
        })
      );
      if (errMsg.includes("daily row read limit") || errMsg.includes("exceeded D1")) {
        return jsonResponse(
          { ok: false, error: "Database daily read limit reached. It resets automatically at 08:00 HKT." },
          503
        );
      }
      return jsonResponse({ ok: false, error: "Internal server error." }, 500);
    }
  }
};
