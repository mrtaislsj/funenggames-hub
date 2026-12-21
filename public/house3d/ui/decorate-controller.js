// 3D Decorate / Arrange Mode Controller (Owner Only)
// Snap-to-grid floor/wall/tabletop placement, green/red collision ghost, floating selection ring,
// 2D Canvas inventory drawer (Furniture + Unlocked Skyline Greenhouse Flora + Safari Pets + Collectibles),
// 3x3 Room Expansion Builder, Undo stack & D1 /api/poh/save persistence. Zero vector markup, zero emojis.

import * as THREE from "three";
import { deepClonePlain } from "../../shared3d/compat-3d.js";
import { createHudIconCanvas } from "../../shared3d/ui/hud-icons2d.js";
import { POH_FLOORS, POH_ROOM_TYPES, POH_WALLPAPERS } from "../../poh/poh-catalog.js";
import { getGreenhousePlantToken, SPECIES_BY_ID as GH_SPECIES_BY_ID } from "../../greenhouse/gh-species.js";
import { SNOWMAN_TROPHY_BY_ID } from "../../snowman/data/sm-themes.js";
import { SAFARI_BY_DEX_ID, SAFARI_RARITIES } from "../../safari/safari-roster.js";
import { checkPadletContent } from "../../padlet/padlet-profanity.js";
import { buildHouseItem3D, getItemFootprint3D } from "../furniture/furniture-registry.js";
import { CatalogThumbObserver2D } from "./catalog-thumbs2d.js";

const STARTER_FREE_IDS = ["furn_piano", "furn_rug", "furn_plant"];
const GRID_STEP = 0.5;
const ROOM_HALF_LIMIT = 4.35;

function snapGrid(val) {
  return Math.max(-ROOM_HALF_LIMIT, Math.min(ROOM_HALF_LIMIT, Math.round(val / GRID_STEP) * GRID_STEP));
}

export class DecorateModeController {
  constructor({ uiRoot, scene, audio, vfx, callbacks, onLayoutPreviewChanged, onSaveCommitted }) {
    this.uiRoot = uiRoot;
    this.scene = scene;
    this.audio = audio;
    this.vfx = vfx;
    this.callbacks = callbacks;
    this.onLayoutPreviewChanged = onLayoutPreviewChanged;
    this.onSaveCommitted = onSaveCommitted;

    this.active = false;
    this.thumbBaker = new CatalogThumbObserver2D();
    this.undoStack = [];
    this.draftLayout = null;
    this.plotName = "";
    this.activeCategory = "all";
    this.activeTab = "inventory"; // 'inventory' | 'theme' | 'rooms'

    this.selectedSlotKey = null;
    this.placingItem = null; // { item, slotKey (if moving existing), ghostGroup, valid, x, z, rot }

    // 3D Grid Helper + Floating Selection Ring + Ghost Root
    this.helperRoot = new THREE.Group();
    this.helperRoot.visible = false;
    this.gridHelper = new THREE.GridHelper(9.0, 18, 0xfbbf24, 0x64748b);
    this.gridHelper.position.y = 0.015;
    if (this.gridHelper.material) {
      this.gridHelper.material.transparent = true;
      this.gridHelper.material.opacity = 0.34;
    }

    this.selectRing = new THREE.Mesh(
      new THREE.RingGeometry(0.58, 0.72, 32),
      new THREE.MeshBasicMaterial({ color: "#fbbf24", side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
    );
    this.selectRing.rotation.x = -Math.PI * 0.5;
    this.selectRing.position.y = 0.03;
    this.selectRing.visible = false;

    this.ghostHolder = new THREE.Group();
    this.ghostMatValid = new THREE.MeshBasicMaterial({
      color: "#34d399",
      transparent: true,
      opacity: 0.55,
      wireframe: false
    });
    this.ghostMatInvalid = new THREE.MeshBasicMaterial({
      color: "#f87171",
      transparent: true,
      opacity: 0.58,
      wireframe: false
    });
    this.helperRoot.add(this.gridHelper, this.selectRing, this.ghostHolder);
    this.scene.add(this.helperRoot);

    this._buildDom();
  }

  _buildDom() {
    this.drawerEl = document.createElement("div");
    this.drawerEl.className = "h3d-decorate-drawer hidden";

    // Top action bar inside Decorate drawer (Selected item actions + Undo + Save)
    this.selectionBar = document.createElement("div");
    this.selectionBar.className = "h3d-selection-bar";

    // Main tab row + body
    this.tabsRow = document.createElement("div");
    this.tabsRow.className = "h3d-drawer-tabs";

    this.bodyEl = document.createElement("div");
    this.bodyEl.className = "h3d-drawer-body";

    this.drawerEl.append(this.selectionBar, this.tabsRow, this.bodyEl);
    this.uiRoot.appendChild(this.drawerEl);
  }

  setActive(active, houseData = null) {
    this.active = Boolean(active);
    this.helperRoot.visible = this.active;
    this.drawerEl.classList.toggle("hidden", !this.active);
    this._clearGhost();
    this.selectedSlotKey = null;
    this.selectRing.visible = false;

    if (this.active && houseData) {
      this.houseData = houseData;
      this.draftLayout = deepClonePlain(houseData.layout);
      this.plotName = houseData.plot_name || "Starter Flat";
      this.undoStack = [];
      this._renderDrawer();
    }
  }

  _pushUndo() {
    if (!this.draftLayout) return;
    this.undoStack.push(deepClonePlain(this.draftLayout));
    if (this.undoStack.length > 16) this.undoStack.shift();
  }

  _buildOwnedInventoryItems() {
    const catalog = this.callbacks.getItemCatalog ? this.callbacks.getItemCatalog() || {} : {};
    const ownedSet = new Set([
      ...STARTER_FREE_IDS,
      ...(this.houseData?.hostOwnedIds || (this.callbacks.getOwnedIds ? this.callbacks.getOwnedIds() : []))
    ]);

    const list = [];
    for (const id of ownedSet) {
      const meta = catalog[id] || SNOWMAN_TROPHY_BY_ID[id];
      if (!meta) continue;
      const cat = meta.category || (meta.slot === "vehicle" ? "vehicles" : meta.slot === "pet" ? "pets" : meta.slot === "furniture" ? "furniture" : "tech");
      if (cat === "fishing" || cat === "note_styles") continue;
      list.push({ id, name: meta.name, category: cat, price: meta.price || 50 });
    }

    // Unlocked Skyline Greenhouse Herbarium Potted Flora (all discovered species!)
    const ghIds = this.houseData?.hostGreenhouseSpecies || [];
    for (const spId of ghIds) {
      const sp = GH_SPECIES_BY_ID[Number(spId)];
      if (!sp) continue;
      list.push({
        id: getGreenhousePlantToken(sp.id),
        name: `${sp.name} (#${sp.num})`,
        category: "flora",
        price: (sp.pohLuxury || 40) * 4
      });
    }

    // Caught Safari Zone Pokemon
    const safariRows = this.houseData?.hostSafariEntries || [];
    for (const row of safariRows) {
      const dexId = Number(row.dex_id);
      const sp = SAFARI_BY_DEX_ID?.[dexId];
      if (!sp) continue;
      const rMeta = SAFARI_RARITIES?.[sp.rarity] || { pohLuxury: 30 };
      list.push({
        id: `pokemon_${dexId}`,
        name: sp.name,
        category: "pets",
        price: (rMeta.pohLuxury || 30) * 4
      });
      if (Number(row.is_shiny) === 1) {
        list.push({
          id: `pokemon_shiny_${dexId}`,
          name: `Shiny ${sp.name}`,
          category: "pets",
          price: (rMeta.pohLuxury || 30) * 4 + 240
        });
      }
    }

    return list;
  }

  _clearGhost() {
    this.placingItem = null;
    while (this.ghostHolder.children.length > 0) {
      this.ghostHolder.remove(this.ghostHolder.children[0]);
    }
  }

  startPlacingNewItem(item) {
    this.audio.playUiTick("tap");
    this._clearGhost();
    this.selectedSlotKey = null;
    this.selectRing.visible = false;

    const preview = buildHouseItem3D(item.id, item);
    if (!preview) return;
    this.ghostHolder.add(preview);
    this.placingItem = {
      item,
      existingSlotKey: null,
      x: 0,
      z: 0,
      rot: 0,
      valid: true
    };
    this.updateGhostPosition(0, 0);
    this._renderSelectionBar();
  }

  selectPlacedSlot(slotKey, worldPos, placedEntry, catalogMeta) {
    if (!this.active) return;
    this.audio.playUiTick("tap");
    this._clearGhost();
    this.selectedSlotKey = slotKey;
    const fp = getItemFootprint3D(placedEntry.id, catalogMeta);
    this.selectRing.scale.setScalar(Math.max(0.8, fp.radius * 1.35));
    this.selectRing.position.set(worldPos.x, 0.035, worldPos.z);
    this.selectRing.visible = true;
    this._renderSelectionBar();
  }

  _checkPlacementValid(candX, candZ, itemId, ignoreSlotKey = null) {
    const cell = this.draftLayout?.grid?.[this.draftLayout.activeCell];
    if (!cell) return false;
    const fp = getItemFootprint3D(itemId);
    if (Math.abs(candX) + fp.halfW * 0.55 > ROOM_HALF_LIMIT + 0.35) return false;
    if (Math.abs(candZ) + fp.halfD * 0.55 > ROOM_HALF_LIMIT + 0.35) return false;
    if (fp.isRug) return true; // Rugs slide cleanly beneath furniture!

    for (const [k, other] of Object.entries(cell.items || {})) {
      if (k === ignoreSlotKey || !other?.id) continue;
      const otherFp = getItemFootprint3D(other.id);
      if (otherFp.isRug) continue;
      const ox = Number.isFinite(other.posX) ? other.posX : 0;
      const oz = Number.isFinite(other.posZ) ? other.posZ : 0;
      const dist = Math.hypot(candX - ox, candZ - oz);
      if (dist < (fp.radius + otherFp.radius) * 0.62) {
        return false;
      }
    }
    return true;
  }

  updateGhostPosition(rawX, rawZ) {
    if (!this.placingItem) return;
    const sx = snapGrid(rawX);
    const sz = snapGrid(rawZ);
    this.placingItem.x = sx;
    this.placingItem.z = sz;
    this.placingItem.valid = this._checkPlacementValid(
      sx,
      sz,
      this.placingItem.item.id,
      this.placingItem.existingSlotKey
    );

    this.ghostHolder.position.set(sx, 0.01, sz);
    this.ghostHolder.rotation.y = (this.placingItem.rot % 4) * (Math.PI * 0.5);

    const ghostMat = this.placingItem.valid ? this.ghostMatValid : this.ghostMatInvalid;
    this.ghostHolder.traverse((child) => {
      if (child.isMesh) {
        child.material = ghostMat;
      }
    });
  }

  commitGhostAtCurrentSpot() {
    if (!this.placingItem) return false;
    if (!this.placingItem.valid) {
      this.audio.playUiTick("error");
      if (typeof this.callbacks.onNotify === "function") {
        this.callbacks.onNotify("Blocked spot — drag to a green clear floor tile!");
      }
      return true;
    }

    const cell = this.draftLayout?.grid?.[this.draftLayout.activeCell];
    if (!cell) return true;
    if (!cell.items) cell.items = {};

    const count = Object.keys(cell.items).length;
    if (!this.placingItem.existingSlotKey && count >= 24) {
      this.audio.playUiTick("error");
      if (typeof this.callbacks.onNotify === "function") {
        this.callbacks.onNotify("Room holds up to 24 items — store an item or expand another room!");
      }
      return true;
    }

    this._pushUndo();
    const slotKey =
      this.placingItem.existingSlotKey ||
      `slot_${Date.now().toString(36).slice(-5)}_${Math.floor(Math.random() * 90 + 10)}`;

    const rot = ((this.placingItem.rot % 4) + 4) % 4;
    cell.items[slotKey] = {
      id: this.placingItem.item.id,
      rot,
      posX: this.placingItem.x,
      posY: 0,
      posZ: this.placingItem.z,
      rotY: Math.round(rot * (Math.PI * 0.5) * 1000) / 1000,
      surfaceSlot: "floor"
    };

    const dropPos = { x: this.placingItem.x, y: 0.05, z: this.placingItem.z };
    this._clearGhost();
    this.selectedSlotKey = slotKey;
    this.audio.playFurniturePlace();
    if (this.vfx) this.vfx.emitPlacementDust(dropPos, 22);

    this.onLayoutPreviewChanged(this.draftLayout);
    this._renderSelectionBar();
    return true;
  }

  _rotateSelectedOrGhost() {
    this.audio.playFurnitureRotate();
    if (this.placingItem) {
      this.placingItem.rot = (this.placingItem.rot + 1) % 4;
      this.updateGhostPosition(this.placingItem.x, this.placingItem.z);
      return;
    }
    const cell = this.draftLayout?.grid?.[this.draftLayout?.activeCell];
    const placed = this.selectedSlotKey ? cell?.items?.[this.selectedSlotKey] : null;
    if (!placed) return;
    this._pushUndo();
    placed.rot = ((Number(placed.rot || 0) + 1) % 4 + 4) % 4;
    placed.rotY = Math.round(placed.rot * (Math.PI * 0.5) * 1000) / 1000;
    this.onLayoutPreviewChanged(this.draftLayout);
  }

  _startMoveSelected(resolvedCoordsMap) {
    const cell = this.draftLayout?.grid?.[this.draftLayout?.activeCell];
    const placed = this.selectedSlotKey ? cell?.items?.[this.selectedSlotKey] : null;
    if (!placed) return;
    const coords = resolvedCoordsMap?.get(this.selectedSlotKey) || { x: placed.posX || 0, z: placed.posZ || 0 };
    const slotKey = this.selectedSlotKey;
    this.selectRing.visible = false;

    const preview = buildHouseItem3D(placed.id, { id: placed.id });
    if (!preview) return;
    this.ghostHolder.add(preview);
    this.placingItem = {
      item: { id: placed.id, name: placed.id },
      existingSlotKey: slotKey,
      x: coords.x,
      z: coords.z,
      rot: placed.rot || 0,
      valid: true
    };
    this.updateGhostPosition(coords.x, coords.z);
    this._renderSelectionBar();
  }

  _storeSelected() {
    const cell = this.draftLayout?.grid?.[this.draftLayout?.activeCell];
    if (!this.selectedSlotKey || !cell?.items?.[this.selectedSlotKey]) return;
    this._pushUndo();
    delete cell.items[this.selectedSlotKey];
    this.selectedSlotKey = null;
    this.selectRing.visible = false;
    this.audio.playUiTick("tap");
    this.onLayoutPreviewChanged(this.draftLayout);
    this._renderSelectionBar();
  }

  _undoLast() {
    if (this.undoStack.length === 0) return;
    this.audio.playUiTick("tap");
    this._clearGhost();
    this.selectedSlotKey = null;
    this.selectRing.visible = false;
    this.draftLayout = this.undoStack.pop();
    this.onLayoutPreviewChanged(this.draftLayout);
    this._renderDrawer();
  }

  async _saveToD1() {
    if (!this.draftLayout) return;
    if (this.plotName) {
      const check = checkPadletContent(this.plotName, { checkEmoji: true });
      if (!check.ok) {
        this.audio.playUiTick("error");
        if (typeof this.callbacks.onNotify === "function") {
          this.callbacks.onNotify(check.warning);
        }
        return;
      }
    }
    await this.onSaveCommitted(this.draftLayout, this.plotName);
  }

  setResolvedCoordsLookup(coordsMap) {
    this._resolvedCoordsMap = coordsMap;
  }

  _renderSelectionBar() {
    this.selectionBar.innerHTML = "";
    const statusSpan = document.createElement("span");
    statusSpan.className = "h3d-sel-status";

    if (this.placingItem) {
      statusSpan.textContent = `Placing: ${this.placingItem.item.name || this.placingItem.item.id} (Tap green floor to drop)`;
    } else if (this.selectedSlotKey) {
      const cell = this.draftLayout?.grid?.[this.draftLayout?.activeCell];
      const itemId = cell?.items?.[this.selectedSlotKey]?.id || "";
      statusSpan.textContent = `Selected: ${itemId}`;
    } else {
      statusSpan.textContent = "Tap any item to Move/Rotate, or pick from Inventory below";
    }
    this.selectionBar.appendChild(statusSpan);

    const btnGroup = document.createElement("div");
    btnGroup.className = "h3d-sel-actions";

    if (this.placingItem || this.selectedSlotKey) {
      if (this.selectedSlotKey && !this.placingItem) {
        const moveBtn = document.createElement("button");
        moveBtn.type = "button";
        moveBtn.className = "ch3d-pill-btn";
        moveBtn.textContent = "Move";
        moveBtn.addEventListener("click", () => this._startMoveSelected(this._resolvedCoordsMap));
        btnGroup.appendChild(moveBtn);
      }

      const rotBtn = document.createElement("button");
      rotBtn.type = "button";
      rotBtn.className = "ch3d-pill-btn";
      rotBtn.append(createHudIconCanvas("rotate", 14), document.createTextNode("Rotate 90"));
      rotBtn.addEventListener("click", () => this._rotateSelectedOrGhost());
      btnGroup.appendChild(rotBtn);

      if (this.selectedSlotKey && !this.placingItem) {
        const storeBtn = document.createElement("button");
        storeBtn.type = "button";
        storeBtn.className = "ch3d-pill-btn";
        storeBtn.append(createHudIconCanvas("store", 14), document.createTextNode("Store"));
        storeBtn.addEventListener("click", () => this._storeSelected());
        btnGroup.appendChild(storeBtn);
      }

      const cancelBtn = document.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.className = "ch3d-pill-btn";
      cancelBtn.textContent = "Cancel";
      cancelBtn.addEventListener("click", () => {
        this._clearGhost();
        this.selectedSlotKey = null;
        this.selectRing.visible = false;
        this._renderSelectionBar();
      });
      btnGroup.appendChild(cancelBtn);
    }

    const undoBtn = document.createElement("button");
    undoBtn.type = "button";
    undoBtn.className = "ch3d-pill-btn";
    undoBtn.disabled = this.undoStack.length === 0;
    undoBtn.textContent = "Undo";
    undoBtn.addEventListener("click", () => this._undoLast());

    const saveBtn = document.createElement("button");
    saveBtn.type = "button";
    saveBtn.className = "ch3d-btn ch3d-btn-gold ch3d-btn-compact";
    saveBtn.textContent = "SAVE HOUSE";
    saveBtn.addEventListener("click", () => this._saveToD1());

    btnGroup.append(undoBtn, saveBtn);
    this.selectionBar.appendChild(btnGroup);
  }

  _renderDrawer() {
    this._renderSelectionBar();
    this.tabsRow.innerHTML = "";
    const mainTabs = [
      { id: "inventory", label: "Place From Inventory" },
      { id: "theme", label: "Walls & Floors" },
      { id: "rooms", label: "3x3 Rooms & Name" }
    ];
    for (const t of mainTabs) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `ch3d-pill-btn${this.activeTab === t.id ? " is-active" : ""}`;
      btn.textContent = t.label;
      btn.addEventListener("click", () => {
        this.audio.playUiTick("tap");
        this.activeTab = t.id;
        this._renderDrawer();
      });
      this.tabsRow.appendChild(btn);
    }

    const shopBtn = document.createElement("button");
    shopBtn.type = "button";
    shopBtn.className = "ch3d-pill-btn";
    shopBtn.textContent = "Open Mega Shop";
    shopBtn.addEventListener("click", () => {
      if (typeof this.callbacks.onOpenShop === "function") this.callbacks.onOpenShop();
    });
    this.tabsRow.appendChild(shopBtn);

    this.bodyEl.innerHTML = "";
    if (this.activeTab === "inventory") {
      this._renderInventoryTab();
    } else if (this.activeTab === "theme") {
      this._renderThemeTab();
    } else {
      this._renderRoomsTab();
    }
  }

  _renderInventoryTab() {
    const catBar = document.createElement("div");
    catBar.className = "h3d-cat-strip";
    const cats = [
      { id: "all", label: "All Owned" },
      { id: "furniture", label: "Furniture" },
      { id: "flora", label: "Greenhouse Flora" },
      { id: "pets", label: "Pets & Safari" },
      { id: "vehicles", label: "Vehicles" },
      { id: "tech", label: "Tech & Trophies" }
    ];
    for (const c of cats) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `ch3d-pill-btn${this.activeCategory === c.id ? " is-active" : ""}`;
      b.textContent = c.label;
      b.addEventListener("click", () => {
        this.audio.playUiTick("tap");
        this.activeCategory = c.id;
        this._renderDrawer();
      });
      catBar.appendChild(b);
    }
    this.bodyEl.appendChild(catBar);

    const allItems = this._buildOwnedInventoryItems();
    const filtered = allItems.filter((it) => {
      if (this.activeCategory === "all") return true;
      if (this.activeCategory === "tech") {
        return it.category === "tech" || it.category === "trophies" || it.category === "plushies";
      }
      return it.category === this.activeCategory;
    });

    const strip = document.createElement("div");
    strip.className = "h3d-catalog-grid";
    if (filtered.length === 0) {
      const empty = document.createElement("div");
      empty.className = "h3d-empty-hint";
      empty.textContent =
        this.activeCategory === "flora"
          ? "Discover botanical species in Skyline Greenhouse to unlock 3D potted plants here!"
          : "No owned items in this category yet — visit the Mega Shop to unlock more!";
      strip.appendChild(empty);
    } else {
      for (const item of filtered) {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "h3d-item-card";
        card.appendChild(this.thumbBaker.createThumbElement(item, 48));
        const lbl = document.createElement("span");
        lbl.className = "h3d-item-name";
        lbl.textContent = item.name;
        card.appendChild(lbl);
        card.addEventListener("click", () => this.startPlacingNewItem(item));
        strip.appendChild(card);
      }
    }
    this.bodyEl.appendChild(strip);
  }

  _renderThemeTab() {
    const cell = this.draftLayout?.grid?.[this.draftLayout.activeCell];
    if (!cell) return;

    const wrap = document.createElement("div");
    wrap.className = "h3d-theme-columns";

    const wallCol = document.createElement("div");
    wallCol.innerHTML = `<strong class="h3d-subhead">Wall Finish</strong>`;
    const wallRow = document.createElement("div");
    wallRow.className = "h3d-swatch-row";
    for (const w of POH_WALLPAPERS) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `ch3d-pill-btn${cell.wallpaper === w.id ? " is-active" : ""}`;
      b.textContent = w.name;
      b.addEventListener("click", () => {
        this._pushUndo();
        cell.wallpaper = w.id;
        this.onLayoutPreviewChanged(this.draftLayout);
        this._renderDrawer();
      });
      wallRow.appendChild(b);
    }
    wallCol.appendChild(wallRow);

    const floorCol = document.createElement("div");
    floorCol.innerHTML = `<strong class="h3d-subhead">Floor Surface</strong>`;
    const floorRow = document.createElement("div");
    floorRow.className = "h3d-swatch-row";
    for (const f of POH_FLOORS) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `ch3d-pill-btn${cell.floor === f.id ? " is-active" : ""}`;
      b.textContent = f.name;
      b.addEventListener("click", () => {
        this._pushUndo();
        cell.floor = f.id;
        this.onLayoutPreviewChanged(this.draftLayout);
        this._renderDrawer();
      });
      floorRow.appendChild(b);
    }
    floorCol.appendChild(floorRow);

    wrap.append(wallCol, floorCol);
    this.bodyEl.appendChild(wrap);
  }

  _renderRoomsTab() {
    const row = document.createElement("div");
    row.className = "h3d-rooms-panel";

    // Estate Name Input (protected by client + server -50 Coins profanity filter)
    const nameBox = document.createElement("div");
    nameBox.className = "h3d-name-box";
    nameBox.innerHTML = `<strong class="h3d-subhead">Estate Signpost Title</strong>`;
    const inp = document.createElement("input");
    inp.type = "text";
    inp.maxLength = 36;
    inp.className = "h3d-text-input";
    inp.value = this.plotName;
    inp.addEventListener("input", () => {
      this.plotName = inp.value;
    });
    nameBox.appendChild(inp);

    // 3x3 Room Grid Selector / Room Builder
    const gridWrap = document.createElement("div");
    gridWrap.className = "h3d-room-grid3x3";
    for (let idx = 0; idx < 9; idx += 1) {
      const cell = this.draftLayout.grid[idx];
      const btn = document.createElement("button");
      btn.type = "button";
      const isCurrent = this.draftLayout.activeCell === idx;
      btn.className = `h3d-grid-cell${cell ? " is-built" : ""}${isCurrent ? " is-current" : ""}`;
      if (cell) {
        const def = POH_ROOM_TYPES[cell.type];
        btn.textContent = def ? def.name : cell.type;
        btn.addEventListener("click", () => {
          this.draftLayout.activeCell = idx;
          this.onLayoutPreviewChanged(this.draftLayout);
          this._renderDrawer();
        });
      } else {
        btn.textContent = "+ Add Room";
        btn.addEventListener("click", () => this._openAddRoomPicker(idx));
      }
      gridWrap.appendChild(btn);
    }

    row.append(nameBox, gridWrap);
    this.bodyEl.appendChild(row);
  }

  _openAddRoomPicker(cellIdx) {
    this.bodyEl.innerHTML = "";
    const picker = document.createElement("div");
    picker.className = "h3d-swatch-row";
    for (const def of Object.values(POH_ROOM_TYPES)) {
      if (def.id === "parlour") continue;
      const b = document.createElement("button");
      b.type = "button";
      b.className = "ch3d-pill-btn";
      b.textContent = `${def.name} (${def.unlockCost} Coins)`;
      b.addEventListener("click", () => {
        this._pushUndo();
        this.draftLayout.grid[cellIdx] = {
          type: def.id,
          wallpaper: def.defaultWall,
          floor: def.defaultFloor,
          sky: "auto",
          items: {}
        };
        this.draftLayout.activeCell = cellIdx;
        this.onLayoutPreviewChanged(this.draftLayout);
        this._renderDrawer();
      });
      picker.appendChild(b);
    }
    this.bodyEl.appendChild(picker);
  }

  dispose() {
    this._clearGhost();
    this.thumbBaker.dispose();
    this.gridHelper.geometry.dispose();
    this.selectRing.geometry.dispose();
    this.selectRing.material.dispose();
    this.ghostMatValid.dispose();
    this.ghostMatInvalid.dispose();
    if (this.helperRoot.parent) this.helperRoot.parent.remove(this.helperRoot);
    if (this.drawerEl.parentNode) this.drawerEl.parentNode.removeChild(this.drawerEl);
  }
}
