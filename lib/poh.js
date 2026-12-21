// Cloudflare D1 Engine for OSRS-Inspired Isometric POH System
import {
  DEFAULT_WARDROBE,
  FURNITURE_BY_ID,
  getStudentGender,
  parseEquippedPokemonId,
  resolveWardrobeItemId,
  SAFARI_BY_DEX_ID,
  SAFARI_RARITIES,
  SHOP_BY_ID
} from "./catalog.js";
import { ensureHubTables, getUserOwnedIds, getUserProfile } from "./db.js";
import { getGreenhouseHerbariumSpeciesIds } from "./greenhouse.js";
import { getGreenhousePlantToken, parseGreenhousePlantToken, SPECIES_BY_ID as GH_SPECIES_BY_ID } from "../public/greenhouse/gh-species.js";
import { SNOWMAN_TROPHY_BY_ID } from "../public/snowman/data/sm-themes.js";
import {
  computeLuxuryScore,
  createDefaultPohLayout,
  getEstateRankForLuxury,
  POH_FLOORS,
  POH_GUESTBOOK_PRESETS,
  POH_ROOM_TYPES,
  POH_WALLPAPERS
} from "../public/poh/poh-catalog.js";
import {
  checkPadletContent,
  EMOJI_REGEX,
  PENALTY_ERROR_MESSAGE
} from "../public/padlet/padlet-profanity.js";

const POH_PROFANITY_FINE = 50;
const VALID_SURFACE_SLOTS = new Set(["floor", "wall", "tabletop", "ceiling"]);
const VALID_ART_STYLES = new Set(["storybook_pbr", "cel_toon", "retro_arcade", "botanical_sunroom", "twilight_glow"]);
const MAX_PLACED_ITEMS_PER_ROOM = 24;

function isViewerCanSee4D(viewerUser) {
  const viewerRole = String(viewerUser?.role || "").trim().toLowerCase();
  const viewerCls = String(viewerUser?.class || "").trim().toUpperCase();
  const isViewerStaff = viewerRole === "admin" || viewerRole === "teacher" || viewerCls === "STAFF";
  return isViewerStaff || viewerCls === "4D";
}

const STARTER_FREE_FURNITURE = new Set(["furn_piano", "furn_rug", "furn_plant"]);
const VALID_WALL_IDS = new Set(POH_WALLPAPERS.map((w) => w.id));
const VALID_FLOOR_IDS = new Set(POH_FLOORS.map((f) => f.id));
const COMBINED_ITEM_LOOKUP = { ...SHOP_BY_ID, ...FURNITURE_BY_ID, ...SNOWMAN_TROPHY_BY_ID };

function buildSafariPohLookup(safariRows = []) {
  const lookup = {};
  const ownedTokens = [];
  for (const row of safariRows || []) {
    const dexId = Number(row.dex_id);
    const sp = SAFARI_BY_DEX_ID[dexId];
    if (!sp) continue;
    const rarityMeta = SAFARI_RARITIES[sp.rarity] || SAFARI_RARITIES.common;
    const baseLuxPrice = (rarityMeta.pohLuxury || 30) * 4;
    const normalToken = `pokemon_${dexId}`;
    lookup[normalToken] = {
      id: normalToken,
      name: sp.name,
      slot: "pet",
      category: "pets",
      price: baseLuxPrice
    };
    ownedTokens.push(normalToken);
    if (Number(row.is_shiny) === 1) {
      const shinyToken = `pokemon_shiny_${dexId}`;
      lookup[shinyToken] = {
        id: shinyToken,
        name: `Shiny ${sp.name}`,
        slot: "pet",
        category: "pets",
        price: baseLuxPrice + 240
      };
      ownedTokens.push(shinyToken);
    }
  }
  return { lookup, ownedTokens };
}

let pohTablesReady = false;

// Skyline Greenhouse: every discovered Herbarium species becomes a placeable potted plant in House.
function buildGreenhousePohLookup(speciesIds = []) {
  const lookup = {};
  const ownedTokens = [];
  for (const rawId of speciesIds || []) {
    const sp = GH_SPECIES_BY_ID[Number(rawId)];
    if (!sp) continue;
    const token = getGreenhousePlantToken(sp.id);
    lookup[token] = { id: token, name: `${sp.name} (Herbarium #${sp.num})`, slot: "furniture", category: "furniture", price: sp.pohLuxury * 4 };
    ownedTokens.push(token);
  }
  return { lookup, ownedTokens };
}

function collectGreenhouseTokensFromLayout(layout) {
  const ids = [];
  for (const cell of layout?.grid || []) {
    for (const placed of Object.values(cell?.items || {})) {
      const sp = parseGreenhousePlantToken(placed?.id);
      if (sp) ids.push(sp.id);
    }
  }
  return ids;
}

export async function ensurePohTables(db) {
  const check = await db
    .prepare(
      "SELECT COUNT(*) AS cnt FROM sqlite_master WHERE type = 'table' AND name IN ('player_houses', 'house_likes', 'house_guestbook')"
    )
    .first();

  if ((check?.cnt ?? 0) < 3) {
    await db.batch([
      db.prepare(`
        CREATE TABLE IF NOT EXISTS player_houses (
          login_id TEXT PRIMARY KEY,
          plot_name TEXT NOT NULL DEFAULT 'Starter Flat',
          luxury_score INTEGER NOT NULL DEFAULT 150,
          likes_count INTEGER NOT NULL DEFAULT 0,
          layout_json TEXT NOT NULL,
          updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
      `),
      db.prepare(`
        CREATE TABLE IF NOT EXISTS house_likes (
          host_login_id TEXT NOT NULL,
          visitor_login_id TEXT NOT NULL,
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY (host_login_id, visitor_login_id)
        )
      `),
      db.prepare(`
        CREATE TABLE IF NOT EXISTS house_guestbook (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          host_login_id TEXT NOT NULL,
          visitor_login_id TEXT NOT NULL,
          visitor_name TEXT NOT NULL,
          visitor_class TEXT DEFAULT '',
          message TEXT NOT NULL,
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
      `)
    ]);
  }
  pohTablesReady = true;
}

async function getOrCreateHouseRow(db, loginId) {
  await ensurePohTables(db);
  let row = await db
    .prepare("SELECT login_id, plot_name, luxury_score, likes_count, layout_json, updated_at FROM player_houses WHERE LOWER(login_id) = LOWER(?)")
    .bind(loginId)
    .first();

  if (!row) {
    const defLayout = createDefaultPohLayout();
    const lux = computeLuxuryScore(defLayout, [], COMBINED_ITEM_LOOKUP);
    const rank = getEstateRankForLuxury(lux);
    await db
      .prepare("INSERT OR IGNORE INTO player_houses (login_id, plot_name, luxury_score, likes_count, layout_json) VALUES (?, ?, ?, 0, ?)")
      .bind(loginId, rank.title, lux, JSON.stringify(defLayout))
      .run();
    row = await db
      .prepare("SELECT login_id, plot_name, luxury_score, likes_count, layout_json, updated_at FROM player_houses WHERE LOWER(login_id) = LOWER(?)")
      .bind(loginId)
      .first();
  }
  return row;
}

export async function getPohHouse(db, viewerUser, targetLoginId = "", targetClass = "", targetClassNumber = "") {
  await Promise.all([ensurePohTables(db), ensureHubTables(db)]);
  const cleanId = String(targetLoginId || "").trim();
  const cleanClass = String(targetClass || "").trim();
  const cleanNum = targetClassNumber === null || targetClassNumber === undefined ? "" : String(targetClassNumber).trim();

  let targetUser = null;
  if (cleanId) {
    targetUser = await db
      .prepare("SELECT login_id, display_name, class, class_number, role FROM users WHERE LOWER(login_id) = LOWER(?)")
      .bind(cleanId)
      .first();
  } else if (cleanClass) {
    targetUser = await db
      .prepare(
        "SELECT login_id, display_name, class, class_number, role FROM users WHERE UPPER(COALESCE(class, '')) = UPPER(?) AND LOWER(COALESCE(CAST(class_number AS TEXT), '')) = LOWER(?) LIMIT 1"
      )
      .bind(cleanClass, cleanNum)
      .first();
  } else {
    targetUser = await db
      .prepare("SELECT login_id, display_name, class, class_number, role FROM users WHERE LOWER(login_id) = LOWER(?)")
      .bind(viewerUser.login_id)
      .first();
  }

  if (!targetUser) {
    return { status: 404, body: { ok: false, error: "Player house not found." } };
  }
  const viewerRole = String(viewerUser?.role || "").trim().toLowerCase();
  const viewerCls = String(viewerUser?.class || "").trim().toUpperCase();
  const targetCls = String(targetUser.class || "").trim().toUpperCase();
  const isViewerStaff = viewerRole === "admin" || viewerRole === "teacher" || viewerCls === "STAFF";
  if (targetCls === "4D" && !isViewerStaff && viewerCls !== "4D") {
    return { status: 404, body: { ok: false, error: "Player house not found." } };
  }

  const [houseRow, hostProfile, hostOwnedIds, hostSafariRes, likeRow, guestbookRes] = await Promise.all([
    getOrCreateHouseRow(db, targetUser.login_id),
    getUserProfile(db, targetUser.login_id),
    getUserOwnedIds(db, targetUser.login_id),
    db
      .prepare("SELECT dex_id, biome_id, is_shiny, catch_count FROM safari_dex WHERE login_id = ? ORDER BY dex_id ASC")
      .bind(targetUser.login_id)
      .all(),
    db
      .prepare("SELECT 1 AS liked FROM house_likes WHERE LOWER(host_login_id) = LOWER(?) AND LOWER(visitor_login_id) = LOWER(?)")
      .bind(targetUser.login_id, viewerUser.login_id)
      .first(),
    db
      .prepare(
        "SELECT id, visitor_login_id, visitor_name, visitor_class, message, created_at FROM house_guestbook WHERE LOWER(host_login_id) = LOWER(?) ORDER BY created_at DESC, id DESC LIMIT 20"
      )
      .bind(targetUser.login_id)
      .all()
  ]);

  let layout = createDefaultPohLayout();
  try {
    const parsed = JSON.parse(houseRow.layout_json);
    if (parsed && Array.isArray(parsed.grid) && parsed.grid.length === 9) {
      layout = parsed;
    }
  } catch {
    layout = createDefaultPohLayout();
  }

  const isOwner = targetUser.login_id.toLowerCase() === viewerUser.login_id.toLowerCase();
  const rank = getEstateRankForLuxury(houseRow.luxury_score);
  const hostGreenhouseSpecies = isOwner ? await getGreenhouseHerbariumSpeciesIds(db, targetUser.login_id) : undefined;
  const placedGreenhouseSpecies = collectGreenhouseTokensFromLayout(layout);

  return {
    status: 200,
    body: {
      ok: true,
      isOwner,
      host: {
        login_id: targetUser.login_id,
        display_name: targetUser.display_name,
        class: targetUser.class,
        class_number: targetUser.class_number,
        gender: getStudentGender(targetUser.class, targetUser.class_number, targetUser.role),
        equipped_hair: hostProfile.equipped_hair,
        equipped_head: hostProfile.equipped_head,
        equipped_torso: hostProfile.equipped_torso,
        equipped_legs: hostProfile.equipped_legs,
        equipped_shoes: hostProfile.equipped_shoes,
        equipped_waist: hostProfile.equipped_waist,
        equipped_outfit: hostProfile.equipped_outfit,
        equipped_gloves: hostProfile.equipped_gloves,
        equipped_neck: hostProfile.equipped_neck,
        equipped_eyewear: hostProfile.equipped_eyewear,
        equipped_facewear: hostProfile.equipped_facewear,
        equipped_rings: hostProfile.equipped_rings,
        equipped_accessory: hostProfile.equipped_accessory,
        equipped_handheld: hostProfile.equipped_handheld,
        equipped_shoulder: hostProfile.equipped_shoulder,
        equipped_aura: hostProfile.equipped_aura,
        equipped_pet: hostProfile.equipped_pet || null,
        wardrobe_styles: hostProfile.wardrobe_styles || {},
        hasEmperorCrown: hostOwnedIds.includes("emperor_crown")
      },
      house: {
        plot_name: houseRow.plot_name || rank.title,
        estate_title: rank.title,
        estate_badge: rank.badge,
        luxury_score: houseRow.luxury_score,
        likes_count: houseRow.likes_count,
        viewerLiked: Boolean(likeRow),
        layout,
        guestbook: guestbookRes.results || [],
        hostOwnedIds: isOwner ? hostOwnedIds : undefined,
        hostSafariEntries: isOwner ? hostSafariRes.results || [] : undefined,
        hostGreenhouseSpecies,
        placedGreenhouseSpecies
      }
    }
  };
}

export async function savePohHouse(db, user, payload = {}) {
  await Promise.all([ensurePohTables(db), ensureHubTables(db)]);
  const existingRow = await getOrCreateHouseRow(db, user.login_id);
  let prevLayout = createDefaultPohLayout();
  try {
    const parsed = JSON.parse(existingRow.layout_json);
    if (parsed && Array.isArray(parsed.grid) && parsed.grid.length === 9) prevLayout = parsed;
  } catch {
    prevLayout = createDefaultPohLayout();
  }

  const incoming = payload.layout;
  if (!incoming || !Array.isArray(incoming.grid) || incoming.grid.length !== 9) {
    return { status: 400, body: { ok: false, error: "Invalid 3x3 estate layout." } };
  }

  const [rawOwnedIds, safariRes, ghSpeciesIds] = await Promise.all([
    getUserOwnedIds(db, user.login_id),
    db.prepare("SELECT dex_id, is_shiny FROM safari_dex WHERE login_id = ?").bind(user.login_id).all(),
    getGreenhouseHerbariumSpeciesIds(db, user.login_id)
  ]);
  const { lookup: safariLookup, ownedTokens: safariOwnedTokens } = buildSafariPohLookup(safariRes.results || []);
  const { lookup: ghLookup, ownedTokens: ghOwnedTokens } = buildGreenhousePohLookup(ghSpeciesIds);
  const fullLookup = { ...COMBINED_ITEM_LOOKUP, ...safariLookup, ...ghLookup };
  const ownedSet = new Set([...rawOwnedIds, ...safariOwnedTokens, ...ghOwnedTokens]);
  const sanitizedGrid = [];
  let newRoomCoinCost = 0;

  for (let i = 0; i < 9; i += 1) {
    const cell = incoming.grid[i];
    const prevCell = prevLayout.grid[i];

    if (!cell) {
      // Protect center Entrance Parlour (index 4) from deletion
      if (i === 4) {
        sanitizedGrid.push(prevCell || createDefaultPohLayout().grid[4]);
      } else {
        sanitizedGrid.push(null);
      }
      continue;
    }

    const roomDef = POH_ROOM_TYPES[cell.type];
    if (!roomDef) {
      return { status: 400, body: { ok: false, error: `Unknown room type at cell ${i}.` } };
    }

    // Charge room unlock cost only if this cell was previously empty
    if (!prevCell && roomDef.unlockCost > 0) {
      newRoomCoinCost += roomDef.unlockCost;
    }

    const wall = VALID_WALL_IDS.has(cell.wallpaper) ? cell.wallpaper : roomDef.defaultWall;
    const floor = VALID_FLOOR_IDS.has(cell.floor) ? cell.floor : roomDef.defaultFloor;
    const sky = ["auto", "day", "sunset", "night"].includes(cell.sky) ? cell.sky : "auto";

    const validHotspotIds = new Set(roomDef.hotspots.map((h) => h.id));
    const cleanItems = {};
    if (cell.items && typeof cell.items === "object") {
      let roomItemCount = 0;
      for (const [spotId, placed] of Object.entries(cell.items)) {
        const isFree3DSlot = /^slot_[a-z0-9_]{1,24}$/i.test(spotId);
        if ((!validHotspotIds.has(spotId) && !isFree3DSlot) || !placed || !placed.id) continue;
        if (roomItemCount >= MAX_PLACED_ITEMS_PER_ROOM) break;
        const itemId = String(placed.id).trim();
        if (!fullLookup[itemId]) {
          const ghSp = parseGreenhousePlantToken(itemId);
          if (ghSp) {
            return {
              status: 403,
              body: { ok: false, error: `Discover "${ghSp.name}" in Skyline Greenhouse before placing it in your House!` }
            };
          }
          continue;
        }
        if (!STARTER_FREE_FURNITURE.has(itemId) && !ownedSet.has(itemId)) {
          const isPoke = itemId.startsWith("pokemon_");
          return {
            status: 403,
            body: {
              ok: false,
              error: isPoke
                ? `Catch "${fullLookup[itemId].name}" in the 3D Safari Zone before placing it in your Menagerie!`
                : `Buy "${fullLookup[itemId].name}" in the Mega Shop before placing it!`
            }
          };
        }
        const rot = Number.isInteger(Number(placed.rot)) ? ((Number(placed.rot) % 4) + 4) % 4 : 0;
        const cleanEntry = { id: itemId, rot };
        if (Number.isFinite(placed.posX)) cleanEntry.posX = Math.max(-8, Math.min(8, Math.round(Number(placed.posX) * 100) / 100));
        if (Number.isFinite(placed.posY)) cleanEntry.posY = Math.max(0, Math.min(5, Math.round(Number(placed.posY) * 100) / 100));
        if (Number.isFinite(placed.posZ)) cleanEntry.posZ = Math.max(-8, Math.min(8, Math.round(Number(placed.posZ) * 100) / 100));
        if (Number.isFinite(placed.rotY)) cleanEntry.rotY = Math.round(Number(placed.rotY) * 1000) / 1000;
        if (typeof placed.surfaceSlot === "string" && VALID_SURFACE_SLOTS.has(placed.surfaceSlot)) {
          cleanEntry.surfaceSlot = placed.surfaceSlot;
        }
        if (typeof placed.styleId === "string" && VALID_ART_STYLES.has(placed.styleId)) {
          cleanEntry.styleId = placed.styleId;
        }
        cleanItems[spotId] = cleanEntry;
        roomItemCount += 1;
      }
    }

    const roomRecord = {
      type: roomDef.id,
      wallpaper: wall,
      floor,
      sky,
      items: cleanItems
    };
    if (typeof cell.artStyle === "string" && VALID_ART_STYLES.has(cell.artStyle)) {
      roomRecord.artStyle = cell.artStyle;
    }
    sanitizedGrid.push(roomRecord);
  }

  // Enforce trilingual profanity & -50 Coins penalty on custom house/signpost names
  const rawCustomName = typeof payload.plotName === "string" ? payload.plotName.trim().slice(0, 36) : "";
  if (rawCustomName) {
    const check = checkPadletContent(rawCustomName, { checkEmoji: true });
    if (!check.ok) {
      const userRole = String(user?.role || "").trim().toLowerCase();
      const userCls = String(user?.class || "").trim().toUpperCase();
      const isStaff = userRole === "admin" || userRole === "teacher" || userCls === "STAFF";
      let nextPoints = user?.points ?? 0;
      if (!isStaff) {
        await db
          .prepare("UPDATE users SET points = MAX(0, COALESCE(points, 0) - ?) WHERE LOWER(login_id) = LOWER(?)")
          .bind(POH_PROFANITY_FINE, user.login_id)
          .run();
        const afterFine = await db
          .prepare("SELECT points FROM users WHERE LOWER(login_id) = LOWER(?)")
          .bind(user.login_id)
          .first();
        nextPoints = afterFine?.points ?? 0;
      }
      return {
        status: 400,
        body: {
          ok: false,
          penalized: !isStaff,
          fine: isStaff ? 0 : POH_PROFANITY_FINE,
          points: nextPoints,
          error: PENALTY_ERROR_MESSAGE
        }
      };
    }
  }

  // Deduct room expansion coins atomically if building a new room
  if (newRoomCoinCost > 0) {
    const deduct = await db
      .prepare("UPDATE users SET points = COALESCE(points, 0) - ? WHERE LOWER(login_id) = LOWER(?) AND COALESCE(points, 0) >= ?")
      .bind(newRoomCoinCost, user.login_id, newRoomCoinCost)
      .run();
    if (!deduct.meta || deduct.meta.changes === 0) {
      return { status: 400, body: { ok: false, error: `Not enough coins! Need ${newRoomCoinCost} Coins to unlock this room.` } };
    }
  }

  const activeCell =
    Number.isInteger(Number(incoming.activeCell)) && sanitizedGrid[Number(incoming.activeCell)]
      ? Number(incoming.activeCell)
      : 4;

  const finalLayout = { version: 1, activeCell, grid: sanitizedGrid };
  const luxuryScore = computeLuxuryScore(finalLayout, Array.from(ownedSet), fullLookup);
  const rank = getEstateRankForLuxury(luxuryScore);
  const strippedCustomName = rawCustomName.replace(new RegExp(EMOJI_REGEX.source, "gu"), "").trim();
  const plotName = strippedCustomName || rank.title;

  await db
    .prepare(
      "UPDATE player_houses SET plot_name = ?, luxury_score = ?, layout_json = ?, updated_at = CURRENT_TIMESTAMP WHERE LOWER(login_id) = LOWER(?)"
    )
    .bind(plotName, luxuryScore, JSON.stringify(finalLayout), user.login_id)
    .run();

  const updatedUser = await db
    .prepare("SELECT points FROM users WHERE LOWER(login_id) = LOWER(?)")
    .bind(user.login_id)
    .first();

  return {
    status: 200,
    body: {
      ok: true,
      points: updatedUser?.points ?? user.points ?? 0,
      coinsSpent: newRoomCoinCost,
      plot_name: plotName,
      estate_title: rank.title,
      estate_badge: rank.badge,
      luxury_score: luxuryScore,
      layout: finalLayout
    }
  };
}

export async function addPokemonToPohMenagerie(db, user, { itemId } = {}) {
  await Promise.all([ensurePohTables(db), ensureHubTables(db)]);
  const parsed = parseEquippedPokemonId(itemId);
  if (!parsed) {
    return { status: 400, body: { ok: false, error: "Invalid Safari Pokemon ID." } };
  }

  // Primary-key check on safari_dex
  const dexRow = await db
    .prepare("SELECT dex_id, is_shiny FROM safari_dex WHERE login_id = ? AND dex_id = ?")
    .bind(user.login_id, parsed.dexId)
    .first();
  if (!dexRow) {
    return { status: 403, body: { ok: false, error: `Catch ${parsed.species.name} in the 3D Safari Zone first!` } };
  }
  if (parsed.isShiny && Number(dexRow.is_shiny) !== 1) {
    return { status: 403, body: { ok: false, error: `Catch Shiny ${parsed.species.name} in the 3D Safari Zone first!` } };
  }

  const [existingRow, rawOwnedIds, safariRes] = await Promise.all([
    getOrCreateHouseRow(db, user.login_id),
    getUserOwnedIds(db, user.login_id),
    db.prepare("SELECT dex_id, is_shiny FROM safari_dex WHERE login_id = ?").bind(user.login_id).all()
  ]);

  let layout = createDefaultPohLayout();
  try {
    const p = JSON.parse(existingRow.layout_json);
    if (p && Array.isArray(p.grid) && p.grid.length === 9) layout = p;
  } catch {
    layout = createDefaultPohLayout();
  }

  let menagerieIdx = layout.grid.findIndex((c) => c && c.type === "menagerie_courtyard");
  if (menagerieIdx === -1) {
    // Open a Menagerie Courtyard sanctuary on the first empty neighbor cell
    const preferredOrder = [1, 5, 3, 7, 0, 2, 6, 8];
    const emptyIdx = preferredOrder.find((idx) => !layout.grid[idx]);
    if (emptyIdx !== undefined) {
      const mDef = POH_ROOM_TYPES.menagerie_courtyard;
      layout.grid[emptyIdx] = {
        type: "menagerie_courtyard",
        wallpaper: mDef.defaultWall,
        floor: mDef.defaultFloor,
        sky: "day",
        items: {}
      };
      menagerieIdx = emptyIdx;
    } else {
      // Fallback to central parlour pet nook if all 9 estate rooms are already built without a courtyard
      menagerieIdx = 4;
    }
  }

  const targetCell = layout.grid[menagerieIdx];
  const roomDef = POH_ROOM_TYPES[targetCell.type] || POH_ROOM_TYPES.menagerie_courtyard;
  if (!targetCell.items || typeof targetCell.items !== "object") {
    targetCell.items = {};
  }

  const petHotspots = roomDef.hotspots.filter((h) => (h.accepts || []).includes("pets"));
  const candidateSpots = petHotspots.length > 0 ? petHotspots : roomDef.hotspots;

  // Check if this exact Pokemon token is already placed in this room
  let chosenSpot = candidateSpots.find((h) => targetCell.items[h.id]?.id === parsed.token);
  if (!chosenSpot) {
    chosenSpot = candidateSpots.find((h) => !targetCell.items[h.id]?.id);
  }
  if (!chosenSpot) {
    // Cycle a pet spot deterministically by dexId so multiple placements populate across the sanctuary
    chosenSpot = candidateSpots[parsed.dexId % candidateSpots.length] || candidateSpots[0];
  }

  targetCell.items[chosenSpot.id] = {
    id: parsed.token,
    rot: chosenSpot.defaultRot || 0
  };
  layout.activeCell = menagerieIdx;

  const { lookup: safariLookup, ownedTokens: safariOwnedTokens } = buildSafariPohLookup(safariRes.results || []);
  const fullLookup = { ...COMBINED_ITEM_LOOKUP, ...safariLookup };
  const allOwned = [...rawOwnedIds, ...safariOwnedTokens];
  const luxuryScore = computeLuxuryScore(layout, allOwned, fullLookup);
  const rank = getEstateRankForLuxury(luxuryScore);
  const plotName = existingRow.plot_name || rank.title;

  await db
    .prepare(
      "UPDATE player_houses SET plot_name = ?, luxury_score = ?, layout_json = ?, updated_at = CURRENT_TIMESTAMP WHERE LOWER(login_id) = LOWER(?)"
    )
    .bind(plotName, luxuryScore, JSON.stringify(layout), user.login_id)
    .run();

  return {
    status: 200,
    body: {
      ok: true,
      placedToken: parsed.token,
      displayName: parsed.displayName,
      roomName: roomDef.name,
      spotId: chosenSpot.id,
      spotLabel: chosenSpot.label,
      activeCell: menagerieIdx,
      luxury_score: luxuryScore,
      layout
    }
  };
}

export async function getPohDirectory(db, viewerUser) {
  await Promise.all([ensurePohTables(db), ensureHubTables(db)]);
  const canSee4D = isViewerCanSee4D(viewerUser);
  const hiddenClause = canSee4D ? "" : " AND UPPER(TRIM(COALESCE(u.class, ''))) != '4D'";
  const { results } = await db
    .prepare(
      `SELECT u.login_id, u.display_name, u.class, u.class_number,
              h.plot_name, h.luxury_score, h.likes_count, h.layout_json,
              p.equipped_pet, p.equipped_hair, p.equipped_head, p.equipped_torso, p.equipped_legs, p.equipped_shoes,
              p.equipped_waist, p.equipped_outfit, p.equipped_gloves, p.equipped_neck, p.equipped_eyewear,
              p.equipped_facewear, p.equipped_rings, p.equipped_accessory, p.equipped_handheld, p.equipped_shoulder, p.equipped_aura,
              EXISTS(SELECT 1 FROM user_inventory inv WHERE LOWER(inv.login_id) = LOWER(u.login_id) AND inv.item_id = 'emperor_crown') AS has_crown,
              EXISTS(SELECT 1 FROM house_likes hl WHERE LOWER(hl.host_login_id) = LOWER(u.login_id) AND LOWER(hl.visitor_login_id) = LOWER(?)) AS viewer_liked
       FROM users u
       LEFT JOIN player_houses h ON LOWER(h.login_id) = LOWER(u.login_id)
       LEFT JOIN user_profiles p ON LOWER(p.login_id) = LOWER(u.login_id)
       WHERE COALESCE(LOWER(u.role), 'student') NOT IN ('admin', 'teacher')
         AND LOWER(COALESCE(u.class, '')) != 'staff'
         AND (UPPER(u.class) LIKE '3%' OR UPPER(u.class) LIKE '4%')${hiddenClause}
       ORDER BY COALESCE(h.luxury_score, 150) DESC, COALESCE(h.likes_count, 0) DESC, u.class ASC, CAST(u.class_number AS INTEGER) ASC
       LIMIT 60`
    )
    .bind(viewerUser.login_id)
    .all();

  const houses = (results || []).map((row) => {
    let roomsCount = 1;
    if (row.layout_json) {
      try {
        const parsed = JSON.parse(row.layout_json);
        if (Array.isArray(parsed?.grid)) {
          roomsCount = parsed.grid.filter(Boolean).length || 1;
        }
      } catch {
        roomsCount = 1;
      }
    }
    const lux = Number(row.luxury_score ?? 150);
    const rank = getEstateRankForLuxury(lux);
    return {
      login_id: row.login_id,
      display_name: row.display_name,
      class: row.class,
      class_number: row.class_number,
      gender: getStudentGender(row.class, row.class_number, "student"),
      equipped_pet: row.equipped_pet || null,
      equipped_hair: resolveWardrobeItemId(row.equipped_hair) || DEFAULT_WARDROBE.hair,
      equipped_head: resolveWardrobeItemId(row.equipped_head) || DEFAULT_WARDROBE.head,
      equipped_torso: resolveWardrobeItemId(row.equipped_torso) || DEFAULT_WARDROBE.torso,
      equipped_legs: resolveWardrobeItemId(row.equipped_legs) || DEFAULT_WARDROBE.legs,
      equipped_shoes: resolveWardrobeItemId(row.equipped_shoes) || DEFAULT_WARDROBE.shoes,
      equipped_waist: resolveWardrobeItemId(row.equipped_waist) || DEFAULT_WARDROBE.waist,
      equipped_outfit: resolveWardrobeItemId(row.equipped_outfit) || DEFAULT_WARDROBE.full_outfit,
      equipped_gloves: resolveWardrobeItemId(row.equipped_gloves) || DEFAULT_WARDROBE.gloves,
      equipped_neck: resolveWardrobeItemId(row.equipped_neck) || DEFAULT_WARDROBE.neck,
      equipped_eyewear: resolveWardrobeItemId(row.equipped_eyewear) || DEFAULT_WARDROBE.eyewear,
      equipped_facewear: resolveWardrobeItemId(row.equipped_facewear) || DEFAULT_WARDROBE.facewear,
      equipped_rings: resolveWardrobeItemId(row.equipped_rings) || DEFAULT_WARDROBE.rings,
      equipped_accessory: resolveWardrobeItemId(row.equipped_accessory) || DEFAULT_WARDROBE.cape,
      equipped_handheld: resolveWardrobeItemId(row.equipped_handheld) || DEFAULT_WARDROBE.handheld,
      equipped_shoulder: resolveWardrobeItemId(row.equipped_shoulder) || DEFAULT_WARDROBE.shoulder,
      equipped_aura: resolveWardrobeItemId(row.equipped_aura) || DEFAULT_WARDROBE.aura,
      hasEmperorCrown: Boolean(row.has_crown),
      plot_name: row.plot_name || rank.title,
      estate_badge: rank.badge,
      luxury_score: lux,
      likes_count: Number(row.likes_count ?? 0),
      rooms_count: roomsCount,
      viewerLiked: Boolean(row.viewer_liked),
      isSelf: row.login_id.toLowerCase() === viewerUser.login_id.toLowerCase()
    };
  });

  return { status: 200, body: { ok: true, houses } };
}

export async function likePohHouse(db, visitorUser, { hostLoginId } = {}) {
  await ensurePohTables(db);
  const hostId = String(hostLoginId || "").trim();
  if (!hostId) {
    return { status: 400, body: { ok: false, error: "hostLoginId is required." } };
  }
  if (hostId.toLowerCase() === visitorUser.login_id.toLowerCase()) {
    return { status: 400, body: { ok: false, error: "You cannot like your own house!" } };
  }

  const hostUser = await db
    .prepare("SELECT login_id, class FROM users WHERE LOWER(login_id) = LOWER(?)")
    .bind(hostId)
    .first();
  if (!hostUser || (String(hostUser.class || "").trim().toUpperCase() === "4D" && !isViewerCanSee4D(visitorUser))) {
    return { status: 404, body: { ok: false, error: "Host house not found." } };
  }

  await getOrCreateHouseRow(db, hostUser.login_id);

  const insertLike = await db
    .prepare("INSERT OR IGNORE INTO house_likes (host_login_id, visitor_login_id) VALUES (?, ?)")
    .bind(hostUser.login_id, visitorUser.login_id)
    .run();

  if (insertLike.meta && insertLike.meta.changes > 0) {
    await db
      .prepare("UPDATE player_houses SET likes_count = COALESCE(likes_count, 0) + 1 WHERE LOWER(login_id) = LOWER(?)")
      .bind(hostUser.login_id)
      .run();
  }

  const updated = await db
    .prepare("SELECT likes_count FROM player_houses WHERE LOWER(login_id) = LOWER(?)")
    .bind(hostUser.login_id)
    .first();

  return {
    status: 200,
    body: {
      ok: true,
      alreadyLiked: !(insertLike.meta && insertLike.meta.changes > 0),
      likes_count: Number(updated?.likes_count ?? 0)
    }
  };
}

export async function signPohGuestbook(db, visitorUser, { hostLoginId, message } = {}) {
  await ensurePohTables(db);
  const hostId = String(hostLoginId || "").trim();
  const msg = String(message || "").trim();
  if (!hostId) {
    return { status: 400, body: { ok: false, error: "hostLoginId is required." } };
  }
  if (!POH_GUESTBOOK_PRESETS.includes(msg)) {
    return { status: 400, body: { ok: false, error: "Please select one of the preset classroom-safe messages." } };
  }

  const hostUser = await db
    .prepare("SELECT login_id, class FROM users WHERE LOWER(login_id) = LOWER(?)")
    .bind(hostId)
    .first();
  if (!hostUser || (String(hostUser.class || "").trim().toUpperCase() === "4D" && !isViewerCanSee4D(visitorUser))) {
    return { status: 404, body: { ok: false, error: "Host house not found." } };
  }

  await getOrCreateHouseRow(db, hostUser.login_id);

  await db
    .prepare(
      "INSERT INTO house_guestbook (host_login_id, visitor_login_id, visitor_name, visitor_class, message) VALUES (?, ?, ?, ?, ?)"
    )
    .bind(
      hostUser.login_id,
      visitorUser.login_id,
      visitorUser.display_name || visitorUser.login_id,
      visitorUser.class || "",
      msg
    )
    .run();

  const { results } = await db
    .prepare(
      "SELECT id, visitor_login_id, visitor_name, visitor_class, message, created_at FROM house_guestbook WHERE LOWER(host_login_id) = LOWER(?) ORDER BY created_at DESC, id DESC LIMIT 20"
    )
    .bind(hostUser.login_id)
    .all();

  return {
    status: 200,
    body: {
      ok: true,
      guestbook: results || []
    }
  };
}
