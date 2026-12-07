export const SESSION_COOKIE_NAME = "funenggames_session";
export const SESSION_TTL_SECONDS = 43200; // 12 hours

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
