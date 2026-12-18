// Pure HTML5 <canvas> HUD, Controls, Post-Catch Modal & Private/Public Living Pokedex Showcase
// Strictly ZERO Unicode Emojis and ZERO SVG elements anywhere.
// Every 2D icon, Pokeball, step boot, Pokeblock, bike toggle, virtual thumbstick, biome badge,
// rarity crest, shiny sparkle, and x{catch_count} badge is rendered natively on HTML5 <canvas>
// with ctx.imageSmoothingEnabled = false.

import { createSafariAudio } from "./safari-audio.js";
let _safari3DModulesPromise = null;
let _isInsideBikeEnclave = () => ({ enclave: false });

function loadSafari3DModules() {
  if (!_safari3DModulesPromise) {
    _safari3DModulesPromise = Promise.all([
      import("./safari-3d-world.js"),
      import("./safari-3d-battle.js?v=3")
    ]).then(([worldMod, battleMod]) => {
      if (typeof worldMod.isInsideBikeEnclave === "function") {
        _isInsideBikeEnclave = worldMod.isInsideBikeEnclave;
      }
      return {
        Safari3DWorld: worldMod.Safari3DWorld,
        Safari3DBattle: battleMod.Safari3DBattle
      };
    });
  }
  return _safari3DModulesPromise;
}
import {
  formatEquippedPokemonToken,
  getPokemonSpriteUrls,
  parseEquippedPokemonId,
  POKEBLOCK_TYPES,
  rollSafariEncounter,
  SAFARI_BIOME_BY_ID,
  SAFARI_BIOMES,
  SAFARI_BY_BIOME,
  SAFARI_CONFIG,
  SAFARI_RARITIES,
  SAFARI_RARITY_ORDER,
  SAFARI_ROSTER,
  getWeeklySafariBiome,
  getNextSafariRotationMs
} from "./safari-roster.js";

/* =========================================================================
   1. PURE HTML5 CANVAS 16x16 PIXEL ICON & BITMAP BADGE RENDERER (ZERO SVG)
   ========================================================================= */

const ICON_PALETTE = {
  K: "#081020",
  W: "#ffffff",
  S: "#cbd5e1",
  G: "#4ade80",
  E: "#15803d",
  L: "#a3e635",
  Y: "#facc15",
  O: "#f97316",
  R: "#ef4444",
  D: "#991b1b",
  C: "#22d3ee",
  B: "#2563eb",
  P: "#ec4899",
  V: "#a855f7",
  M: "#92400e",
  T: "#d97706"
};

const PIXEL_ICONS_12 = {
  safariball: [
    "....KKKK....",
    "..KKEGGEKK..",
    ".KEGLGEEGLK.",
    ".KGEGLLGEGK.",
    "KGGGGEEGGGGK",
    "KKKKKWWKKKKK",
    "KKKKWWWWKKKK",
    "KWWWWKKWWWWK",
    ".KWWWWWWWWK.",
    ".KWWSSSSWWK.",
    "..KKWWWWKK..",
    "....KKKK...."
  ],
  boot: [
    "...KKKKK....",
    "...KTTTK....",
    "...KTMTK....",
    "...KTTTK....",
    "...KMMMK....",
    "..KKTTTKK...",
    ".KTTTTTTTK..",
    "KTTTTTTTTTKK",
    "KMMMMMMMMMMK",
    "KKKKKKKKKKKK",
    "............",
    "............"
  ],
  pokeblock: [
    "....KKKK....",
    "..KKWWWWKK..",
    ".KWWTTTTWWK.",
    "KWTTTTTTTTWK",
    "KTTTTWWTTTTK",
    "KTTTWWWWTTTK",
    "KTTTTWWTTTTK",
    "KTTTTTTTTTTK",
    ".KTTTTTTTTK.",
    "..KKTTTTKK..",
    "....KKKK....",
    "............"
  ],
  bike_mach: [
    "......KK....",
    ".....KRRK...",
    "..KK.KRK....",
    "..KRRKRKK...",
    "..K.RRRRK...",
    ".KKK.RR.KKK.",
    "KWKWK..KWKWK",
    "KWWWK..KWWWK",
    "KWKWK..KWKWK",
    ".KKK....KKK.",
    "............",
    "............"
  ],
  bike_acro: [
    ".....KK.....",
    "....KCCK....",
    ".KK.KCK.....",
    ".KCCKCKK....",
    "..KCCCCCK...",
    ".KKK.CC.KKK.",
    "KWKWK..KWKWK",
    "KWWWK..KWWWK",
    ".KKK...KWKWK",
    "........KKK.",
    "............",
    "............"
  ],
  foot: [
    "..KKK..KKK..",
    ".KGGK..KGGK.",
    ".KGGK..KGGK.",
    "..KK....KK..",
    "..KK....KK..",
    ".KSSK..KSSK.",
    "............",
    "............",
    "............",
    "............",
    "............",
    "............"
  ],
  hop: [
    ".....KK.....",
    "....KYYK....",
    "...KYYYYK...",
    "..KYYKKYYK..",
    ".KYYK..KYYK.",
    "..KK....KK..",
    "....KKKK....",
    "...KCCCCK...",
    "..KCC..CCK..",
    "............",
    "............",
    "............"
  ],
  feeder: [
    "...C....C...",
    "..C..Y...C..",
    "....Y..P....",
    ".KKKKKKKKKK.",
    "KYYYYYYYYYYK",
    ".KTTTTTTTTK.",
    "...KMMMMK...",
    "...KMMMMK...",
    "..KKMMMMKK..",
    ".KKKKKKKKKK.",
    "............",
    "............"
  ],
  coin: [
    "...KKKKKK...",
    "..KYYYYYYK..",
    ".KYYWWWWYYK.",
    "KYYWYYYYTYYK",
    "KYYWYYYYTYYK",
    "KYYWYYYYTYYK",
    "KYYWYYYYTYYK",
    ".KYYYYTTYYK.",
    "..KYYYYYYK..",
    "...KKKKKK...",
    "............",
    "............"
  ],
  shiny: [
    ".....YY.....",
    ".....YY.....",
    "..Y..YY..Y..",
    "...YYYYYY...",
    "YYYYWWWWYYYY",
    "YYYYWWWWYYYY",
    "...YYYYYY...",
    "..Y..YY..Y..",
    ".....YY.....",
    ".....YY.....",
    "............",
    "............"
  ],
  dex: [
    ".KKKKKKKKKK.",
    "KRRKWWWWWRRK",
    "KRRKCCCCCRRK",
    "KRRRRRRRRRRK",
    "KRRKKKKKKRRK",
    "KRRKGGGGKRRK",
    "KRRKGGGGKRRK",
    "KRRKKKKKKRRK",
    "KRRKYYKCCRRK",
    "KRRRRRRRRRRK",
    ".KKKKKKKKKK.",
    "............"
  ],
  house: [
    ".....KK.....",
    "...KKRRKK...",
    "..KRRRRRRK..",
    ".KRRRRRRRRK.",
    "KKKKKKKKKKKK",
    ".KWWWWWWWWK.",
    ".KWGGGGGGWK.",
    ".KWGKWWKGWK.",
    ".KWGKWWKGWK.",
    ".KKKKKKKKKK.",
    "............",
    "............"
  ],
  portrait: [
    ".KKKKKKKKKK.",
    "KCCCCCCCCCCK",
    "KCCWWWWWWCCK",
    "KCCWKKKKWCCK",
    "KCCWKWWKWCCK",
    "KCCWWWWWWCCK",
    "KCCWGGGGKYYK",
    "KCCKKKKKYYYK",
    "KCCCCCCCYYYK",
    ".KKKKKKKKKK.",
    "............",
    "............"
  ],
  audio_on: [
    ".....KK..C..",
    "....KWWK..C.",
    "..KKWWWK.C.C",
    ".KWWWWWK.C.C",
    ".KWWWWWK.C.C",
    "..KKWWWK.C.C",
    "....KWWK..C.",
    ".....KK..C..",
    "............",
    "............",
    "............",
    "............"
  ],
  audio_off: [
    ".....KK.....",
    "....KWWK.R.R",
    "..KKWWWK..R.",
    ".KWWWWWK.R.R",
    ".KWWWWWK....",
    "..KKWWWK....",
    "....KWWK....",
    ".....KK.....",
    "............",
    "............"
  ],
  biome_savanna: [
    ".....GG.....",
    "..G..GG..L..",
    "..GG.GG.LL..",
    "...GGGGLL...",
    ".L..GGGG..G.",
    ".LL.GGGG.GG.",
    "..LLGGGGGG..",
    "...GGGGGG...",
    "..EEEEEEEE..",
    ".KKKKKKKKKK.",
    "............",
    "............"
  ],
  biome_wetlands: [
    "....PPPP....",
    "...PWWWWP...",
    "..PPPPPPPP..",
    "...GGGGGG...",
    ".GGGGGGGGGG.",
    "GGGGGGGGGGGG",
    ".CCCCCCCCCC.",
    "..CCCCCCCC..",
    "............",
    "............",
    "............",
    "............"
  ],
  biome_crater: [
    ".....OO.....",
    "....OYYO....",
    "...MMRRMM...",
    "..MMMRRMMM..",
    ".MMMMOOMMMM.",
    ".MMMOYYOMMM.",
    "MMMMRRRRMMMM",
    "KKKKKKKKKKKK",
    "............",
    "............",
    "............",
    "............"
  ],
  biome_lagoon: [
    "...CC..PP...",
    "..CCCC.PPP..",
    "...CC.PPPP..",
    "..CCCCCCCC..",
    ".CCWWCCWWCC.",
    "CCCCCCCCCCCC",
    "BBBBBBBBBBBB",
    ".BBBBBBBBBB.",
    "............",
    "............",
    "............",
    "............"
  ],
  biome_ruins: [
    "..KKKKKKKK..",
    "..KSSSSSSK..",
    "...KSSSSK...",
    "...KCCCCK...",
    "...KSSSSK...",
    "...KCCCCK...",
    "...KSSSSK...",
    "..KSSSSSSK..",
    ".KKKKKKKKKK.",
    "............",
    "............",
    "............"
  ],
  clock: [
    "....KKKK....",
    "..KKTTTTKK..",
    ".KTWWWWWWTK.",
    "KTWWWKWWWWTK",
    "KTWWWKWWWWTK",
    "KTWWWKRRWWTK",
    "KTWWWWWWWWTK",
    "KTWWWWWWWWTK",
    ".KTWWWWWWTK.",
    "..KKTTTTKK..",
    "....KKKK....",
    "............"
  ]
};

const _iconUrlCache = new Map();

export function getSafariIconDataUrl(kind, scale = 2, tintHex = null) {
  const key = `${kind}:${scale}:${tintHex || ""}`;
  if (_iconUrlCache.has(key)) return _iconUrlCache.get(key);
  const grid = PIXEL_ICONS_12[kind] || PIXEL_ICONS_12.safariball;
  const rows = grid.length;
  const cols = grid[0].length;
  const c = document.createElement("canvas");
  c.width = cols * scale;
  c.height = rows * scale;
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  for (let y = 0; y < rows; y += 1) {
    const line = grid[y];
    for (let x = 0; x < cols; x += 1) {
      const ch = line[x];
      if (!ch || ch === ".") continue;
      ctx.fillStyle = ch === "T" && tintHex ? tintHex : ICON_PALETTE[ch] || "#ffffff";
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  }
  const url = c.toDataURL("image/png");
  _iconUrlCache.set(key, url);
  return url;
}

export function createSafariIconCanvas(kind, scale = 2, tintHex = null) {
  const grid = PIXEL_ICONS_12[kind] || PIXEL_ICONS_12.safariball;
  const rows = grid.length;
  const cols = grid[0].length;
  const c = document.createElement("canvas");
  c.width = cols * scale;
  c.height = rows * scale;
  c.className = "safari-pixel-canvas";
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  for (let y = 0; y < rows; y += 1) {
    const line = grid[y];
    for (let x = 0; x < cols; x += 1) {
      const ch = line[x];
      if (!ch || ch === ".") continue;
      ctx.fillStyle = ch === "T" && tintHex ? tintHex : ICON_PALETTE[ch] || "#ffffff";
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  }
  return c;
}

export function createRarityCrestCanvas(rarityId, scale = 2) {
  const r = SAFARI_RARITIES[rarityId] || SAFARI_RARITIES.common;
  const c = document.createElement("canvas");
  c.width = 10 * scale;
  c.height = 10 * scale;
  c.className = "safari-pixel-canvas";
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const diamond = [
    "....KK....",
    "...KWWK...",
    "..KWTTWK..",
    ".KWTWWTWK.",
    "KWTWWWWTWK",
    "KWTTTTTTWK",
    ".KWTTTTWK.",
    "..KWTTWK..",
    "...KKKK...",
    ".........."
  ];
  for (let y = 0; y < 10; y += 1) {
    for (let x = 0; x < 10; x += 1) {
      const ch = diamond[y][x];
      if (ch === ".") continue;
      ctx.fillStyle = ch === "K" ? "#081020" : ch === "W" ? "#ffffff" : r.color;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  }
  return c;
}

// 5x7 Pixel Bitmap Glyph Matrix for Razor-Sharp Canvas "x{catch_count}" Badges (ZERO SVG / ZERO Font Blur)
const BITMAP_GLYPHS_5X7 = {
  x: ["00000", "10001", "01010", "00100", "01010", "10001", "00000"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["01110", "10000", "11110", "10001", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"]
};

/**
 * Renders a crisp pixel-art Canvas badge displaying "x{catchCount}" (e.g. x1, x3, x12).
 * Displayed on EVERY caught Pokemon card in both Private and Public Profile Pokedex views!
 */
export function createCatchCountBadgeCanvas(catchCount = 1, { isShiny = false } = {}) {
  const num = Math.max(1, Math.floor(Number(catchCount) || 1));
  const text = `x${num}`;
  const scale = 2;
  const charW = 5;
  const charH = 7;
  const gap = 1;
  const padX = 4;
  const padY = 3;
  const logicalW = padX * 2 + text.length * charW + (text.length - 1) * gap;
  const logicalH = padY * 2 + charH;

  const c = document.createElement("canvas");
  c.width = logicalW * scale;
  c.height = logicalH * scale;
  c.className = "safari-dex-count-canvas safari-pixel-canvas";
  c.title = `Caught ${num} time${num === 1 ? "" : "s"}`;

  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  // Pixel pill background + 1px border
  ctx.fillStyle = isShiny ? "#422006" : "#071426";
  ctx.fillRect(scale, 0, (logicalW - 2) * scale, logicalH * scale);
  ctx.fillRect(0, scale, logicalW * scale, (logicalH - 2) * scale);

  ctx.fillStyle = isShiny ? "#facc15" : "#4ade80";
  ctx.fillRect(scale, 0, (logicalW - 2) * scale, scale);
  ctx.fillRect(scale, (logicalH - 1) * scale, (logicalW - 2) * scale, scale);
  ctx.fillRect(0, scale, scale, (logicalH - 2) * scale);
  ctx.fillRect((logicalW - 1) * scale, scale, scale, (logicalH - 2) * scale);

  // Draw crisp 5x7 glyphs
  ctx.fillStyle = isShiny ? "#fef08a" : "#ecfdf5";
  let cursorX = padX;
  for (let i = 0; i < text.length; i += 1) {
    const glyph = BITMAP_GLYPHS_5X7[text[i]] || BITMAP_GLYPHS_5X7["0"];
    for (let gy = 0; gy < charH; gy += 1) {
      for (let gx = 0; gx < charW; gx += 1) {
        if (glyph[gy][gx] === "1") {
          ctx.fillRect((cursorX + gx) * scale, (padY + gy) * scale, scale, scale);
        }
      }
    }
    cursorX += charW + gap;
  }

  return c;
}

function createMeterBarCanvas(current, max, fillHex) {
  const c = document.createElement("canvas");
  c.width = 68;
  c.height = 10;
  c.className = "safari-pixel-canvas";
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "#060d1c";
  ctx.fillRect(0, 0, 68, 10);
  ctx.fillStyle = "#334155";
  ctx.fillRect(1, 1, 66, 8);
  ctx.fillStyle = "#0b1528";
  ctx.fillRect(2, 2, 64, 6);
  const pct = Math.max(0, Math.min(1, max > 0 ? current / max : 0));
  const fillW = Math.round(64 * pct);
  if (fillW > 0) {
    ctx.fillStyle = pct <= 0.2 ? "#ef4444" : fillHex;
    ctx.fillRect(2, 2, fillW, 6);
  }
  return c;
}

function mountCanvasThumbstick(canvas, onVector) {
  const size = 116;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  const center = size / 2;
  const maxRadius = 36;
  let activePointerId = null;
  let knobX = 0;
  let knobY = 0;

  function draw() {
    ctx.clearRect(0, 0, size, size);

    // Outer pixel-ring pad
    ctx.fillStyle = "rgba(8, 17, 34, 0.76)";
    ctx.beginPath();
    ctx.arc(center, center, 52, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(74, 222, 128, 0.55)";
    ctx.beginPath();
    ctx.arc(center, center, 50, 0, Math.PI * 2);
    ctx.stroke();

    // Cardinal pixel direction ticks
    ctx.fillStyle = "rgba(148, 163, 184, 0.65)";
    ctx.fillRect(center - 2, 10, 4, 6);
    ctx.fillRect(center - 2, size - 16, 4, 6);
    ctx.fillRect(10, center - 2, 6, 4);
    ctx.fillRect(size - 16, center - 2, 6, 4);

    // Movable directional puck
    const px = Math.round(center + knobX);
    const py = Math.round(center + knobY);
    ctx.fillStyle = "rgba(34, 197, 94, 0.32)";
    ctx.beginPath();
    ctx.arc(px, py, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#4ade80";
    ctx.beginPath();
    ctx.arc(px, py, 16, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#bbf7d0";
    ctx.fillRect(px - 4, py - 4, 8, 8);
  }

  function updateFromEvent(e) {
    const rect = canvas.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = e.clientX - cx;
    const dy = e.clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(maxRadius, dist);
    const ang = Math.atan2(dy, dx);
    knobX = Math.cos(ang) * clamped;
    knobY = Math.sin(ang) * clamped;
    draw();
    onVector(knobX / maxRadius, knobY / maxRadius);
  }

  function reset() {
    activePointerId = null;
    knobX = 0;
    knobY = 0;
    draw();
    onVector(0, 0);
  }

  canvas.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    activePointerId = e.pointerId;
    canvas.setPointerCapture?.(e.pointerId);
    updateFromEvent(e);
  });

  canvas.addEventListener("pointermove", (e) => {
    if (activePointerId !== e.pointerId) return;
    e.preventDefault();
    updateFromEvent(e);
  });

  canvas.addEventListener("pointerup", (e) => {
    if (activePointerId === e.pointerId) reset();
  });
  canvas.addEventListener("pointercancel", (e) => {
    if (activePointerId === e.pointerId) reset();
  });

  draw();
}

function el(tag, className = "", text = "") {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function attachPokemonImgWithFallback(imgEl, dexId, isShiny = false, useStaticSilhouette = false) {
  const urls = getPokemonSpriteUrls(dexId, isShiny);
  if (useStaticSilhouette) {
    imgEl.src = urls.fallbackPngUrl;
    return;
  }
  imgEl.onerror = () => {
    imgEl.onerror = null;
    imgEl.src = urls.fallbackPngUrl;
  };
  imgEl.src = urls.animUrl;
}

/* =========================================================================
   2. 3D SAFARI ZONE CONTROLLER (MOUNTED IN #safariRoot)
   ========================================================================= */

export function createSafariZoneController({
  container,
  getUser,
  getHudPoints,
  getSafariDex,
  onPointsChanged,
  onSafariDexChanged,
  onEquipProfilePokemon,
  onAddPokemonToMenagerie,
  onOpenProfilePokedex,
  onNotify
}) {
  const audio = createSafariAudio();

  const state = {
    mounted: false,
    built: false,
    loading: false,
    activeSession: null, // { sessionId, ballsLeft, stepsLeft, active, expiresMs, remainingMs }
    expiresAtClientMs: 0,
    lastTimerSec: -1,
    ballsLeft: 0,
    stepsLeft: 0,
    feederStepsLeft: 0,
    activeFeederBiome: null,
    currentBiome: getWeeklySafariBiome(Date.now()),
    bikeMode: "foot",
    inBattle: false,
    selectedPokeblock: "pink",
    battleMessage: "",
    currentEncounter: null,
    fieldToast: "",
    fieldToastTimer: null,
    celebrationCatch: null, // { caught, isNewSpecies, coinsAwarded, firstCatchCoinsAwarded, shinyBonusCoins, nature }
    timeUpPopup: null, // { reason, catchesThisRun, newSpeciesThisRun, coinsEarnedThisRun }
    sessionCatches: 0,
    sessionNewSpecies: 0,
    sessionCoinsEarned: 0,
    endingExpedition: false
  };

  let world = null;
  let battle = null;
  let rafId = null;
  let lastFrameTs = 0;
  let resizeObs = null;
  let keyDownHandler = null;
  let keyUpHandler = null;
  let dom = {};

  function notify(msg) {
    if (typeof onNotify === "function") onNotify(msg);
  }

  async function apiJson(url, body = null) {
    const res = await fetch(url, {
      method: body ? "POST" : "GET",
      credentials: "same-origin",
      cache: "no-store",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined
    });
    const data = await res.json().catch(() => ({ ok: false, error: "Network error" }));
    return { ok: res.ok && data?.ok !== false, status: res.status, data };
  }

  function showFieldToast(msg) {
    state.fieldToast = msg;
    if (dom.toastEl) {
      dom.toastEl.textContent = msg;
      dom.toastEl.classList.toggle("hidden", !msg);
    }
    if (state.fieldToastTimer) clearTimeout(state.fieldToastTimer);
    if (msg) {
      state.fieldToastTimer = setTimeout(() => {
        state.fieldToast = "";
        if (dom.toastEl) dom.toastEl.classList.add("hidden");
      }, 2600);
    }
  }

  function buildShellOnce() {
    if (state.built || !container) return;
    container.textContent = "";

    const shell = el("div", "safari-zone-shell");
    const viewport = el("div", "safari-viewport-card");
    const webglCanvas = el("canvas", "safari-webgl-canvas");
    const gifOverlay = el("div", "safari-gif-overlay-layer");

    const hudTop = el("div", "safari-hud-top");
    const toastEl = el("div", "safari-field-toast hidden");
    const exploreControls = el("div", "safari-explore-controls");
    const thumbCanvas = el("canvas", "safari-thumbstick-canvas");
    const actionPads = el("div", "safari-action-pads");

    const battleHud = el("div", "safari-battle-hud hidden");
    const gateOverlay = el("div", "safari-gate-overlay");
    const catchModalOverlay = el("div", "safari-catch-modal-overlay hidden");
    const timeUpModalOverlay = el("div", "safari-timeup-modal-overlay hidden");

    exploreControls.append(thumbCanvas, actionPads);
    viewport.append(
      webglCanvas,
      gifOverlay,
      hudTop,
      toastEl,
      exploreControls,
      battleHud,
      gateOverlay,
      catchModalOverlay,
      timeUpModalOverlay
    );
    shell.appendChild(viewport);
    container.appendChild(shell);

    dom = {
      shell,
      viewport,
      webglCanvas,
      gifOverlay,
      hudTop,
      toastEl,
      exploreControls,
      thumbCanvas,
      actionPads,
      battleHud,
      gateOverlay,
      catchModalOverlay,
      timeUpModalOverlay
    };

    let safari3DInitPromise = null;
    function initSafari3DOnce() {
      if (world || safari3DInitPromise) return safari3DInitPromise;
      safari3DInitPromise = loadSafari3DModules()
        .then(({ Safari3DWorld, Safari3DBattle }) => {
          if (!dom.webglCanvas) return;
          world = new Safari3DWorld({
            canvas: webglCanvas,
            overlayLayer: gifOverlay,
            biome: state.currentBiome,
            audio,
            onStepChanged: ({ stepsLeft, feederStepsLeft, activeFeederBiome }) => {
              state.stepsLeft = stepsLeft;
              state.feederStepsLeft = feederStepsLeft;
              state.activeFeederBiome = activeFeederBiome;
              renderTopHud();
              if (stepsLeft <= 0 && state.activeSession && !state.inBattle) {
                endExpeditionOut("steps");
              }
            },
            onBiomeChanged: (newBiome) => {
              state.currentBiome = newBiome;
              if (!state.inBattle && state.activeSession) {
                audio.startBiomeBgm(newBiome);
              }
              const bMeta = SAFARI_BIOME_BY_ID[newBiome];
              if (bMeta) showFieldToast(`Entered ${bMeta.name}`);
              renderTopHud();
            },
            onEncounterTriggered: ({ biome, isEnclave, feederActive }) => {
              if (!state.activeSession || state.ballsLeft <= 0 || state.inBattle) return;
              const enc = rollSafariEncounter(biome, { isEnclave, feederActive });
              state.inBattle = true;
              state.currentEncounter = enc;
              renderExploreControlsVisibility();
              renderBattleHud();
              void battle.startEncounter(enc);
            },
            onFeederActivated: ({ biome, stepsLeft }) => {
              const bName = SAFARI_BIOME_BY_ID[biome]?.shortName || "Biome";
              state.feederStepsLeft = stepsLeft;
              state.activeFeederBiome = biome;
              showFieldToast(`Pokeblock Feeder Active in ${bName}: Uncommon & Rare spawns x1.4 for 25 steps!`);
              renderTopHud();
            },
            onHintMessage: (msg) => showFieldToast(msg)
          });

          battle = new Safari3DBattle({
            world,
            overlayLayer: gifOverlay,
            audio,
            onBattleMessage: (msg) => {
              state.battleMessage = msg;
              renderBattleHud();
            },
            onCatchConfirmed: async ({ dexId, isShiny, ballsUsed, encounter }) => {
              const res = await apiJson("/api/safari/catch", {
                dexId,
                isShiny,
                ballsUsed,
                stepsRemaining: state.stepsLeft
              });
              if (res.ok && res.data) {
                if (typeof res.data.points === "number") onPointsChanged?.(res.data.points);
                if (res.data.safariDex) onSafariDexChanged?.(res.data.safariDex);
                if (res.data.caught) state.sessionCatches += 1;
                if (res.data.isNewSpecies) state.sessionNewSpecies += 1;
                if (typeof res.data.coinsAwarded === "number") state.sessionCoinsEarned += res.data.coinsAwarded;
                if (res.data.session) {
                  state.ballsLeft = res.data.session.ballsLeft;
                  state.activeSession = res.data.session.active ? res.data.session : null;
                }
                state.celebrationCatch = {
                  ...res.data,
                  nature: encounter.nature
                };
              } else {
                notify(res.data?.error || "Could not record Safari catch.");
              }
              return res.data;
            },
            onBattleEnded: ({ outcome }) => {
              state.inBattle = false;
              state.currentEncounter = null;
              renderExploreControlsVisibility();
              renderTopHud();
              if (state.endingExpedition) return;
              if (outcome === "caught" && state.celebrationCatch) {
                renderCatchCelebrationModal();
                return;
              }
              if (state.ballsLeft <= 0) {
                endExpeditionOut("balls");
              } else if (state.stepsLeft <= 0) {
                endExpeditionOut("steps");
              } else if (state.expiresAtClientMs > 0 && Date.now() >= state.expiresAtClientMs) {
                endExpeditionOut("time");
              }
            }
          });

          if (dom.viewport) {
            const rect = dom.viewport.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) world.resize(rect.width, rect.height);
          }
          world.setStudentLook(getUser?.() || {});
        })
        .catch(() => {
          safari3DInitPromise = null;
          showFieldToast("3D Safari Zone requires a newer Safari/WebGL browser.");
        });
      return safari3DInitPromise;
    }
    void initSafari3DOnce();

    mountCanvasThumbstick(thumbCanvas, (nx, ny) => {
      world?.setJoystickVector(nx, ny);
    });

    resizeObs = new ResizeObserver(() => {
      if (!dom.viewport || !world) return;
      const rect = dom.viewport.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        world.resize(rect.width, rect.height);
      }
    });
    resizeObs.observe(viewport);

    state.built = true;
    renderActionPads();
    renderTopHud();
    renderGateOverlay();
  }

  function formatTimerMs(ms) {
    const sec = Math.max(0, Math.ceil(ms / 1000));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function endExpeditionOut(reason) {
    if (state.endingExpedition) return;
    state.endingExpedition = true;
    try {
      state.activeSession = null;
      state.expiresAtClientMs = 0;
      state.lastTimerSec = -1;
      state.inBattle = false;
      state.currentEncounter = null;
      if (battle?.active) {
        battle.runAway();
      }
      world?.setExpeditionActive(false);
      audio.stopBgm();
      if (reason === "time") {
        state.timeUpPopup = {
          reason,
          catchesThisRun: state.sessionCatches,
          newSpeciesThisRun: state.sessionNewSpecies,
          coinsEarnedThisRun: state.sessionCoinsEarned
        };
      }
      notify(
        reason === "time"
          ? "2 minutes up! Your Safari Zone expedition has ended - check your Living Pokedex!"
          : reason === "balls"
            ? "All 30 Safari Balls used! Expedition complete - check your Living Pokedex!"
            : "500 Safari Steps reached! PA Ding-Dong - Expedition complete!"
      );
      renderGateOverlay();
      renderExploreControlsVisibility();
      renderTopHud();
      renderTimeUpModal();
    } finally {
      state.endingExpedition = false;
    }
  }

  async function syncInitialSessionState() {
    state.loading = true;
    renderGateOverlay();
    const res = await apiJson("/api/safari/dex");
    state.loading = false;
    if (res.ok && res.data) {
      onSafariDexChanged?.(res.data);
      if (res.data.activeSession && res.data.activeSession.ballsLeft > 0 && res.data.activeSession.stepsLeft > 0) {
        state.activeSession = res.data.activeSession;
      }
    }
    renderGateOverlay();
    renderTopHud();
  }

  async function beginExpedition({ resume = false } = {}) {
    audio.unlock();
    // Weekly rotation happened while this page was open: reload into the new biome
    // BEFORE paying admission, so nobody is charged for a reserve that just closed.
    if (world && !resume && getWeeklySafariBiome(Date.now()) !== world.activeBiome) {
      notify("The Safari biome has rotated for the new week! Reloading the reserve...");
      setTimeout(() => window.location.reload(), 900);
      return;
    }
    state.loading = true;
    renderGateOverlay();
    const res = await apiJson("/api/safari/enter", { resume });
    state.loading = false;
    if (!res.ok || !res.data?.session) {
      notify(res.data?.error || "Unable to enter Safari Zone.");
      renderGateOverlay();
      return;
    }

    if (typeof res.data.points === "number") onPointsChanged?.(res.data.points);
    if (res.data.safariDex) onSafariDexChanged?.(res.data.safariDex);

    state.activeSession = res.data.session;
    state.ballsLeft = res.data.session.ballsLeft;
    state.stepsLeft = res.data.session.stepsLeft;
    const remMs = Number(res.data.session.remainingMs ?? SAFARI_CONFIG.durationMs);
    state.expiresAtClientMs = Date.now() + Math.max(0, remMs);
    state.lastTimerSec = Math.ceil(Math.max(0, remMs) / 1000);
    state.bikeMode = "foot";
    state.currentBiome = world.activeBiome;
    state.celebrationCatch = null;
    state.timeUpPopup = null;
    if (!res.data.resumed) {
      state.sessionCatches = 0;
      state.sessionNewSpecies = 0;
      state.sessionCoinsEarned = 0;
    }
    dom.catchModalOverlay?.classList.add("hidden");
    dom.timeUpModalOverlay?.classList.add("hidden");

    world.setStudentLook(getUser?.() || {});
    world.resetForExpedition({ steps: state.stepsLeft });
    audio.startBiomeBgm(world.activeBiome);

    renderGateOverlay();
    renderExploreControlsVisibility();
    renderActionPads();
    renderTopHud();
    renderTimeUpModal();

    if (!res.data.resumed) {
      const wk = SAFARI_BIOME_BY_ID[world.activeBiome]?.name || "Safari Zone";
      showFieldToast(`This week: ${wk}! 2:00 Timer & 30 Safari Balls - good luck!`);
    } else {
      showFieldToast(`Resumed Expedition: ${formatTimerMs(remMs)} & ${state.ballsLeft} Balls left!`);
    }
  }

  function renderExploreControlsVisibility() {
    if (!dom.exploreControls || !dom.battleHud) return;
    const exploring = Boolean(state.activeSession) && !state.inBattle && !state.celebrationCatch && !state.timeUpPopup;
    dom.exploreControls.classList.toggle("hidden", !exploring);
    dom.battleHud.classList.toggle("hidden", !state.inBattle);
  }

  function renderTopHud() {
    if (!dom.hudTop) return;
    dom.hudTop.textContent = "";

    const left = el("div", "safari-hud-cluster");
    const bMeta = SAFARI_BIOME_BY_ID[state.currentBiome] || SAFARI_BIOMES[0];

    const biomePill = el("div", "safari-hud-pill");
    biomePill.style.borderColor = bMeta.accent;
    biomePill.append(
      createSafariIconCanvas(`biome_${bMeta.id}`, 2),
      el("span", "", bMeta.name)
    );
    left.appendChild(biomePill);

    if (world && state.activeSession) {
      const enc = _isInsideBikeEnclave(world.player.x, world.player.z);
      if (enc.enclave) {
        const encPill = el("div", "safari-hud-pill enclave-pill");
        encPill.append(
          createRarityCrestCanvas("apex", 2),
          el("span", "", "BIKE ENCLAVE: RARE x1.8 / EPIC x2.5 / APEX x3.0")
        );
        left.appendChild(encPill);
      }
      if (state.feederStepsLeft > 0) {
        const fPill = el("div", "safari-hud-pill feeder-pill");
        fPill.append(
          createSafariIconCanvas("feeder", 2),
          el("span", "", `FEEDER x1.4 (${state.feederStepsLeft} STEPS)`)
        );
        left.appendChild(fPill);
      }
    }

    const right = el("div", "safari-hud-cluster");

    if (state.activeSession) {
      const remMs = Math.max(0, state.expiresAtClientMs - Date.now());
      const timerPill = el("div", "safari-hud-pill");
      timerPill.id = "safariTimerPill";
      if (remMs <= 15000) {
        timerPill.style.borderColor = "#ef4444";
        timerPill.style.color = "#fecaca";
      }
      timerPill.append(
        createSafariIconCanvas("clock", 2, remMs <= 15000 ? "#ef4444" : "#38bdf8"),
        el("span", "", `TIME ${formatTimerMs(remMs)}`),
        createMeterBarCanvas(remMs, SAFARI_CONFIG.durationMs, "#38bdf8")
      );

      const ballPill = el("div", "safari-hud-pill");
      ballPill.append(
        createSafariIconCanvas("safariball", 2),
        el("span", "", `BALLS ${state.ballsLeft}/30`),
        createMeterBarCanvas(state.ballsLeft, 30, "#4ade80")
      );

      const stepPill = el("div", "safari-hud-pill");
      stepPill.append(
        createSafariIconCanvas("boot", 2),
        el("span", "", `STEPS ${state.stepsLeft}/500`),
        createMeterBarCanvas(state.stepsLeft, 500, "#facc15")
      );

      right.append(timerPill, ballPill, stepPill);
    }

    const dexData = getSafariDex?.() || { uniqueCount: 0 };
    const dexBtn = el("button", "safari-hud-btn");
    dexBtn.type = "button";
    dexBtn.append(
      createSafariIconCanvas("dex", 2),
      el("span", "", `Pokedex (${dexData.uniqueCount || 0}/${SAFARI_CONFIG.totalSpecies})`)
    );
    dexBtn.addEventListener("click", () => onOpenProfilePokedex?.());

    const muteBtn = el("button", `safari-hud-btn ${audio.isMuted() ? "" : "active"}`);
    muteBtn.type = "button";
    muteBtn.append(
      createSafariIconCanvas(audio.isMuted() ? "audio_off" : "audio_on", 2),
      el("span", "", audio.isMuted() ? "Muted" : "Sound")
    );
    muteBtn.addEventListener("click", () => {
      audio.setMuted(!audio.isMuted());
      renderTopHud();
    });

    right.append(dexBtn, muteBtn);
    dom.hudTop.append(left, right);
  }

  function renderActionPads() {
    if (!dom.actionPads) return;
    dom.actionPads.textContent = "";

    const bikeRow = el("div", "safari-bike-strip");
    for (const [mode, label, icon] of [
      ["foot", "On Foot", "foot"],
      ["mach", "Mach Bike", "bike_mach"],
      ["acro", "Acro Bike", "bike_acro"]
    ]) {
      const active = state.bikeMode === mode;
      const cls =
        active && mode === "mach"
          ? "safari-pad-btn mach-active"
          : active && mode === "acro"
            ? "safari-pad-btn acro-active"
            : "safari-pad-btn";
      const btn = el("button", cls);
      btn.type = "button";
      if (active) btn.style.outline = "2px solid #fde047";
      btn.append(createSafariIconCanvas(icon, 2), el("span", "", label));
      btn.addEventListener("click", () => {
        audio.unlock();
        state.bikeMode = world.setBikeMode(mode);
        if (mode === "mach") audio.playMachBoost();
        renderActionPads();
      });
      bikeRow.appendChild(btn);
    }

    const bottomRow = el("div", "safari-bike-strip");

    const feederBtn = el("button", "safari-pad-btn");
    feederBtn.type = "button";
    feederBtn.append(createSafariIconCanvas("feeder", 2), el("span", "", "Feeder Boost"));
    feederBtn.addEventListener("click", () => {
      audio.unlock();
      world?.activatePokeblockFeeder(state.currentBiome);
    });

    const hopBtn = el("button", "safari-pad-btn");
    hopBtn.type = "button";
    hopBtn.append(
      createSafariIconCanvas("hop", 2),
      el("span", "", state.bikeMode === "acro" ? "Bunny Hop [Space]" : "Hop [Space]")
    );
    hopBtn.addEventListener("click", () => {
      audio.unlock();
      world?.triggerHopOrFeeder();
    });

    bottomRow.append(feederBtn, hopBtn);
    dom.actionPads.append(bikeRow, bottomRow);
  }

  function renderBattleHud() {
    if (!dom.battleHud) return;
    dom.battleHud.textContent = "";
    const enc = state.currentEncounter;
    if (!enc) return;

    // Top-left wild Pokemon status plate
    const plate = el("div", "safari-wild-plate");
    plate.style.borderColor = enc.isShiny ? "#fde047" : "#4ade80";
    plate.appendChild(createSafariIconCanvas("safariball", 2));
    if (enc.isShiny) {
      plate.appendChild(createSafariIconCanvas("shiny", 2));
    }

    const titleWrap = el("div");
    const nameLine = el(
      "div",
      "display-font",
      `${enc.isShiny ? "SHINY " : ""}${enc.name.toUpperCase()}`
    );
    nameLine.style.fontSize = "14px";
    nameLine.style.color = enc.isShiny ? "#fde047" : "#f8fafc";

    const rates = battle ? battle.getEffectiveRates() : { catchRate: enc.baseCatchRate, fleeRate: enc.baseFleeRate };
    const subLine = el(
      "div",
      "",
      `${enc.biomeMeta?.shortName || enc.biome}  |  Catch ~${Math.round(rates.catchRate * 100)}%`
    );
    subLine.style.fontSize = "11.5px";
    subLine.style.color = "#cbd5e1";
    subLine.style.fontWeight = "800";
    titleWrap.append(nameLine, subLine);
    plate.appendChild(titleWrap);

    // Bottom 2-column Emerald Battle Deck
    const deck = el("div", "safari-battle-deck");

    const msgBox = el("div", "safari-battle-msg-box");
    const msgText = el("div", "safari-battle-msg-text", state.battleMessage || `Wild ${enc.name} appeared!`);
    const flavorBar = el("div", "safari-pokeblock-bar");
    const flLabel = el("span", "", "Pokeblock:");
    flLabel.style.fontSize = "11px";
    flLabel.style.fontWeight = "800";
    flLabel.style.color = "#94a3b8";
    flavorBar.appendChild(flLabel);

    for (const pb of POKEBLOCK_TYPES) {
      const chip = el("button", `safari-flavor-chip ${state.selectedPokeblock === pb.id ? "selected" : ""}`);
      chip.type = "button";
      chip.append(
        createSafariIconCanvas("pokeblock", 1, pb.color),
        el("span", "", pb.flavor.toUpperCase())
      );
      chip.addEventListener("click", () => {
        state.selectedPokeblock = pb.id;
        renderBattleHud();
      });
      flavorBar.appendChild(chip);
    }
    msgBox.append(msgText, flavorBar);

    const grid = el("div", "safari-battle-grid");
    const locked = Boolean(battle?.busy);

    const btnBall = el("button", "safari-cmd-btn cmd-ball");
    btnBall.type = "button";
    btnBall.disabled = locked || state.ballsLeft <= 0;
    btnBall.append(
      createSafariIconCanvas("safariball", 2),
      el("span", "", `SAFARI BALL (${state.ballsLeft})`)
    );
    btnBall.addEventListener("click", () => {
      if (state.ballsLeft <= 0 || battle.busy) return;
      const before = state.ballsLeft;
      const started = battle.throwSafariBall({ ballsRemainingBeforeThrow: before });
      if (started) {
        state.ballsLeft = Math.max(0, state.ballsLeft - 1);
        renderTopHud();
        renderBattleHud();
      }
    });

    const activePb = POKEBLOCK_TYPES.find((b) => b.id === state.selectedPokeblock) || POKEBLOCK_TYPES[2];
    const btnBlock = el("button", "safari-cmd-btn cmd-block");
    btnBlock.type = "button";
    btnBlock.disabled = locked;
    btnBlock.append(
      createSafariIconCanvas("pokeblock", 2, activePb.color),
      el("span", "", "THROW POKEBLOCK")
    );
    btnBlock.addEventListener("click", () => {
      if (battle.throwPokeblock(state.selectedPokeblock)) renderBattleHud();
    });

    const btnNear = el("button", "safari-cmd-btn cmd-near");
    btnNear.type = "button";
    btnNear.disabled = locked || (battle?.nearSteps ?? 0) >= 3;
    btnNear.append(
      createSafariIconCanvas("boot", 2),
      el("span", "", "GO NEAR (2x)")
    );
    btnNear.addEventListener("click", () => {
      if (battle.stepCloser()) renderBattleHud();
    });

    const btnRun = el("button", "safari-cmd-btn cmd-run");
    btnRun.type = "button";
    btnRun.disabled = locked;
    btnRun.append(createSafariIconCanvas("hop", 2), el("span", "", "RUN AWAY"));
    btnRun.addEventListener("click", () => battle.runAway());

    grid.append(btnBall, btnBlock, btnNear, btnRun);
    deck.append(msgBox, grid);

    dom.battleHud.append(plate, deck);
  }

  function renderGateOverlay() {
    if (!dom.gateOverlay) return;
    if (state.activeSession && state.ballsLeft > 0 && state.stepsLeft > 0) {
      dom.gateOverlay.classList.add("hidden");
      return;
    }
    dom.gateOverlay.classList.remove("hidden");
    dom.gateOverlay.textContent = "";

    const card = el("div", "safari-gate-card");
    const coins = getHudPoints?.() ?? 0;
    const dex = getSafariDex?.() || { uniqueCount: 0, totalCaught: 0, shinyCount: 0 };

    const headRow = el("div");
    headRow.style.display = "flex";
    headRow.style.justifyContent = "space-between";
    headRow.style.alignItems = "center";
    headRow.style.gap = "10px";
    headRow.style.flexWrap = "wrap";

    const titleWrap = el("div");
    const kicker = el("div", "pixel-font", "HOENN RESERVE - 3D OVERHEAD DIORAMA");
    kicker.style.fontSize = "10px";
    kicker.style.color = "#4ade80";
    const h2 = el("h2", "display-font", "3D POKEMON EMERALD SAFARI ZONE");
    h2.style.margin = "5px 0 4px";
    titleWrap.append(kicker, h2);

    const dexBadge = el("div", "safari-hud-pill");
    dexBadge.append(
      createSafariIconCanvas("dex", 2),
      el("span", "", `Living Pokedex: ${dex.uniqueCount || 0}/${SAFARI_CONFIG.totalSpecies}  |  Total Caught: ${dex.totalCaught || 0}`)
    );
    headRow.append(titleWrap, dexBadge);

    const weekly = world?.activeBiome || getWeeklySafariBiome(Date.now());
    const weeklyMeta = SAFARI_BIOME_BY_ID[weekly] || SAFARI_BIOMES[0];
    const nowMs = Date.now();
    const nextRot = getNextSafariRotationMs(nowMs);
    const left = Math.max(0, nextRot - nowMs);
    const dLeft = Math.floor(left / 86400000);
    const hLeft = Math.floor((left % 86400000) / 3600000);
    const mLeft = Math.floor((left % 3600000) / 60000);
    const sgtDate = (ms) => {
      const d = new Date(ms + 8 * 3600000);
      const mon = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getUTCMonth()];
      return `Mon ${d.getUTCDate()} ${mon}`;
    };
    const opensOn = {};
    for (let k = 0; k < 4; k += 1) {
      const startMs = nextRot + k * 7 * 86400000;
      opensOn[getWeeklySafariBiome(startMs + 3600000)] = startMs;
    }

    const weeklyCount = SAFARI_BY_BIOME[weekly]?.length ?? 0;
    const desc = el(
      "p",
      "",
      `This week the whole reserve is the ${weeklyMeta.name}. Only its ${weeklyCount} species can be caught until the biome rotates (every Monday 00:00 SGT). Leap up stepping-stone Hop Crags, ride the Mach Bike up steep mud slopes, or bunny-hop the Acro Bike across white rails and high vault spires to reach rare enclaves!`
    );
    desc.style.fontSize = "13px";
    desc.style.color = "#cbd5e1";
    desc.style.lineHeight = "1.48";
    desc.style.margin = "8px 0 10px";

    const weekPill = el("div", "safari-hud-pill");
    weekPill.style.borderColor = weeklyMeta.accent;
    weekPill.style.display = "inline-flex";
    weekPill.append(
      createSafariIconCanvas(`biome_${weeklyMeta.id}`, 2),
      el("span", "", `THIS WEEK: ${weeklyMeta.name.toUpperCase()}  |  Rotates in ${dLeft}d ${hLeft}h ${mLeft}m`)
    );

    const biomeStrip = el("div", "safari-biome-strip");
    for (const b of SAFARI_BIOMES) {
      const isOpen = b.id === weekly;
      const bCard = el("div", "safari-biome-mini");
      bCard.style.borderColor = isOpen ? b.accent : `${b.accent}33`;
      if (isOpen) bCard.style.boxShadow = `0 0 0 1px ${b.accent}, 0 0 14px ${b.accent}55`;
      else bCard.style.opacity = "0.55";
      const bTop = el("div");
      bTop.style.display = "flex";
      bTop.style.alignItems = "center";
      bTop.style.gap = "6px";
      const bName = el("strong", "", b.shortName);
      bName.style.fontSize = "12px";
      bName.style.color = b.accent;
      bTop.append(createSafariIconCanvas(`biome_${b.id}`, 2), bName);
      const bCnt = dex.byBiome?.[b.id]?.caughtUnique ?? 0;
      const bTotal = dex.byBiome?.[b.id]?.totalSpecies ?? SAFARI_BY_BIOME[b.id]?.length ?? 0;
      const bSub = el("span", "", `${bCnt}/${bTotal} Species`);
      bSub.style.fontSize = "11px";
      bSub.style.color = "#94a3b8";
      bSub.style.fontWeight = "800";
      const bWhen = el("span", "", isOpen ? "OPEN THIS WEEK" : opensOn[b.id] ? `Opens ${sgtDate(opensOn[b.id])}` : "Coming soon");
      bWhen.style.fontSize = "10.5px";
      bWhen.style.fontWeight = "900";
      bWhen.style.color = isOpen ? b.accent : "#64748b";
      bCard.append(bTop, bSub, bWhen);
      biomeStrip.appendChild(bCard);
    }

    const ctaRow = el("div");
    ctaRow.style.display = "flex";
    ctaRow.style.gap = "10px";
    ctaRow.style.flexWrap = "wrap";
    ctaRow.style.alignItems = "center";
    ctaRow.style.marginTop = "12px";

    if (state.activeSession && state.activeSession.ballsLeft > 0) {
      const resumeBtn = el("button", "btn-green");
      resumeBtn.type = "button";
      resumeBtn.style.display = "inline-flex";
      resumeBtn.style.alignItems = "center";
      resumeBtn.style.gap = "8px";
      resumeBtn.disabled = state.loading;
      resumeBtn.append(
        createSafariIconCanvas("safariball", 2),
        el(
          "span",
          "",
          `Resume Active Pass (${formatTimerMs(state.activeSession.remainingMs || 0)} / ${state.activeSession.ballsLeft} Balls)`
        )
      );
      resumeBtn.addEventListener("click", () => beginExpedition({ resume: true }));
      ctaRow.appendChild(resumeBtn);
    }

    const enterBtn = el("button", "btn-gold");
    enterBtn.type = "button";
    enterBtn.style.display = "inline-flex";
    enterBtn.style.alignItems = "center";
    enterBtn.style.gap = "8px";
    enterBtn.disabled = state.loading || coins < SAFARI_CONFIG.admissionCoins;
    enterBtn.append(
      createSafariIconCanvas("coin", 2),
      el(
        "span",
        "",
        state.loading
          ? "Preparing Safari Reserve..."
          : `Enter Safari Zone - ${SAFARI_CONFIG.admissionCoins} Coins (2 Min · 30 Balls)`
      )
    );
    enterBtn.addEventListener("click", () => beginExpedition({ resume: false }));
    ctaRow.appendChild(enterBtn);

    const viewDexBtn = el("button", "btn-ghost");
    viewDexBtn.type = "button";
    viewDexBtn.style.display = "inline-flex";
    viewDexBtn.style.alignItems = "center";
    viewDexBtn.style.gap = "7px";
    viewDexBtn.append(createSafariIconCanvas("dex", 2), el("span", "", `Open Full ${SAFARI_CONFIG.totalSpecies}-Species Pokedex`));
    viewDexBtn.addEventListener("click", () => onOpenProfilePokedex?.());
    ctaRow.appendChild(viewDexBtn);

    card.append(headRow, desc, weekPill, biomeStrip, ctaRow);

    if (coins < SAFARI_CONFIG.admissionCoins && !state.activeSession) {
      const warn = el(
        "div",
        "",
        `Need ${SAFARI_CONFIG.admissionCoins - coins} more coins for admission. Complete an English quest stage to earn coins!`
      );
      warn.style.marginTop = "10px";
      warn.style.fontSize = "12px";
      warn.style.fontWeight = "800";
      warn.style.color = "#fca5a5";
      card.appendChild(warn);
    }

    dom.gateOverlay.appendChild(card);
  }

  function renderCatchCelebrationModal() {
    if (!dom.catchModalOverlay) return;
    const info = state.celebrationCatch;
    if (!info || !info.caught) {
      dom.catchModalOverlay.classList.add("hidden");
      return;
    }
    dom.catchModalOverlay.classList.remove("hidden");
    dom.catchModalOverlay.textContent = "";

    const sp = info.caught;
    const rMeta = SAFARI_RARITIES[sp.rarity] || SAFARI_RARITIES.common;
    const bMeta = SAFARI_BIOME_BY_ID[sp.biome] || SAFARI_BIOMES[0];
    const equipToken = formatEquippedPokemonToken(sp.dexId, sp.isShiny);

    const card = el("div", "safari-catch-card");
    card.style.borderColor = sp.isShiny ? "#fde047" : rMeta.color;

    const header = el("div");
    header.style.display = "flex";
    header.style.justifyContent = "space-between";
    header.style.alignItems = "center";
    header.style.gap = "8px";

    const hTitle = el(
      "h3",
      "display-font",
      sp.isShiny ? "SHINY SAFARI CAPTURE!" : info.isNewSpecies ? "NEW POKEDEX DISCOVERY!" : "SAFARI CAPTURE COMPLETE!"
    );
    hTitle.style.margin = "0";
    hTitle.style.color = sp.isShiny ? "#fde047" : "#4ade80";
    header.append(hTitle, createCatchCountBadgeCanvas(sp.catchCount || 1, { isShiny: sp.isShiny }));

    const stage = el("div", "safari-catch-stage");
    const spriteBox = el("div", "safari-catch-sprite-box");
    const img = document.createElement("img");
    img.alt = sp.name;
    attachPokemonImgWithFallback(img, sp.dexId, sp.isShiny, false);
    spriteBox.appendChild(img);
    if (sp.isShiny) {
      const star = createSafariIconCanvas("shiny", 2);
      star.classList.add("safari-dex-shiny-corner");
      spriteBox.appendChild(star);
    }

    const details = el("div");
    const nm = el(
      "div",
      "display-font",
      `${sp.isShiny ? "Shiny " : ""}${sp.name}`
    );
    nm.style.fontSize = "18px";
    const meta1 = el(
      "div",
      "",
      `${bMeta.name}  |  ${info.nature?.id || "Hardy"} Nature`
    );
    meta1.style.fontSize = "12.5px";
    meta1.style.color = "#cbd5e1";
    meta1.style.fontWeight = "800";
    meta1.style.marginTop = "4px";

    const coinParts = [];
    if (info.firstCatchCoinsAwarded > 0) coinParts.push(`+${info.firstCatchCoinsAwarded} First-Catch Coins`);
    if (info.shinyBonusCoins > 0) coinParts.push(`+${info.shinyBonusCoins} Shiny Bonus Coins`);
    const rewardLine = el(
      "div",
      "",
      coinParts.length > 0
        ? `Reward: ${coinParts.join(" & ")}!`
        : `Registered in Living Pokedex (Total caught of species: x${sp.catchCount || 1})`
    );
    rewardLine.style.fontSize = "12.5px";
    rewardLine.style.fontWeight = "900";
    rewardLine.style.color = "#fde047";
    rewardLine.style.marginTop = "6px";

    details.append(nm, meta1, rewardLine);
    stage.append(spriteBox, details);

    const actions = el("div");
    actions.style.display = "flex";
    actions.style.gap = "8px";
    actions.style.flexWrap = "wrap";

    const equipBtn = el("button", "btn-gold");
    equipBtn.type = "button";
    equipBtn.style.display = "inline-flex";
    equipBtn.style.alignItems = "center";
    equipBtn.style.gap = "7px";
    equipBtn.append(createSafariIconCanvas("portrait", 2), el("span", "", "Put on Profile Picture"));
    equipBtn.addEventListener("click", async () => {
      equipBtn.disabled = true;
      await onEquipProfilePokemon?.(equipToken);
      equipBtn.textContent = "Equipped on Profile Picture!";
    });

    const pohBtn = el("button", "btn-ghost");
    pohBtn.type = "button";
    pohBtn.style.display = "inline-flex";
    pohBtn.style.alignItems = "center";
    pohBtn.style.gap = "7px";
    pohBtn.append(createSafariIconCanvas("house", 2), el("span", "", "Add to POH Menagerie"));
    pohBtn.addEventListener("click", async () => {
      pohBtn.disabled = true;
      await onAddPokemonToMenagerie?.(equipToken, { stayInSafari: true });
      pohBtn.textContent = "Roaming in POH Menagerie!";
    });

    const timeExpired = state.expiresAtClientMs > 0 && Date.now() >= state.expiresAtClientMs;
    const contBtn = el("button", "btn-green", timeExpired ? "Continue" : "Keep Exploring");
    contBtn.type = "button";
    contBtn.addEventListener("click", () => {
      state.celebrationCatch = null;
      dom.catchModalOverlay.classList.add("hidden");
      renderExploreControlsVisibility();
      if (state.expiresAtClientMs > 0 && Date.now() >= state.expiresAtClientMs) {
        endExpeditionOut("time");
      } else if (state.ballsLeft <= 0) {
        endExpeditionOut("balls");
      } else if (state.stepsLeft <= 0) {
        endExpeditionOut("steps");
      }
    });

    actions.append(equipBtn, pohBtn, contBtn);
    card.append(header, stage, actions);
    dom.catchModalOverlay.appendChild(card);
  }

  function dismissTimeUpModal() {
    state.timeUpPopup = null;
    dom.timeUpModalOverlay?.classList.add("hidden");
    renderExploreControlsVisibility();
  }

  function renderTimeUpModal() {
    if (!dom.timeUpModalOverlay) return;
    const info = state.timeUpPopup;
    if (!info) {
      dom.timeUpModalOverlay.classList.add("hidden");
      return;
    }
    dom.timeUpModalOverlay.classList.remove("hidden");
    dom.timeUpModalOverlay.textContent = "";

    const dex = getSafariDex?.() || { uniqueCount: 0, totalCaught: 0 };

    const card = el("div", "safari-timeup-card");

    const headRow = el("div");
    headRow.style.display = "flex";
    headRow.style.alignItems = "center";
    headRow.style.gap = "12px";

    const iconWrap = el("div");
    iconWrap.style.display = "grid";
    iconWrap.style.placeItems = "center";
    iconWrap.style.width = "48px";
    iconWrap.style.height = "48px";
    iconWrap.style.borderRadius = "14px";
    iconWrap.style.background = "rgba(245, 158, 11, 0.16)";
    iconWrap.style.border = "1.5px solid rgba(251, 191, 36, 0.55)";
    iconWrap.appendChild(createSafariIconCanvas("clock", 3, "#f59e0b"));

    const titleCol = el("div");
    const title = el("h3", "display-font", "TIME'S UP!");
    title.style.margin = "0";
    title.style.fontSize = "22px";
    title.style.color = "#fbbf24";
    const sub = el(
      "div",
      "",
      "Your 2-minute Safari Zone pass has ended. All caught Pokemon are saved to your Living Pokedex!"
    );
    sub.style.fontSize = "13px";
    sub.style.color = "#cbd5e1";
    sub.style.fontWeight = "700";
    sub.style.marginTop = "4px";
    titleCol.append(title, sub);
    headRow.append(iconWrap, titleCol);

    const statsGrid = el("div", "safari-timeup-stats");
    const statItems = [
      { label: "Catches This Pass", val: `${info.catchesThisRun || 0}`, color: "#4ade80" },
      { label: "New Species", val: `${info.newSpeciesThisRun || 0}`, color: "#38bdf8" },
      { label: "Coins Earned", val: `+${info.coinsEarnedThisRun || 0}`, color: "#fde047" },
      { label: "Living Pokedex", val: `${dex.uniqueCount || 0}/${SAFARI_CONFIG.totalSpecies}`, color: "#e2e8f0" }
    ];
    for (const st of statItems) {
      const box = el("div", "safari-timeup-stat");
      const lb = el("div", "safari-timeup-stat-label", st.label);
      const vl = el("div", "safari-timeup-stat-val", st.val);
      vl.style.color = st.color;
      box.append(lb, vl);
      statsGrid.appendChild(box);
    }

    const actions = el("div");
    actions.style.display = "flex";
    actions.style.gap = "8px";
    actions.style.flexWrap = "wrap";

    const dexBtn = el("button", "btn-gold");
    dexBtn.type = "button";
    dexBtn.style.display = "inline-flex";
    dexBtn.style.alignItems = "center";
    dexBtn.style.gap = "7px";
    dexBtn.append(createSafariIconCanvas("dex", 2), el("span", "", "Open Pokedex"));
    dexBtn.addEventListener("click", () => {
      dismissTimeUpModal();
      onOpenProfilePokedex?.();
    });

    const okBtn = el("button", "btn-ghost", "Back to Safari Gate");
    okBtn.type = "button";
    okBtn.addEventListener("click", dismissTimeUpModal);

    actions.append(dexBtn, okBtn);
    card.append(headRow, statsGrid, actions);
    dom.timeUpModalOverlay.appendChild(card);
  }

  function bindKeyboard() {
    unbindKeyboard();
    keyDownHandler = (e) => {
      if (!state.mounted || !world) return;
      const tag = (document.activeElement?.tagName || "").toUpperCase();
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) {
        if (state.activeSession && !state.inBattle) e.preventDefault();
        world.keys.add(e.code);
      } else if (e.code === "Space") {
        if (state.activeSession && !state.inBattle && !state.celebrationCatch && !state.timeUpPopup) {
          e.preventDefault();
          audio.unlock();
          world.triggerHopOrFeeder();
        }
      } else if (e.code === "KeyB") {
        if (state.activeSession && !state.inBattle && !state.celebrationCatch && !state.timeUpPopup) {
          e.preventDefault();
          audio.unlock();
          state.bikeMode = world.cycleBikeMode();
          renderActionPads();
          showFieldToast(
            state.bikeMode === "mach"
              ? "Switched to MACH BIKE (High Speed + Mud Slopes)"
              : state.bikeMode === "acro"
                ? "Switched to ACRO BIKE (Wheelie + White Stepping-Stone Rails)"
                : "Walking on Foot"
          );
        }
      }
    };
    keyUpHandler = (e) => {
      world?.keys.delete(e.code);
    };
    window.addEventListener("keydown", keyDownHandler);
    window.addEventListener("keyup", keyUpHandler);
  }

  function unbindKeyboard() {
    if (keyDownHandler) window.removeEventListener("keydown", keyDownHandler);
    if (keyUpHandler) window.removeEventListener("keyup", keyUpHandler);
    keyDownHandler = null;
    keyUpHandler = null;
    world?.keys.clear();
  }

  function startLoop() {
    if (rafId) return;
    lastFrameTs = performance.now();
    const tick = (ts) => {
      if (!state.mounted) {
        rafId = null;
        return;
      }
      const dt = (ts - lastFrameTs) / 1000;
      lastFrameTs = ts;
      if (state.activeSession && state.expiresAtClientMs > 0) {
        const remMs = state.expiresAtClientMs - Date.now();
        const sec = Math.max(0, Math.ceil(remMs / 1000));
        if (sec !== state.lastTimerSec) {
          state.lastTimerSec = sec;
          renderTopHud();
        }
        if (remMs <= 0 && !battle?.busy && !state.celebrationCatch) {
          endExpeditionOut("time");
        }
      }
      world?.update(dt);
      battle?.update(dt);
      world?.render();
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function onLiveStatus(e) {
    const d = e?.detail;
    if (state.mounted && d?.authenticated && d?.role === "student" && d?.active && d?.room?.pin) {
      state.mounted = false;
      stopLoop();
      unbindKeyboard();
      audio.stopBgm();
    }
  }

  function onPinboardStatus(e) {
    const pb = e?.detail;
    const role = String(getUser?.()?.role || "").toLowerCase();
    const isStaff = role === "admin" || role === "teacher";
    if (state.mounted && !isStaff && pb?.active && pb?.session?.board_id) {
      state.mounted = false;
      stopLoop();
      unbindKeyboard();
      audio.stopBgm();
    }
  }

  return {
    mount() {
      state.mounted = true;
      window.addEventListener("live:status", onLiveStatus);
      window.addEventListener("pinboard:status", onPinboardStatus);
      buildShellOnce();
      if (dom.viewport && world) {
        const rect = dom.viewport.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) world.resize(rect.width, rect.height);
      }
      world?.setStudentLook(getUser?.() || {});
      bindKeyboard();
      startLoop();
      if (state.activeSession && (!state.expiresAtClientMs || Date.now() < state.expiresAtClientMs)) {
        audio.startBiomeBgm(state.currentBiome);
      } else if (!state.activeSession) {
        void syncInitialSessionState();
      }
      renderTopHud();
      renderGateOverlay();
      renderTimeUpModal();
      renderExploreControlsVisibility();
    },
    unmount() {
      state.mounted = false;
      window.removeEventListener("live:status", onLiveStatus);
      window.removeEventListener("pinboard:status", onPinboardStatus);
      stopLoop();
      unbindKeyboard();
      audio.stopBgm();
    }
  };
}

/* =========================================================================
   3. PRIVATE LIVING POKEDEX + PUBLIC CAUGHT-ONLY SHOWCASE
      & UNIFIED COMPANION / PROFILE PICTURE PET PICKER
   ========================================================================= */

const _dexUiFilterState = {
  biome: "all",
  rarity: "all",
  status: "all" // "all" | "caught" | "uncaught" | "shiny"
};

export function renderProfileSafariPokedexSection({
  root,
  profile,
  ownedShopPets = [],
  getShopPetSpriteUrl,
  onEquipPet,
  onAddMenagerie,
  onEnterSafari
}) {
  const isPublicVisitor = Boolean(profile?.readOnly);
  const safariDex = profile?.safariDex || {
    totalSpecies: SAFARI_CONFIG.totalSpecies,
    uniqueCount: 0,
    totalCaught: 0,
    shinyCount: 0,
    entries: []
  };
  const entries = Array.isArray(safariDex.entries) ? safariDex.entries : [];
  const caughtMap = new Map();
  let computedTotalCaught = 0;
  for (const row of entries) {
    const id = Number(row.dex_id);
    const cnt = Math.max(1, Number(row.catch_count || 1));
    computedTotalCaught += cnt;
    caughtMap.set(id, {
      dexId: id,
      biomeId: row.biome_id,
      isShiny: Number(row.is_shiny) === 1,
      catchCount: cnt
    });
  }
  const uniqueCount = caughtMap.size;
  const totalCaught = safariDex.totalCaught ?? computedTotalCaught;

  const section = el("section", "safari-pokedex-panel");
  section.id = "profileSafariPokedex";

  // 1. Header with Unique Species and Total Pokemon Caught (SUM(catch_count))
  const head = el("div", "safari-pokedex-head");
  const titleWrap = el("div");
  const h2Row = el("div");
  h2Row.style.display = "flex";
  h2Row.style.alignItems = "center";
  h2Row.style.gap = "9px";
  const h2 = el(
    "h2",
    "section-title pixel-font",
    isPublicVisitor
      ? `${String(profile.display_name || "STUDENT").toUpperCase()}'S SAFARI POKEDEX SHOWCASE`
      : `MY SAFARI LIVING POKEDEX (${SAFARI_CONFIG.totalSpecies} GEN 1-4 SPECIES)`
  );
  h2.style.margin = "0";
  h2Row.append(createSafariIconCanvas("dex", 2), h2);

  const statsRow = el("div", "safari-pokedex-stats");
  const pillUnique = el("span", "safari-hud-pill");
  pillUnique.append(
    createSafariIconCanvas("safariball", 2),
    el("span", "", `Unique Species: ${uniqueCount} / ${SAFARI_CONFIG.totalSpecies}`)
  );
  const pillTotal = el("span", "safari-hud-pill");
  pillTotal.append(
    createCatchCountBadgeCanvas(Math.max(1, totalCaught), { isShiny: false }),
    el("span", "", `Total Pokemon Caught: ${totalCaught}`)
  );
  statsRow.append(pillUnique, pillTotal);

  const shinyCount = Array.from(caughtMap.values()).filter((x) => x.isShiny).length;
  if (shinyCount > 0 || !isPublicVisitor) {
    const pillShiny = el("span", "safari-hud-pill");
    pillShiny.style.borderColor = "#fde047";
    pillShiny.append(createSafariIconCanvas("shiny", 2), el("span", "", `Shiny Species: ${shinyCount}`));
    statsRow.appendChild(pillShiny);
  }
  titleWrap.append(h2Row, statsRow);
  head.appendChild(titleWrap);

  if (!isPublicVisitor && typeof onEnterSafari === "function") {
    const goBtn = el("button", "btn-gold mini-btn");
    goBtn.type = "button";
    goBtn.style.display = "inline-flex";
    goBtn.style.alignItems = "center";
    goBtn.style.gap = "7px";
    goBtn.append(createSafariIconCanvas("safariball", 2), el("span", "", "Explore Safari Zone (40 Coins · 2 Min)"));
    goBtn.addEventListener("click", () => onEnterSafari());
    head.appendChild(goBtn);
  }
  section.appendChild(head);

  // 2. Owner-Only Companion / Profile Picture Pet Picker (Mega Shop Pets + Caught Safari Pokemon)
  if (!isPublicVisitor && typeof onEquipPet === "function") {
    const picker = el("div", "safari-companion-picker");
    const pTop = el("div");
    pTop.style.display = "flex";
    pTop.style.justifyContent = "space-between";
    pTop.style.alignItems = "center";
    pTop.style.gap = "8px";
    pTop.style.flexWrap = "wrap";

    const pLabelWrap = el("div");
    pLabelWrap.style.display = "flex";
    pLabelWrap.style.alignItems = "center";
    pLabelWrap.style.gap = "7px";
    const pTitle = el("strong", "", "Profile Picture Companion & Pet Picker");
    pTitle.style.fontSize = "13px";
    pTitle.style.color = "#f8fafc";
    pLabelWrap.append(createSafariIconCanvas("portrait", 2), pTitle);
    pTop.appendChild(pLabelWrap);

    if (profile.equipped_pet) {
      const clearBtn = el("button", "btn-ghost mini-btn", "Remove Active Pet");
      clearBtn.type = "button";
      clearBtn.addEventListener("click", () => onEquipPet(null));
      pTop.appendChild(clearBtn);
    }
    picker.appendChild(pTop);

    const strip = el("div", "safari-companion-strip");

    // Caught Safari Pokemon options (Shiny + Normal)
    for (const sp of SAFARI_ROSTER) {
      const caught = caughtMap.get(sp.dexId);
      if (!caught) continue;
      const variants = caught.isShiny
        ? [
            { token: `pokemon_shiny_${sp.dexId}`, label: `Shiny ${sp.name}`, shiny: true },
            { token: `pokemon_${sp.dexId}`, label: sp.name, shiny: false }
          ]
        : [{ token: `pokemon_${sp.dexId}`, label: sp.name, shiny: false }];

      for (const v of variants) {
        const active = profile.equipped_pet === v.token;
        const chip = el("button", `safari-companion-chip ${active ? "equipped" : ""}`);
        chip.type = "button";
        const img = document.createElement("img");
        img.alt = v.label;
        attachPokemonImgWithFallback(img, sp.dexId, v.shiny, false);
        chip.append(img, el("span", "", active ? `${v.label} (On Profile)` : v.label));
        chip.addEventListener("click", () => onEquipPet(active ? null : v.token));
        strip.appendChild(chip);
      }
    }

    // Owned Mega Shop Pets
    for (const pet of ownedShopPets) {
      const active = profile.equipped_pet === pet.id;
      const chip = el("button", `safari-companion-chip ${active ? "equipped" : ""}`);
      chip.type = "button";
      const src = getShopPetSpriteUrl ? getShopPetSpriteUrl(pet.id) : "";
      if (src) {
        const img = document.createElement("img");
        img.src = src;
        img.alt = pet.name;
        chip.appendChild(img);
      }
      chip.appendChild(el("span", "", active ? `${pet.name} (In Showroom)` : pet.name));
      chip.addEventListener("click", () => onEquipPet(active ? null : pet.id));
      strip.appendChild(chip);
    }

    if (strip.childNodes.length === 0) {
      const hint = el(
        "div",
        "",
        "Catch any wild Pokemon in the 3D Safari Zone (or adopt a Mega Shop pet) to display it right on your Profile Picture!"
      );
      hint.style.fontSize = "12px";
      hint.style.color = "#94a3b8";
      hint.style.marginTop = "6px";
      picker.appendChild(hint);
    } else {
      picker.appendChild(strip);
    }
    section.appendChild(picker);
  }

  // 3. PUBLIC / VISITOR MODE: Strictly Caught-Only Showcase (NEVER show uncaught silhouettes or empty slots!)
  if (isPublicVisitor && uniqueCount === 0) {
    section.appendChild(el("div", "safari-dex-empty", "No Safari Pokémon caught yet"));
    root.appendChild(section);
    return;
  }

  // 4. Interactive Filter Controls (Biome, Rarity, and Owner Caught/All Toggle)
  const filterWrap = el("div", "safari-dex-filters");
  const gridWrap = el("div", "safari-dex-grid");

  function redrawGridAndFilters() {
    filterWrap.textContent = "";
    gridWrap.textContent = "";

    // Biome Filter Row
    const biomeRow = el("div", "safari-dex-filter-row");
    const makeFilterBtn = (active, label, iconCanvas, onClick) => {
      const b = el("button", `tab track-tab${active ? " active" : ""}`);
      b.type = "button";
      b.style.display = "inline-flex";
      b.style.alignItems = "center";
      b.style.gap = "5px";
      if (iconCanvas) b.appendChild(iconCanvas);
      b.appendChild(el("span", "", label));
      b.addEventListener("click", onClick);
      return b;
    };

    biomeRow.appendChild(
      makeFilterBtn(_dexUiFilterState.biome === "all", "All 5 Biomes", null, () => {
        _dexUiFilterState.biome = "all";
        redrawGridAndFilters();
      })
    );
    for (const b of SAFARI_BIOMES) {
      const biomeTotal = SAFARI_BY_BIOME[b.id]?.length ?? 0;
      const cnt = SAFARI_ROSTER.filter((s) => (s.biomes || [s.biome]).includes(b.id) && caughtMap.has(s.dexId)).length;
      if (isPublicVisitor && cnt === 0) continue;
      const lbl = isPublicVisitor ? `${b.shortName} (${cnt})` : `${b.shortName} (${cnt}/${biomeTotal})`;
      biomeRow.appendChild(
        makeFilterBtn(
          _dexUiFilterState.biome === b.id,
          lbl,
          createSafariIconCanvas(`biome_${b.id}`, 1),
          () => {
            _dexUiFilterState.biome = b.id;
            redrawGridAndFilters();
          }
        )
      );
    }
    filterWrap.appendChild(biomeRow);

    // Rarity + Status Filter Row
    const secondRow = el("div", "safari-dex-filter-row");
    secondRow.appendChild(
      makeFilterBtn(_dexUiFilterState.rarity === "all", "All Rarities", null, () => {
        _dexUiFilterState.rarity = "all";
        redrawGridAndFilters();
      })
    );
    for (const rKey of SAFARI_RARITY_ORDER) {
      const rMeta = SAFARI_RARITIES[rKey];
      secondRow.appendChild(
        makeFilterBtn(
          _dexUiFilterState.rarity === rKey,
          rMeta.label,
          createRarityCrestCanvas(rKey, 1),
          () => {
            _dexUiFilterState.rarity = rKey;
            redrawGridAndFilters();
          }
        )
      );
    }

    if (!isPublicVisitor) {
      for (const [stKey, stLabel] of [
        ["all", `All (${SAFARI_CONFIG.totalSpecies})`],
        ["caught", `Caught (${uniqueCount})`],
        ["uncaught", `Uncaught (${Math.max(0, SAFARI_CONFIG.totalSpecies - uniqueCount)})`],
        ["shiny", `Shiny (${shinyCount})`]
      ]) {
        secondRow.appendChild(
          makeFilterBtn(_dexUiFilterState.status === stKey, stLabel, null, () => {
            _dexUiFilterState.status = stKey;
            redrawGridAndFilters();
          })
        );
      }
    }
    filterWrap.appendChild(secondRow);

    // Filter Roster:
    // - Public Visitor: strictly ONLY caught species!
    // - Private Owner: all 200 species matching selected filters!
    const visibleList = SAFARI_ROSTER.filter((sp) => {
      const caught = caughtMap.get(sp.dexId);
      if (isPublicVisitor && !caught) return false;
      if (_dexUiFilterState.biome !== "all" && !(sp.biomes || [sp.biome]).includes(_dexUiFilterState.biome)) return false;
      if (_dexUiFilterState.rarity !== "all" && sp.rarity !== _dexUiFilterState.rarity) return false;
      if (!isPublicVisitor) {
        if (_dexUiFilterState.status === "caught" && !caught) return false;
        if (_dexUiFilterState.status === "uncaught" && caught) return false;
        if (_dexUiFilterState.status === "shiny" && !caught?.isShiny) return false;
      }
      return true;
    });

    if (visibleList.length === 0) {
      gridWrap.appendChild(el("div", "safari-dex-empty", "No Pokemon match this filter yet."));
      return;
    }

    for (const sp of visibleList) {
      const caught = caughtMap.get(sp.dexId) || null;
      const rMeta = SAFARI_RARITIES[sp.rarity] || SAFARI_RARITIES.common;
      const bMeta = SAFARI_BIOME_BY_ID[sp.biome] || SAFARI_BIOMES[0];
      const preferredToken = caught ? formatEquippedPokemonToken(sp.dexId, caught.isShiny) : null;
      const isEquipped =
        Boolean(caught) &&
        (profile.equipped_pet === `pokemon_${sp.dexId}` ||
          profile.equipped_pet === `pokemon_shiny_${sp.dexId}`);

      const card = el(
        "div",
        `safari-dex-card ${caught ? "caught" : "uncaught"}${isEquipped ? " is-equipped" : ""}`
      );
      if (caught) {
        card.style.borderColor = isEquipped ? "#fde047" : `${rMeta.color}66`;
      }

      const topBar = el("div", "safari-dex-card-top");
      topBar.append(
        el("span", "safari-dex-num", `#${String(sp.dexId).padStart(3, "0")}`),
        createRarityCrestCanvas(sp.rarity, 2)
      );

      const stage = el("div", "safari-dex-sprite-stage");
      const spriteImg = document.createElement("img");
      spriteImg.className = caught ? "safari-dex-sprite" : "safari-dex-sprite safari-dex-silhouette";
      spriteImg.alt = caught ? sp.name : `Uncaught #${sp.dexId}`;
      spriteImg.loading = "lazy";
      attachPokemonImgWithFallback(spriteImg, sp.dexId, Boolean(caught?.isShiny), !caught);
      stage.appendChild(spriteImg);

      if (caught) {
        if (caught.isShiny) {
          const shinyCvs = createSafariIconCanvas("shiny", 2);
          shinyCvs.classList.add("safari-dex-shiny-corner");
          stage.appendChild(shinyCvs);
        }
        // Required crisp Canvas-rendered x{catch_count} badge for BOTH Private and Public views!
        stage.appendChild(createCatchCountBadgeCanvas(caught.catchCount, { isShiny: caught.isShiny }));
      }

      const nm = el(
        "div",
        "safari-dex-name",
        caught ? `${caught.isShiny ? "Shiny " : ""}${sp.name}` : "???"
      );

      const metaRow = el("div", "safari-dex-meta-row");
      const spBiomes = (sp.biomes || [sp.biome]).map((id) => SAFARI_BIOME_BY_ID[id]).filter(Boolean);
      const bWrap = el("span", "");
      bWrap.style.fontWeight = "800";
      spBiomes.forEach((bm, idx) => {
        if (idx > 0) {
          const sep = el("span", "", " / ");
          sep.style.color = "#64748b";
          bWrap.appendChild(sep);
        }
        const s = el("span", "", bm.shortName);
        s.style.color = bm.accent;
        bWrap.appendChild(s);
      });
      const rSpan = el("span", "", rMeta.label);
      rSpan.style.color = rMeta.color;
      rSpan.style.fontWeight = "800";
      metaRow.append(bWrap, rSpan);

      card.append(topBar, stage, nm, metaRow);

      // Private / Owner action buttons on every caught species
      if (!isPublicVisitor && caught) {
        const actCol = el("div", "safari-dex-actions");

        const picBtn = el("button", `safari-dex-btn ${isEquipped ? "active" : ""}`);
        picBtn.type = "button";
        picBtn.append(
          createSafariIconCanvas("portrait", 1),
          el("span", "", isEquipped ? "On Profile Pic (Remove)" : "Put on Profile Pic")
        );
        picBtn.addEventListener("click", () => {
          onEquipPet?.(isEquipped ? null : preferredToken);
        });

        const pohBtn = el("button", "safari-dex-btn");
        pohBtn.type = "button";
        pohBtn.append(
          createSafariIconCanvas("house", 1),
          el("span", "", "Add to POH Menagerie")
        );
        pohBtn.addEventListener("click", () => {
          onAddMenagerie?.(preferredToken);
        });

        actCol.append(picBtn, pohBtn);
        card.appendChild(actCol);
      } else if (isPublicVisitor && isEquipped) {
        const badge = el("div", "safari-dex-btn active", "Active Profile Pic Pet");
        badge.style.cursor = "default";
        card.appendChild(badge);
      }

      gridWrap.appendChild(card);
    }
  }

  redrawGridAndFilters();
  section.append(filterWrap, gridWrap);
  root.appendChild(section);
}

export { parseEquippedPokemonId };
