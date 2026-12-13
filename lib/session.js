export const SESSION_COOKIE_NAME = "funenggames_session";
export const SESSION_TTL_SECONDS = 43200; // 12 hours
export const PBKDF2_ITERATIONS = 100000;
const PBKDF2_PREFIX = "pbkdf2_sha256";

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

export function hasSessionSecret(env) {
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

function timingSafeEqualBytes(a, b) {
  if (!(a instanceof Uint8Array) || !(b instanceof Uint8Array) || a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

/** Compare two non-empty secret strings in constant time via SHA-256 digests. */
export async function timingSafeEqualStrings(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length === 0 || b.length === 0) {
    return false;
  }
  const [digestA, digestB] = await Promise.all([
    crypto.subtle.digest("SHA-256", textEncoder.encode(a)),
    crypto.subtle.digest("SHA-256", textEncoder.encode(b))
  ]);
  return timingSafeEqualBytes(new Uint8Array(digestA), new Uint8Array(digestB));
}

export function isPasswordHashed(storedPassword) {
  return typeof storedPassword === "string" && storedPassword.startsWith(`${PBKDF2_PREFIX}$`);
}

async function derivePbkdf2Hash(password, saltBytes, iterations) {
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    textEncoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt: saltBytes,
      iterations
    },
    keyMaterial,
    256
  );
  return new Uint8Array(bits);
}

/** Hash a password with PBKDF2-SHA256 (100,000 iterations + 16-byte random salt). */
export async function hashPassword(password, saltBytes = null) {
  const salt = saltBytes instanceof Uint8Array ? saltBytes : crypto.getRandomValues(new Uint8Array(16));
  const derived = await derivePbkdf2Hash(String(password), salt, PBKDF2_ITERATIONS);
  return `${PBKDF2_PREFIX}$${PBKDF2_ITERATIONS}$${toBase64Url(salt)}$${toBase64Url(derived)}`;
}

/**
 * Verify a candidate password against either a PBKDF2-SHA256 hash or a legacy plaintext password.
 * Returns { valid: boolean, needsRehash: boolean }.
 */
export async function verifyPassword(password, storedPassword) {
  if (typeof password !== "string" || typeof storedPassword !== "string" || storedPassword.length === 0) {
    return { valid: false, needsRehash: false };
  }

  if (isPasswordHashed(storedPassword)) {
    const parts = storedPassword.split("$");
    if (parts.length !== 4 || parts[0] !== PBKDF2_PREFIX) {
      return { valid: false, needsRehash: false };
    }
    const iterations = Number(parts[1]);
    if (!Number.isInteger(iterations) || iterations < 1000 || iterations > 1_000_000) {
      return { valid: false, needsRehash: false };
    }
    const salt = fromBase64Url(parts[2]);
    const expectedHash = fromBase64Url(parts[3]);
    if (!salt || salt.length < 8 || !expectedHash || expectedHash.length !== 32) {
      return { valid: false, needsRehash: false };
    }
    const derived = await derivePbkdf2Hash(password, salt, iterations);
    const valid = timingSafeEqualBytes(derived, expectedHash);
    return { valid, needsRehash: valid && iterations < PBKDF2_ITERATIONS };
  }

  // Legacy plaintext comparison (constant-time on SHA-256 digests so length isn't leaked)
  const valid = await timingSafeEqualStrings(password, storedPassword);
  return { valid, needsRehash: valid };
}

/** Create an HMAC-SHA256 signed session token containing subject, session version, issued ms, and expiry. */
export async function createSessionToken(
  loginId,
  secret,
  nowSeconds = Math.floor(Date.now() / 1000),
  sessionVersion = 1,
  loginIssuedMs = Date.now()
) {
  const sv = Number.isInteger(sessionVersion) && sessionVersion >= 1 ? sessionVersion : 1;
  const lms =
    Number.isFinite(Number(loginIssuedMs)) && Number(loginIssuedMs) > 0
      ? Math.floor(Number(loginIssuedMs))
      : nowSeconds * 1000;
  const payload = {
    sub: loginId,
    sv,
    iat: nowSeconds,
    lms,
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
    if (payload.sv !== undefined && (!Number.isInteger(payload.sv) || payload.sv < 1)) {
      return null;
    }
    const lms =
      typeof payload.lms === "number" && Number.isFinite(payload.lms) && payload.lms > 0
        ? payload.lms
        : typeof payload.iat === "number" && Number.isFinite(payload.iat)
          ? payload.iat * 1000
          : 0;
    return {
      ...payload,
      sv: payload.sv ?? 1,
      lms
    };
  } catch {
    return null;
  }
}

export function getCookieValue(request, name) {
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

export function buildSessionCookie(value, maxAge, isHttps) {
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
