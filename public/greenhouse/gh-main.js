// Skyline Greenhouse - Client bootstrap, API wiring and all-canvas/CSS HUD.
// Strictly ZERO emojis and ZERO SVG: every icon is drawn on <canvas> or with pure CSS.

import {
  GREENHOUSE_POLLINATE_COST,
  GREENHOUSE_RARITIES,
  GREENHOUSE_SPECIES,
  GREENHOUSE_WINGS,
  GROWTH_STAGES,
  SEED_PACKETS,
  SPECIES_BY_ID,
  WING_BY_ID,
  formatOwnerLabel
} from "./gh-species.js";
import { createGreenhouseAudio } from "./gh-audio.js?v=5";
import { drawSeedPacketIcon, drawSpeciesThumbnail } from "./gh-flora3d.js?v=5";

const MID = "\u00b7";
const DEG = "\u00b0";

const TOOLS = [
  { id: "water", name: "Copper Watering Can", short: "Water", key: "1" },
  { id: "mist", name: "Ultrasonic Misting Sprayer", short: "Mist", key: "2" },
  { id: "lamp", name: "Sun & Moon Grow-Lamp", short: "Lamp", key: "3" },
  { id: "care", name: "Botanical Shears & Care Tonic", short: "Care", key: "4" }
];
const TOOL_BY_ID = Object.fromEntries(TOOLS.map((t) => [t.id, t]));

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

function canvasEl(w, h2, cls = "") {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h2;
  if (cls) c.className = cls;
  return c;
}

/* ========================================================================= */
/* Canvas icon painters                                                      */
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

function sunShape(x, cx, cy, r, rays = true) {
  if (rays) {
    x.strokeStyle = "#fbbf24";
    x.lineWidth = 3;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      x.beginPath();
      x.moveTo(cx + Math.cos(a) * (r + 3), cy + Math.sin(a) * (r + 3));
      x.lineTo(cx + Math.cos(a) * (r + 8), cy + Math.sin(a) * (r + 8));
      x.stroke();
    }
  }
  const g = x.createRadialGradient(cx - r * 0.3, cy - r * 0.3, 1, cx, cy, r);
  g.addColorStop(0, "#fff7c2");
  g.addColorStop(1, "#f59e0b");
  x.fillStyle = g;
  x.beginPath();
  x.arc(cx, cy, r, 0, Math.PI * 2);
  x.fill();
}

function moonShape(x, cx, cy, r, color = "#c7d2fe") {
  x.fillStyle = color;
  x.beginPath();
  x.arc(cx, cy, r, 0, Math.PI * 2);
  x.fill();
  x.globalCompositeOperation = "destination-out";
  x.beginPath();
  x.arc(cx + r * 0.5, cy - r * 0.35, r * 0.85, 0, Math.PI * 2);
  x.fill();
  x.globalCompositeOperation = "source-over";
}

function cloudShape(x, cx, cy, s, fill) {
  x.fillStyle = fill;
  x.beginPath();
  x.arc(cx - 9 * s, cy + 2 * s, 8 * s, 0, Math.PI * 2);
  x.arc(cx, cy - 4 * s, 11 * s, 0, Math.PI * 2);
  x.arc(cx + 11 * s, cy + 2 * s, 8 * s, 0, Math.PI * 2);
  x.fill();
  x.fillRect(cx - 9 * s, cy + 2 * s, 20 * s, 8 * s);
}

export function drawWeatherEmblem(canvas, condition = "sunny", tod = "day") {
  const x = prep(canvas);
  const night = tod === "night";
  const celestial = (cx, cy, r) => (night ? moonShape(x, cx, cy, r) : sunShape(x, cx, cy, r));
  switch (condition) {
    case "sunny":
      celestial(32, 32, 13);
      break;
    case "partly_cloudy":
      celestial(24, 24, 10);
      cloudShape(x, 36, 38, 1, "#e2e8f0");
      break;
    case "cloudy":
      cloudShape(x, 26, 28, 0.8, "#94a3b8");
      cloudShape(x, 36, 38, 1, "#e2e8f0");
      break;
    case "rain":
      cloudShape(x, 32, 26, 1, "#cbd5e1");
      x.strokeStyle = "#38bdf8";
      x.lineWidth = 3;
      for (let i = 0; i < 4; i += 1) {
        x.beginPath();
        x.moveTo(20 + i * 8, 44);
        x.lineTo(16 + i * 8, 56);
        x.stroke();
      }
      break;
    case "thunderstorm":
      cloudShape(x, 32, 24, 1, "#64748b");
      x.fillStyle = "#facc15";
      x.beginPath();
      x.moveTo(34, 34);
      x.lineTo(24, 48);
      x.lineTo(31, 48);
      x.lineTo(27, 60);
      x.lineTo(40, 43);
      x.lineTo(33, 43);
      x.lineTo(38, 34);
      x.closePath();
      x.fill();
      break;
    case "windy_dry":
      celestial(44, 20, 8);
      x.strokeStyle = "#e2e8f0";
      x.lineWidth = 3.5;
      for (let i = 0; i < 3; i += 1) {
        const y = 32 + i * 9;
        x.beginPath();
        x.moveTo(8, y);
        x.lineTo(40 - i * 6, y);
        x.arc(40 - i * 6, y - 4, 4, Math.PI / 2, -Math.PI / 1.2, true);
        x.stroke();
      }
      break;
    default:
      celestial(32, 32, 12);
  }
  x.restore();
}

function drawPollenIcon(canvas) {
  const x = prep(canvas);
  const g = x.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, "rgba(250,204,21,0.55)");
  g.addColorStop(1, "rgba(250,204,21,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  const dots = [[32, 32, 9], [18, 24, 5], [46, 22, 5], [20, 44, 5], [44, 44, 6], [32, 14, 3.5], [32, 52, 3.5]];
  for (const [cx, cy, r] of dots) {
    const d = x.createRadialGradient(cx - r * 0.3, cy - r * 0.3, 0.5, cx, cy, r);
    d.addColorStop(0, "#fff7c2");
    d.addColorStop(1, "#d97706");
    x.fillStyle = d;
    x.beginPath();
    x.arc(cx, cy, r, 0, Math.PI * 2);
    x.fill();
  }
  x.restore();
}

function drawCoinIcon(canvas) {
  const x = prep(canvas);
  const g = x.createLinearGradient(10, 10, 54, 54);
  g.addColorStop(0, "#fde68a");
  g.addColorStop(0.5, "#f59e0b");
  g.addColorStop(1, "#b45309");
  x.fillStyle = g;
  x.beginPath();
  x.arc(32, 32, 24, 0, Math.PI * 2);
  x.fill();
  x.strokeStyle = "#7c2d12";
  x.lineWidth = 2.5;
  x.stroke();
  x.strokeStyle = "rgba(255,247,194,0.85)";
  x.lineWidth = 2;
  x.beginPath();
  x.arc(32, 32, 17, 0, Math.PI * 2);
  x.stroke();
  // Leaf emboss
  x.fillStyle = "#fff7c2";
  x.beginPath();
  x.moveTo(32, 44);
  x.quadraticCurveTo(20, 32, 32, 18);
  x.quadraticCurveTo(44, 32, 32, 44);
  x.fill();
  x.strokeStyle = "#b45309";
  x.lineWidth = 1.5;
  x.beginPath();
  x.moveTo(32, 44);
  x.lineTo(32, 22);
  x.stroke();
  x.restore();
}

function drawSpeakerIcon(canvas, muted) {
  const x = prep(canvas);
  x.fillStyle = "#f8e7b8";
  x.beginPath();
  x.moveTo(10, 26);
  x.lineTo(20, 26);
  x.lineTo(32, 14);
  x.lineTo(32, 50);
  x.lineTo(20, 38);
  x.lineTo(10, 38);
  x.closePath();
  x.fill();
  x.strokeStyle = muted ? "#f87171" : "#f8e7b8";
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

function drawToolIcon(canvas, tool) {
  const x = prep(canvas);
  if (tool === "water") {
    const g = x.createLinearGradient(14, 0, 42, 0);
    g.addColorStop(0, "#9a4f22");
    g.addColorStop(0.5, "#e08a4f");
    g.addColorStop(1, "#8a431a");
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(14, 26);
    x.lineTo(40, 26);
    x.lineTo(38, 52);
    x.lineTo(16, 52);
    x.closePath();
    x.fill();
    x.strokeStyle = "#c8743c";
    x.lineWidth = 4;
    x.beginPath();
    x.moveTo(38, 38);
    x.lineTo(52, 22);
    x.stroke();
    x.beginPath();
    x.arc(27, 24, 9, Math.PI, 0);
    x.stroke();
    x.fillStyle = "#c8743c";
    x.beginPath();
    x.arc(53, 21, 4, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = "#38bdf8";
    for (const [dx, dy] of [[56, 30], [60, 36], [54, 40]]) {
      x.beginPath();
      x.arc(dx, dy, 2, 0, Math.PI * 2);
      x.fill();
    }
  } else if (tool === "mist") {
    x.fillStyle = "rgba(125,211,199,0.9)";
    x.fillRect(16, 28, 18, 26);
    x.fillStyle = "#c9a24a";
    x.fillRect(14, 18, 22, 10);
    x.fillRect(34, 20, 8, 4);
    x.fillStyle = "#22d3ee";
    x.beginPath();
    x.arc(25, 23, 2, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = "rgba(224,242,254,0.95)";
    for (let i = 0; i < 9; i += 1) {
      const a = -0.6 + (i % 3) * 0.4;
      const d = 8 + Math.floor(i / 3) * 6;
      x.beginPath();
      x.arc(44 + Math.cos(a) * d, 22 + Math.sin(a) * d, 2.2, 0, Math.PI * 2);
      x.fill();
    }
  } else if (tool === "lamp") {
    x.save();
    x.beginPath();
    x.moveTo(0, 0);
    x.lineTo(64, 0);
    x.lineTo(0, 64);
    x.closePath();
    x.clip();
    sunShape(x, 32, 32, 13);
    x.restore();
    x.save();
    x.beginPath();
    x.moveTo(64, 0);
    x.lineTo(64, 64);
    x.lineTo(0, 64);
    x.closePath();
    x.clip();
    x.fillStyle = "#1e1b4b";
    x.beginPath();
    x.arc(32, 32, 20, 0, Math.PI * 2);
    x.fill();
    moonShape(x, 32, 32, 13, "#a5b4fc");
    x.restore();
    x.strokeStyle = "#c9a24a";
    x.lineWidth = 2;
    x.beginPath();
    x.moveTo(58, 6);
    x.lineTo(6, 58);
    x.stroke();
  } else if (tool === "care") {
    x.strokeStyle = "#e2e8f0";
    x.lineWidth = 4;
    x.beginPath();
    x.moveTo(14, 12);
    x.lineTo(34, 40);
    x.moveTo(34, 12);
    x.lineTo(14, 40);
    x.stroke();
    x.strokeStyle = "#dc2626";
    x.lineWidth = 3.5;
    x.beginPath();
    x.arc(12, 46, 6, 0, Math.PI * 2);
    x.stroke();
    x.beginPath();
    x.arc(36, 46, 6, 0, Math.PI * 2);
    x.stroke();
    x.fillStyle = "rgba(74,222,128,0.92)";
    x.fillRect(44, 30, 14, 22);
    x.fillRect(48, 22, 6, 8);
    x.fillStyle = "#a16207";
    x.fillRect(47, 18, 8, 5);
  } else if (tool === "harvest") {
    x.fillStyle = "#a16207";
    x.beginPath();
    x.moveTo(10, 34);
    x.lineTo(54, 34);
    x.lineTo(48, 56);
    x.lineTo(16, 56);
    x.closePath();
    x.fill();
    x.strokeStyle = "#78350f";
    x.lineWidth = 2;
    for (let i = 0; i < 4; i += 1) {
      x.beginPath();
      x.moveTo(16 + i * 10, 34);
      x.lineTo(20 + i * 8, 56);
      x.stroke();
    }
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      x.fillStyle = "#f472b6";
      x.beginPath();
      x.ellipse(32 + Math.cos(a) * 7, 20 + Math.sin(a) * 7, 6, 4, a, 0, Math.PI * 2);
      x.fill();
    }
    x.fillStyle = "#facc15";
    x.beginPath();
    x.arc(32, 20, 4, 0, Math.PI * 2);
    x.fill();
  } else if (tool === "plant") {
    x.fillStyle = "#6b4426";
    x.beginPath();
    x.ellipse(32, 50, 20, 7, 0, 0, Math.PI * 2);
    x.fill();
    x.strokeStyle = "#4ade80";
    x.lineWidth = 3.5;
    x.beginPath();
    x.moveTo(32, 48);
    x.lineTo(32, 26);
    x.stroke();
    x.fillStyle = "#4ade80";
    x.beginPath();
    x.ellipse(24, 26, 9, 5, -0.5, 0, Math.PI * 2);
    x.ellipse(40, 24, 9, 5, 0.5, 0, Math.PI * 2);
    x.fill();
  }
  x.restore();
}

function drawGauge(canvas, label, value, color) {
  const x = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;
  x.clearRect(0, 0, W, H);
  const v = Math.max(0, Math.min(100, Number(value) || 0));
  x.font = `800 ${Math.round(H * 0.34)}px system-ui, sans-serif`;
  x.fillStyle = "#f8e7b8";
  x.textBaseline = "middle";
  x.textAlign = "left";
  x.fillText(label, 0, H * 0.25);
  x.textAlign = "right";
  x.fillText(`${Math.round(v)}%`, W, H * 0.25);
  const y = H * 0.52;
  const bh = H * 0.38;
  x.fillStyle = "rgba(10,8,4,0.65)";
  x.beginPath();
  x.roundRect ? x.roundRect(0, y, W, bh, bh / 2) : x.rect(0, y, W, bh);
  x.fill();
  const g = x.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, color[0]);
  g.addColorStop(1, color[1]);
  x.fillStyle = g;
  x.beginPath();
  const fw = Math.max(bh, (W - 4) * (v / 100));
  if (v > 0) {
    x.roundRect ? x.roundRect(2, y + 2, fw, bh - 4, (bh - 4) / 2) : x.rect(2, y + 2, fw, bh - 4);
    x.fill();
  }
  x.strokeStyle = "#c9a24a";
  x.lineWidth = 2;
  x.beginPath();
  x.roundRect ? x.roundRect(1, y, W - 2, bh, bh / 2) : x.rect(1, y, W - 2, bh);
  x.stroke();
}

/* ========================================================================= */
/* App state                                                                 */
/* ========================================================================= */

const app = {
  me: null,
  state: null,
  className: "",
  adminClass: "",
  selectedTool: "water",
  selectedSeedId: null,
  selectedPlot: -1,
  pollinatePick: [],
  serverOffset: 0,
  busy: false,
  world: null,
  events: null,
  audio: null,
  herbKey: "",
  herbWing: 1,
  roamTimer: null,
  refreshTimer: null,
  bannerTimer: null,
  locked: false
};

const nowMs = () => Date.now() + app.serverOffset;

/* ========================================================================= */
/* Toasts                                                                    */
/* ========================================================================= */

function toast(text, kind = "info", ms = 3200) {
  if (!text) return;
  const wrap = $("ghToasts");
  if (!wrap) return;
  const el = h("div", { class: `gh-toast gh-toast-${kind}`, text: String(text) });
  wrap.appendChild(el);
  while (wrap.children.length > 4) wrap.removeChild(wrap.firstChild);
  requestAnimationFrame(() => el.classList.add("show"));
  setTimeout(() => {
    el.classList.remove("show");
    setTimeout(() => el.remove(), 400);
  }, ms);
}

function rewardToasts(data) {
  if (!data) return;
  if (data.message) toast(data.message, "info");
  if (Number(data.coinsAwarded) > 0) toast(`+${data.coinsAwarded} Coins`, "coin");
  if (Number(data.pollenAwarded) > 0) toast(`+${data.pollenAwarded} Pollen Dust`, "pollen");
  if (Number(data.bondsAwarded) > 0) toast(`+${data.bondsAwarded} DEFEND! Bonds`, "coin");
}

/* ========================================================================= */
/* API                                                                       */
/* ========================================================================= */

async function api(path, { method = "GET", body = null, quiet = false } = {}) {
  let res;
  try {
    res = await fetch(path, {
      method,
      credentials: "same-origin",
      cache: "no-store",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined
    });
  } catch (_) {
    if (!quiet) toast("Network hiccup - please try again", "error");
    return null;
  }
  let data = null;
  try {
    data = await res.json();
  } catch (_) {}
  if (res.status === 401 || (data && data.force_logout)) {
    location.replace("/?reason=timeout");
    return null;
  }
  if (res.status === 429 || (data && data.rate_limited)) {
    if (!quiet) {
      toast("Too fast - please wait", "warn");
      app.audio && app.audio.error();
    }
    return null;
  }
  if (res.status === 403 && data && data.featureLocked) {
    showLocked((data && data.error) || "Skyline Greenhouse is locked right now.");
    return null;
  }
  if (!res.ok || !data || data.ok === false) {
    if (!quiet) {
      toast((data && data.error) || `Request failed (${res.status})`, "error");
      app.audio && app.audio.error();
    }
    return null;
  }
  return data;
}

function stateUrl() {
  const cls = app.adminClass;
  return `/api/greenhouse/state${cls ? `?class=${encodeURIComponent(cls)}` : ""}`;
}

function showLocked(msg) {
  app.locked = true;
  const ov = $("ghFallback");
  if (!ov) return;
  ov.innerHTML = "";
  ov.appendChild(h("div", { class: "gh-fallback-card" }, [h("h2", { text: "Skyline Greenhouse" }), h("p", { text: msg }), h("a", { class: "gh-btn gh-btn-gold", href: "/", text: "Back to Hub" })]));
  ov.hidden = false;
  $("ghLoading") && ($("ghLoading").hidden = true);
  if (app.world) app.world.pause();
}

/* ========================================================================= */
/* Rendering                                                                 */
/* ========================================================================= */

function priv() {
  return (app.state && app.state.private) || {};
}

function plotData(i) {
  const plots = (app.state && app.state.plots) || [];
  return plots.find((p) => Number(p.plotIndex) === Number(i)) || null;
}

function rarityBadge(rarity) {
  const r = GREENHOUSE_RARITIES[rarity];
  if (!r) return null;
  return h("span", { class: "gh-rarity", style: { background: r.hex }, text: r.label });
}

function renderState(s) {
  if (!s || typeof s !== "object") return;
  app.state = s;
  if (Number.isFinite(Number(s.serverNowMs))) app.serverOffset = Number(s.serverNowMs) - Date.now();
  app.className = s.className || app.className;
  const p = s.private || {};
  $("ghClassName").textContent = app.className ? `${MID} ${app.className}` : "";
  $("ghPollenVal").textContent = String(Number(p.pollenDust) || 0);
  $("ghCoinsVal").textContent = String(Number(s.me && s.me.points) || 0);
  $("ghSeedCount").textContent = String((p.seeds || []).length);
  renderWeather(s.weather);
  renderAdmin(s);
  const w = app.world;
  if (w) {
    w.syncPlots(s.plots || []);
    w.setTreeLevel((s.tree && s.tree.level) || 0);
    w.setLeaderboard(s.leaderboard || []);
    w.setVisitors(s.visitors || [], s.me && s.me.login_id);
    if (s.weather) w.applyWeather(s.weather);
    if (s.me) {
      w.setPlayerAppearance({
        loginId: s.me.login_id,
        displayName: s.me.display_name || s.me.name || s.me.login_id,
        classNumber: s.me.class_number,
        label: s.me.ownerLabel || formatOwnerLabel(s.me.display_name || s.me.name || s.me.login_id, s.me.class_number)
      });
    }
  }
  if (app.audio && s.weather) app.audio.setWeather(s.weather.condition);
  const ev = s.event && Number(s.event.expiresMs) > nowMs() ? s.event : null;
  if (app.events) app.events.setEvent(ev);
  renderBanner();
  if (!$("ghInspector").hidden && app.selectedPlot >= 0) renderInspector();
  if (!$("ghSatchel").hidden) renderSatchel();
  if (!$("ghPollinate").hidden) renderPollinate();
  if (!$("ghHerbarium").hidden) renderHerbarium();
}

function renderWeather(wx) {
  const w = wx || {};
  const temp = w.tempC != null && Number.isFinite(Number(w.tempC)) ? Math.round(Number(w.tempC)) : "--";
  const hum = w.humidityPct != null && Number.isFinite(Number(w.humidityPct)) ? Math.round(Number(w.humidityPct)) : "--";
  const label = w.conditionLabel || "Weather";
  $("ghWeatherText").textContent = `HK ${temp}${DEG}C ${MID} ${hum}% RH ${MID} ${label}`;
  drawWeatherEmblem($("ghWeatherIcon"), w.condition || "sunny", w.timeOfDay || "day");
  const warn = $("ghWarning");
  if (w.warning) {
    warn.textContent = String(w.warning);
    warn.hidden = false;
  } else warn.hidden = true;
  $("ghWeather").title = w.fallback ? "Estimated weather (HKO feed unavailable)" : "Live Hong Kong Observatory weather";
}

function renderAdmin(s) {
  const sel = $("ghClassSelect");
  if (!s.isAdmin || !Array.isArray(s.availableClasses) || !s.availableClasses.length) {
    sel.hidden = true;
    return;
  }
  sel.hidden = false;
  const key = s.availableClasses.join(",");
  if (sel.dataset.key !== key) {
    sel.dataset.key = key;
    sel.innerHTML = "";
    for (const c of s.availableClasses) sel.appendChild(h("option", { value: c, text: `Class ${c}` }));
  }
  sel.value = s.className || "";
}

/* ---------------- Event banner ---------------- */

function renderBanner() {
  const b = $("ghEventBanner");
  const ev = app.state && app.state.event;
  if (!ev || Number(ev.expiresMs) <= nowMs()) {
    b.hidden = true;
    if (app.bannerTimer) {
      clearInterval(app.bannerTimer);
      app.bannerTimer = null;
    }
    return;
  }
  b.hidden = false;
  b.className = `gh-banner ${ev.beneficial ? "good" : "bad"} rarity-${ev.rarity || "common"}`;
  const tick = () => {
    const cur = app.state && app.state.event;
    if (!cur || Number(cur.expiresMs) <= nowMs()) {
      renderBannerExpired();
      return;
    }
    let tail;
    if (cur.type === "crow") {
      const left = Math.max(0, 15 - (nowMs() - Number(cur.startedMs || nowMs())) / 1000);
      tail = left > 0 ? `Shoo it away! ${Math.ceil(left)}s` : "Too late - it flew off with a petal";
    } else {
      const left = Math.max(0, (Number(cur.expiresMs) - nowMs()) / 1000);
      const m = Math.floor(left / 60);
      const sec = String(Math.floor(left % 60)).padStart(2, "0");
      tail = `${m}:${sec} left`;
    }
    const where = cur.wingId ? (WING_BY_ID[cur.wingId] || {}).name : "Central Rotunda";
    $("ghBannerLabel").textContent = cur.label || "Greenhouse Event";
    $("ghBannerSub").textContent = `${where || ""} ${MID} ${tail}`;
  };
  tick();
  if (!app.bannerTimer) app.bannerTimer = setInterval(tick, 250);
}

function renderBannerExpired() {
  if (app.state) app.state.event = null;
  if (app.events) app.events.clear();
  renderBanner();
}

/* ---------------- Inspector ---------------- */

function openInspector(i) {
  app.selectedPlot = i;
  app.world && app.world.setSelectedPlot(i);
  closeDrawers(["ghPollinate", "ghHerbarium"]);
  $("ghInspector").hidden = false;
  renderInspector();
}

function closeInspector() {
  $("ghInspector").hidden = true;
  app.selectedPlot = -1;
  app.world && app.world.setSelectedPlot(-1);
}

function renderInspector() {
  const el = $("ghInspector");
  const i = app.selectedPlot;
  const p = plotData(i);
  el.innerHTML = "";
  if (!p) {
    el.appendChild(h("div", { class: "gh-panel-head" }, [h("h3", { text: "Empty Plot" }), closeBtn(closeInspector)]));
    return;
  }
  const sp = p.speciesId ? SPECIES_BY_ID[p.speciesId] : null;
  const wing = WING_BY_ID[p.wingId] || WING_BY_ID[Math.floor(i / 12) + 1];
  el.appendChild(h("div", { class: "gh-panel-head" }, [h("div", {}, [h("h3", { text: p.ownerLabel || "Empty Plot" }), h("div", { class: "gh-sub", text: wing ? wing.name : "" })]), closeBtn(closeInspector)]));
  if (sp) {
    const thumb = canvasEl(120, 120, "gh-thumb");
    drawSpeciesThumbnail(thumb, sp, Number(p.stage) || 0);
    el.appendChild(
      h("div", { class: "gh-species-row" }, [
        thumb,
        h("div", { class: "gh-species-info" }, [
          h("div", { class: "gh-species-name", text: sp.name }),
          h("div", { class: "gh-badges" }, [rarityBadge(sp.rarity), h("span", { class: "gh-stage", text: GROWTH_STAGES[Number(p.stage) || 0] || "" })]),
          h("div", { class: "gh-lamp", text: `Lamp: ${p.lampMode === "moon" ? "Moon" : "Sun"} ${MID} Prefers ${sp.idealLamp === "moon" ? "Moon" : "Sun"}` })
        ])
      ])
    );
    const gauges = h("div", { class: "gh-gauges" });
    const g1 = canvasEl(360, 56, "gh-gauge");
    const g2 = canvasEl(360, 56, "gh-gauge");
    const g3 = canvasEl(360, 56, "gh-gauge");
    drawGauge(g1, "Water", p.waterLevel, ["#0ea5e9", "#7dd3fc"]);
    drawGauge(g2, "Health", p.healthLevel, Number(p.healthLevel) < 40 ? ["#b45309", "#fbbf24"] : ["#16a34a", "#86efac"]);
    drawGauge(g3, "Growth", p.growthProgress, ["#a16207", "#facc15"]);
    gauges.append(g1, g2, g3);
    el.appendChild(gauges);
    const reasons = [];
    if (Number(p.waterLevel) <= 0) reasons.push("Thirsty - needs water");
    if (Number(p.healthLevel) < 40) reasons.push("Weak - needs Shears & Tonic");
    if (p.pestType === "aphids") reasons.push("Aphids on the stem - use Mist or Shears & Tonic");
    if (p.pestType === "blight") reasons.push("Fungal blight - use Shears & Tonic");
    if (p.paused || reasons.length) el.appendChild(h("div", { class: "gh-paused", text: `Growth paused ${MID} ${reasons.join(` ${MID} `) || "needs care"}` }));
    if (Number(p.pollinatedUntilMs) > nowMs()) el.appendChild(h("div", { class: "gh-note", text: "Pollinated by a honeybee - hybrid odds boosted" }));
  } else {
    el.appendChild(h("p", { class: "gh-note", text: "Empty soil. Choose a packet from your Seed Satchel, then tap this plot to plant it. Seeds are earned by playing - never bought." }));
  }
  // Actions
  const actions = h("div", { class: "gh-actions" });
  for (const t of TOOLS) {
    const c = canvasEl(64, 64);
    drawToolIcon(c, t.id);
    actions.appendChild(
      h(
        "button",
        {
          class: `gh-tool-btn${app.selectedTool === t.id ? " active" : ""}`,
          disabled: !sp,
          title: t.name,
          onclick: () => {
            selectTool(t.id, true);
            tend(i, t.id);
          }
        },
        [c, h("span", { text: t.id === "lamp" && sp ? (p.lampMode === "moon" ? "Sun" : "Moon") : t.short })]
      )
    );
  }
  if (sp && Number(p.stage) >= 3 && p.isMine) {
    const c = canvasEl(64, 64);
    drawToolIcon(c, "harvest");
    actions.appendChild(h("button", { class: "gh-tool-btn harvest", onclick: () => tend(i, "harvest") }, [c, h("span", { text: "Harvest" })]));
  }
  if (!sp) {
    const seed = selectedSeed();
    const c = canvasEl(64, 64);
    drawToolIcon(c, "plant");
    actions.appendChild(
      h("button", { class: "gh-tool-btn plant", onclick: () => (seed ? plantSeed(i) : openSatchel()) }, [c, h("span", { text: seed ? "Plant" : "Satchel" })])
    );
  }
  el.appendChild(actions);
  const pv = priv();
  el.appendChild(h("div", { class: "gh-help", text: `Help: ${Number(pv.helpCountToday) || 0} / ${Number(pv.helpLimit) || 5} today` }));
  if (p.needsHelp && !p.isMine) el.appendChild(h("div", { class: "gh-note good", text: "This classmate's plant needs help - tending it earns +5 Coins and +1 Pollen Dust." }));
}

function closeBtn(fn) {
  return h("button", { class: "gh-close", "aria-label": "Close", onclick: () => { app.audio && app.audio.uiClick(); fn(); } });
}

/* ---------------- Satchel ---------------- */

function selectedSeed() {
  return (priv().seeds || []).find((s) => s.id === app.selectedSeedId) || null;
}

function openSatchel() {
  closeDrawers(["ghHerbarium", "ghPollinate"]);
  $("ghSatchel").hidden = false;
  app.audio && app.audio.seedRustle();
  renderSatchel();
}

function renderSatchel() {
  const el = $("ghSatchel");
  el.innerHTML = "";
  const seeds = priv().seeds || [];
  el.appendChild(h("div", { class: "gh-panel-head" }, [h("div", {}, [h("h3", { text: "Seed Satchel" }), h("div", { class: "gh-sub", text: "Packets are earned in games, LIVE lessons and events" })]), closeBtn(() => (el.hidden = true))]));
  if (!seeds.length) {
    el.appendChild(h("p", { class: "gh-note", text: "Your satchel is empty. Play arcade games, join LIVE lessons or help classmates' plants to find seed packets." }));
    return;
  }
  const grid = h("div", { class: "gh-seed-grid" });
  for (const s of seeds) {
    const c = canvasEl(96, 96);
    drawSeedPacketIcon(c, s.tier);
    const sp = s.speciesId ? SPECIES_BY_ID[s.speciesId] : null;
    const pk = SEED_PACKETS[s.tier] || SEED_PACKETS.meadow;
    grid.appendChild(
      h(
        "button",
        {
          class: `gh-seed${app.selectedSeedId === s.id ? " active" : ""}`,
          onclick: () => {
            app.selectedSeedId = app.selectedSeedId === s.id ? null : s.id;
            app.audio && app.audio.seedRustle();
            if (app.selectedSeedId) toast("Seed ready - tap an empty plot to plant it", "info");
            renderSatchel();
            if (!$("ghInspector").hidden) renderInspector();
            updateSeedHint();
          }
        },
        [c, h("div", { class: "gh-seed-label", text: s.label || pk.label }), sp ? h("div", { class: "gh-seed-sub", text: sp.name }) : h("div", { class: "gh-seed-sub", text: s.source ? `From ${s.source}` : "Mystery species" })]
      )
    );
  }
  el.appendChild(grid);
  updateSeedHint();
}

function updateSeedHint() {
  const seed = selectedSeed();
  const hint = $("ghSeedHint");
  if (seed) {
    hint.hidden = false;
    $("ghSeedHintText").textContent = `Planting: ${seed.label || "Seed Packet"} ${MID} tap an empty plot`;
  } else hint.hidden = true;
}

/* ---------------- Cross-pollination ---------------- */

function openPollinate() {
  closeDrawers(["ghSatchel", "ghHerbarium"]);
  closeInspector();
  app.pollinatePick = [];
  $("ghPollinate").hidden = false;
  renderPollinate();
}

function renderPollinate() {
  const el = $("ghPollinate");
  el.innerHTML = "";
  el.appendChild(h("div", { class: "gh-panel-head" }, [h("div", {}, [h("h3", { text: "Cross-Pollination Chamber" }), h("div", { class: "gh-sub", text: `Pick two healthy Mature Blooms ${MID} costs ${GREENHOUSE_POLLINATE_COST} Pollen Dust` })]), closeBtn(() => (el.hidden = true))]));
  const plots = ((app.state && app.state.plots) || []).filter((p) => p.speciesId && Number(p.stage) >= 3 && Number(p.healthLevel) >= 70);
  plots.sort((a, b) => Number(Boolean(b.isMine)) - Number(Boolean(a.isMine)));
  app.pollinatePick = app.pollinatePick.filter((i) => plots.some((p) => p.plotIndex === i));
  if (plots.length < 2) {
    el.appendChild(h("p", { class: "gh-note", text: "You need at least two Mature Blooms with Health 70% or more in your class greenhouse." }));
  }
  const list = h("div", { class: "gh-bloom-list" });
  for (const p of plots) {
    const sp = SPECIES_BY_ID[p.speciesId];
    if (!sp) continue;
    const c = canvasEl(80, 80);
    drawSpeciesThumbnail(c, sp, 3);
    const picked = app.pollinatePick.includes(p.plotIndex);
    list.appendChild(
      h(
        "button",
        {
          class: `gh-bloom${picked ? " active" : ""}`,
          onclick: () => {
            const k = app.pollinatePick.indexOf(p.plotIndex);
            if (k >= 0) app.pollinatePick.splice(k, 1);
            else {
              app.pollinatePick.push(p.plotIndex);
              if (app.pollinatePick.length > 2) app.pollinatePick.shift();
            }
            app.audio && app.audio.uiClick();
            renderPollinate();
          }
        },
        [c, h("div", { class: "gh-bloom-info" }, [h("div", { class: "gh-species-name sm", text: sp.name }), rarityBadge(sp.rarity), h("div", { class: "gh-seed-sub", text: p.ownerLabel || "" })])]
      )
    );
  }
  el.appendChild(list);
  const dust = Number(priv().pollenDust) || 0;
  const ready = app.pollinatePick.length === 2 && dust >= GREENHOUSE_POLLINATE_COST;
  el.appendChild(
    h("div", { class: "gh-pollinate-foot" }, [
      h("span", { class: "gh-sub", text: `You have ${dust} Pollen Dust` }),
      h("button", { class: "gh-btn gh-btn-gold", disabled: !ready, onclick: doPollinate, text: `Cross-Pollinate (${GREENHOUSE_POLLINATE_COST} Pollen Dust)` })
    ])
  );
}

async function doPollinate() {
  if (app.busy || app.pollinatePick.length !== 2) return;
  app.busy = true;
  const [a, b] = app.pollinatePick;
  const data = await api("/api/greenhouse/pollinate", { method: "POST", body: { className: app.className, plotIndexA: a, plotIndexB: b } });
  app.busy = false;
  if (!data) return;
  const sp = SPECIES_BY_ID[data.speciesId];
  app.audio && app.audio.chime(sp ? sp.rarity : "rare");
  app.world && (app.world.playBloomFx(a), app.world.playBloomFx(b));
  rewardToasts(data);
  if (!data.message) toast("A Hybrid Cultivar Seed was added to your satchel", "pollen");
  app.pollinatePick = [];
  renderState(data.state);
}

/* ---------------- Herbarium ---------------- */

function openHerbarium() {
  closeDrawers(["ghSatchel", "ghPollinate"]);
  closeInspector();
  $("ghHerbarium").hidden = false;
  app.herbKey = "";
  renderHerbarium();
}

function renderHerbarium() {
  const herb = priv().herbarium || [];
  const found = new Map(herb.map((e) => [Number(e.speciesId), e]));
  const key = `${app.herbWing}|${[...found.keys()].sort((a, b) => a - b).join(",")}`;
  if (key === app.herbKey) return;
  app.herbKey = key;
  const el = $("ghHerbarium");
  el.innerHTML = "";
  el.appendChild(h("div", { class: "gh-panel-head" }, [h("div", {}, [h("h3", { text: "Herbarium" }), h("div", { class: "gh-sub", text: `${found.size} / ${GREENHOUSE_SPECIES.length} species discovered` })]), closeBtn(() => (el.hidden = true))]));
  const tabs = h("div", { class: "gh-tabs" });
  for (const w of GREENHOUSE_WINGS) {
    tabs.appendChild(
      h("button", {
        class: `gh-tab${app.herbWing === w.id ? " active" : ""}`,
        text: w.name,
        onclick: () => {
          app.herbWing = w.id;
          app.audio && app.audio.uiClick();
          renderHerbarium();
        }
      })
    );
  }
  el.appendChild(tabs);
  const grid = h("div", { class: "gh-herb-grid" });
  for (const sp of GREENHOUSE_SPECIES.filter((s) => s.wing === app.herbWing)) {
    const entry = found.get(sp.id);
    const c = canvasEl(112, 112);
    drawSpeciesThumbnail(c, sp, 3, { silhouette: !entry });
    grid.appendChild(
      h("div", { class: `gh-herb${entry ? "" : " unknown"}` }, [
        c,
        h("div", { class: "gh-herb-num", text: `#${sp.num}` }),
        entry ? rarityBadge(sp.rarity) : null,
        h("div", { class: "gh-herb-name", text: entry ? sp.name : "???" }),
        entry ? h("div", { class: "gh-herb-note", lang: "zh-Hant", text: sp.note }) : null,
        entry
          ? h("div", {
              class: "gh-seed-sub",
              text: Number(entry.harvestCount) > 0 ? `Unlocked in House ${MID} Harvested ${entry.harvestCount}x` : "Unlocked in House"
            })
          : null
      ])
    );
  }
  el.appendChild(grid);
}

function closeDrawers(ids) {
  for (const id of ids) {
    const el = $(id);
    if (el) el.hidden = true;
  }
}

/* ========================================================================= */
/* Actions                                                                   */
/* ========================================================================= */

function selectTool(id, silent = false) {
  if (!TOOL_BY_ID[id]) return;
  app.selectedTool = id;
  app.world && app.world.setSelectedTool(id);
  document.querySelectorAll(".gh-hot").forEach((b) => b.classList.toggle("active", b.dataset.tool === id));
  if (!silent) {
    app.audio && app.audio.uiClick();
    toast(`Equipped: ${TOOL_BY_ID[id].name}`, "info", 1800);
  }
  if (!$("ghInspector").hidden) renderInspector();
}

function playToolSfx(tool, plot) {
  const a = app.audio;
  if (!a) return;
  if (tool === "water") a.pour(0.8);
  else if (tool === "mist") a.mist();
  else if (tool === "lamp") a.lampClick();
  else if (tool === "care") a.snip();
  if (plot && tool !== "lamp") setTimeout(() => a.potClink(plot.vesselType === "wardian" || plot.vesselType === "orb"), 420);
}

async function tend(plotIndex, tool) {
  if (app.busy) return;
  const p = plotData(plotIndex);
  if (!p || (!p.speciesId && tool !== "harvest")) {
    toast("Plant a seed here first", "warn");
    return;
  }
  app.busy = true;
  if (tool !== "harvest") {
    playToolSfx(tool, p);
    app.world && app.world.tendFx(plotIndex, tool);
  }
  const data = await api("/api/greenhouse/tend", { method: "POST", body: { className: app.className, plotIndex, tool } });
  app.busy = false;
  if (!data) return;
  if (data.harvested) {
    app.audio && app.audio.bloomFanfare();
    app.world && (app.world.tendFx(plotIndex, "harvest"), app.world.playBloomFx(plotIndex));
    const sp = SPECIES_BY_ID[data.speciesId];
    if (sp && !data.message) toast(`Harvested ${sp.name} - pressed into your Herbarium`, "pollen");
  }
  if (data.helped) app.audio && app.audio.chime("uncommon");
  rewardToasts(data);
  renderState(data.state);
}

async function plantSeed(plotIndex) {
  const seed = selectedSeed();
  if (!seed || app.busy) return;
  const p = plotData(plotIndex);
  if (p && p.speciesId) {
    toast("That plot is already growing something", "warn");
    return;
  }
  app.busy = true;
  app.audio && app.audio.seedRustle();
  const data = await api("/api/greenhouse/plant", { method: "POST", body: { className: app.className, seedId: seed.id, plotIndex } });
  app.busy = false;
  if (!data) return;
  const sp = SPECIES_BY_ID[data.speciesId];
  app.world && app.world.playSeedPouch(plotIndex, data.tier || seed.tier, sp ? sp.rarity : null);
  setTimeout(() => app.audio && app.audio.chime(sp ? sp.rarity : "common"), 1000);
  app.selectedSeedId = null;
  updateSeedHint();
  if (sp) {
    const r = GREENHOUSE_RARITIES[sp.rarity];
    setTimeout(() => toast(`${data.discovered ? "New discovery! " : ""}${sp.name} (${r ? r.label : ""})`, data.discovered ? "pollen" : "info", 4200), 1050);
  }
  if (data.message) toast(data.message, "info");
  renderState(data.state);
  openInspector(plotIndex);
}

async function interactEvent(info) {
  const ev = app.state && app.state.event;
  if (!ev || ev.eventId !== info.eventId) return;
  if (["mantis", "rainbow", "fireflies"].includes(ev.type)) {
    app.audio && (ev.type === "fireflies" ? app.audio.fireflyArpeggio() : app.audio.butterflyChime());
    toast(`${ev.label || "Event"} is boosting the greenhouse`, "info");
    return;
  }
  if (app.busy) return;
  const { actionForEvent } = await import("./gh-events3d.js");
  const action = actionForEvent(ev.type);
  let tool;
  if (ev.type === "aphids") tool = ["mist", "care"].includes(app.selectedTool) ? app.selectedTool : "mist";
  if (ev.type === "blight") tool = "care";
  const a = app.audio;
  if (a) {
    if (action === "shoo") a.shooWhoosh();
    else if (ev.type === "bee") a.beeBuzz();
    else if (ev.type === "butterfly") a.butterflyChime();
    else if (ev.type === "drone") a.chime("rare");
    else if (tool === "mist") a.mist();
    else if (tool === "care") a.snip();
  }
  app.busy = true;
  const body = { className: app.className, eventId: ev.eventId, action };
  if (tool) body.tool = tool;
  const data = await api("/api/greenhouse/event/interact", { method: "POST", body });
  app.busy = false;
  if (!data) return;
  app.events && app.events.resolve(ev.beneficial || action === "shoo" ? "good" : "clear");
  rewardToasts(data);
  renderState(data.state);
}

async function rollEvent(trigger) {
  if (!app.className || app.locked) return;
  const data = await api("/api/greenhouse/event/roll", { method: "POST", body: { className: app.className, trigger }, quiet: true });
  if (!data) return;
  if (data.state) renderState(data.state);
  if (data.rolled && data.event) {
    toast(`${data.event.label || "Something is happening"}!`, data.event.beneficial ? "pollen" : "warn", 4200);
    const a = app.audio;
    if (a) {
      const t = data.event.type;
      if (t === "crow") a.crowCaw();
      else if (t === "bee") a.beeBuzz();
      else if (t === "fireflies") a.fireflyArpeggio();
      else if (t === "aphids" || t === "blight") a.pestRustle();
      else a.butterflyChime();
    }
  }
}

function scheduleRoam() {
  if (app.roamTimer) clearTimeout(app.roamTimer);
  const ms = (180 + Math.random() * 120) * 1000;
  app.roamTimer = setTimeout(() => {
    const moved = app.world ? Date.now() - app.world.lastMoveMs < 90000 : true;
    if (!document.hidden && moved) rollEvent("roam");
    scheduleRoam();
  }, ms);
}

async function refreshState() {
  if (document.hidden || app.locked) return;
  const data = await api(stateUrl(), { quiet: true });
  if (data) renderState(data);
}

/* ========================================================================= */
/* World picking                                                             */
/* ========================================================================= */

function onPick(info) {
  if (!info) return;
  if (info.kind === "plot") {
    const p = plotData(info.plotIndex);
    if (app.selectedSeedId && p && !p.speciesId) {
      app.world && app.world.setSelectedPlot(info.plotIndex);
      plantSeed(info.plotIndex);
      return;
    }
    app.audio && app.audio.uiClick();
    openInspector(info.plotIndex);
  } else if (info.kind === "tool") {
    selectTool(info.tool);
  } else if (info.kind === "chamber") {
    app.audio && app.audio.uiClick();
    openPollinate();
  } else if (info.kind === "plaque") {
    app.audio && app.audio.uiClick();
    const top = ((app.state && app.state.leaderboard) || [])[0];
    toast(top ? `Top gardener: ${top.label} (${top.harvests} harvests)` : "No harvests yet - be the first!", "info");
  } else if (info.kind === "tree") {
    const t = (app.state && app.state.tree) || {};
    app.audio && app.audio.chime("uncommon");
    toast(`Wing Progress Tree ${MID} Level ${Number(t.level) || 0} ${MID} ${Number(t.totalHarvests) || 0} class harvests`, "info");
  } else if (info.kind === "event") {
    interactEvent(info);
  }
}

/* ========================================================================= */
/* HUD construction                                                          */
/* ========================================================================= */

function buildHud() {
  drawWeatherEmblem($("ghWeatherIcon"), "partly_cloudy", "day");
  drawPollenIcon($("ghPollenIcon"));
  drawCoinIcon($("ghCoinsIcon"));
  // Hotbar
  const bar = $("ghHotbar");
  for (const t of TOOLS) {
    const c = canvasEl(64, 64);
    drawToolIcon(c, t.id);
    bar.appendChild(
      h("button", { class: `gh-hot${t.id === app.selectedTool ? " active" : ""}`, "data-tool": t.id, title: t.name, onclick: () => selectTool(t.id) }, [c, h("span", { class: "gh-hot-key", text: t.key }), h("span", { class: "gh-hot-name", text: t.short })])
    );
  }
  // Wing quick-jump pills
  const nav = $("ghWings");
  const pills = [{ id: 0, name: "Central Rotunda" }, ...GREENHOUSE_WINGS.map((w) => ({ id: w.id, name: w.name }))];
  for (const p of pills) {
    nav.appendChild(
      h("button", {
        class: `gh-pill wing-${p.id}`,
        "data-wing": p.id,
        text: p.name,
        onclick: () => {
          app.audio && app.audio.uiClick();
          app.world && app.world.warpToWing(p.id);
        }
      })
    );
  }
  $("ghSatchelBtn").addEventListener("click", () => ($("ghSatchel").hidden ? openSatchel() : ($("ghSatchel").hidden = true)));
  $("ghPollinateBtn").addEventListener("click", () => ($("ghPollinate").hidden ? openPollinate() : ($("ghPollinate").hidden = true)));
  $("ghHerbBtn").addEventListener("click", () => ($("ghHerbarium").hidden ? openHerbarium() : ($("ghHerbarium").hidden = true)));
  $("ghSeedHintCancel").addEventListener("click", () => {
    app.selectedSeedId = null;
    updateSeedHint();
    if (!$("ghSatchel").hidden) renderSatchel();
  });
  $("ghEventGo").addEventListener("click", () => {
    const ev = app.state && app.state.event;
    if (ev && app.world) app.world.warpToWing(Number(ev.wingId) || 0);
  });
  // Mute
  const muteBtn = $("ghMute");
  const paintMute = () => drawSpeakerIcon($("ghMuteIcon"), app.audio.isMuted());
  paintMute();
  muteBtn.addEventListener("click", () => {
    app.audio.toggleMuted();
    paintMute();
    if (!app.audio.isMuted()) app.audio.uiClick();
  });
  // Admin class switcher
  $("ghClassSelect").addEventListener("change", async (e) => {
    app.adminClass = e.target.value;
    closeInspector();
    const data = await api(stateUrl());
    if (data) renderState(data);
  });
  // Hotkeys
  window.addEventListener("keydown", (e) => {
    const t = e.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "SELECT" || t.tagName === "TEXTAREA")) return;
    const tool = TOOLS.find((x) => x.key === e.key);
    if (tool) selectTool(tool.id);
    if (e.key === "Escape") {
      closeInspector();
      closeDrawers(["ghSatchel", "ghPollinate", "ghHerbarium"]);
    }
  });
  buildJoystick();
}

function buildJoystick() {
  const pad = $("ghJoystick");
  const knob = pad.querySelector(".gh-knob");
  let active = null;
  const R = 46;
  const set = (e) => {
    const r = pad.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2);
    let dy = e.clientY - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy);
    if (d > R) {
      dx = (dx / d) * R;
      dy = (dy / d) * R;
    }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    app.world && app.world.setJoystick(dx / R, -dy / R);
  };
  pad.addEventListener("pointerdown", (e) => {
    active = e.pointerId;
    pad.setPointerCapture(e.pointerId);
    pad.classList.add("on");
    set(e);
    e.preventDefault();
  });
  pad.addEventListener("pointermove", (e) => {
    if (e.pointerId === active) set(e);
  });
  const end = (e) => {
    if (e.pointerId !== active) return;
    active = null;
    pad.classList.remove("on");
    knob.style.transform = "translate(0px, 0px)";
    app.world && app.world.setJoystick(0, 0);
  };
  pad.addEventListener("pointerup", end);
  pad.addEventListener("pointercancel", end);
}

function onWingChanged(id) {
  document.querySelectorAll(".gh-pill").forEach((b) => b.classList.toggle("active", Number(b.dataset.wing) === id));
  if (app.audio && typeof app.audio.setZone === "function") app.audio.setZone(id);
}

/* ========================================================================= */
/* Boot                                                                      */
/* ========================================================================= */

async function boot() {
  app.audio = createGreenhouseAudio();
  buildHud();

  // 1. Identity (watchdog reads window.__arcadeUser.class / .role)
  const meRes = await api("/api/me", { quiet: true });
  if (!meRes) {
    if (!app.locked) toast("Could not load your profile - retrying shortly", "warn");
  } else {
    const u = meRes.user || meRes;
    app.me = u;
    window.__arcadeUser = { ...u, role: u.role || "student", class: u.class || u.class_name || u.className || "" };
    if (typeof window.__triggerLiveWatchdogCheck === "function") {
      try {
        window.__triggerLiveWatchdogCheck();
      } catch (_) {}
    }
  }

  window.addEventListener("live:status", (e) => {
    const d = e.detail || {};
    if (d.active && d.role === "student" && app.world) {
      app.world.pause();
      app.audio.setPaused(true);
    }
  });

  // 2. 3D world (friendly fallback if WebGL is unavailable)
  try {
    const { GreenhouseWorld } = await import("./gh-world3d.js?v=5");
    const { GreenhouseEvents } = await import("./gh-events3d.js?v=5");
    app.world = new GreenhouseWorld({
      canvas: $("ghCanvas"),
      audio: app.audio,
      onPick,
      onWingChanged,
      onLightning: () => setTimeout(() => app.audio.thunder(1), 300 + Math.random() * 1400),
      onStageUp: (idx, stage, p) => {
        if (stage === 3 && p && p.isMine) {
          app.audio.bloomFanfare();
          const sp = SPECIES_BY_ID[p.speciesId];
          toast(`Your ${sp ? sp.name : "plant"} is in full bloom!`, "pollen", 4200);
        }
      }
    });
    app.events = new GreenhouseEvents({ world: app.world, audio: app.audio, nowMs });
    app.world.setSelectedTool(app.selectedTool);
    if (app.me) {
      app.world.setPlayerAppearance({
        loginId: app.me.login_id,
        displayName: app.me.display_name || app.me.name || app.me.login_id,
        classNumber: app.me.class_number,
        label: formatOwnerLabel(app.me.display_name || app.me.name || app.me.login_id, app.me.class_number)
      });
    }
  } catch (err) {
    console.error("[greenhouse] 3D init failed", err);
    const ov = $("ghFallback");
    ov.innerHTML = "";
    ov.appendChild(
      h("div", { class: "gh-fallback-card" }, [
        h("h2", { text: "Skyline Greenhouse" }),
        h("p", { text: "Your device could not start 3D graphics (WebGL). Try closing other tabs, updating your browser, or using a different device." }),
        h("a", { class: "gh-btn gh-btn-gold", href: "/", text: "Back to Hub" })
      ])
    );
    ov.hidden = false;
  }

  // 3. Greenhouse state
  const st = await api(stateUrl());
  $("ghLoading").hidden = true;
  if (st) {
    renderState(st);
    rollEvent("enter");
  } else {
    const wxRes = await api("/api/greenhouse/weather", { quiet: true });
    if (wxRes && wxRes.weather) {
      renderWeather(wxRes.weather);
      if (app.world) app.world.applyWeather(wxRes.weather);
    }
  }

  // 4. Timers
  app.refreshTimer = setInterval(refreshState, 15000);
  scheduleRoam();
  document.addEventListener("visibilitychange", () => {
    app.audio.setPaused(document.hidden);
    if (!document.hidden) refreshState();
  });
}

boot().catch((err) => {
  console.error("[greenhouse] boot failed", err);
  const l = $("ghLoading");
  if (l) l.hidden = true;
  toast("Something went wrong loading the greenhouse", "error", 6000);
});
