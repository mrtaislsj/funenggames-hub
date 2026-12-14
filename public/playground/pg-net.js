// Class Playground - API Client & Velocity Dead-Reckoning Peer Interpolator
// Strictly ZERO emojis and ZERO SVG.

async function apiJson(url, opts = {}) {
  const res = await fetch(url, {
    credentials: "same-origin",
    cache: "no-store",
    ...opts,
    headers: {
      ...(opts.body ? { "Content-Type": "application/json" } : {}),
      ...(opts.headers || {})
    }
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data || data.ok === false) {
    const err = new Error(data?.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export function fetchLobby(className = "") {
  const qs = className ? `?class=${encodeURIComponent(className)}` : "";
  return apiJson(`/api/playground/lobby${qs}`);
}

export function pingLobby(payload) {
  return apiJson("/api/playground/lobby-ping", {
    method: "POST",
    body: JSON.stringify(payload || {})
  });
}

export function createParty(payload) {
  return apiJson("/api/playground/party/create", {
    method: "POST",
    body: JSON.stringify(payload || {})
  });
}

export function joinParty(payload) {
  return apiJson("/api/playground/party/join", {
    method: "POST",
    body: JSON.stringify(payload || {})
  });
}

export function leaveParty(partyId) {
  return apiJson("/api/playground/party/leave", {
    method: "POST",
    body: JSON.stringify({ partyId })
  });
}

export function updatePartyReady(payload) {
  return apiJson("/api/playground/party/ready", {
    method: "POST",
    body: JSON.stringify(payload || {})
  });
}

export function sendInvite(partyId, targetLoginId) {
  return apiJson("/api/playground/invite", {
    method: "POST",
    body: JSON.stringify({ partyId, targetLoginId })
  });
}

export function respondInvite(inviteId, action = "accept") {
  return apiJson("/api/playground/invite/respond", {
    method: "POST",
    body: JSON.stringify({ inviteId, action })
  });
}

export function startMatch(payload) {
  return apiJson("/api/playground/start", {
    method: "POST",
    body: JSON.stringify(payload || {})
  });
}

export function tickMatch(payload) {
  return apiJson("/api/playground/tick", {
    method: "POST",
    body: JSON.stringify(payload || {})
  });
}

export function finishMatch(partyId) {
  return apiJson("/api/playground/finish", {
    method: "POST",
    body: JSON.stringify({ partyId })
  });
}

function shortestAngleDiff(from, to) {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * Smooth client-side velocity dead-reckoning + exponential lerp buffer for remote classmates.
 */
export class PeerInterpolator {
  constructor() {
    this.peers = new Map();
  }

  clear() {
    this.peers.clear();
  }

  ingest(list, selfLoginId, nowMs = performance.now()) {
    const selfLower = String(selfLoginId || "").toLowerCase();
    const activeKeys = new Set();
    for (const p of list || []) {
      const key = String(p.loginId || "").toLowerCase();
      if (!key || key === selfLower) continue;
      activeKeys.add(key);
      const cur = this.peers.get(key);
      if (!cur) {
        this.peers.set(key, {
          ...p,
          x: Number(p.x) || 0,
          y: Number(p.y) || 0,
          z: Number(p.z) || 0,
          yaw: Number(p.yaw) || 0,
          targetX: Number(p.x) || 0,
          targetY: Number(p.y) || 0,
          targetZ: Number(p.z) || 0,
          targetYaw: Number(p.yaw) || 0,
          vx: Number(p.vx) || 0,
          vz: Number(p.vz) || 0,
          snapMs: nowMs
        });
      } else {
        Object.assign(cur, p, {
          x: cur.x,
          y: cur.y,
          z: cur.z,
          yaw: cur.yaw,
          targetX: Number(p.x) || 0,
          targetY: Number(p.y) || 0,
          targetZ: Number(p.z) || 0,
          targetYaw: Number(p.yaw) || 0,
          vx: Number(p.vx) || 0,
          vz: Number(p.vz) || 0,
          snapMs: nowMs
        });
      }
    }
    for (const k of this.peers.keys()) {
      if (!activeKeys.has(k)) this.peers.delete(k);
    }
  }

  step(dt, nowMs = performance.now()) {
    const blend = 1 - Math.exp(-14 * Math.min(0.1, dt));
    const yBlend = 1 - Math.exp(-18 * Math.min(0.1, dt));
    for (const p of this.peers.values()) {
      const leadSec = Math.min(0.22, Math.max(0, (nowMs - p.snapMs) / 1000));
      const destX = p.targetX + (p.frozen ? 0 : p.vx * leadSec);
      const destZ = p.targetZ + (p.frozen ? 0 : p.vz * leadSec);
      const distSq = (destX - p.x) ** 2 + (destZ - p.z) ** 2;
      if (distSq > 36) {
        p.x = destX;
        p.y = p.targetY;
        p.z = destZ;
      } else {
        p.x += (destX - p.x) * blend;
        p.y += (p.targetY - p.y) * yBlend;
        p.z += (destZ - p.z) * blend;
      }
      p.yaw += shortestAngleDiff(p.yaw, p.targetYaw) * blend;
    }
    return this.peers;
  }
}
