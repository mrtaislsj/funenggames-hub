// Lightweight In-Memory Token-Bucket Rate Limiter & iPad Double-Tap Deduplicator
// - Zero D1 reads/writes; lazy TTL expiration + bounded Map eviction.
// - Strictly applies ONLY to state-mutating POST/PATCH/DELETE endpoints for non-admins.
// - Verified admin/staff accounts are unconditionally exempt.
// - Never revokes sessions or sets force_logout; returns HTTP 429 on excess bursts.

export const TOKEN_BUCKET_CAPACITY = 6;
export const TOKEN_REFILL_PER_SEC = 2;
export const DEDUPE_WINDOW_MS = 1000;
export const DEFAULT_RETRY_AFTER_MS = 1500;

const BUCKET_IDLE_TTL_MS = 60_000;
const MAX_BUCKET_ENTRIES = 2048;
const MAX_DEDUPE_ENTRIES = 2048;

const tokenBuckets = new Map();
const recentPostDedupe = new Map();
const verifiedNonAdminLogins = new Map();

const EXEMPT_AUTH_PATHS = new Set([
  "/api/login",
  "/api/logout",
  "/api/logout-all",
  "/api/anti-spam/timeout"
]);

export function isExemptAdminUser(user) {
  if (!user) return false;
  const role = String(user.role || "").trim().toLowerCase();
  const cls = String(user.class || "").trim().toLowerCase();
  return role === "admin" || role === "teacher" || cls === "staff";
}

export function getMutationBucketKey(pathname, method = "POST") {
  const m = String(method || "GET").toUpperCase();
  if (m !== "POST" && m !== "PATCH" && m !== "DELETE") return null;
  if (!pathname || !pathname.startsWith("/api/")) return null;
  if (EXEMPT_AUTH_PATHS.has(pathname)) return null;
  if (pathname.startsWith("/api/admin/")) return null;
  if (pathname === "/api/warfare/admin" || pathname === "/api/pet/admin") return null;

  if (pathname === "/api/live/action") return null;
  if (pathname.startsWith("/api/live/")) return "live:mutation";
  if (pathname.startsWith("/api/padlet/")) return "padlet:mutation";
  if (pathname.startsWith("/api/messages")) return "messages:mutation";
  if (pathname.startsWith("/api/greenhouse/")) return "greenhouse:mutation";
  if (pathname === "/api/playground/tick" || pathname === "/api/playground/lobby-ping") return null;
  if (pathname.startsWith("/api/playground/")) return "playground:mutation";
  if (pathname === "/api/points" || pathname === "/api/score" || pathname === "/api/scores" || pathname === "/api/wordwall/claim" || pathname === "/api/xmas-jumble/solve") {
    return "scores:mutation";
  }
  if (pathname.startsWith("/api/safari/")) return "safari:mutation";
  if (pathname.startsWith("/api/fishing/")) return "fishing:mutation";
  if (pathname.startsWith("/api/shop/") || pathname === "/api/profile/wardrobe-styles") return "shop:mutation";
  if (pathname.startsWith("/api/city/")) return "city:mutation";
  if (pathname.startsWith("/api/poh/")) return "poh:mutation";
  if (pathname.startsWith("/api/pet/")) return "pet:mutation";
  if (pathname.startsWith("/api/warfare/")) return "warfare:mutation";
  if (pathname.startsWith("/api/mp/")) return "mp:mutation";
  if (pathname.startsWith("/api/past-trial/")) return "past_trial:mutation";
  if (pathname.startsWith("/api/spell/")) return "spell:mutation";
  return `mutation:${pathname}`;
}

export function computePayloadSignature(rawBody = "") {
  const str = typeof rawBody === "string" ? rawBody.trim() : "";
  if (!str) return "empty";
  if (str.length <= 512) return str;
  let hash = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `len:${str.length}:fnv:${(hash >>> 0).toString(36)}:${str.slice(0, 96)}`;
}

function pruneMapByAge(map, nowMs, ttlMs, maxEntries) {
  for (const [key, entry] of map) {
    if (nowMs - entry.lastMs > ttlMs) {
      map.delete(key);
    } else {
      // Insertion-ordered: stop scanning once we hit a fresh entry unless over capacity
      if (map.size <= maxEntries) break;
    }
  }
  while (map.size > maxEntries) {
    const oldestKey = map.keys().next().value;
    if (oldestKey === undefined) break;
    map.delete(oldestKey);
  }
}

export function rememberVerifiedUserRole(user, nowMs = Date.now()) {
  const loginLower = String(user?.login_id || "").trim().toLowerCase();
  if (!loginLower) return;
  if (isExemptAdminUser(user)) {
    verifiedNonAdminLogins.delete(loginLower);
    return;
  }
  verifiedNonAdminLogins.delete(loginLower);
  verifiedNonAdminLogins.set(loginLower, { lastMs: nowMs });
  pruneMapByAge(verifiedNonAdminLogins, nowMs, BUCKET_IDLE_TTL_MS, MAX_BUCKET_ENTRIES);
}

export function isKnownNonAdminLogin(loginId, nowMs = Date.now()) {
  const loginLower = String(loginId || "").trim().toLowerCase();
  if (!loginLower) return false;
  const entry = verifiedNonAdminLogins.get(loginLower);
  if (!entry) return false;
  if (nowMs - entry.lastMs > BUCKET_IDLE_TTL_MS) {
    verifiedNonAdminLogins.delete(loginLower);
    return false;
  }
  return true;
}

/**
 * Evaluates iPad 1,000ms double-tap deduplication + in-memory token bucket for a verified user.
 * - Returns { allowed: true, exempt: true } for admins/staff.
 * - Returns { allowed: true, deduplicated: true, body } for identical POST payloads within 1,000ms.
 * - Returns { allowed: false, rateLimited: true, retryAfterMs: 1500 } when bucket is exhausted.
 * - Returns { allowed: true, deduplicated: false, dedupeKey, payloadSig } when 1 token is consumed.
 */
export function evaluateMutationGuard({
  user,
  loginId = "",
  pathname,
  method = "POST",
  rawBody = "",
  nowMs = Date.now()
}) {
  if (user && isExemptAdminUser(user)) {
    return { allowed: true, exempt: true, deduplicated: false };
  }

  const bucketGroup = getMutationBucketKey(pathname, method);
  if (!bucketGroup) {
    return { allowed: true, exempt: true, deduplicated: false };
  }

  const loginLower = String(user?.login_id || loginId || "").trim().toLowerCase();
  if (!loginLower) {
    return { allowed: true, exempt: true, deduplicated: false };
  }

  // 1. iPad Double-Tap Deduplication (1,000ms window on identical POST endpoint + payload)
  const dedupeKey = `${loginLower}|${method.toUpperCase()}|${pathname}`;
  const payloadSig = computePayloadSignature(rawBody);
  const prevPost = recentPostDedupe.get(dedupeKey);
  if (prevPost) {
    if (nowMs - prevPost.lastMs >= DEDUPE_WINDOW_MS) {
      recentPostDedupe.delete(dedupeKey);
    } else if (prevPost.sig === payloadSig) {
      return {
        allowed: true,
        exempt: false,
        deduplicated: true,
        body: prevPost.responseBody
          ? { ...prevPost.responseBody, ok: true, deduplicated: true }
          : { ok: true, deduplicated: true }
      };
    }
  }

  // 2. Per-User + Action-Bucket In-Memory Token Bucket (capacity = 6, refill = 2 tokens/sec)
  pruneMapByAge(tokenBuckets, nowMs, BUCKET_IDLE_TTL_MS, MAX_BUCKET_ENTRIES);
  const bucketMapKey = `${loginLower}|${bucketGroup}`;
  let bucket = tokenBuckets.get(bucketMapKey);
  if (bucket && nowMs - bucket.lastMs > BUCKET_IDLE_TTL_MS) {
    tokenBuckets.delete(bucketMapKey);
    bucket = undefined;
  }

  let availableTokens = TOKEN_BUCKET_CAPACITY;
  if (bucket) {
    const elapsedSec = Math.max(0, (nowMs - bucket.lastMs) / 1000);
    availableTokens = Math.min(TOKEN_BUCKET_CAPACITY, bucket.tokens + elapsedSec * TOKEN_REFILL_PER_SEC);
  }

  if (availableTokens < 1) {
    tokenBuckets.delete(bucketMapKey);
    tokenBuckets.set(bucketMapKey, { tokens: availableTokens, lastMs: nowMs });
    return {
      allowed: false,
      exempt: false,
      deduplicated: false,
      rateLimited: true,
      retryAfterMs: DEFAULT_RETRY_AFTER_MS
    };
  }

  // Consume 1 token and re-insert at tail for LRU/TTL ordering
  tokenBuckets.delete(bucketMapKey);
  tokenBuckets.set(bucketMapKey, {
    tokens: availableTokens - 1,
    lastMs: nowMs
  });

  // Record dedupe slot immediately so a 150-300ms double-tap during an in-flight D1 call is also caught
  pruneMapByAge(recentPostDedupe, nowMs, DEDUPE_WINDOW_MS * 2, MAX_DEDUPE_ENTRIES);
  recentPostDedupe.delete(dedupeKey);
  recentPostDedupe.set(dedupeKey, {
    sig: payloadSig,
    lastMs: nowMs,
    responseBody: null
  });

  return {
    allowed: true,
    exempt: false,
    deduplicated: false,
    dedupeKey,
    payloadSig
  };
}

export function cacheDedupeResponseBody(dedupeKey, payloadSig, responseBody, nowMs = Date.now()) {
  if (!dedupeKey || !responseBody || typeof responseBody !== "object") return;
  const existing = recentPostDedupe.get(dedupeKey);
  if (!existing || existing.sig !== payloadSig) return;
  if (nowMs - existing.lastMs >= DEDUPE_WINDOW_MS) {
    recentPostDedupe.delete(dedupeKey);
    return;
  }
  existing.responseBody = responseBody;
}

export function resetRateLimitStateForTests() {
  tokenBuckets.clear();
  recentPostDedupe.clear();
  verifiedNonAdminLogins.clear();
}
