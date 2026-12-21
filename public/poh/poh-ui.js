// OSRS / Sims-Inspired 2.5D Isometric POH UI Controller (ZERO SVG, iPad & Desktop Responsive)
import { getFurnitureDataUrl } from "../hub/city-renderer.js";
import { RASTER_ITEMS } from "../hub/item-manifest.js";
import { renderMiniAvatar } from "../hub/sprites-student.js";
import { ShopSprites } from "../shop-sprites.js?v=5";
import { parseEquippedPokemonId, SAFARI_BY_DEX_ID, SAFARI_RARITIES } from "../safari/safari-roster.js";
import { createPohAudio } from "./poh-audio.js";
import {
  computeLuxuryScore,
  createDefaultPohLayout,
  getEstateRankForLuxury,
  POH_FLOORS,
  POH_GUESTBOOK_PRESETS,
  POH_LUXURY_RANKS,
  POH_ROOM_TYPES,
  POH_WALLPAPERS
} from "./poh-catalog.js";
import { PohEngine } from "./poh-engine.js";
import { createPixelIconEl, drawPohItem } from "./poh-sprites.js";
import { getGreenhousePlantToken, parseGreenhousePlantToken, SPECIES_BY_ID as GH_SPECIES_BY_ID } from "../greenhouse/gh-species.js";
import { SNOWMAN_TROPHY_BY_ID } from "../snowman/data/sm-themes.js";

const STARTER_FREE_IDS = ["furn_piano", "furn_rug", "furn_plant"];
const PLACEABLE_CATEGORIES = new Set(["furniture", "pets", "plushies", "tech", "trophies", "vehicles"]);

function normalizePohCategory(item) {
  if (!item) return null;
  if (item.category && PLACEABLE_CATEGORIES.has(item.category)) return item.category;
  const s = item.slot || item.type || "";
  if (s === "furniture") return "furniture";
  if (s === "vehicle") return "vehicles";
  if (s === "pet") return "pets";
  if (s === "gadget") return "tech";
  return null;
}
const HERO_PROCEDURAL_IDS = new Set([
  "furn_piano",
  "furn_jellyfish_tank",
  "furn_aquarium",
  "furn_koi_bridge",
  "furn_hologram_table",
  "furn_rug"
]);

function cloneLayout(layout) {
  try {
    return JSON.parse(JSON.stringify(layout || createDefaultPohLayout()));
  } catch {
    return createDefaultPohLayout();
  }
}

async function pohFetch(url, body = null) {
  const res = await fetch(url, {
    method: body ? "POST" : "GET",
    credentials: "same-origin",
    cache: "no-store",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = { ok: false, error: `HTTP ${res.status}` };
  }
  if (!res.ok && (!data || data.ok !== false)) {
    return { ok: false, error: data?.error || `HTTP ${res.status}` };
  }
  return data;
}

function createEl(tag, className = "", text = "") {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
}

function buildItemThumbEl(item) {
  const box = createEl("div", "poh-inv-thumb");
  const id = item?.id;
  if (!id) return box;

  if (parseGreenhousePlantToken(id)) {
    const c = document.createElement("canvas");
    c.width = 48;
    c.height = 48;
    const ctx = c.getContext("2d");
    ctx.save();
    ctx.translate(24, 44);
    ctx.scale(0.62, 0.62);
    drawPohItem(ctx, id, 0, 0, 0, 0, false, item.name);
    ctx.restore();
    box.appendChild(c);
    return box;
  }

  if (HERO_PROCEDURAL_IDS.has(id)) {
    const c = document.createElement("canvas");
    c.width = 48;
    c.height = 48;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.save();
    ctx.scale(0.55, 0.55);
    drawPohItem(ctx, id, 44, 72, 0, 0, false, item.name);
    ctx.restore();
    box.appendChild(c);
    return box;
  }

  const safariPoke = parseEquippedPokemonId(id);
  if (safariPoke) {
    const img = document.createElement("img");
    img.alt = safariPoke.displayName;
    img.loading = "lazy";
    img.style.imageRendering = "pixelated";
    img.onerror = () => {
      img.onerror = null;
      img.src = safariPoke.urls.fallbackPngUrl;
    };
    img.src = safariPoke.urls.animUrl;
    box.appendChild(img);
    return box;
  }

  const src = String(id).startsWith("furn_")
    ? getFurnitureDataUrl(id, 44)
    : ShopSprites.getDataUrl(id) || RASTER_ITEMS[id]?.src || "";
  if (src) {
    const img = document.createElement("img");
    img.src = src;
    img.alt = item.name || id;
    img.loading = "lazy";
    box.appendChild(img);
    return box;
  }

  const fallback = createPixelIconEl("star", 2);
  box.appendChild(fallback);
  return box;
}

export function createPohController({
  container,
  getUser,
  getItemCatalog,
  getOwnedIds,
  getSafariDex,
  getHudPoints,
  onPointsChanged,
  onOpenStudentProfile,
  onNotify
}) {
  const audio = createPohAudio();

  const state = {
    mounted: false,
    loading: false,
    saving: false,
    targetLoginId: "",
    isOwner: true,
    host: null,
    house: null,
    savedLayout: createDefaultPohLayout(),
    draftLayout: createDefaultPohLayout(),
    draftPlotName: "Starter Flat",
    dirty: false,
    buildMode: false,
    selectedHotspotId: "centerpiece",
    invFilter: "all",
    pickingCellIdx: null,
    directoryOpen: false,
    directoryLoading: false,
    directoryFilterClass: "ALL",
    directoryQuery: "",
    directoryHouses: []
  };

  let shellBuilt = false;
  let engine = null;
  let dom = {};

  function notify(msg) {
    if (typeof onNotify === "function") onNotify(msg);
  }

  function getSafariOwnedCatalog() {
    const entries =
      state.house?.hostSafariEntries ||
      (state.isOwner ? getSafariDex?.()?.entries : null) ||
      [];
    const map = {};
    const tokens = [];
    for (const row of entries) {
      const dexId = Number(row.dex_id);
      const sp = SAFARI_BY_DEX_ID[dexId];
      if (!sp) continue;
      const rMeta = SAFARI_RARITIES[sp.rarity] || SAFARI_RARITIES.common;
      const luxPrice = (rMeta.pohLuxury || 30) * 4;
      const normalTok = `pokemon_${dexId}`;
      map[normalTok] = {
        id: normalTok,
        name: `${sp.name} (Safari #${dexId})`,
        slot: "pet",
        category: "pets",
        price: luxPrice
      };
      tokens.push(normalTok);
      if (Number(row.is_shiny) === 1) {
        const shinyTok = `pokemon_shiny_${dexId}`;
        map[shinyTok] = {
          id: shinyTok,
          name: `Shiny ${sp.name} (Safari #${dexId})`,
          slot: "pet",
          category: "pets",
          price: luxPrice + 240
        };
        tokens.push(shinyTok);
      }
    }
    return { map, tokens };
  }

  // Skyline Greenhouse Herbarium discoveries -> placeable potted plants (owner) + any placed plants (visitors)
  function getGreenhouseOwnedCatalog() {
    const ownedIds = state.house?.hostGreenhouseSpecies || [];
    const placedIds = state.house?.placedGreenhouseSpecies || [];
    const map = {};
    const tokens = [];
    const add = (rawId, owned) => {
      const sp = GH_SPECIES_BY_ID[Number(rawId)];
      if (!sp) return;
      const tok = getGreenhousePlantToken(sp.id);
      map[tok] = { id: tok, name: `${sp.name} (Herbarium #${sp.num})`, slot: "furniture", category: "furniture", price: sp.pohLuxury * 4 };
      if (owned) tokens.push(tok);
    };
    for (const id of placedIds) add(id, false);
    for (const id of ownedIds) add(id, true);
    return { map, tokens };
  }

  function getCatalogMap() {
    const base = (typeof getItemCatalog === "function" ? getItemCatalog() : null) || {};
    const { map: safariMap } = getSafariOwnedCatalog();
    const { map: ghMap } = getGreenhouseOwnedCatalog();
    return { ...base, ...SNOWMAN_TROPHY_BY_ID, ...safariMap, ...ghMap };
  }

  function getActiveLayout() {
    return state.isOwner ? state.draftLayout : state.house?.layout || state.savedLayout;
  }

  function getActiveCell() {
    const layout = getActiveLayout();
    const idx = Number.isInteger(layout?.activeCell) ? layout.activeCell : 4;
    return layout?.grid?.[idx] || layout?.grid?.[4] || null;
  }

  function ensureValidHotspotSelection() {
    const cell = getActiveCell();
    const roomDef = POH_ROOM_TYPES[cell?.type] || POH_ROOM_TYPES.parlour;
    const exists = roomDef.hotspots.some((h) => h.id === state.selectedHotspotId);
    if (!exists) {
      state.selectedHotspotId = roomDef.hotspots[0]?.id || "centerpiece";
    }
  }

  function computePendingRoomCost() {
    if (!state.isOwner) return 0;
    let total = 0;
    const draftGrid = state.draftLayout?.grid || [];
    const savedGrid = state.savedLayout?.grid || [];
    for (let i = 0; i < 9; i += 1) {
      const cell = draftGrid[i];
      if (cell && !savedGrid[i]) {
        total += POH_ROOM_TYPES[cell.type]?.unlockCost || 0;
      }
    }
    return total;
  }

  function syncEngineScene() {
    if (!engine) return;
    ensureValidHotspotSelection();
    const layout = getActiveLayout();
    engine.setSceneData({
      layout,
      hostLook: state.host,
      itemCatalog: getCatalogMap()
    });
    engine.setBuildMode(state.isOwner && state.buildMode);
    engine.setSelectedHotspot(state.selectedHotspotId);
  }

  function stepIntoCell(cellIdx) {
    const layout = getActiveLayout();
    if (!layout?.grid?.[cellIdx]) return;
    layout.activeCell = cellIdx;
    ensureValidHotspotSelection();
    audio.playRotateClick();
    syncEngineScene();
    renderControlsOnly();
  }

  async function loadHouse(target = "") {
    state.loading = true;
    const isObj = target && typeof target === "object";
    state.targetLoginId = isObj ? target.loginId || "" : String(target || "");
    renderControlsOnly();

    let qs = "";
    if (isObj && target.className) {
      const p = new URLSearchParams();
      p.set("class", target.className);
      if (target.classNumber !== undefined && target.classNumber !== null) {
        p.set("class_number", String(target.classNumber));
      }
      qs = `?${p.toString()}`;
    } else if (state.targetLoginId) {
      qs = `?login_id=${encodeURIComponent(state.targetLoginId)}`;
    }
    const res = await pohFetch(`/api/poh${qs}`);
    state.loading = false;

    if (!res?.ok) {
      notify(res?.error || "Could not load house.");
      renderControlsOnly();
      return;
    }

    state.isOwner = Boolean(res.isOwner);
    state.host = res.host || null;
    state.house = res.house || null;
    const loadedLayout = cloneLayout(res.house?.layout);
    state.savedLayout = cloneLayout(loadedLayout);
    state.draftLayout = cloneLayout(loadedLayout);
    state.draftPlotName = res.house?.plot_name || "Starter Flat";
    state.dirty = false;
    state.pickingCellIdx = null;
    if (!state.isOwner) {
      state.buildMode = false;
    }

    syncEngineScene();
    renderControlsOnly();
  }

  async function saveEstate() {
    if (!state.isOwner || state.saving) return;
    const pendingCost = computePendingRoomCost();
    const currentCoins = typeof getHudPoints === "function" ? getHudPoints() : 0;
    if (pendingCost > currentCoins) {
      notify(`Not enough coins! Need 🪙 ${pendingCost} to unlock new rooms (you have 🪙 ${currentCoins}).`);
      return;
    }

    state.saving = true;
    renderControlsOnly();

    const res = await pohFetch("/api/poh/save", {
      layout: state.draftLayout,
      plotName: state.draftPlotName
    });

    state.saving = false;
    if (!res?.ok) {
      notify(res?.error || "Failed to save house layout.");
      renderControlsOnly();
      return;
    }

    audio.playHammerClank();
    state.savedLayout = cloneLayout(res.layout);
    state.draftLayout = cloneLayout(res.layout);
    state.draftPlotName = res.plot_name || state.draftPlotName;
    if (state.house) {
      state.house.plot_name = res.plot_name;
      state.house.estate_title = res.estate_title;
      state.house.estate_badge = res.estate_badge;
      state.house.luxury_score = res.luxury_score;
      state.house.layout = cloneLayout(res.layout);
    }
    state.dirty = false;
    state.pickingCellIdx = null;

    if (typeof onPointsChanged === "function" && Number.isFinite(res.points)) {
      onPointsChanged(res.points);
    }

    const coinMsg = res.coinsSpent > 0 ? ` (-🪙 ${res.coinsSpent})` : "";
    notify(`🏡 Saved "${res.plot_name}"! Luxury Score: ⭐ ${res.luxury_score}${coinMsg}`);
    syncEngineScene();
    renderControlsOnly();
  }

  async function toggleLikeCurrentHost() {
    if (state.isOwner || !state.host?.login_id) return;
    const res = await pohFetch("/api/poh/like", { hostLoginId: state.host.login_id });
    if (!res?.ok) {
      notify(res?.error || "Could not like house.");
      return;
    }
    if (state.house) {
      state.house.likes_count = res.likes_count;
      state.house.viewerLiked = true;
    }
    if (!res.alreadyLiked) {
      audio.playLikeChime();
      notify(`⭐ Gave a star to ${state.host.display_name}'s house!`);
    }
    renderControlsOnly();
  }

  async function submitGuestbookPreset(message) {
    if (state.isOwner || !state.host?.login_id) return;
    const res = await pohFetch("/api/poh/guestbook", {
      hostLoginId: state.host.login_id,
      message
    });
    if (!res?.ok) {
      notify(res?.error || "Could not sign guestbook.");
      return;
    }
    if (state.house) {
      state.house.guestbook = res.guestbook || [];
    }
    audio.playRotateClick();
    notify(`📖 Signed ${state.host.display_name}'s Guestbook: "${message}"`);
    renderControlsOnly();
  }

  async function openHousePartyModal() {
    state.directoryOpen = true;
    state.directoryLoading = true;
    renderDirectoryModal();

    const res = await pohFetch("/api/poh/directory");
    state.directoryLoading = false;
    if (!res?.ok) {
      notify(res?.error || "Failed to load Class 3A & 4A houses.");
      state.directoryHouses = [];
    } else {
      state.directoryHouses = res.houses || [];
    }
    renderDirectoryModal();
  }

  function buildShellOnce() {
    if (shellBuilt) return;
    container.textContent = "";

    const shell = createEl("div", "poh-shell");
    const headerCard = createEl("div", "poh-card poh-header");
    const tourBanner = createEl("div", "poh-tour-banner poh-hidden");

    const stageCard = createEl("div", "poh-card poh-stage-card");
    const canvasWrap = createEl("div", "poh-canvas-wrap");
    const canvas = createEl("canvas", "poh-canvas");
    canvasWrap.appendChild(canvas);
    const roomStrip = createEl("div", "poh-room-strip");
    stageCard.append(canvasWrap, roomStrip);

    const buildDrawer = createEl("div", "poh-build-drawer poh-hidden");
    const guestbookCard = createEl("div", "poh-card");
    const modalBackdrop = createEl("div", "poh-modal-backdrop poh-hidden");
    modalBackdrop.addEventListener("click", (e) => {
      if (e.target === modalBackdrop) {
        state.directoryOpen = false;
        renderDirectoryModal();
      }
    });

    shell.append(headerCard, tourBanner, stageCard, buildDrawer, guestbookCard, modalBackdrop);
    container.appendChild(shell);

    engine = new PohEngine(canvas, audio, {
      onHotspotSelect: (spot) => {
        state.selectedHotspotId = spot.id;
        renderBuildDrawer();
      },
      onRoomStep: (nextCellIdx) => {
        stepIntoCell(nextCellIdx);
      }
    });

    dom = {
      shell,
      headerCard,
      tourBanner,
      canvas,
      roomStrip,
      buildDrawer,
      guestbookCard,
      modalBackdrop
    };
    shellBuilt = true;
  }

  function renderHeader() {
    const h = dom.headerCard;
    h.textContent = "";

    const ownedIds = typeof getOwnedIds === "function" ? getOwnedIds() : [];
    const catalog = getCatalogMap();
    const layout = getActiveLayout();
    const liveLuxury = state.isOwner
      ? computeLuxuryScore(layout, ownedIds, catalog)
      : state.house?.luxury_score || 150;
    const rank = getEstateRankForLuxury(liveLuxury);

    // Find next Luxury Rank tier for progress bar
    const nextRank = POH_LUXURY_RANKS.find((r) => r.min > liveLuxury) || null;
    const prevMin = rank.min;
    const pct = nextRank
      ? Math.min(100, Math.max(8, Math.round(((liveLuxury - prevMin) / (nextRank.min - prevMin)) * 100)))
      : 100;

    // Left: Host Avatar Badge (with Profile Picture Pet!) + Estate badge + Plot name
    const titleBlock = createEl("div", "poh-title-block");
    const hostObj = state.host || getUser?.() || {};
    const hostAvatarWrap = createEl("div", "poh-host-avatar");
    hostAvatarWrap.innerHTML = renderMiniAvatar(hostObj.gender || "girl", Boolean(hostObj.hasEmperorCrown), {
      hair: hostObj.equipped_hair,
      head: hostObj.equipped_head,
      outfit: hostObj.equipped_outfit,
      accessory: hostObj.equipped_accessory,
      equipped_pet: hostObj.equipped_pet
    });
    if (!state.isOwner && hostObj.class && hostObj.class_number != null && typeof onOpenStudentProfile === "function") {
      hostAvatarWrap.style.cursor = "pointer";
      hostAvatarWrap.title = "View Host Public Profile & Safari Pokedex";
      hostAvatarWrap.addEventListener("click", () => onOpenStudentProfile(hostObj.class, hostObj.class_number));
    }
    const badgeEl = createEl("div", "poh-estate-badge", rank.badge);
    const nameWrap = createEl("div");

    if (state.isOwner && state.buildMode) {
      const input = createEl("input", "poh-plot-input");
      input.type = "text";
      input.maxLength = 36;
      input.value = state.draftPlotName;
      input.placeholder = "Name your estate...";
      input.addEventListener("input", (e) => {
        state.draftPlotName = e.target.value;
        state.dirty = true;
        renderBuildActionBadges();
      });
      nameWrap.appendChild(input);
    } else {
      const titleText = state.isOwner ? state.draftPlotName : state.house?.plot_name || rank.title;
      const title = createEl("h2", "poh-plot-title", titleText);
      nameWrap.appendChild(title);
    }

    const hostWho = state.host
      ? `${state.host.display_name} (${state.host.class || ""} #${state.host.class_number || ""})`
      : getUser?.()?.display_name || "Student";
    const subText = `${rank.title} · Owner: ${hostWho} · ⭐ ${state.house?.likes_count ?? 0} Likes`;
    nameWrap.appendChild(createEl("div", "poh-subtitle", subText));

    titleBlock.append(hostAvatarWrap, badgeEl, nameWrap);

    // Middle: Luxury Progress Meter
    const luxMeter = createEl("div", "poh-luxury-meter");
    const luxTop = createEl("div", "poh-luxury-top");
    luxTop.appendChild(createEl("span", "", `Luxury: ${liveLuxury}`));
    luxTop.appendChild(
      createEl("span", "", nextRank ? `Next: ${nextRank.badge} ${nextRank.min}` : "MAX ESTATE")
    );
    const track = createEl("div", "poh-luxury-track");
    const fill = createEl("div", "poh-luxury-fill");
    fill.style.width = `${pct}%`;
    track.appendChild(fill);
    luxMeter.append(luxTop, track);

    // Right: Controls
    const actions = createEl("div", "poh-actions");

    const partyBtn = createEl("button", "poh-btn poh-btn-primary");
    partyBtn.type = "button";
    partyBtn.append(createPixelIconEl("door", 2), createEl("span", "", "🚪 Visit Classmate"));
    partyBtn.addEventListener("click", () => openHousePartyModal());
    actions.appendChild(partyBtn);

    if (state.isOwner) {
      const buildBtn = createEl(
        "button",
        `poh-btn ${state.buildMode ? "poh-btn-active" : "poh-btn-gold"}`
      );
      buildBtn.type = "button";
      buildBtn.append(
        createPixelIconEl("hammer", 2),
        createEl("span", "", state.buildMode ? "Exit Build Mode" : "🔨 Build Mode")
      );
      buildBtn.addEventListener("click", () => {
        state.buildMode = !state.buildMode;
        if (state.buildMode) audio.playHammerClank();
        syncEngineScene();
        renderControlsOnly();
      });
      actions.appendChild(buildBtn);

      if (state.buildMode || state.dirty) {
        const saveBtn = createEl("button", "poh-btn poh-btn-green");
        saveBtn.type = "button";
        saveBtn.id = "pohSaveBtn";
        saveBtn.disabled = state.saving;
        const cost = computePendingRoomCost();
        saveBtn.textContent = state.saving
          ? "Saving..."
          : cost > 0
            ? `💾 Save (-🪙 ${cost})`
            : "💾 Save Estate";
        saveBtn.addEventListener("click", () => saveEstate());
        actions.appendChild(saveBtn);
      }
    } else {
      const backBtn = createEl("button", "poh-btn poh-btn-gold");
      backBtn.type = "button";
      backBtn.textContent = "← Return to My House";
      backBtn.addEventListener("click", () => loadHouse(""));
      actions.appendChild(backBtn);

      const likeBtn = createEl(
        "button",
        `poh-btn ${state.house?.viewerLiked ? "poh-btn-active" : "poh-btn-green"}`
      );
      likeBtn.type = "button";
      likeBtn.append(
        createPixelIconEl("star", 2),
        createEl("span", "", state.house?.viewerLiked ? `Liked (${state.house.likes_count})` : `⭐ Like House (${state.house?.likes_count ?? 0})`)
      );
      likeBtn.addEventListener("click", () => toggleLikeCurrentHost());
      actions.appendChild(likeBtn);
    }

    const muteBtn = createEl("button", "poh-btn");
    muteBtn.type = "button";
    muteBtn.append(
      createPixelIconEl("sound", 2),
      createEl("span", "", audio.isMuted() ? "Muted" : "Sound")
    );
    muteBtn.addEventListener("click", () => {
      const muted = audio.toggleMute();
      window.__funengSetViewAudioMuted?.("poh", muted);
      renderHeader();
    });
    actions.appendChild(muteBtn);

    h.append(titleBlock, luxMeter, actions);
  }

  function renderBuildActionBadges() {
    const saveBtn = document.getElementById("pohSaveBtn");
    if (!saveBtn) return;
    const cost = computePendingRoomCost();
    saveBtn.textContent = state.saving
      ? "Saving..."
      : cost > 0
        ? `💾 Save (-🪙 ${cost})`
        : "💾 Save Estate";
  }

  function renderTourBanner() {
    const b = dom.tourBanner;
    b.textContent = "";
    if (state.isOwner || !state.host) {
      b.classList.add("poh-hidden");
      return;
    }
    b.classList.remove("poh-hidden");
    const left = createEl(
      "div",
      "",
      `🎉 House Party Tour Mode (Read-Only) — Visiting ${state.host.display_name} (${state.host.class || ""} #${state.host.class_number || ""}). Tap any item on stage or sign the Guestbook below!`
    );
    left.style.fontWeight = "700";
    left.style.fontSize = "0.9rem";

    const right = createEl("button", "poh-btn poh-btn-gold", "← Return Home");
    right.type = "button";
    right.addEventListener("click", () => loadHouse(""));
    b.append(left, right);
  }

  function renderRoomStrip() {
    const strip = dom.roomStrip;
    strip.textContent = "";

    const layout = getActiveLayout();
    const activeCellIdx = Number.isInteger(layout?.activeCell) ? layout.activeCell : 4;
    const cell = layout?.grid?.[activeCellIdx];
    const roomDef = POH_ROOM_TYPES[cell?.type] || POH_ROOM_TYPES.parlour;
    const catalog = getCatalogMap();

    // Unlocked room tabs across 3x3 grid
    const tabsWrap = createEl("div", "poh-room-tabs");
    (layout?.grid || []).forEach((c, idx) => {
      if (!c) return;
      const rDef = POH_ROOM_TYPES[c.type] || POH_ROOM_TYPES.parlour;
      const btn = createEl(
        "button",
        `poh-room-tab ${idx === activeCellIdx ? "active" : ""}`,
        rDef.name
      );
      btn.type = "button";
      btn.addEventListener("click", () => stepIntoCell(idx));
      tabsWrap.appendChild(btn);
    });

    // Quick interactable chips in Normal Mode (or room hint in Build Mode)
    const rightWrap = createEl("div", "poh-quick-interact");
    if (!state.buildMode) {
      const placedHotspots = roomDef.hotspots.filter((spot) => cell?.items?.[spot.id]?.id);
      if (placedHotspots.length === 0) {
        rightWrap.appendChild(createEl("span", "poh-subtitle", "No furniture placed in this room yet."));
      } else {
        for (const spot of placedHotspots) {
          const itemId = cell.items[spot.id].id;
          const itemName = catalog[itemId]?.name || itemId;
          const icon = itemId === "furn_piano" ? "🎹" : itemId.includes("jellyfish") ? "🪼" : itemId.includes("koi") ? "🎏" : itemId.includes("holo") ? "🛸" : "✨";
          const chip = createEl("button", "poh-chip-btn", `${icon} ${itemName}`);
          chip.type = "button";
          chip.addEventListener("click", () => engine?.commandInteractWithHotspot(spot.id));
          rightWrap.appendChild(chip);
        }
      }
    } else {
      rightWrap.appendChild(
        createEl("span", "poh-subtitle", "🔨 Tap any glowing pedestal on the stage or select a hotspot below.")
      );
    }

    strip.append(tabsWrap, rightWrap);
  }

  function renderBuildDrawer() {
    const drawer = dom.buildDrawer;
    drawer.textContent = "";
    if (!state.isOwner || !state.buildMode) {
      drawer.classList.add("poh-hidden");
      return;
    }
    drawer.classList.remove("poh-hidden");

    const layout = state.draftLayout;
    const activeIdx = Number.isInteger(layout.activeCell) ? layout.activeCell : 4;
    const activeCell = layout.grid[activeIdx] || layout.grid[4];
    const roomDef = POH_ROOM_TYPES[activeCell.type] || POH_ROOM_TYPES.parlour;
    ensureValidHotspotSelection();

    // ---- LEFT COLUMN: 3x3 OSRS Floorplan + Wallpapers/Floors/Sky ----
    const leftCard = createEl("div", "poh-card");

    const mapTitle = createEl("h3", "poh-section-title");
    mapTitle.append(createPixelIconEl("map", 2), createEl("span", "", "3×3 OSRS Estate Floorplan"));
    leftCard.appendChild(mapTitle);

    const gridEl = createEl("div", "poh-grid-3x3");
    for (let i = 0; i < 9; i += 1) {
      const c = layout.grid[i];
      const cellBtn = createEl(
        "button",
        `poh-grid-cell ${c ? "occupied" : "empty"} ${i === activeIdx ? "active" : ""}`
      );
      cellBtn.type = "button";
      if (c) {
        const def = POH_ROOM_TYPES[c.type] || POH_ROOM_TYPES.parlour;
        const itemCount = Object.keys(c.items || {}).length;
        cellBtn.appendChild(createEl("span", "", i === 4 ? `🏠 ${def.name}` : def.name));
        cellBtn.appendChild(createEl("span", "poh-subtitle", `${itemCount} items`));
        cellBtn.addEventListener("click", () => {
          state.pickingCellIdx = null;
          stepIntoCell(i);
        });
      } else {
        cellBtn.appendChild(createEl("span", "", "+ Build Room"));
        cellBtn.addEventListener("click", () => {
          state.pickingCellIdx = state.pickingCellIdx === i ? null : i;
          renderBuildDrawer();
        });
      }
      gridEl.appendChild(cellBtn);
    }
    leftCard.appendChild(gridEl);

    // Inline Room Picker when clicking an empty 3x3 cell
    if (state.pickingCellIdx !== null && !layout.grid[state.pickingCellIdx]) {
      const picker = createEl("div", "poh-room-picker");
      picker.appendChild(createEl("div", "poh-subtitle", `Choose Room Type for Plot #${state.pickingCellIdx + 1}:`));
      for (const rType of Object.values(POH_ROOM_TYPES)) {
        if (rType.id === "parlour") continue;
        const opt = createEl("button", "poh-room-option");
        opt.type = "button";
        const info = createEl("div");
        const titleEl = createEl("div", "", rType.name);
        titleEl.style.fontWeight = "800";
        titleEl.style.fontSize = "0.85rem";
        info.append(titleEl, createEl("div", "poh-subtitle", rType.desc));
        const costBadge = createEl("span", "", `🪙 ${rType.unlockCost}`);
        costBadge.style.color = "#fde047";
        costBadge.style.fontWeight = "800";
        costBadge.style.flexShrink = "0";
        opt.append(info, costBadge);
        opt.addEventListener("click", () => {
          layout.grid[state.pickingCellIdx] = {
            type: rType.id,
            wallpaper: rType.defaultWall,
            floor: rType.defaultFloor,
            sky: "auto",
            items: {}
          };
          layout.activeCell = state.pickingCellIdx;
          state.pickingCellIdx = null;
          state.dirty = true;
          audio.playHammerClank();
          ensureValidHotspotSelection();
          syncEngineScene();
          renderControlsOnly();
        });
        picker.appendChild(opt);
      }
      leftCard.appendChild(picker);
    }

    // Room actions (Remove unbuilt / replace or reset unsaved)
    if (activeIdx !== 4 || state.dirty) {
      const rowActions = createEl("div", "poh-swatch-row");
      if (activeIdx !== 4 && layout.grid[activeIdx]) {
        const isPendingUnsaved = !state.savedLayout?.grid?.[activeIdx];
        const delRoomBtn = createEl(
          "button",
          "poh-btn poh-btn-danger",
          isPendingUnsaved ? "Cancel New Room" : "Demolish Room"
        );
        delRoomBtn.type = "button";
        delRoomBtn.style.minHeight = "36px";
        delRoomBtn.style.fontSize = "0.78rem";
        delRoomBtn.addEventListener("click", () => {
          layout.grid[activeIdx] = null;
          layout.activeCell = 4;
          state.dirty = true;
          audio.playRotateClick();
          ensureValidHotspotSelection();
          syncEngineScene();
          renderControlsOnly();
        });
        rowActions.appendChild(delRoomBtn);
      }
      if (state.dirty) {
        const resetBtn = createEl("button", "poh-btn", "↺ Discard Unsaved");
        resetBtn.type = "button";
        resetBtn.style.minHeight = "36px";
        resetBtn.style.fontSize = "0.78rem";
        resetBtn.addEventListener("click", () => {
          state.draftLayout = cloneLayout(state.savedLayout);
          state.draftPlotName = state.house?.plot_name || "Starter Flat";
          state.dirty = false;
          state.pickingCellIdx = null;
          syncEngineScene();
          renderControlsOnly();
        });
        rowActions.appendChild(resetBtn);
      }
      leftCard.appendChild(rowActions);
    }

    // Wallpapers
    leftCard.appendChild(createEl("h4", "poh-section-title", "🎨 Wallpapers"));
    const wallRow = createEl("div", "poh-swatch-row");
    for (const w of POH_WALLPAPERS) {
      const btn = createEl("button", `poh-swatch-btn ${activeCell.wallpaper === w.id ? "active" : ""}`);
      btn.type = "button";
      const dot = createEl("span", "poh-color-dot");
      dot.style.background = `linear-gradient(180deg, ${w.top}, ${w.bot})`;
      btn.append(dot, createEl("span", "", w.name));
      btn.addEventListener("click", () => {
        activeCell.wallpaper = w.id;
        state.dirty = true;
        audio.playRotateClick();
        syncEngineScene();
        renderControlsOnly();
      });
      wallRow.appendChild(btn);
    }
    leftCard.appendChild(wallRow);

    // Floors
    leftCard.appendChild(createEl("h4", "poh-section-title", "🪵 Floor Textures"));
    const floorRow = createEl("div", "poh-swatch-row");
    for (const f of POH_FLOORS) {
      const btn = createEl("button", `poh-swatch-btn ${activeCell.floor === f.id ? "active" : ""}`);
      btn.type = "button";
      const dot = createEl("span", "poh-color-dot");
      dot.style.background = `linear-gradient(135deg, ${f.c1}, ${f.c2})`;
      btn.append(dot, createEl("span", "", f.name));
      btn.addEventListener("click", () => {
        activeCell.floor = f.id;
        state.dirty = true;
        audio.playRotateClick();
        syncEngineScene();
        renderControlsOnly();
      });
      floorRow.appendChild(btn);
    }
    leftCard.appendChild(floorRow);

    // Window Sky
    leftCard.appendChild(createEl("h4", "poh-section-title", "🪟 Hong Kong Window Sky"));
    const skyRow = createEl("div", "poh-swatch-row");
    for (const [skyVal, skyLabel] of [
      ["auto", "⏰ Auto HK Time"],
      ["day", "☀️ Sunny Day"],
      ["sunset", "🌇 Harbour Sunset"],
      ["night", "🌙 Neon Night"]
    ]) {
      const btn = createEl(
        "button",
        `poh-swatch-btn ${(activeCell.sky || "auto") === skyVal ? "active" : ""}`,
        skyLabel
      );
      btn.type = "button";
      btn.addEventListener("click", () => {
        activeCell.sky = skyVal;
        state.dirty = true;
        audio.playRotateClick();
        syncEngineScene();
        renderControlsOnly();
      });
      skyRow.appendChild(btn);
    }
    leftCard.appendChild(skyRow);

    // ---- RIGHT COLUMN: Hotspots, Rotate & Owned Items Picker ----
    const rightCard = createEl("div", "poh-card");
    const spotTitle = createEl("h3", "poh-section-title");
    spotTitle.append(
      createPixelIconEl("hammer", 2),
      createEl("span", "", `${roomDef.name} — Hotspots & Furniture`)
    );
    rightCard.appendChild(spotTitle);

    const pills = createEl("div", "poh-hotspot-pills");
    for (const spot of roomDef.hotspots) {
      const hasItem = Boolean(activeCell.items?.[spot.id]?.id);
      const pill = createEl(
        "button",
        `poh-hotspot-pill ${spot.id === state.selectedHotspotId ? "active" : ""}`,
        `${hasItem ? "● " : "○ "}${spot.label}`
      );
      pill.type = "button";
      pill.addEventListener("click", () => {
        state.selectedHotspotId = spot.id;
        audio.playRotateClick();
        syncEngineScene();
        renderBuildDrawer();
      });
      pills.appendChild(pill);
    }
    rightCard.appendChild(pills);

    // Selected Hotspot Inspector
    const selectedSpot = roomDef.hotspots.find((h) => h.id === state.selectedHotspotId) || roomDef.hotspots[0];
    const placedEntry = activeCell.items?.[selectedSpot.id] || null;
    const catalog = getCatalogMap();
    const placedItem = placedEntry ? catalog[placedEntry.id] : null;

    const inspector = createEl("div", "poh-hotspot-inspector");
    const inspInfo = createEl("div");
    const inspMain = createEl(
      "div",
      "",
      placedItem
        ? `${selectedSpot.label}: ${placedItem.name} (Angle ${((placedEntry.rot || 0) * 90)}°)`
        : `${selectedSpot.label}: Empty Pedestal`
    );
    inspMain.style.fontWeight = "800";
    inspMain.style.color = placedItem ? "#4ade80" : "#fde047";
    inspInfo.append(
      inspMain,
      createEl("div", "poh-subtitle", "Select any owned item below to place it here.")
    );

    const inspBtns = createEl("div", "poh-actions");
    const rotBtn = createEl("button", "poh-btn poh-btn-primary");
    rotBtn.type = "button";
    rotBtn.disabled = !placedEntry;
    rotBtn.append(createPixelIconEl("rotate", 2), createEl("span", "", "↻ Rotate"));
    rotBtn.addEventListener("click", () => {
      if (!activeCell.items?.[selectedSpot.id]) return;
      activeCell.items[selectedSpot.id].rot = ((activeCell.items[selectedSpot.id].rot || 0) + 1) % 4;
      state.dirty = true;
      audio.playRotateClick();
      syncEngineScene();
      renderControlsOnly();
    });

    const removeBtn = createEl("button", "poh-btn poh-btn-danger", "Remove");
    removeBtn.type = "button";
    removeBtn.disabled = !placedEntry;
    removeBtn.addEventListener("click", () => {
      if (!activeCell.items) return;
      delete activeCell.items[selectedSpot.id];
      state.dirty = true;
      audio.playRotateClick();
      syncEngineScene();
      renderControlsOnly();
    });

    inspBtns.append(rotBtn, removeBtn);
    inspector.append(inspInfo, inspBtns);
    rightCard.appendChild(inspector);

    // Filter tabs for Owned Items
    const filterBar = createEl("div", "poh-filter-bar");
    for (const [fKey, fLabel] of [
      ["all", "All Owned"],
      ["furniture", "🪑 Furniture"],
      ["vehicles", "🛸 Vehicles & UFOs"],
      ["pets", "🐾 Pets & Plushies"],
      ["tech", "💻 Tech & Trophies"]
    ]) {
      const fBtn = createEl(
        "button",
        `poh-swatch-btn ${state.invFilter === fKey ? "active" : ""}`,
        fLabel
      );
      fBtn.type = "button";
      fBtn.addEventListener("click", () => {
        state.invFilter = fKey;
        renderBuildDrawer();
      });
      filterBar.appendChild(fBtn);
    }
    rightCard.appendChild(filterBar);

    // Owned Items Inventory Grid (includes caught Safari Zone Pokemon for Menagerie!)
    const { tokens: safariTokens } = getSafariOwnedCatalog();
    const { tokens: ghTokens } = getGreenhouseOwnedCatalog();
    const ownedSet = new Set([...STARTER_FREE_IDS, ...(getOwnedIds?.() || []), ...safariTokens, ...ghTokens]);
    const invItems = [];
    for (const id of ownedSet) {
      const item = catalog[id];
      const cat = normalizePohCategory(item);
      if (!item || !cat) continue;
      if (state.invFilter === "furniture" && cat !== "furniture") continue;
      if (state.invFilter === "vehicles" && cat !== "vehicles") continue;
      if (state.invFilter === "pets" && cat !== "pets" && cat !== "plushies") continue;
      if (state.invFilter === "tech" && cat !== "tech" && cat !== "trophies") continue;
      invItems.push({ ...item, _pohCat: cat });
    }

    // Prioritize items recommended for the chosen hotspot, then sort by starter/price
    const acceptSet = new Set(selectedSpot.accepts || []);
    invItems.sort((a, b) => {
      const aMatch = acceptSet.has(a._pohCat) ? 0 : 1;
      const bMatch = acceptSet.has(b._pohCat) ? 0 : 1;
      if (aMatch !== bMatch) return aMatch - bMatch;
      return (b.price || 0) - (a.price || 0);
    });

    const invGrid = createEl("div", "poh-inv-grid");
    if (invItems.length === 0) {
      invGrid.appendChild(
        createEl("div", "poh-subtitle", "No owned items in this category yet! Visit the Mega Shop to unlock more.")
      );
    } else {
      for (const item of invItems) {
        const isCurrentlyPlacedHere = placedEntry?.id === item.id;
        const card = createEl("button", `poh-inv-card ${isCurrentlyPlacedHere ? "placed" : ""}`);
        card.type = "button";
        const meta = createEl("div");
        const nm = createEl("div", "", item.name);
        nm.style.fontWeight = "700";
        nm.style.fontSize = "0.8rem";
        const tagText = STARTER_FREE_IDS.includes(item.id)
          ? "Starter Free"
          : `${item._pohCat} · 🪙 ${item.price}`;
        meta.append(nm, createEl("div", "poh-subtitle", tagText));
        card.append(buildItemThumbEl(item), meta);
        card.addEventListener("click", () => {
          if (!activeCell.items) activeCell.items = {};
          activeCell.items[selectedSpot.id] = {
            id: item.id,
            rot: placedEntry?.id === item.id ? placedEntry.rot : selectedSpot.defaultRot || 0
          };
          state.dirty = true;
          audio.playHammerClank();
          syncEngineScene();
          renderControlsOnly();
        });
        invGrid.appendChild(card);
      }
    }
    rightCard.appendChild(invGrid);

    drawer.append(leftCard, rightCard);
  }

  function renderGuestbook() {
    const card = dom.guestbookCard;
    card.textContent = "";

    const title = createEl(
      "h3",
      "poh-section-title",
      state.isOwner
        ? `📖 My OSRS House Guestbook (${state.house?.guestbook?.length || 0})`
        : `📖 Sign ${state.host?.display_name || "Classmate"}'s OSRS Guestbook`
    );
    card.appendChild(title);

    const grid = createEl("div", "poh-guestbook-grid");

    if (!state.isOwner) {
      const left = createEl("div");
      left.appendChild(createEl("div", "poh-subtitle", "Choose a classroom-safe compliment to sign:"));
      const presetWrap = createEl("div", "poh-preset-msgs");
      presetWrap.style.marginTop = "8px";
      for (const msg of POH_GUESTBOOK_PRESETS) {
        const btn = createEl("button", "poh-btn poh-btn-primary", `💬 "${msg}"`);
        btn.type = "button";
        btn.style.minHeight = "38px";
        btn.style.fontSize = "0.82rem";
        btn.addEventListener("click", () => submitGuestbookPreset(msg));
        presetWrap.appendChild(btn);
      }
      left.appendChild(presetWrap);
      grid.appendChild(left);
    }

    const right = createEl("div");
    if (state.isOwner) right.style.gridColumn = "1 / -1";
    const entries = state.house?.guestbook || [];
    const list = createEl("div", "poh-guestbook-list");
    if (entries.length === 0) {
      list.appendChild(createEl("div", "poh-subtitle", "No guestbook signatures yet! Invite classmates with House Party."));
    } else {
      for (const g of entries) {
        const row = createEl("div", "poh-gb-entry");
        const top = createEl("div", "", `${g.visitor_name} (${g.visitor_class || "Student"})`);
        top.style.fontWeight = "800";
        top.style.color = "#fde047";
        const msgEl = createEl("div", "", `"${g.message}"`);
        msgEl.style.marginTop = "2px";
        row.append(top, msgEl);
        list.appendChild(row);
      }
    }
    right.appendChild(list);
    grid.appendChild(right);

    card.appendChild(grid);
  }

  function renderDirectoryModal() {
    const backdrop = dom.modalBackdrop;
    backdrop.textContent = "";
    if (!state.directoryOpen) {
      backdrop.classList.add("poh-hidden");
      return;
    }
    backdrop.classList.remove("poh-hidden");

    const modal = createEl("div", "poh-modal");
    const head = createEl("div", "poh-modal-head");
    const hTitle = createEl("h3", "poh-section-title", "🎉 OSRS House Party — Class 3A & 4A Estates");
    hTitle.style.margin = "0";
    const closeBtn = createEl("button", "poh-btn poh-btn-danger", "✕ Close");
    closeBtn.type = "button";
    closeBtn.addEventListener("click", () => {
      state.directoryOpen = false;
      renderDirectoryModal();
    });
    head.append(hTitle, closeBtn);

    const filters = createEl("div", "poh-directory-filters");
    for (const cls of ["ALL", "3A", "4A"]) {
      const fBtn = createEl(
        "button",
        `poh-swatch-btn ${state.directoryFilterClass === cls ? "active" : ""}`,
        cls === "ALL" ? "All (3A & 4A)" : `Class ${cls}`
      );
      fBtn.type = "button";
      fBtn.addEventListener("click", () => {
        state.directoryFilterClass = cls;
        renderDirectoryModal();
      });
      filters.appendChild(fBtn);
    }

    const searchInput = createEl("input", "poh-search-input");
    searchInput.type = "search";
    searchInput.placeholder = "Search classmate name or estate title...";
    searchInput.value = state.directoryQuery;
    searchInput.addEventListener("input", (e) => {
      state.directoryQuery = e.target.value;
      renderDirectoryListOnly(listWrap);
    });
    filters.appendChild(searchInput);

    const listWrap = createEl("div", "poh-directory-list");
    renderDirectoryListOnly(listWrap);

    modal.append(head, filters, listWrap);
    backdrop.appendChild(modal);
  }

  function renderDirectoryListOnly(listWrap) {
    listWrap.textContent = "";
    if (state.directoryLoading) {
      listWrap.appendChild(createEl("div", "poh-subtitle", "Loading Class 3A & 4A House Party estates..."));
      return;
    }

    const q = state.directoryQuery.trim().toLowerCase();
    const filtered = (state.directoryHouses || []).filter((h) => {
      if (state.directoryFilterClass !== "ALL" && String(h.class || "").toUpperCase() !== state.directoryFilterClass) {
        return false;
      }
      if (!q) return true;
      return (
        String(h.display_name || "").toLowerCase().includes(q) ||
        String(h.plot_name || "").toLowerCase().includes(q)
      );
    });

    if (filtered.length === 0) {
      listWrap.appendChild(createEl("div", "poh-subtitle", "No matching classmate estates found."));
      return;
    }

    for (const h of filtered) {
      const card = createEl("div", `poh-dir-card ${h.isSelf ? "self" : ""}`);
      const leftRow = createEl("div");
      leftRow.style.display = "flex";
      leftRow.style.alignItems = "center";
      leftRow.style.gap = "10px";

      const av = createEl("div", "poh-host-avatar");
      av.innerHTML = renderMiniAvatar(h.gender || "girl", Boolean(h.hasEmperorCrown), {
        hair: h.equipped_hair,
        head: h.equipped_head,
        outfit: h.equipped_outfit,
        accessory: h.equipped_accessory,
        equipped_pet: h.equipped_pet
      });

      const top = createEl("div");
      const title = createEl("div", "", `${h.estate_badge || ""} ${h.plot_name}`);
      title.style.fontWeight = "800";
      title.style.color = "#fde047";
      const sub = createEl("div", "poh-subtitle", `${h.display_name} (${h.class} #${h.class_number})`);
      const stats = createEl(
        "div",
        "poh-subtitle",
        `Luxury: ${h.luxury_score} · Rooms: ${h.rooms_count}/9 · Likes: ${h.likes_count}`
      );
      top.append(title, sub, stats);
      leftRow.append(av, top);

      const btnCol = createEl("div");
      btnCol.style.display = "flex";
      btnCol.style.gap = "6px";
      btnCol.style.flexWrap = "wrap";

      if (typeof onOpenStudentProfile === "function" && h.class && h.class_number != null) {
        const profBtn = createEl("button", "poh-btn", "Profile");
        profBtn.type = "button";
        profBtn.addEventListener("click", () => {
          state.directoryOpen = false;
          renderDirectoryModal();
          onOpenStudentProfile(h.class, h.class_number);
        });
        btnCol.appendChild(profBtn);
      }

      const visitBtn = createEl(
        "button",
        `poh-btn ${h.isSelf ? "poh-btn-gold" : "poh-btn-primary"}`,
        h.isSelf ? "My House" : "Visit Estate"
      );
      visitBtn.type = "button";
      visitBtn.addEventListener("click", () => {
        state.directoryOpen = false;
        renderDirectoryModal();
        loadHouse(h.isSelf ? "" : h.login_id);
      });
      btnCol.appendChild(visitBtn);

      card.append(leftRow, btnCol);
      listWrap.appendChild(card);
    }
  }

  function renderControlsOnly() {
    if (!shellBuilt) return;
    renderHeader();
    renderTourBanner();
    renderRoomStrip();
    renderBuildDrawer();
    renderGuestbook();
    renderDirectoryModal();
  }

  return {
    mount(target = "") {
      if (!container) return;
      state.mounted = true;
      buildShellOnce();
      engine?.start();
      loadHouse(target);
    },
    unmount() {
      state.mounted = false;
      state.directoryOpen = false;
      engine?.stop();
    },
    visitHouse(target) {
      if (!container) return;
      if (!shellBuilt) buildShellOnce();
      engine?.start();
      loadHouse(target);
    }
  };
}
