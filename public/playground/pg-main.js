// Class Playground - Client Bootstrap, Canvas HUD, Party & Invites, Match Flow & Podium
// Strictly ZERO emojis, ZERO SVG, and ZERO external trademarked game references.

import {
  PG_ARENA_HALF,
  PG_HIDE_PHASE_MS,
  PG_MIN_PLAYERS,
  PG_PULSE_COOLDOWN_MS,
  PG_TAG_RADIUS,
  PG_THAW_RADIUS,
  PLAYGROUND_ARENAS,
  PLAYGROUND_ARENA_BY_ID,
  PLAYGROUND_MODES,
  PLAYGROUND_MODE_BY_ID,
  PLAYGROUND_QUALITY_PRESETS,
  PLAYGROUND_RENDER_STYLES
} from "./pg-modes.js";
import { floorLabelFromY } from "./pg-interiors3d.js";
import { createPlaygroundAudio } from "./pg-audio.js";
import {
  PeerInterpolator,
  createParty,
  fetchLobby,
  finishMatch,
  joinParty,
  leaveParty,
  pingLobby,
  respondInvite,
  sendInvite,
  startMatch,
  tickMatch,
  updatePartyReady
} from "./pg-net.js";
import { PlaygroundWorld3D } from "./pg-lobby3d.js";

const $ = (id) => document.getElementById(id);

function h(tag, attrs = {}, children = []) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === "class") el.className = v;
    else if (k === "text") el.textContent = v;
    else if (k === "style" && typeof v === "object") Object.assign(el.style, v);
    else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? "" : String(v));
  }
  for (const c of [].concat(children)) {
    if (c === null || c === undefined || c === false) continue;
    el.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
  }
  return el;
}

/* ========================================================================= */
/* Pure HTML5 Canvas Icon Painters (Zero SVG, Zero Emoji)                    */
/* ========================================================================= */

function prep(canvas) {
  const x = canvas.getContext("2d");
  x.clearRect(0, 0, canvas.width, canvas.height);
  x.save();
  x.scale(canvas.width / 64, canvas.height / 64);
  x.lineCap = "round";
  x.lineJoin = "round";
  return x;
}

function drawEmblemIcon(canvas) {
  const x = prep(canvas);
  x.fillStyle = "#94a3b8";
  x.fillRect(10, 20, 12, 34);
  x.fillRect(42, 20, 12, 34);
  x.beginPath();
  x.arc(32, 22, 22, Math.PI, 0);
  x.lineWidth = 10;
  x.strokeStyle = "#cbd5e1";
  x.stroke();
  x.fillStyle = "#facc15";
  x.beginPath();
  x.moveTo(22, 14);
  x.lineTo(25, 4);
  x.lineTo(32, 10);
  x.lineTo(39, 4);
  x.lineTo(42, 14);
  x.closePath();
  x.fill();
  x.restore();
}

function drawCoinIcon(canvas) {
  const x = prep(canvas);
  const g = x.createLinearGradient(10, 10, 54, 54);
  g.addColorStop(0, "#fde68a");
  g.addColorStop(0.55, "#f59e0b");
  g.addColorStop(1, "#b45309");
  x.fillStyle = g;
  x.beginPath();
  x.arc(32, 32, 24, 0, Math.PI * 2);
  x.fill();
  x.lineWidth = 3;
  x.strokeStyle = "#78350f";
  x.stroke();
  x.strokeStyle = "#fff7c2";
  x.lineWidth = 2;
  x.beginPath();
  x.arc(32, 32, 16, 0, Math.PI * 2);
  x.stroke();
  x.restore();
}

function drawSpeakerIcon(canvas, muted) {
  const x = prep(canvas);
  x.fillStyle = "#fde68a";
  x.beginPath();
  x.moveTo(10, 26);
  x.lineTo(20, 26);
  x.lineTo(32, 14);
  x.lineTo(32, 50);
  x.lineTo(20, 38);
  x.lineTo(10, 38);
  x.closePath();
  x.fill();
  x.strokeStyle = muted ? "#f87171" : "#fde68a";
  x.lineWidth = 4;
  if (muted) {
    x.beginPath();
    x.moveTo(40, 24);
    x.lineTo(54, 40);
    x.moveTo(54, 24);
    x.lineTo(40, 40);
    x.stroke();
  } else {
    x.beginPath();
    x.arc(34, 32, 10, -0.8, 0.8);
    x.stroke();
    x.beginPath();
    x.arc(34, 32, 18, -0.8, 0.8);
    x.stroke();
  }
  x.restore();
}

function drawSprintIcon(canvas) {
  const x = prep(canvas);
  x.strokeStyle = "#fde68a";
  x.lineWidth = 4;
  x.beginPath();
  x.moveTo(10, 22);
  x.lineTo(26, 22);
  x.moveTo(6, 32);
  x.lineTo(22, 32);
  x.moveTo(12, 42);
  x.lineTo(24, 42);
  x.stroke();
  x.fillStyle = "#f59e0b";
  x.beginPath();
  x.moveTo(28, 16);
  x.lineTo(42, 16);
  x.lineTo(44, 36);
  x.lineTo(56, 42);
  x.lineTo(56, 50);
  x.lineTo(26, 50);
  x.closePath();
  x.fill();
  x.restore();
}

function drawCrouchIcon(canvas) {
  const x = prep(canvas);
  x.fillStyle = "#86efac";
  x.beginPath();
  x.arc(32, 18, 9, 0, Math.PI * 2);
  x.fill();
  x.beginPath();
  x.moveTo(16, 48);
  x.quadraticCurveTo(32, 22, 48, 48);
  x.closePath();
  x.fill();
  x.strokeStyle = "#166534";
  x.lineWidth = 3;
  x.beginPath();
  x.moveTo(12, 52);
  x.lineTo(52, 52);
  x.stroke();
  x.restore();
}

function drawPulseIcon(canvas, cooldownRatio = 0) {
  const x = prep(canvas);
  x.strokeStyle = "#38bdf8";
  x.lineWidth = 3.5;
  for (const r of [12, 21]) {
    x.beginPath();
    x.arc(32, 32, r, 0, Math.PI * 2);
    x.stroke();
  }
  x.fillStyle = "#fde68a";
  x.beginPath();
  x.arc(32, 32, 7, 0, Math.PI * 2);
  x.fill();
  if (cooldownRatio > 0) {
    x.fillStyle = "rgba(10, 16, 26, 0.72)";
    x.beginPath();
    x.moveTo(32, 32);
    x.arc(32, 32, 28, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * cooldownRatio);
    x.closePath();
    x.fill();
  }
  x.restore();
}

function drawCrownIcon(canvas) {
  const x = prep(canvas);
  x.fillStyle = "#facc15";
  x.beginPath();
  x.moveTo(10, 48);
  x.lineTo(14, 18);
  x.lineTo(26, 32);
  x.lineTo(32, 14);
  x.lineTo(38, 32);
  x.lineTo(50, 18);
  x.lineTo(54, 48);
  x.closePath();
  x.fill();
  x.strokeStyle = "#b45309";
  x.lineWidth = 3;
  x.stroke();
  x.restore();
}

function drawSeedIcon(canvas) {
  const x = prep(canvas);
  x.fillStyle = "#22c55e";
  x.beginPath();
  x.moveTo(32, 12);
  x.quadraticCurveTo(52, 26, 32, 52);
  x.quadraticCurveTo(12, 26, 32, 12);
  x.fill();
  x.strokeStyle = "#bbf7d0";
  x.lineWidth = 2.5;
  x.beginPath();
  x.moveTo(32, 16);
  x.lineTo(32, 48);
  x.stroke();
  x.restore();
}

function drawGuideCompassIcon(canvas) {
  if (!canvas) return;
  const x = prep(canvas);
  x.fillStyle = "rgba(14, 116, 144, 0.45)";
  x.beginPath();
  x.arc(32, 32, 25, 0, Math.PI * 2);
  x.fill();
  x.lineWidth = 3.5;
  x.strokeStyle = "#38bdf8";
  x.stroke();
  x.fillStyle = "#facc15";
  x.beginPath();
  x.moveTo(32, 11);
  x.lineTo(39, 28);
  x.lineTo(53, 32);
  x.lineTo(39, 36);
  x.lineTo(32, 53);
  x.lineTo(25, 36);
  x.lineTo(11, 32);
  x.lineTo(25, 28);
  x.closePath();
  x.fill();
  x.fillStyle = "#082f49";
  x.beginPath();
  x.arc(32, 32, 5, 0, Math.PI * 2);
  x.fill();
  x.restore();
}

function drawActionIcon(canvas) {
  if (!canvas) return;
  const x = prep(canvas);
  x.strokeStyle = "#38bdf8";
  x.lineWidth = 4;
  x.beginPath();
  x.arc(26, 26, 12, 0, Math.PI * 2);
  x.stroke();
  x.beginPath();
  x.moveTo(35, 35);
  x.lineTo(52, 52);
  x.lineTo(52, 43);
  x.moveTo(45, 45);
  x.lineTo(40, 50);
  x.stroke();
  x.fillStyle = "#fde68a";
  x.beginPath();
  x.arc(26, 26, 4.5, 0, Math.PI * 2);
  x.fill();
  x.restore();
}

function paintRadar(canvas, self, peers, matchState, minimapData = null, floorLabel = "1F") {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;
  const pad = 6;
  const cx = W * 0.5;
  const cy = H * 0.5;
  const halfBox = W * 0.5 - pad;
  ctx.clearRect(0, 0, W, H);

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(pad, pad, W - pad * 2, H - pad * 2, 18);
  ctx.fillStyle = floorLabel === "B1" ? "rgba(12, 14, 24, 0.92)" : "rgba(10, 18, 28, 0.88)";
  ctx.fill();
  ctx.clip();

  const arenaHalf = minimapData?.boundsHalf || PG_ARENA_HALF;
  const viewHalf = Math.min(arenaHalf, 44);
  const scale = halfBox / viewHalf;
  const toRadar = (wx, wz, clampRim = false) => {
    let rx = cx + (wx - self.x) * scale;
    let ry = cy + (wz - self.z) * scale;
    if (clampRim) {
      rx = Math.max(pad + 6, Math.min(W - pad - 6, rx));
      ry = Math.max(pad + 6, Math.min(H - pad - 6, ry));
    }
    return [rx, ry];
  };

  ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, halfBox * 0.55, 0, Math.PI * 2);
  ctx.stroke();

  const [bMinX, bMinY] = toRadar(-arenaHalf, -arenaHalf);
  const [bMaxX, bMaxY] = toRadar(arenaHalf, arenaHalf);
  ctx.strokeStyle = "rgba(212, 169, 76, 0.35)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(bMinX, bMinY, bMaxX - bMinX, bMaxY - bMinY);

  if (minimapData?.walls) {
    ctx.fillStyle = floorLabel === "B1" ? "rgba(148, 163, 184, 0.44)" : "rgba(203, 213, 225, 0.38)";
    for (const w of minimapData.walls) {
      if (w.floor !== floorLabel) continue;
      const [x0, y0] = toRadar(w.minX, w.minZ);
      const [x1, y1] = toRadar(w.maxX, w.maxZ);
      const rw = Math.max(2, x1 - x0);
      const rh = Math.max(2, y1 - y0);
      if (x1 < 0 || x0 > W || y1 < 0 || y0 > H) continue;
      ctx.fillRect(x0, y0, rw, rh);
    }
  }

  if (minimapData?.markers) {
    for (const mk of minimapData.markers) {
      if (mk.floor !== floorLabel) continue;
      const [mx, my] = toRadar(mk.x, mk.z);
      if (mx < pad || mx > W - pad || my < pad || my > H - pad) continue;
      if (mk.kind === "door") {
        ctx.fillStyle = "#34d399";
        ctx.fillRect(mx - 2.2, my - 2.2, 4.4, 4.4);
      } else if (mk.kind === "stairs" || mk.kind === "ladder") {
        ctx.strokeStyle = "#fbbf24";
        ctx.lineWidth = 1.8;
        ctx.strokeRect(mx - 3, my - 3, 6, 6);
      } else {
        ctx.fillStyle = "#38bdf8";
        ctx.beginPath();
        ctx.arc(mx, my, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  for (const pl of matchState?.pulses || []) {
    const [px, py] = toRadar(pl.x, pl.z, true);
    ctx.strokeStyle = "rgba(56, 189, 248, 0.78)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, py, 14, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (matchState?.crown && !matchState.crown.carrierId) {
    const [kx, ky] = toRadar(matchState.crown.x, matchState.crown.z, true);
    ctx.fillStyle = "#facc15";
    ctx.beginPath();
    ctx.arc(kx, ky, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const p of peers || []) {
    const isHiddenHider =
      matchState?.mode === "hide_seek" &&
      self.roleState === "seeker" &&
      p.roleState === "hider" &&
      !p.revealed;
    if (isHiddenHider) continue;
    const [px, py] = toRadar(p.x, p.z, true);
    const sameFl = floorLabelFromY(p.y || 0) === floorLabel;
    const col = p.frozen
      ? "#67e8f9"
      : p.hasCrown
        ? "#facc15"
        : p.roleState === "it" || p.roleState === "seeker" || p.roleState === "tagger"
          ? "#f97316"
          : p.roleState === "shadow"
            ? "#a855f7"
            : "#4ade80";
    if (sameFl) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(px, py, 4.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(px, py, 3.8, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-self.yaw);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(0, 6.5);
  ctx.lineTo(-4.6, -4.6);
  ctx.lineTo(4.6, -4.6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

/* ========================================================================= */
/* Main Application State & Orchestration                                    */
/* ========================================================================= */

const audio = createPlaygroundAudio();
const peerInterp = new PeerInterpolator();

const state = {
  lobby: null,
  selectedClass: "",
  currentParty: null,
  match: null,
  inMatch: false,
  drawerOpen: false,
  guideOpen: false,
  draftMode: "tag",
  draftArena: "cobblestone_square",
  draftMax: 8,
  renderStyle: (() => {
    try { return localStorage.getItem("pg_render_style") || "auto"; } catch (_) { return "auto"; }
  })(),
  qualityPreset: (() => {
    try { return localStorage.getItem("pg_quality_preset") || "auto"; } catch (_) { return "auto"; }
  })(),
  seenEvents: new Set(),
  seenInvites: new Set(),
  lastCountdownSec: -1,
  lastHeartbeatMs: 0,
  wasSprinting: false,
  wasInStorm: false,
  finishedClaimedPartyId: "",
  joinCode: "",
  lastDrawerSig: "",
  lastGuideSig: "",
  lastInvitesSig: "",
  pendingDrawerRender: false,
  pendingGuideRender: false
};

let world3d = null;
let bannerTimers = [];

function hideArenaEntryBanner() {
  for (const t of bannerTimers) clearTimeout(t);
  bannerTimers = [];
  const cvs = $("pgArenaBanner");
  if (cvs) {
    cvs.classList.remove("fade-out");
    cvs.hidden = true;
  }
}

function showArenaEntryBanner(arenaMeta, modeMeta) {
  const cvs = $("pgArenaBanner");
  if (!cvs) return;
  hideArenaEntryBanner();

  const ctx = cvs.getContext("2d");
  const W = cvs.width;
  const H = cvs.height;
  ctx.clearRect(0, 0, W, H);

  const accent = arenaMeta?.accentHex || "#f59e0b";
  const roundPath = (x, y, w, h, r) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };

  roundPath(10, 10, W - 20, H - 20, 22);
  const bg = ctx.createLinearGradient(0, 10, 0, H - 10);
  bg.addColorStop(0, "rgba(18, 29, 45, 0.95)");
  bg.addColorStop(1, "rgba(9, 15, 25, 0.96)");
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = accent;
  ctx.stroke();

  roundPath(19, 19, W - 38, H - 38, 15);
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = "rgba(253, 230, 138, 0.42)";
  ctx.stroke();

  // Ornamental corner diamond rivets (100% Canvas, zero SVG/emoji)
  ctx.fillStyle = accent;
  for (const [dx, dy] of [[34, H / 2], [W - 34, H / 2]]) {
    ctx.beginPath();
    ctx.moveTo(dx, dy - 9);
    ctx.lineTo(dx + 9, dy);
    ctx.lineTo(dx, dy + 9);
    ctx.lineTo(dx - 9, dy);
    ctx.closePath();
    ctx.fill();
  }

  const title = String(arenaMeta?.name || "COURTYARD ARENA").toUpperCase();
  let tSize = 31;
  do {
    ctx.font = `900 ${tSize}px system-ui, -apple-system, 'Segoe UI', sans-serif`;
    if (ctx.measureText(title).width <= W - 120) break;
    tSize -= 1;
  } while (tSize > 16);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(0, 0, 0, 0.65)";
  ctx.fillText(title, W / 2, 60);
  ctx.fillStyle = "#fffbeb";
  ctx.fillText(title, W / 2, 57);

  // Subtle gold divider rule
  ctx.strokeStyle = "rgba(250, 204, 21, 0.36)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(110, 86);
  ctx.lineTo(W - 110, 86);
  ctx.stroke();

  const levels = arenaMeta?.floorCount || 3;
  const activeRenderer = world3d ? world3d.getActiveRenderStyleLabel() : "Physical PBR Ultra";
  const modePart = modeMeta ? `  \u00b7  ${modeMeta.name}` : "";
  const sub = `${levels} Levels  \u00b7  ${activeRenderer}${modePart}  (Tap or Space to Skip)`;
  let sSize = 15.5;
  do {
    ctx.font = `800 ${sSize}px system-ui, -apple-system, 'Segoe UI', sans-serif`;
    if (ctx.measureText(sub).width <= W - 108) break;
    sSize -= 0.8;
  } while (sSize > 10.5);
  ctx.fillStyle = "#bae6fd";
  ctx.fillText(sub, W / 2, 114);

  cvs.classList.remove("fade-out");
  cvs.hidden = false;
  bannerTimers.push(
    setTimeout(() => cvs.classList.add("fade-out"), 2150),
    setTimeout(() => {
      cvs.hidden = true;
      cvs.classList.remove("fade-out");
    }, 2650)
  );
}

function applyRenderPreferences({ announce = false } = {}) {
  try {
    localStorage.setItem("pg_render_style", state.renderStyle);
    localStorage.setItem("pg_quality_preset", state.qualityPreset);
  } catch (_) {}
  if (world3d) {
    world3d.setQualityPreset(state.qualityPreset);
    world3d.setRenderStyle(state.renderStyle);
  }
  const liveStyle = $("pgLiveStyleSelect");
  if (liveStyle && document.activeElement !== liveStyle) liveStyle.value = state.renderStyle;
  const liveQual = $("pgLiveQualitySelect");
  if (liveQual && document.activeElement !== liveQual) liveQual.value = state.qualityPreset;
  if (announce && world3d) {
    showTicker(`3D Renderer: ${world3d.getActiveRenderStyleLabel()}`);
  }
}

function computeLobbyDataSig() {
  const lobby = state.lobby;
  if (!lobby) return "no-lobby";
  const p = state.currentParty;
  const partySig = p
    ? [
        p.partyId,
        p.code,
        p.hostLoginId,
        p.mode,
        p.arenaId,
        p.maxPlayers,
        p.status,
        (p.members || []).map((m) => `${m.loginId}:${m.ready ? 1 : 0}:${m.isHost ? 1 : 0}`).join(",")
      ].join("~")
    : "no-party";
  const openSig = (lobby.openParties || [])
    .map((op) => `${op.partyId}:${op.code}:${op.mode}:${op.memberCount}:${op.maxPlayers}`)
    .join(",");
  const matesSig = (lobby.classmates || [])
    .map((c) => `${c.loginId}:${c.onlineInLobby ? 1 : 0}`)
    .join(",");
  return `${lobby.className}|${lobby.canSoloPreview ? 1 : 0}|${lobby.self?.loginId || ""}|${partySig}|${openSig}|${matesSig}|${state.renderStyle}|${state.qualityPreset}`;
}

function isFormControlBusy(container) {
  if (!container || container.hidden) return false;
  if (performance.now() < (container._selectHoldUntil || 0)) return true;
  const ae = document.activeElement;
  if (!ae || !container.contains(ae)) return false;
  const tag = ae.tagName;
  return tag === "SELECT" || tag === "INPUT" || tag === "TEXTAREA";
}

function bindFormControlGuard(container, onFlush) {
  if (!container || container._formGuardBound) return;
  container._formGuardBound = true;
  const holdSelect = (e) => {
    const t = e.target;
    if (t && t.tagName === "SELECT") {
      container._selectHoldUntil = performance.now() + 15000;
    }
  };
  const releaseAndFlush = () => {
    container._selectHoldUntil = 0;
    setTimeout(() => {
      if (!isFormControlBusy(container)) onFlush();
    }, 60);
  };
  container.addEventListener("pointerdown", holdSelect, true);
  container.addEventListener("mousedown", holdSelect, true);
  container.addEventListener("keydown", holdSelect, true);
  container.addEventListener("change", releaseAndFlush, true);
  container.addEventListener("focusout", releaseAndFlush, true);
}

function showTicker(msg) {
  const host = $("pgEventTicker");
  if (!host) return;
  const item = h("div", { class: "pg-ticker-item", text: msg });
  host.appendChild(item);
  setTimeout(() => item.remove(), 3400);
}

function formatTimer(ms) {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function updateMuteButton() {
  drawSpeakerIcon($("pgMuteIcon"), audio.isMuted());
}

function renderInviteToasts(invites, { force = false } = {}) {
  const host = $("pgInviteToasts");
  if (!host) return;
  const sig = (invites || []).map((i) => `${i.id}:${i.code}:${i.mode}:${i.arenaId}`).join("|");
  if (!force && sig === state.lastInvitesSig) return;
  state.lastInvitesSig = sig;
  host.innerHTML = "";
  for (const inv of invites || []) {
    if (!state.seenInvites.has(inv.id)) {
      state.seenInvites.add(inv.id);
      audio.playInviteChime();
    }
    const toastIcon = h("canvas", { width: "64", height: "64" });
    drawCrownIcon(toastIcon);
    const modeLabel = PLAYGROUND_MODE_BY_ID[inv.mode]?.name || "Random Mode";
    const arenaLabel = PLAYGROUND_ARENA_BY_ID[inv.arenaId]?.name || "Random Arena";

    host.appendChild(
      h("div", { class: "pg-toast" }, [
        h("div", { class: "pg-toast-head" }, [toastIcon, h("span", { text: `Party Invite from ${inv.fromLabel}` })]),
        h("div", { class: "pg-toast-sub", text: `${modeLabel} | ${arenaLabel} | Code ${inv.code}` }),
        h("div", { class: "pg-toast-actions" }, [
          h("button", {
            type: "button",
            class: "pg-btn pg-btn-gold pg-btn-small",
            text: "Join Party",
            onclick: async () => {
              audio.unlock();
              try {
                const res = await respondInvite(inv.id, "accept");
                state.currentParty = res.party;
                state.drawerOpen = true;
                await refreshLobby();
              } catch (err) {
                showTicker(err.message);
              }
            }
          }),
          h("button", {
            type: "button",
            class: "pg-btn pg-btn-small",
            text: "Dismiss",
            onclick: async () => {
              await respondInvite(inv.id, "decline").catch(() => {});
              await refreshLobby();
            }
          })
        ])
      ])
    );
  }
}

function renderPartyDrawer({ force = false } = {}) {
  const drawer = $("pgPartyDrawer");
  if (!drawer) return;
  bindFormControlGuard(drawer, () => {
    if (state.pendingDrawerRender) {
      state.pendingDrawerRender = false;
      renderPartyDrawer({ force: true });
    }
  });
  const shouldShow = state.drawerOpen && !state.inMatch;
  drawer.hidden = !shouldShow;
  if (!shouldShow || !state.lobby) {
    state.lastDrawerSig = "";
    state.pendingDrawerRender = false;
    return;
  }

  const sig = `${shouldShow ? 1 : 0}|${computeLobbyDataSig()}`;
  if (!force) {
    if (sig === state.lastDrawerSig) return;
    if (isFormControlBusy(drawer)) {
      state.pendingDrawerRender = true;
      return;
    }
  }
  state.lastDrawerSig = sig;
  state.pendingDrawerRender = false;

  const lobby = state.lobby;
  const party = state.currentParty;
  const isHost = party && lobby.self && party.hostLoginId.toLowerCase() === lobby.self.loginId.toLowerCase();

  drawer.innerHTML = "";
  drawer.appendChild(
    h("div", { class: "pg-drawer-head" }, [
      h("div", { class: "pg-drawer-title", text: party ? `Party Room (${party.members.length}/${party.maxPlayers})` : "Class Playground Party" }),
      h("div", { style: { display: "flex", gap: "6px" } }, [
        h("button", {
          type: "button",
          class: "pg-btn pg-btn-cyan pg-btn-small",
          text: "Guide",
          onclick: openGuideModal
        }),
        h("button", {
          type: "button",
          class: "pg-btn pg-btn-small",
          text: "Close",
          onclick: () => {
            state.drawerOpen = false;
            renderPartyDrawer({ force: true });
          }
        })
      ])
    ])
  );

  // 3D Renderer & Quality Switcher
  const canSwitchRenderer = Boolean(lobby.canSoloPreview || !party || isHost);
  const styleSelectEl = h("select", {
    class: "pg-select-full",
    disabled: !canSwitchRenderer,
    onchange: (e) => {
      state.renderStyle = e.target.value;
      applyRenderPreferences({ announce: true });
    }
  }, PLAYGROUND_RENDER_STYLES.map((s) => h("option", { value: s.id, text: `3D Renderer: ${s.name}`, selected: state.renderStyle === s.id })));

  const qualitySelectEl = h("select", {
    class: "pg-select-full",
    onchange: (e) => {
      state.qualityPreset = e.target.value;
      applyRenderPreferences({ announce: false });
      showTicker(PLAYGROUND_QUALITY_PRESETS.find((q) => q.id === state.qualityPreset)?.name || "Quality Updated");
    }
  }, PLAYGROUND_QUALITY_PRESETS.map((q) => h("option", { value: q.id, text: q.name, selected: state.qualityPreset === q.id })));

  drawer.appendChild(
    h("div", { class: "pg-section", style: { marginTop: "4px" } }, [
      h("div", { class: "pg-section-label", text: "3D Renderer & Graphics Quality" }),
      h("div", { class: "pg-form-grid" }, [styleSelectEl, qualitySelectEl])
    ])
  );

  // Admin Solo Arena Preview
  if (lobby.canSoloPreview) {
    const prevModeSel = h("select", {
      class: "pg-select-full",
      onchange: (e) => { state.draftMode = e.target.value; }
    }, PLAYGROUND_MODES.map((m) => h("option", { value: m.id, text: m.name, selected: state.draftMode === m.id })));
    const prevArenaSel = h("select", {
      class: "pg-select-full",
      onchange: (e) => { state.draftArena = e.target.value; }
    }, PLAYGROUND_ARENAS.map((a) => h("option", { value: a.id, text: a.name, selected: state.draftArena === a.id })));

    drawer.appendChild(
      h("div", { class: "pg-section" }, [
        h("div", { class: "pg-section-label", text: "Teacher / Admin Arena Preview (0 Coins)" }),
        h("div", { class: "pg-form-grid" }, [prevModeSel, prevArenaSel]),
        h("div", { style: { marginTop: "8px", display: "flex", gap: "8px" } }, [
          h("button", {
            type: "button",
            class: "pg-btn pg-btn-cyan pg-btn-small",
            text: "Solo Preview Arena",
            onclick: async () => {
              audio.unlock();
              try {
                const res = await startMatch({
                  soloPreview: true,
                  className: state.selectedClass,
                  mode: state.draftMode === "random" ? "tag" : state.draftMode,
                  arenaId: state.draftArena === "random" ? "cobblestone_square" : state.draftArena
                });
                enterMatchState(res.match);
              } catch (err) {
                showTicker(err.message);
              }
            }
          })
        ])
      ])
    );
  }

  if (!party) {
    // Create Party form + Join by Code
    const modeSel = h("select", {
      onchange: (e) => { state.draftMode = e.target.value; }
    }, [
      h("option", { value: "random", text: "Random Mode", selected: state.draftMode === "random" }),
      ...PLAYGROUND_MODES.map((m) => h("option", { value: m.id, text: m.name, selected: state.draftMode === m.id }))
    ]);
    const arenaSel = h("select", {
      class: "pg-select-full",
      onchange: (e) => { state.draftArena = e.target.value; }
    }, [
      h("option", { value: "random", text: "Random Arena", selected: state.draftArena === "random" }),
      ...PLAYGROUND_ARENAS.map((a) => h("option", { value: a.id, text: a.name, selected: state.draftArena === a.id }))
    ]);
    const maxSel = h("select", {
      onchange: (e) => { state.draftMax = Number(e.target.value) || 8; }
    }, [2, 3, 4, 5, 6, 7, 8].map((n) => h("option", { value: String(n), text: `${n} Players Max`, selected: state.draftMax === n })));

    const codeInput = h("input", {
      class: "pg-input",
      placeholder: "4-Char Code",
      maxlength: "4",
      value: state.joinCode,
      oninput: (e) => { state.joinCode = e.target.value.toUpperCase(); }
    });

    drawer.appendChild(
      h("div", { class: "pg-section" }, [
        h("div", { class: "pg-section-label", text: `Create Party (${lobby.className})` }),
        h("div", { class: "pg-form-grid" }, [arenaSel, modeSel, maxSel]),
        h("div", { style: { marginTop: "8px" } }, [
          h("button", {
            type: "button",
            class: "pg-btn pg-btn-gold",
            style: { width: "100%" },
            text: "Create Party",
            onclick: async () => {
              audio.unlock();
              try {
                const res = await createParty({
                  className: state.selectedClass,
                  mode: state.draftMode,
                  arenaId: state.draftArena,
                  maxPlayers: state.draftMax
                });
                state.currentParty = res.party;
                await refreshLobby();
              } catch (err) {
                showTicker(err.message);
              }
            }
          })
        ])
      ])
    );

    drawer.appendChild(
      h("div", { class: "pg-section" }, [
        h("div", { class: "pg-section-label", text: "Join by Party Code" }),
        h("div", { style: { display: "flex", gap: "8px" } }, [
          codeInput,
          h("button", {
            type: "button",
            class: "pg-btn pg-btn-cyan",
            text: "Join",
            onclick: async () => {
              audio.unlock();
              try {
                const res = await joinParty({ code: state.joinCode });
                state.currentParty = res.party;
                await refreshLobby();
              } catch (err) {
                showTicker(err.message);
              }
            }
          })
        ])
      ])
    );

    if ((lobby.openParties || []).length > 0) {
      drawer.appendChild(
        h("div", { class: "pg-section" }, [
          h("div", { class: "pg-section-label", text: "Open Parties in Your Class" }),
          h("div", { class: "pg-list" }, lobby.openParties.map((op) =>
            h("div", { class: "pg-row" }, [
              h("span", { text: `Code ${op.code} | ${PLAYGROUND_MODE_BY_ID[op.mode]?.name || "Random"} (${op.memberCount}/${op.maxPlayers})` }),
              h("button", {
                type: "button",
                class: "pg-btn pg-btn-small pg-btn-gold",
                text: "Join",
                onclick: async () => {
                  try {
                    const res = await joinParty({ partyId: op.partyId });
                    state.currentParty = res.party;
                    await refreshLobby();
                  } catch (err) {
                    showTicker(err.message);
                  }
                }
              })
            ])
          ))
        ])
      );
    }
    return;
  }

  // Active Party View
  const me = party.members.find((m) => m.loginId.toLowerCase() === lobby.self.loginId.toLowerCase());
  const readyCount = party.members.filter((m) => m.ready).length;
  const canStart = isHost && party.members.length >= PG_MIN_PLAYERS && readyCount >= PG_MIN_PLAYERS;

  const partyMeta = h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", marginBottom: "8px" } }, [
    h("span", { class: "pg-code-badge", text: party.code }),
    h("span", {
      style: { fontSize: "12px", fontWeight: "700", color: "#cbd5e1" },
      text: `${PLAYGROUND_MODE_BY_ID[party.mode]?.name || "Random Mode"} | ${PLAYGROUND_ARENA_BY_ID[party.arenaId]?.name || "Random Arena"}`
    })
  ]);
  drawer.appendChild(partyMeta);

  if (isHost) {
    const mSel = h("select", {
      class: "pg-select-full",
      onchange: async (e) => {
        const res = await updatePartyReady({ partyId: party.partyId, mode: e.target.value }).catch((err) => showTicker(err.message));
        if (res?.party) { state.currentParty = res.party; renderPartyDrawer({ force: true }); }
      }
    }, [
      h("option", { value: "random", text: "Random Mode", selected: party.mode === "random" }),
      ...PLAYGROUND_MODES.map((m) => h("option", { value: m.id, text: m.name, selected: party.mode === m.id }))
    ]);
    const aSel = h("select", {
      class: "pg-select-full",
      onchange: async (e) => {
        const res = await updatePartyReady({ partyId: party.partyId, arenaId: e.target.value }).catch((err) => showTicker(err.message));
        if (res?.party) { state.currentParty = res.party; renderPartyDrawer({ force: true }); }
      }
    }, [
      h("option", { value: "random", text: "Random Arena", selected: party.arenaId === "random" }),
      ...PLAYGROUND_ARENAS.map((a) => h("option", { value: a.id, text: a.name, selected: party.arenaId === a.id }))
    ]);
    drawer.appendChild(h("div", { class: "pg-form-grid", style: { marginBottom: "8px" } }, [mSel, aSel]));
  }

  drawer.appendChild(
    h("div", { class: "pg-list" }, party.members.map((m) =>
      h("div", { class: "pg-row" }, [
        h("span", { text: `${m.label}${m.isHost ? " [Host]" : ""}` }),
        h("span", { class: `pg-status-chip ${m.ready ? "" : "wait"}`, text: m.ready ? "Ready" : "Waiting" })
      ])
    ))
  );

  drawer.appendChild(
    h("div", { style: { display: "flex", gap: "8px", marginTop: "10px", flexWrap: "wrap" } }, [
      h("button", {
        type: "button",
        class: "pg-btn",
        text: me?.ready ? "Unready" : "Ready Up",
        onclick: async () => {
          const res = await updatePartyReady({ partyId: party.partyId, ready: !me?.ready }).catch((err) => showTicker(err.message));
          if (res?.party) { state.currentParty = res.party; renderPartyDrawer({ force: true }); }
        }
      }),
      isHost && h("button", {
        type: "button",
        class: "pg-btn pg-btn-gold",
        disabled: !canStart,
        text: canStart ? "Start Match" : `Need ${PG_MIN_PLAYERS}+ Ready`,
        onclick: async () => {
          audio.unlock();
          try {
            const res = await startMatch({ partyId: party.partyId });
            enterMatchState(res.match);
          } catch (err) {
            showTicker(err.message);
          }
        }
      }),
      h("button", {
        type: "button",
        class: "pg-btn",
        text: "Leave",
        onclick: async () => {
          await leaveParty(party.partyId).catch(() => {});
          state.currentParty = null;
          await refreshLobby();
        }
      })
    ])
  );

  // One-Tap Peer Invites for Classmates in Same Class
  const memberIds = new Set(party.members.map((m) => m.loginId.toLowerCase()));
  const invitable = (lobby.classmates || []).filter((c) => !memberIds.has(c.loginId.toLowerCase()));
  drawer.appendChild(
    h("div", { class: "pg-section" }, [
      h("div", { class: "pg-section-label", text: `Invite Classmates (${lobby.className})` }),
      h("div", { class: "pg-list" }, invitable.slice(0, 16).map((c) =>
        h("div", { class: "pg-row" }, [
          h("span", { text: `${c.label}${c.onlineInLobby ? " [Online]" : ""}` }),
          h("button", {
            type: "button",
            class: "pg-btn pg-btn-small pg-btn-cyan",
            text: "Invite",
            onclick: async (ev) => {
              ev.currentTarget.disabled = true;
              ev.currentTarget.textContent = "Sent";
              try {
                await sendInvite(party.partyId, c.loginId);
              } catch (err) {
                showTicker(err.message);
              }
            }
          })
        ])
      ))
    ])
  );
}

function openGuideModal() {
  if (state.inMatch) return;
  audio.unlock();
  state.guideOpen = true;
  state.drawerOpen = false;
  renderPartyDrawer({ force: true });
  renderGuideModal({ force: true });
}

function closeGuideModal() {
  state.guideOpen = false;
  state.lastGuideSig = "";
  state.pendingGuideRender = false;
  const modal = $("pgGuideModal");
  if (modal) modal.hidden = true;
}

function renderGuideModal({ force = false } = {}) {
  const modal = $("pgGuideModal");
  const card = $("pgGuideCard");
  if (!modal || !card) return;
  bindFormControlGuard(card, () => {
    if (state.pendingGuideRender) {
      state.pendingGuideRender = false;
      renderGuideModal({ force: true });
    }
  });
  const shouldShow = state.guideOpen && !state.inMatch;
  modal.hidden = !shouldShow;
  if (!shouldShow) {
    state.lastGuideSig = "";
    state.pendingGuideRender = false;
    return;
  }

  const sig = `${shouldShow ? 1 : 0}|${computeLobbyDataSig()}`;
  if (!force) {
    if (sig === state.lastGuideSig) return;
    if (isFormControlBusy(card)) {
      state.pendingGuideRender = true;
      return;
    }
  }
  state.lastGuideSig = sig;
  state.pendingGuideRender = false;

  const lobby = state.lobby;
  const party = state.currentParty;
  const selfName = lobby?.self?.displayName || "Explorer";
  const clsName = lobby?.className || state.selectedClass || "Your Class";
  const isHost = party && lobby?.self && party.hostLoginId.toLowerCase() === lobby.self.loginId.toLowerCase();

  card.innerHTML = "";
  const iconCvs = h("canvas", { width: "64", height: "64" });
  drawGuideCompassIcon(iconCvs);

  card.appendChild(
    h("div", { class: "pg-podium-head", style: { justifyContent: "space-between" } }, [
      h("div", { style: { display: "flex", alignItems: "center", gap: "12px" } }, [
        iconCvs,
        h("div", {}, [
          h("div", { style: { fontSize: "17px", fontWeight: "900", color: "#e0f2fe" }, text: "Party Guide \u00b7 Helper" }),
          h("div", { style: { fontSize: "12px", fontWeight: "700", color: "#7dd3fc" }, text: `Courtyard Hosting Assistant (${clsName})` })
        ])
      ]),
      h("button", {
        type: "button",
        class: "pg-btn pg-btn-small",
        text: "Close",
        onclick: closeGuideModal
      })
    ])
  );

  if (!lobby) {
    card.appendChild(
      h("div", { class: "pg-guide-speech", text: "Connecting to your class courtyard roster... Try again in a moment!" })
    );
    card.appendChild(
      h("button", {
        type: "button",
        class: "pg-btn pg-btn-cyan",
        text: "Retry Connection",
        onclick: () => { void refreshLobby(); }
      })
    );
    return;
  }

  if (!party) {
    card.appendChild(
      h("div", {
        class: "pg-guide-speech",
        text: `Welcome, ${selfName}! I can help you host a party game for Class ${clsName}. Pick a game mode below and I will open your room so classmates can join!`
      })
    );

    card.appendChild(
      h("div", { class: "pg-guide-steps" }, [
        h("div", { class: "pg-guide-step" }, [
          h("span", { class: "pg-guide-num", text: "1" }),
          h("div", {}, [
            h("strong", { style: { color: "#f8fafc" }, text: "Pick a Game Mode & Arena: " }),
            "Choose Classic Tag, Hide-and-Seek, Zombie Run, Lantern Freeze Tag, Crown Keep-Away, or Random."
          ])
        ]),
        h("div", { class: "pg-guide-step" }, [
          h("span", { class: "pg-guide-num", text: "2" }),
          h("div", {}, [
            h("strong", { style: { color: "#f8fafc" }, text: "Invite Classmates or Share Code: " }),
            "Tap Invite next to classmates in your class, or tell friends your 4-letter Party Code."
          ])
        ]),
        h("div", { class: "pg-guide-step" }, [
          h("span", { class: "pg-guide-num", text: "3" }),
          h("div", {}, [
            h("strong", { style: { color: "#f8fafc" }, text: "Start with 2 to 8 Ready Players: " }),
            "Once at least 2 players are Ready, press Start Match (earn Coins + 30% Greenhouse Seed drop, up to 3/day)."
          ])
        ])
      ])
    );

    const rulePreview = h("div", {
      class: "pg-guide-rule-preview",
      text: PLAYGROUND_MODE_BY_ID[state.draftMode]?.shortRule || "Randomly picks one of the 5 courtyard party modes when the match starts!"
    });

    const modeSel = h("select", {
      onchange: (e) => {
        state.draftMode = e.target.value;
        rulePreview.textContent = PLAYGROUND_MODE_BY_ID[state.draftMode]?.shortRule || "Randomly picks one of the 5 courtyard party modes when the match starts!";
      }
    }, [
      h("option", { value: "random", text: "Random Mode", selected: state.draftMode === "random" }),
      ...PLAYGROUND_MODES.map((m) => h("option", { value: m.id, text: m.name, selected: state.draftMode === m.id }))
    ]);

    const arenaSel = h("select", {
      class: "pg-select-full",
      onchange: (e) => { state.draftArena = e.target.value; }
    }, [
      h("option", { value: "random", text: "Random Arena", selected: state.draftArena === "random" }),
      ...PLAYGROUND_ARENAS.map((a) => h("option", { value: a.id, text: a.name, selected: state.draftArena === a.id }))
    ]);

    card.appendChild(
      h("div", { class: "pg-section", style: { marginTop: "4px" } }, [
        h("div", { class: "pg-section-label", text: `Quick-Host a Class ${clsName} Party` }),
        h("div", { class: "pg-form-grid" }, [modeSel, arenaSel]),
        rulePreview,
        h("div", { style: { display: "flex", gap: "8px", marginTop: "10px", flexWrap: "wrap" } }, [
          h("button", {
            type: "button",
            class: "pg-btn pg-btn-gold",
            style: { flex: "1 1 200px" },
            text: "Host Party & Invite Classmates",
            onclick: async (ev) => {
              ev.currentTarget.disabled = true;
              try {
                const res = await createParty({
                  className: state.selectedClass,
                  mode: state.draftMode,
                  arenaId: state.draftArena,
                  maxPlayers: state.draftMax
                });
                state.currentParty = res.party;
                closeGuideModal();
                state.drawerOpen = true;
                showTicker(`Party ${res.party.code} ready! Invite classmates or share your code.`);
                await refreshLobby();
              } catch (err) {
                ev.currentTarget.disabled = false;
                showTicker(err.message);
              }
            }
          }),
          h("button", {
            type: "button",
            class: "pg-btn pg-btn-cyan",
            text: "Join with 4-Letter Code",
            onclick: () => {
              closeGuideModal();
              state.drawerOpen = true;
              renderPartyDrawer({ force: true });
            }
          })
        ])
      ])
    );

    if ((lobby.openParties || []).length > 0) {
      card.appendChild(
        h("div", { class: "pg-section" }, [
          h("div", { class: "pg-section-label", text: `Open Parties in Class ${clsName}` }),
          h("div", { class: "pg-list" }, lobby.openParties.map((op) =>
            h("div", { class: "pg-row" }, [
              h("span", { text: `Code ${op.code} | ${PLAYGROUND_MODE_BY_ID[op.mode]?.name || "Random"} (${op.memberCount}/${op.maxPlayers})` }),
              h("button", {
                type: "button",
                class: "pg-btn pg-btn-small pg-btn-gold",
                text: "Join",
                onclick: async () => {
                  try {
                    const res = await joinParty({ partyId: op.partyId });
                    state.currentParty = res.party;
                    closeGuideModal();
                    state.drawerOpen = true;
                    await refreshLobby();
                  } catch (err) {
                    showTicker(err.message);
                  }
                }
              })
            ])
          ))
        ])
      );
    }
    return;
  }

  // Student is already inside a party (Host or Guest)
  const me = party.members.find((m) => m.loginId.toLowerCase() === lobby.self.loginId.toLowerCase());
  const readyCount = party.members.filter((m) => m.ready).length;
  const canStart = isHost && party.members.length >= PG_MIN_PLAYERS && readyCount >= PG_MIN_PLAYERS;

  const speechText = isHost
    ? canStart
      ? `Great job, ${selfName}! ${readyCount} classmates are Ready in Party ${party.code}. Press Start Match Now to jump into the arena!`
      : `Your Party Code is ${party.code} (${party.members.length}/${party.maxPlayers} joined). Invite at least 1 classmate below or ask friends to enter Code ${party.code}!`
    : `You are in Party ${party.code} (${readyCount}/${party.members.length} Ready). Stay marked Ready so the host can launch the match!`;

  card.appendChild(h("div", { class: "pg-guide-speech", text: speechText }));

  card.appendChild(
    h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", marginBottom: "10px" } }, [
      h("span", { class: "pg-code-badge", text: `CODE ${party.code}` }),
      h("span", {
        style: { fontSize: "12px", fontWeight: "800", color: "#fde68a" },
        text: `${PLAYGROUND_MODE_BY_ID[party.mode]?.name || "Random Mode"} | ${PLAYGROUND_ARENA_BY_ID[party.arenaId]?.name || "Random Arena"}`
      })
    ])
  );

  const memberIds = new Set(party.members.map((m) => m.loginId.toLowerCase()));
  const invitable = (lobby.classmates || [])
    .filter((c) => !memberIds.has(c.loginId.toLowerCase()))
    .sort((a, b) => Number(b.onlineInLobby) - Number(a.onlineInLobby));

  if (invitable.length > 0) {
    card.appendChild(
      h("div", { class: "pg-section", style: { marginTop: "4px" } }, [
        h("div", { class: "pg-section-label", text: `Quick-Invite Classmates (${clsName})` }),
        h("div", { class: "pg-list" }, invitable.slice(0, 6).map((c) =>
          h("div", { class: "pg-row" }, [
            h("span", { text: `${c.label}${c.onlineInLobby ? " [In Courtyard]" : ""}` }),
            h("button", {
              type: "button",
              class: "pg-btn pg-btn-small pg-btn-cyan",
              text: "Invite",
              onclick: async (ev) => {
                ev.currentTarget.disabled = true;
                ev.currentTarget.textContent = "Sent";
                try {
                  await sendInvite(party.partyId, c.loginId);
                } catch (err) {
                  showTicker(err.message);
                }
              }
            })
          ])
        ))
      ])
    );
  }

  card.appendChild(
    h("div", { style: { display: "flex", gap: "8px", marginTop: "12px", flexWrap: "wrap" } }, [
      isHost
        ? h("button", {
            type: "button",
            class: "pg-btn pg-btn-gold",
            disabled: !canStart,
            text: canStart ? "Start Match Now" : `Waiting for ${PG_MIN_PLAYERS}+ Ready`,
            onclick: async () => {
              try {
                const res = await startMatch({ partyId: party.partyId });
                closeGuideModal();
                enterMatchState(res.match);
              } catch (err) {
                showTicker(err.message);
              }
            }
          })
        : h("button", {
            type: "button",
            class: "pg-btn pg-btn-gold",
            text: me?.ready ? "Ready (Tap to Unready)" : "Ready Up",
            onclick: async () => {
              const res = await updatePartyReady({ partyId: party.partyId, ready: !me?.ready }).catch((err) => showTicker(err.message));
              if (res?.party) {
                state.currentParty = res.party;
                renderGuideModal({ force: true });
              }
            }
          }),
      h("button", {
        type: "button",
        class: "pg-btn pg-btn-cyan",
        text: "Open Full Party Panel",
        onclick: () => {
          closeGuideModal();
          state.drawerOpen = true;
          renderPartyDrawer({ force: true });
        }
      })
    ])
  );
}

function enterMatchState(match) {
  if (!match) return;
  state.match = match;
  state.inMatch = true;
  state.drawerOpen = false;
  state.guideOpen = false;
  state.seenEvents.clear();
  state.lastCountdownSec = -1;
  state.finishedClaimedPartyId = "";
  peerInterp.clear();
  $("pgPodiumModal").hidden = true;
  if ($("pgGuideModal")) $("pgGuideModal").hidden = true;
  if ($("pgGuidePrompt")) $("pgGuidePrompt").hidden = true;

  const selfId = state.lobby?.self?.loginId?.toLowerCase();
  const me = (match.players || []).find((p) => p.loginId.toLowerCase() === selfId) || { x: 0, y: 0, z: 12, yaw: Math.PI };
  world3d.enterArena(match.arenaId, { x: me.x, y: me.y || 0, z: me.z, yaw: me.yaw || Math.PI });
  world3d.setSelfState({
    roleState: me.roleState || "runner",
    frozen: Boolean(me.frozen),
    hasCrown: Boolean(me.hasCrown)
  });

  const arenaMeta = PLAYGROUND_ARENA_BY_ID[match.arenaId];
  const modeMeta = PLAYGROUND_MODE_BY_ID[match.mode];
  $("pgSubtitle").textContent = arenaMeta ? arenaMeta.name : "Arena Match";
  $("pgModeBadge").textContent = modeMeta ? modeMeta.name : match.mode;
  $("pgMatchBar").hidden = false;
  $("pgRadarWrap").hidden = false;
  $("pgRuleBanner").hidden = false;
  $("pgRuleBanner").textContent = modeMeta ? modeMeta.shortRule : "";
  $("pgExitPreviewBtn").hidden = !match.isPreview;
  const isHostMatch = Boolean(
    match.isPreview ||
    state.lobby?.canSoloPreview ||
    (state.currentParty && state.lobby?.self && state.currentParty.hostLoginId.toLowerCase() === state.lobby.self.loginId.toLowerCase())
  );
  if ($("pgLiveStyleSelect")) $("pgLiveStyleSelect").hidden = !isHostMatch;
  applyRenderPreferences({ announce: false });
  showArenaEntryBanner(arenaMeta, modeMeta);
  audio.setBiomeAmbience(match.arenaId);
  renderPartyDrawer({ force: true });
}

function returnToLobby() {
  state.inMatch = false;
  state.match = null;
  state.currentParty = null;
  state.wasInStorm = false;
  peerInterp.clear();
  hideArenaEntryBanner();
  $("pgMatchBar").hidden = true;
  $("pgRadarWrap").hidden = true;
  $("pgRuleBanner").hidden = true;
  if ($("pgEffectPill")) $("pgEffectPill").hidden = true;
  $("pgBlindfold").hidden = true;
  $("pgPulseBtn").hidden = true;
  $("pgPodiumModal").hidden = true;
  $("pgSubtitle").textContent = "Rooftop Courtyard Lobby";
  world3d.setSelfState({ roleState: "runner", frozen: false, blindfolded: false, hasCrown: false });
  world3d.enterCourtyardLobby();
  audio.setBiomeAmbience("courtyard");
  void refreshLobby({ force: true });
}

async function handleMatchFinished(match) {
  if (state.finishedClaimedPartyId === match.partyId) return;
  state.finishedClaimedPartyId = match.partyId;
  $("pgBlindfold").hidden = true;
  audio.playVictoryFanfare();

  let reward = null;
  try {
    reward = await finishMatch(match.partyId);
    if (Number.isFinite(Number(reward.points))) {
      $("pgCoinsVal").textContent = String(reward.points);
    }
  } catch (_) {
    reward = { coinsAwarded: 0, standings: match.standings || [] };
  }

  const card = $("pgPodiumCard");
  if (!card) return;
  card.innerHTML = "";
  const crownCvs = h("canvas", { width: "64", height: "64" });
  drawCrownIcon(crownCvs);
  const modeName = PLAYGROUND_MODE_BY_ID[match.mode]?.name || "Match";

  card.appendChild(
    h("div", { class: "pg-podium-head" }, [
      crownCvs,
      h("div", {}, [
        h("div", { style: { fontSize: "18px", fontWeight: "900", color: "#fde68a" }, text: `${modeName} Complete` }),
        h("div", {
          style: { fontSize: "12px", fontWeight: "700", color: "#cbd5e1" },
          text: reward.isPreview ? "Admin Arena Preview (0 Coins)" : `Placement: #${reward.placement || 1}`
        })
      ])
    ])
  );

  const rewardBox = h("div", { class: "pg-reward-box" });
  if (!reward.isPreview) {
    const coinCvs = h("canvas", { width: "64", height: "64" });
    drawCoinIcon(coinCvs);
    const coinLabel = reward.dailyCapReached
      ? `Daily Reward Cap Reached (${reward.dailyRewardedCount}/${reward.dailyRewardCap})`
      : `+${reward.coinsAwarded || 0} Coins (${reward.dailyRewardedCount || 0}/${reward.dailyRewardCap || 3} Today)`;
    rewardBox.appendChild(h("div", { class: "pg-reward-pill" }, [coinCvs, h("span", { text: coinLabel })]));

    if (reward.seedDrop) {
      const seedCvs = h("canvas", { width: "64", height: "64" });
      drawSeedIcon(seedCvs);
      rewardBox.appendChild(
        h("div", { class: "pg-reward-pill seed" }, [seedCvs, h("span", { text: `Greenhouse Drop: ${reward.seedDrop.label}` })])
      );
    }
  }
  card.appendChild(rewardBox);

  const standings = reward.standings || match.standings || [];
  card.appendChild(
    h("div", { class: "pg-list" }, standings.map((s) =>
      h("div", { class: "pg-row" }, [
        h("span", { text: `#${s.placement} ${s.label}` }),
        h("span", { text: `${s.score} pts` })
      ])
    ))
  );

  card.appendChild(
    h("div", { style: { marginTop: "14px", display: "flex", justifyContent: "flex-end" } }, [
      h("button", {
        type: "button",
        class: "pg-btn pg-btn-gold",
        text: "Return to Courtyard",
        onclick: returnToLobby
      })
    ])
  );
  $("pgPodiumModal").hidden = false;
}

async function refreshLobby({ force = true } = {}) {
  if (state.inMatch) return;
  try {
    const data = await fetchLobby(state.selectedClass);
    state.lobby = data;
    state.selectedClass = data.className;
    state.currentParty = data.currentParty || null;

    if (data.self) {
      window.__arcadeUser = {
        loginId: data.self.loginId,
        displayName: data.self.displayName,
        class: data.className,
        role: data.self.role
      };
      $("pgCoinsVal").textContent = String(data.self.points || 0);
      world3d.setSelfIdentity(data.self.loginId, data.self.label);
    }
    $("pgClassBadge").textContent = data.className;

    const sel = $("pgClassSelect");
    if (sel) {
      const classes = data.availableClasses || [];
      sel.hidden = classes.length <= 1;
      const clsSig = classes.join(",");
      if (sel._clsSig !== clsSig) {
        sel._clsSig = clsSig;
        sel.innerHTML = "";
        classes.forEach((c) => sel.appendChild(h("option", { value: c, text: c, selected: c === data.className })));
      } else if (document.activeElement !== sel) {
        sel.value = data.className;
      }
    }

    if (state.currentParty && state.currentParty.status === "playing") {
      const res = await tickMatch({ partyId: state.currentParty.partyId });
      enterMatchState(res.match);
      return;
    }

    peerInterp.ingest(data.peers || [], data.self?.loginId || world3d?.selfPlayer?.loginId);
    renderInviteToasts(data.invites || [], { force });
    renderPartyDrawer({ force });
    renderGuideModal({ force });
  } catch (err) {
    showTicker(err.message);
  }
}

function setupTouchControls() {
  const joy = $("pgJoystick");
  const knob = joy?.querySelector(".pg-knob");
  let activeId = null;

  const updateJoy = (clientX, clientY) => {
    const rect = joy.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    world3d.setJoystick(dx / maxR, dy / maxR);
  };

  joy?.addEventListener("pointerdown", (e) => {
    e.stopPropagation();
    audio.unlock();
    activeId = e.pointerId;
    joy.setPointerCapture(e.pointerId);
    updateJoy(e.clientX, e.clientY);
  });
  joy?.addEventListener("pointermove", (e) => {
    if (activeId !== e.pointerId) return;
    updateJoy(e.clientX, e.clientY);
  });
  const resetJoy = (e) => {
    if (activeId !== e.pointerId) return;
    activeId = null;
    knob.style.transform = "translate(0px, 0px)";
    world3d.setJoystick(0, 0);
  };
  joy?.addEventListener("pointerup", resetJoy);
  joy?.addEventListener("pointercancel", resetJoy);

  const sprintBtn = $("pgSprintBtn");
  sprintBtn?.addEventListener("pointerdown", (e) => {
    e.stopPropagation();
    audio.unlock();
    world3d.setSprinting(true);
    sprintBtn.classList.add("active");
  });
  const stopSprint = () => {
    world3d.setSprinting(false);
    sprintBtn?.classList.remove("active");
  };
  sprintBtn?.addEventListener("pointerup", stopSprint);
  sprintBtn?.addEventListener("pointercancel", stopSprint);

  const crouchBtn = $("pgCrouchBtn");
  crouchBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    audio.unlock();
    const next = !world3d.crouching;
    world3d.setCrouching(next);
    crouchBtn.classList.toggle("active", next);
  });

  $("pgPulseBtn")?.addEventListener("click", async (e) => {
    e.stopPropagation();
    audio.unlock();
    if (!state.inMatch || !state.match) return;
    const sp = world3d.selfPlayer;
    try {
      const res = await tickMatch({
        partyId: state.match.partyId,
        hasTransform: true,
        x: sp.x,
        y: sp.y,
        z: sp.z,
        vx: sp.vx,
        vz: sp.vz,
        yaw: sp.yaw,
        speed: sp.speed,
        sprinting: sp.sprinting,
        crouching: sp.crouching,
        action: "pulse"
      });
      state.match = res.match;
    } catch (_) {}
  });
}

async function boot() {
  drawEmblemIcon($("pgEmblemIcon"));
  drawCoinIcon($("pgCoinIcon"));
  drawSprintIcon($("pgSprintIcon"));
  drawCrouchIcon($("pgCrouchIcon"));
  drawPulseIcon($("pgPulseIcon"), 0);
  drawActionIcon($("pgActionIcon"));
  drawGuideCompassIcon($("pgGuidePromptIcon"));
  updateMuteButton();

  try {
    world3d = new PlaygroundWorld3D({
      canvas: $("pgCanvas"),
      audio,
      onFootstep: (surf, sprinting) => audio.playFootstep(surf, sprinting),
      onGuideInteract: () => openGuideModal()
    });
  } catch (err) {
    $("pgLoading").hidden = true;
    $("pgFallback").hidden = false;
    $("pgFallback").textContent = "WebGL 3D view is unavailable on this device.";
    return;
  }

  const liveStyleSel = $("pgLiveStyleSelect");
  if (liveStyleSel) {
    PLAYGROUND_RENDER_STYLES.forEach((s) => {
      liveStyleSel.appendChild(h("option", { value: s.id, text: s.name, selected: state.renderStyle === s.id }));
    });
    liveStyleSel.addEventListener("change", (e) => {
      state.renderStyle = e.target.value;
      applyRenderPreferences({ announce: true });
    });
  }
  const liveQualSel = $("pgLiveQualitySelect");
  if (liveQualSel) {
    PLAYGROUND_QUALITY_PRESETS.forEach((q) => {
      liveQualSel.appendChild(h("option", { value: q.id, text: q.name, selected: state.qualityPreset === q.id }));
    });
    liveQualSel.addEventListener("change", (e) => {
      state.qualityPreset = e.target.value;
      applyRenderPreferences({ announce: false });
      showTicker(PLAYGROUND_QUALITY_PRESETS.find((q) => q.id === state.qualityPreset)?.name || "Quality Updated");
    });
  }
  applyRenderPreferences({ announce: false });

  $("pgArenaBanner")?.addEventListener("click", () => {
    world3d.skipIntroFlyover();
    hideArenaEntryBanner();
  });
  $("pgActionBtn")?.addEventListener("click", (e) => {
    e.stopPropagation();
    audio.unlock();
    world3d.triggerContextAction();
  });
  $("pgInteractPrompt")?.addEventListener("click", (e) => {
    e.stopPropagation();
    audio.unlock();
    world3d.triggerContextAction();
  });

  $("pgMuteBtn")?.addEventListener("click", () => {
    audio.unlock();
    audio.toggleMute();
    updateMuteButton();
  });

  $("pgPartyToggleBtn")?.addEventListener("click", () => {
    audio.unlock();
    state.drawerOpen = !state.drawerOpen;
    if (state.drawerOpen) closeGuideModal();
    renderPartyDrawer({ force: true });
  });

  $("pgGuidePrompt")?.addEventListener("click", () => {
    openGuideModal();
  });

  $("pgGuideModal")?.addEventListener("click", (e) => {
    if (e.target === $("pgGuideModal")) closeGuideModal();
  });

  $("pgClassSelect")?.addEventListener("change", (e) => {
    state.selectedClass = e.target.value;
    void refreshLobby();
  });

  $("pgExitPreviewBtn")?.addEventListener("click", async () => {
    if (state.match?.partyId) {
      await finishMatch(state.match.partyId).catch(() => {});
    }
    returnToLobby();
  });

  setupTouchControls();
  audio.setBiomeAmbience("courtyard");
  await refreshLobby();
  $("pgLoading").hidden = true;

  // Frame-synced remote peer interpolation & HUD updates
  let lastHudMs = performance.now();
  const hudLoop = (now) => {
    requestAnimationFrame(hudLoop);
    if (document.hidden) return;
    const dt = Math.min(0.1, (now - lastHudMs) / 1000);
    lastHudMs = now;
    const peersMap = peerInterp.step(dt, now);
    const hideSeekActive = state.inMatch && state.match?.mode === "hide_seek" && state.match?.phase === "seek";
    world3d.syncRemotePeers(peersMap, {
      hideSeekActive,
      selfRoleState: world3d.selfPlayer.roleState
    });
    if (world3d.selfPlayer.sprinting && !state.wasSprinting) {
      audio.playSprintWhoosh();
    }
    state.wasSprinting = world3d.selfPlayer.sprinting;

    const eff = world3d.getActiveEffectState();
    const effEl = $("pgEffectPill");
    if (effEl) {
      if (eff && eff.label) {
        effEl.hidden = false;
        if (effEl.textContent !== eff.label) effEl.textContent = eff.label;
        const nextCls = eff.kind ? `pg-effect-pill ${eff.kind}` : "pg-effect-pill";
        if (effEl.className !== nextCls) effEl.className = nextCls;
      } else if (!effEl.hidden) {
        effEl.hidden = true;
      }
    }
    const inStorm = Boolean(eff && eff.kind === "storm");
    if (inStorm && !state.wasInStorm) {
      audio.playSandstormGust();
    }
    state.wasInStorm = inStorm;

    const fxSfx = world3d.consumeEffectSfx();
    if (fxSfx === "burn") audio.playBurnSizzle();
    else if (fxSfx === "bounce") audio.playToadstoolBounce();
    else if (fxSfx === "hop") audio.playSpringHop();
    else if (fxSfx === "boost") audio.playSpeedBoost();
    else if (fxSfx === "slow") audio.playSlowSquish();
    else if (fxSfx === "rustle") audio.playLeafRustle();
    else if (fxSfx === "door") audio.playDoorSwing();
    else if (fxSfx === "ladder") audio.playLadderClack();
    else if (fxSfx === "secret") audio.playSecretWall();
    else if (fxSfx === "lever") audio.playLeverClunk();
    else if (fxSfx === "zipline") audio.playZiplineWhoosh();
    else if (fxSfx === "vault") audio.playFenceVault();

    const actMsg = world3d.consumeActionMessage();
    if (actMsg) showTicker(actMsg);

    const nearPrompt = world3d.getNearestInteractPrompt();
    const actBtn = $("pgActionBtn");
    const promptPill = $("pgInteractPrompt");
    if (actBtn) {
      actBtn.hidden = !nearPrompt;
      if (nearPrompt) {
        const shortLbl = nearPrompt.kind === "door"
          ? "Door"
          : nearPrompt.kind === "ladder" || nearPrompt.kind === "rope" || nearPrompt.kind === "trapdoor"
            ? "Climb"
            : nearPrompt.kind === "zipline"
              ? "Zip"
              : nearPrompt.kind === "vault"
                ? "Vault"
                : "Use";
        const span = $("pgActionLabel");
        if (span && span.textContent !== shortLbl) span.textContent = shortLbl;
      }
    }
    if (promptPill) {
      if (nearPrompt && nearPrompt.label) {
        promptPill.hidden = false;
        if (promptPill.textContent !== nearPrompt.label) promptPill.textContent = nearPrompt.label;
      } else if (!promptPill.hidden) {
        promptPill.hidden = true;
      }
    }

    if (state.inMatch && state.match) {
      const floorLbl = world3d.getCurrentFloorLabel();
      const flEl = $("pgFloorBadge");
      if (flEl && flEl.textContent !== floorLbl) flEl.textContent = floorLbl;
      const peerArr = Array.from(peersMap.values());
      paintRadar($("pgRadarCanvas"), world3d.selfPlayer, peerArr, state.match, world3d.getMinimapData(), floorLbl);

      // Final-20s directional compass indicator toward "It" / Crown / nearby Seekers
      const remMs = Number(state.match.remainingMs) || 99999;
      if (remMs <= 20000 && remMs > 0) {
        let compTarget = null;
        let compHex = 0xfacc15;
        const selfRole = world3d.selfPlayer.roleState;
        if (state.match.mode === "crown_keep" && state.match.crown) {
          if (!state.match.crown.carrierId) {
            compTarget = state.match.crown;
          } else if (state.match.crown.carrierId.toLowerCase() !== (world3d.selfPlayer.loginId || "").toLowerCase()) {
            compTarget = peerArr.find((p) => p.hasCrown) || state.match.crown;
          }
          compHex = 0xfacc15;
        } else {
          const chaserRoles = new Set(["it", "seeker", "shadow", "tagger"]);
          const amChaser = chaserRoles.has(selfRole);
          let bestD = Infinity;
          for (const p of peerArr) {
            const pIsChaser = chaserRoles.has(p.roleState);
            if (amChaser === pIsChaser) continue;
            if (state.match.mode === "hide_seek" && amChaser && !p.revealed) continue;
            const d = Math.hypot(p.x - world3d.selfPlayer.x, p.z - world3d.selfPlayer.z);
            if (d < bestD) {
              bestD = d;
              compTarget = p;
            }
          }
          compHex = amChaser ? 0x38bdf8 : 0xf97316;
        }
        world3d.setCompassTarget(compTarget, compHex);
      } else {
        world3d.setCompassTarget(null);
      }
    } else {
      world3d.setCompassTarget(null);
    }
    const promptEl = $("pgGuidePrompt");
    if (promptEl) {
      promptEl.hidden = state.inMatch || state.guideOpen || state.drawerOpen || !world3d.isNearGuide(3.8);
    }
  };
  requestAnimationFrame(hudLoop);

  // Network sync loop: 10Hz in active match, ~0.8Hz presence + 0.4Hz lobby refresh in courtyard
  let lobbyTickCount = 0;
  setInterval(async () => {
    if (document.hidden) return;
    if (state.inMatch && state.match) {
      const sp = world3d.selfPlayer;
      // Check optimistic local tag/thaw proximity hints to assist server tick
      let action = "";
      let targetId = "";
      for (const peer of peerInterp.peers.values()) {
        const d = Math.hypot(peer.x - sp.x, peer.z - sp.z);
        if (d <= PG_TAG_RADIUS + 0.35) {
          action = "tag";
          targetId = peer.loginId;
          break;
        }
      }
      try {
        const res = await tickMatch({
          partyId: state.match.partyId,
          hasTransform: true,
          x: sp.x,
          y: sp.y,
          z: sp.z,
          vx: sp.vx,
          vz: sp.vz,
          yaw: sp.yaw,
          speed: sp.speed,
          sprinting: sp.sprinting,
          crouching: sp.crouching,
          action,
          targetId
        });
        const m = res.match;
        state.match = m;
        peerInterp.ingest(m.players || [], state.lobby?.self?.loginId);
        world3d.syncWorldCrown(m.crown);

        const selfId = state.lobby?.self?.loginId?.toLowerCase();
        const me = (m.players || []).find((p) => p.loginId.toLowerCase() === selfId);
        if (me) {
          const prevFrozen = sp.frozen;
          const prevCrown = sp.hasCrown;
          const blindfolded = m.mode === "hide_seek" && m.phase === "hide" && me.roleState === "seeker";
          world3d.setSelfState({
            roleState: me.roleState,
            frozen: me.frozen,
            thawProgress: me.thawProgress,
            hasCrown: me.hasCrown,
            blindfolded
          });
          if (me.frozen && !prevFrozen) audio.playCrystalFreeze();
          if (!me.frozen && prevFrozen) audio.playCrystalThaw();
          if (me.hasCrown && !prevCrown) audio.playCrownPickup();
          if (!me.hasCrown && prevCrown) audio.playCrownDrop();

          $("pgRoleBadge").textContent = me.frozen
            ? "FROZEN"
            : me.hasCrown
              ? "CROWN CARRIER"
              : me.roleState.toUpperCase();
          $("pgScoreStrip").textContent = `Score: ${me.score}`;
          $("pgBlindfold").hidden = !blindfolded;
          if (blindfolded) {
            $("pgBlindfoldSec").textContent = String(Math.max(1, Math.ceil((m.hideRemainingMs || PG_HIDE_PHASE_MS) / 1000)));
          }
          const showPulse = m.mode === "hide_seek" && m.phase === "seek" && me.roleState === "seeker";
          $("pgPulseBtn").hidden = !showPulse;
          if (showPulse) {
            const ratio = Math.min(1, (me.pulseCooldownMs || 0) / PG_PULSE_COOLDOWN_MS);
            drawPulseIcon($("pgPulseIcon"), ratio);
            $("pgPulseLabel").textContent = ratio > 0.02 ? `${Math.ceil(me.pulseCooldownMs / 1000)}s` : "Pulse";
          }
        }

        $("pgTimerText").textContent = formatTimer(m.remainingMs);
        $("pgTimerFill").style.width = `${Math.max(0, Math.min(100, (m.remainingMs / Math.max(1, m.durationMs)) * 100))}%`;

        // Process newly arrived pulses & events for FX + SFX
        for (const ev of m.events || []) {
          if (state.seenEvents.has(ev.id)) continue;
          state.seenEvents.add(ev.id);
          showTicker(ev.text);
          if (ev.type === "tag" || ev.type === "found" || ev.type === "infect") audio.playTagImpact();
          else if (ev.type === "pulse") {
            audio.playLanternPulse();
            const lastP = (m.pulses || [])[m.pulses.length - 1];
            if (lastP) world3d.spawnPulseRing(lastP.x, 0, lastP.z);
          } else if (ev.type === "thaw") audio.playCrystalThaw();
          else if (ev.type === "crown_drop") audio.playCrownDrop();
        }

        const remSec = Math.ceil(m.remainingMs / 1000);
        if (remSec <= 5 && remSec > 0 && remSec !== state.lastCountdownSec) {
          state.lastCountdownSec = remSec;
          audio.playCountdownTick(remSec === 1);
        }
        if (m.mode === "zombie_run" && remSec <= 15 && remSec > 0) {
          const nowMs = performance.now();
          if (nowMs - state.lastHeartbeatMs > (remSec <= 5 ? 600 : 950)) {
            state.lastHeartbeatMs = nowMs;
            audio.playHeartbeat(remSec <= 5 ? 1.3 : 0.9);
          }
        }

        if (m.status === "finished") {
          void handleMatchFinished(m);
        }
      } catch (_) {}
      return;
    }

    // Lobby Presence & Refresh
    lobbyTickCount += 1;
    if (lobbyTickCount % 12 === 0) {
      const sp = world3d.selfPlayer;
      try {
        const ping = await pingLobby({
          className: state.selectedClass,
          x: sp.x,
          y: sp.y,
          z: sp.z,
          yaw: sp.yaw,
          speed: sp.speed,
          crouching: sp.crouching
        });
        if (!world3d.selfPlayer.loginId && ping.self?.loginId) {
          world3d.setSelfIdentity(ping.self.loginId, ping.self.label);
        }
        const knownSelfId = state.lobby?.self?.loginId || ping.self?.loginId || world3d.selfPlayer.loginId;
        peerInterp.ingest(ping.peers || [], knownSelfId);
      } catch (_) {}
    }
    if (lobbyTickCount % 25 === 0) {
      void refreshLobby({ force: false });
    }
  }, 100);
}

boot();
