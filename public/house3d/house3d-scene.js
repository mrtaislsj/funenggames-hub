// Full 3D Walk-Around Home Interior Scene Orchestrator (public/house3d/house3d-scene.js)
// Seamless 3rd-Person Walk-Around (Sims/OSRS wall cutaway), 1st-Person Stroll, 3D Decorate Mode,
// 100% 3D Furniture + Unlocked Skyline Greenhouse Potted Flora, 3x3 Multi-Room Estate & Visitor Mode.
// Zero vector markup, zero emojis.

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import {
  ART_STYLE_PALETTES,
  formatResidentLabel,
  safeFetchJson,
  TIME_OF_DAY_PRESETS
} from "../shared3d/compat-3d.js";
import { disposeObject3D } from "../shared3d/geometry/world-uv.js";
import { createSkyDomeMesh, setGlobalArtStyle, updateSkyDomeForTime } from "../shared3d/shaders/atmosphere-shaders.js";
import { buildStudentAvatar3D, triggerAvatarWave, updateStudentAvatar3D } from "../shared3d/avatar/student-avatar3d.js";
import { createHudIconCanvas, paintHudIcon } from "../shared3d/ui/hud-icons2d.js";
import { VirtualJoystickController } from "../shared3d/ui/virtual-joystick.js";
import { POH_ROOM_TYPES } from "../poh/poh-catalog.js";
import { buildRoomArchitecture3D, hotspotToRoom3D } from "./rooms/room-architecture.js";
import { updateRoomWallCutaway } from "./rooms/wall-cutaway.js";
import { buildHouseItem3D } from "./furniture/furniture-registry.js";
import { DecorateModeController } from "./ui/decorate-controller.js";
import { VisitorAndDirectoryOverlay } from "./ui/visitor-overlay.js";

const ROOM_STYLE_DEFAULTS = {
  parlour: "storybook_pbr",
  aquarium_zen: "botanical_sunroom",
  garage_hangar: "retro_arcade",
  galactic_arcade: "retro_arcade",
  menagerie_courtyard: "botanical_sunroom",
  trophy_vault: "storybook_pbr"
};

export function createHouse3DController({ host, uiRoot, audio, vfx, qualityPreset, timeOfDay, callbacks }) {
  const scene = new THREE.Scene();
  const todPreset = TIME_OF_DAY_PRESETS[timeOfDay] || TIME_OF_DAY_PRESETS.morning;
  scene.fog = new THREE.FogExp2(todPreset.fogColor, 0.008);

  const skyDome = createSkyDomeMesh(120);
  updateSkyDomeForTime(skyDome, timeOfDay);
  scene.add(skyDome);

  const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.15, 220);
  camera.position.set(0, 8.2, 9.6);

  const hemiLight = new THREE.HemisphereLight(todPreset.hemiSky, todPreset.hemiGround, todPreset.hemiIntensity + 0.15);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(todPreset.sunColor, todPreset.sunIntensity * 0.85);
  dirLight.position.set(12, 18, 10);
  dirLight.castShadow = Boolean(qualityPreset.shadows);
  dirLight.shadow.mapSize.set(qualityPreset.shadowMapSize, qualityPreset.shadowMapSize);
  dirLight.shadow.camera.near = 1;
  dirLight.shadow.camera.far = 55;
  dirLight.shadow.camera.left = -8;
  dirLight.shadow.camera.right = 8;
  dirLight.shadow.camera.top = 8;
  dirLight.shadow.camera.bottom = -8;
  dirLight.shadow.bias = -0.0008;
  scene.add(dirLight);

  const roomRoot = new THREE.Group();
  roomRoot.name = "ActiveInteriorRoom";
  scene.add(roomRoot);

  const itemsRoot = new THREE.Group();
  itemsRoot.name = "PlacedInteriorItems";
  scene.add(itemsRoot);

  const viewerUser = callbacks.getUser ? callbacks.getUser() || {} : {};
  let playerAvatar = buildStudentAvatar3D(viewerUser, { scale: 1.0 });
  playerAvatar.position.set(0, 0, 2.8);
  let playerYaw = Math.PI;
  playerAvatar.rotation.y = playerYaw;
  scene.add(playerAvatar);

  let hostNpcAvatar = null;

  const orbit = new OrbitControls(camera, host.canvasEl);
  orbit.enableDamping = true;
  orbit.dampingFactor = 0.08;
  orbit.maxPolarAngle = Math.PI * 0.46;
  orbit.minDistance = 3.6;
  orbit.maxDistance = 17.5;
  orbit.target.set(0, 1.1, 0);

  let viewMode = "walk3d"; // 'walk3d' | 'stroll1p' | 'decorate'
  let isOwner = true;
  let hostProfile = null;
  let houseState = null;
  let activeLayout = null;
  let fromPlotId = "";
  let currentRoomArch = null;
  let itemAnimators = [];
  let itemPickBoxes = [];
  let resolvedItemCoords = new Map();
  let vfxEmitters = [];
  let walkTarget = null;
  let directoryCache = [];

  // 1st-Person Stroll Look State
  let fpYaw = Math.PI;
  let fpPitch = -0.04;
  let fpDragging = false;
  let fpLastX = 0;
  let fpLastY = 0;
  let fpBobPhase = 0;

  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  let downPos = null;

  const joystick = new VirtualJoystickController(uiRoot);

  const decorateCtrl = new DecorateModeController({
    uiRoot,
    scene,
    audio,
    vfx,
    callbacks,
    onLayoutPreviewChanged: (nextDraft) => {
      activeLayout = nextDraft;
      rebuildActiveRoom3D();
    },
    onSaveCommitted: async (nextLayout, nextPlotName) => {
      const res = await safeFetchJson("/api/poh/save", {
        method: "POST",
        body: { layout: nextLayout, plotName: nextPlotName }
      });
      if (!res.ok || !res.data?.ok) {
        audio.playUiTick("error");
        if (res.data?.penalized && typeof callbacks.onPointsChanged === "function") {
          callbacks.onPointsChanged(res.data.points);
        }
        if (typeof callbacks.onNotify === "function") {
          callbacks.onNotify(res.data?.error || "Could not save room layout.");
        }
        return;
      }
      audio.playPlotPurchaseFanfare();
      houseState.layout = res.data.layout;
      houseState.plot_name = res.data.plot_name;
      houseState.luxury_score = res.data.luxury_score;
      houseState.estate_title = res.data.estate_title;
      activeLayout = houseState.layout;
      if (typeof callbacks.onPointsChanged === "function") {
        callbacks.onPointsChanged(res.data.points);
      }
      refreshTopHud();
      setInteriorMode("walk3d");
      if (typeof callbacks.onNotify === "function") {
        callbacks.onNotify(`Saved ${houseState.plot_name} (Luxury ${houseState.luxury_score})!`);
      }
    }
  });

  const visitorOverlay = new VisitorAndDirectoryOverlay(uiRoot, {
    onWave: () => {
      audio.playWaveEmote();
      triggerAvatarWave(playerAvatar);
      if (vfx) vfx.emitWaveSparkles(playerAvatar.position);
    },
    onLike: async () => {
      if (!hostProfile?.login_id) return;
      const res = await safeFetchJson("/api/poh/like", {
        method: "POST",
        body: { hostLoginId: hostProfile.login_id }
      });
      if (!res.ok || !res.data?.ok) {
        audio.playUiTick("error");
        if (typeof callbacks.onNotify === "function") callbacks.onNotify(res.data?.error || "Could not like house.");
        return;
      }
      audio.playWaveEmote();
      houseState.likes_count = res.data.likes_count;
      houseState.viewerLiked = true;
      visitorOverlay.updateBar({ isOwner, host: hostProfile, house: houseState, directoryList: directoryCache });
    },
    onSignGuestbook: async (message) => {
      if (!hostProfile?.login_id) return;
      const res = await safeFetchJson("/api/poh/guestbook", {
        method: "POST",
        body: { hostLoginId: hostProfile.login_id, message }
      });
      if (!res.ok || !res.data?.ok) {
        audio.playUiTick("error");
        return;
      }
      audio.playWaveEmote();
      houseState.guestbook = res.data.guestbook;
      visitorOverlay.updateBar({ isOwner, host: hostProfile, house: houseState, directoryList: directoryCache });
      visitorOverlay.openGuestbookModal();
    },
    onRequestDirectory: async (done) => {
      const res = await safeFetchJson("/api/poh/directory");
      if (res.ok && Array.isArray(res.data?.houses)) {
        directoryCache = res.data.houses;
      }
      done(directoryCache);
    },
    onVisitTarget: (targetLoginId) => {
      loadHouseData(targetLoginId);
    },
    onNextHouse: async () => {
      if (directoryCache.length === 0) {
        const res = await safeFetchJson("/api/poh/directory");
        if (res.ok && Array.isArray(res.data?.houses)) directoryCache = res.data.houses;
      }
      const others = directoryCache.filter((h) => !h.isSelf);
      if (others.length === 0) return;
      const curIdx = others.findIndex((h) => h.login_id === hostProfile?.login_id);
      const next = others[(curIdx + 1) % others.length];
      if (next) loadHouseData(next.login_id);
    }
  });

  // Top Stationary Native-DPR HUD Bar
  const topHud = document.createElement("div");
  topHud.className = "ch3d-top-hud";

  const leftCard = document.createElement("div");
  leftCard.className = "ch3d-hud-card";
  const backStreetBtn = document.createElement("button");
  backStreetBtn.type = "button";
  backStreetBtn.className = "ch3d-btn ch3d-btn-secondary ch3d-btn-compact";
  backStreetBtn.append(createHudIconCanvas("street", 15), document.createTextNode("MAIN STREET"));
  backStreetBtn.addEventListener("click", () => exitToMainStreet());

  const headerCopy = document.createElement("div");
  headerCopy.className = "ch3d-brand-copy";
  leftCard.append(backStreetBtn, headerCopy);

  // Center Mode Switcher: 3rd-Person Walk | 1st-Person Stroll | 3D Decorate (Owner)
  const modeCard = document.createElement("div");
  modeCard.className = "ch3d-hud-card";

  const btnWalk3d = document.createElement("button");
  btnWalk3d.type = "button";
  btnWalk3d.className = "ch3d-pill-btn is-active";
  btnWalk3d.append(createHudIconCanvas("walk", 15), document.createTextNode("3rd-Person"));
  btnWalk3d.addEventListener("click", () => setInteriorMode("walk3d"));

  const btnStroll1p = document.createElement("button");
  btnStroll1p.type = "button";
  btnStroll1p.className = "ch3d-pill-btn";
  btnStroll1p.append(createHudIconCanvas("first_person", 15), document.createTextNode("1st-Person"));
  btnStroll1p.addEventListener("click", () => setInteriorMode("stroll1p"));

  const btnDecorate = document.createElement("button");
  btnDecorate.type = "button";
  btnDecorate.className = "ch3d-pill-btn";
  btnDecorate.append(createHudIconCanvas("decorate", 15), document.createTextNode("3D Decorate"));
  btnDecorate.addEventListener("click", () => setInteriorMode("decorate"));

  modeCard.append(btnWalk3d, btnStroll1p, btnDecorate);

  // Right Controls: Room Quick Switcher, Art Style, Sound
  const rightCard = document.createElement("div");
  rightCard.className = "ch3d-hud-card";

  const roomSelect = document.createElement("select");
  roomSelect.className = "ch3d-select";
  roomSelect.setAttribute("aria-label", "Active Estate Room");
  roomSelect.addEventListener("change", () => {
    if (!activeLayout) return;
    const nextIdx = Number(roomSelect.value);
    if (activeLayout.grid[nextIdx]) {
      audio.playDoorTransition(true);
      activeLayout.activeCell = nextIdx;
      playerAvatar.position.set(0, 0, 2.5);
      rebuildActiveRoom3D();
      refreshTopHud();
    }
  });

  const styleSelect = document.createElement("select");
  styleSelect.className = "ch3d-select";
  styleSelect.setAttribute("aria-label", "Interior Art Style");
  Object.values(ART_STYLE_PALETTES).forEach((pal) => {
    const opt = document.createElement("option");
    opt.value = pal.id;
    opt.textContent = pal.label;
    styleSelect.appendChild(opt);
  });
  styleSelect.addEventListener("change", () => {
    audio.playUiTick("tap");
    setGlobalArtStyle(styleSelect.value);
  });

  const soundBtn = document.createElement("button");
  soundBtn.type = "button";
  soundBtn.className = "ch3d-icon-btn";
  const soundIcon = createHudIconCanvas(audio.muted ? "sound_off" : "sound_on", 17);
  soundBtn.appendChild(soundIcon);
  soundBtn.addEventListener("click", () => {
    const muted = audio.toggleMuted();
    paintHudIcon(soundIcon, muted ? "sound_off" : "sound_on");
  });

  rightCard.append(roomSelect, styleSelect, soundBtn);
  topHud.append(leftCard, modeCard, rightCard);
  uiRoot.appendChild(topHud);

  function exitToMainStreet() {
    if (typeof callbacks.onBackToCity === "function") {
      callbacks.onBackToCity({ fromPlotId });
    }
  }

  function setInteriorMode(nextMode) {
    if (nextMode === "decorate" && !isOwner) return;
    audio.playUiTick("tap");
    viewMode = nextMode;

    btnWalk3d.classList.toggle("is-active", viewMode === "walk3d");
    btnStroll1p.classList.toggle("is-active", viewMode === "stroll1p");
    btnDecorate.classList.toggle("is-active", viewMode === "decorate");

    playerAvatar.visible = viewMode !== "stroll1p";
    joystick.setVisible(viewMode !== "decorate");
    visitorOverlay.visitorBar.classList.toggle("hidden", viewMode === "decorate");

    if (viewMode === "walk3d") {
      decorateCtrl.setActive(false);
      orbit.enabled = true;
      orbit.target.set(playerAvatar.position.x, 1.05, playerAvatar.position.z);
      camera.position.set(playerAvatar.position.x + 2.8, 7.2, playerAvatar.position.z + 7.4);
    } else if (viewMode === "stroll1p") {
      decorateCtrl.setActive(false);
      orbit.enabled = false;
      fpYaw = playerYaw;
      fpPitch = -0.04;
    } else if (viewMode === "decorate") {
      orbit.enabled = true;
      orbit.target.set(0, 0.5, 0.4);
      camera.position.set(0, 10.6, 8.6);
      decorateCtrl.setActive(true, houseState);
      decorateCtrl.setResolvedCoordsLookup(resolvedItemCoords);
    }
  }

  function refreshTopHud() {
    if (!hostProfile || !houseState || !activeLayout) {
      headerCopy.innerHTML = `<span class="ch3d-kicker">3D HOME INTERIOR</span><strong>Loading Estate...</strong>`;
      return;
    }
    const ownerLabel = formatResidentLabel(hostProfile);
    const activeCell = activeLayout.grid[activeLayout.activeCell] || activeLayout.grid[4];
    const roomDef = POH_ROOM_TYPES[activeCell?.type] || POH_ROOM_TYPES.parlour;
    headerCopy.innerHTML = `<span class="ch3d-kicker">${ownerLabel} \u00B7 LUXURY ${houseState.luxury_score}</span><strong>${houseState.plot_name} \u00B7 ${roomDef.name}</strong>`;

    btnDecorate.style.display = isOwner ? "inline-flex" : "none";

    roomSelect.innerHTML = "";
    activeLayout.grid.forEach((cell, idx) => {
      if (!cell) return;
      const def = POH_ROOM_TYPES[cell.type];
      const opt = document.createElement("option");
      opt.value = String(idx);
      opt.textContent = def ? def.name : `Room ${idx + 1}`;
      if (idx === activeLayout.activeCell) opt.selected = true;
      roomSelect.appendChild(opt);
    });
  }

  function rebuildActiveRoom3D() {
    disposeObject3D(roomRoot);
    roomRoot.clear();
    disposeObject3D(itemsRoot);
    itemsRoot.clear();

    itemAnimators = [];
    itemPickBoxes = [];
    resolvedItemCoords = new Map();
    vfxEmitters = [];

    if (!activeLayout) return;
    const cellIdx = Number.isInteger(activeLayout.activeCell) && activeLayout.grid[activeLayout.activeCell]
      ? activeLayout.activeCell
      : 4;
    const cell = activeLayout.grid[cellIdx] || activeLayout.grid[4];
    if (!cell) return;

    const roomDef = POH_ROOM_TYPES[cell.type] || POH_ROOM_TYPES.parlour;
    const artStyle = cell.artStyle || ROOM_STYLE_DEFAULTS[roomDef.id] || "storybook_pbr";
    setGlobalArtStyle(artStyle);
    styleSelect.value = artStyle;

    currentRoomArch = buildRoomArchitecture3D({
      roomCell: cell,
      cellIndex: cellIdx,
      layoutGrid: activeLayout.grid,
      timeOfDay: host.timeOfDay
    });
    roomRoot.add(currentRoomArch.root);
    vfxEmitters.push(currentRoomArch.sunbeamEmitter);

    // Host NPC avatar welcoming visitors when touring a classmate's home!
    if (hostNpcAvatar) {
      scene.remove(hostNpcAvatar);
      disposeObject3D(hostNpcAvatar);
      hostNpcAvatar = null;
    }
    if (!isOwner && hostProfile) {
      hostNpcAvatar = buildStudentAvatar3D(hostProfile, { scale: 1.0 });
      hostNpcAvatar.position.set(-1.4, 0, -0.8);
      hostNpcAvatar.rotation.y = 0.35;
      scene.add(hostNpcAvatar);
    }

    // Place 100% 3D Furniture, Collectibles & Unlocked Skyline Greenhouse Potted Plants
    const catalog = callbacks.getItemCatalog ? callbacks.getItemCatalog() || {} : {};
    const hotspotById = Object.fromEntries((roomDef.hotspots || []).map((h) => [h.id, h]));

    for (const [slotKey, placed] of Object.entries(cell.items || {})) {
      if (!placed || !placed.id) continue;
      const meta = catalog[placed.id] || { id: placed.id, name: placed.id };
      const meshGroup = buildHouseItem3D(placed.id, meta);
      if (!meshGroup) continue;

      let px = 0;
      let py = 0;
      let pz = 0;
      let rotY = 0;
      if (Number.isFinite(placed.posX) && Number.isFinite(placed.posZ)) {
        px = placed.posX;
        py = Number.isFinite(placed.posY) ? placed.posY : 0;
        pz = placed.posZ;
        rotY = Number.isFinite(placed.rotY) ? placed.rotY : ((Number(placed.rot || 0) % 4) * Math.PI) * 0.5;
      } else if (hotspotById[slotKey]) {
        const mapped = hotspotToRoom3D(hotspotById[slotKey]);
        px = mapped.x;
        pz = mapped.z;
        rotY = ((Number(placed.rot ?? hotspotById[slotKey].defaultRot ?? 0) % 4) * Math.PI) * 0.5;
      }

      meshGroup.position.set(px, py, pz);
      meshGroup.rotation.y = rotY;
      itemsRoot.add(meshGroup);
      resolvedItemCoords.set(slotKey, { x: px, y: py, z: pz });

      if (typeof meshGroup.userData.animateItem === "function") {
        itemAnimators.push(meshGroup.userData.animateItem);
      }
      if (meshGroup.userData.vfxEmitterKind) {
        vfxEmitters.push({
          kind: meshGroup.userData.vfxEmitterKind,
          x: px,
          y: py + 0.25,
          z: pz,
          colorHex: meshGroup.userData.vfxColorHex
        });
      }

      const hit = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 1.45, 1.15),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hit.position.set(px, 0.72, pz);
      hit.userData = { pickKind: "placed_item", slotKey, placed, meta, worldPos: new THREE.Vector3(px, py, pz) };
      itemsRoot.add(hit);
      itemPickBoxes.push(hit);
    }

    decorateCtrl.setResolvedCoordsLookup(resolvedItemCoords);
  }

  async function loadHouseData(visitTarget = "") {
    let qs = "";
    if (visitTarget && typeof visitTarget === "object") {
      if (visitTarget.loginId) {
        qs = `?login_id=${encodeURIComponent(visitTarget.loginId)}`;
      } else if (visitTarget.className) {
        qs = `?class=${encodeURIComponent(visitTarget.className)}&class_number=${encodeURIComponent(visitTarget.classNumber ?? "")}`;
      }
    } else if (typeof visitTarget === "string" && visitTarget.trim()) {
      qs = `?login_id=${encodeURIComponent(visitTarget.trim())}`;
    }

    const res = await safeFetchJson(`/api/poh${qs}`);
    if (!res.ok || !res.data?.ok) {
      audio.playUiTick("error");
      if (typeof callbacks.onNotify === "function") {
        callbacks.onNotify(res.data?.error || "Could not open 3D House.");
      }
      return;
    }

    isOwner = Boolean(res.data.isOwner);
    hostProfile = res.data.host;
    houseState = res.data.house;
    activeLayout = houseState.layout;

    if (viewMode === "decorate" && !isOwner) {
      setInteriorMode("walk3d");
    }

    playerAvatar.position.set(0, 0, 2.8);
    playerYaw = Math.PI;
    playerAvatar.rotation.y = playerYaw;

    refreshTopHud();
    rebuildActiveRoom3D();
    visitorOverlay.updateBar({
      isOwner,
      host: hostProfile,
      house: houseState,
      directoryList: directoryCache
    });
  }

  // Pointer Raycast & 1st-Person Drag-to-Look Handlers
  function updateNdcFromEvent(e) {
    const rect = host.canvasEl.getBoundingClientRect();
    pointerNdc.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    pointerNdc.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
  }

  function onPointerDown(e) {
    downPos = { x: e.clientX, y: e.clientY };
    if (viewMode === "stroll1p") {
      fpDragging = true;
      fpLastX = e.clientX;
      fpLastY = e.clientY;
    }
  }

  function onPointerMove(e) {
    if (viewMode === "stroll1p" && fpDragging) {
      const dx = e.clientX - fpLastX;
      const dy = e.clientY - fpLastY;
      fpLastX = e.clientX;
      fpLastY = e.clientY;
      fpYaw -= dx * 0.0052;
      fpPitch = Math.max(-0.58, Math.min(0.58, fpPitch - dy * 0.0042));
      return;
    }
    if (viewMode === "decorate" && decorateCtrl.placingItem) {
      updateNdcFromEvent(e);
      raycaster.setFromCamera(pointerNdc, camera);
      const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      const pt = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(floorPlane, pt)) {
        decorateCtrl.updateGhostPosition(pt.x, pt.z);
      }
    }
  }

  function onPointerUp(e) {
    fpDragging = false;
    if (!downPos) return;
    const moved = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
    downPos = null;
    if (moved > 7) return;

    updateNdcFromEvent(e);
    raycaster.setFromCamera(pointerNdc, camera);

    // 1. Decorate mode placement / item selection
    if (viewMode === "decorate") {
      const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      const pt = new THREE.Vector3();
      if (decorateCtrl.placingItem && raycaster.ray.intersectPlane(floorPlane, pt)) {
        decorateCtrl.updateGhostPosition(pt.x, pt.z);
        decorateCtrl.commitGhostAtCurrentSpot();
        return;
      }
      const itemHits = raycaster.intersectObjects(itemPickBoxes, false);
      if (itemHits.length > 0) {
        const ud = itemHits[0].object.userData;
        decorateCtrl.selectPlacedSlot(ud.slotKey, ud.worldPos, ud.placed, ud.meta);
        return;
      }
      return;
    }

    // 2. Doorway exit to Main Street or 3x3 Room Portal transition
    const doorTargets = currentRoomArch ? currentRoomArch.interactiveDoors : [];
    const doorHits = raycaster.intersectObjects(doorTargets, false);
    if (doorHits.length > 0) {
      const ud = doorHits[0].object.userData;
      if (ud.pickKind === "exit_street") {
        exitToMainStreet();
        return;
      }
      if (ud.pickKind === "room_portal" && activeLayout?.grid?.[ud.targetCell]) {
        audio.playDoorTransition(true);
        activeLayout.activeCell = ud.targetCell;
        playerAvatar.position.set(0, 0, 2.2);
        rebuildActiveRoom3D();
        refreshTopHud();
        return;
      }
    }

    // 3. Tap-to-walk on interior floor
    const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hitPt = new THREE.Vector3();
    if (raycaster.ray.intersectPlane(floorPlane, hitPt)) {
      hitPt.x = Math.max(-4.2, Math.min(4.2, hitPt.x));
      hitPt.z = Math.max(-4.2, Math.min(4.3, hitPt.z));
      walkTarget = hitPt;
      if (vfx) vfx.emitPlacementDust(hitPt, 10, "#fff1c2");
    }
  }

  host.canvasEl.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  host.canvasEl.addEventListener("pointerup", onPointerUp);

  return {
    scene,
    camera,
    async mount(opts = {}) {
      fromPlotId = opts.fromPlotId || "";
      await loadHouseData(opts.visitTarget ?? "");
    },
    resize(w, h) {
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
    },
    onTimeOfDayChanged(presetKey, preset) {
      updateSkyDomeForTime(skyDome, presetKey);
      hemiLight.color.set(preset.hemiSky);
      hemiLight.groundColor.set(preset.hemiGround);
      dirLight.color.set(preset.sunColor);
      dirLight.intensity = preset.sunIntensity * 0.85;
      scene.fog.color.set(preset.fogColor);
      if (currentRoomArch) currentRoomArch.applyTimeOfDay(presetKey, preset);
    },
    onQualityChanged(nextPreset) {
      dirLight.castShadow = Boolean(nextPreset.shadows);
    },
    update(dt, time) {
      for (let i = 0; i < itemAnimators.length; i += 1) {
        itemAnimators[i](time, dt);
      }
      if (hostNpcAvatar) {
        updateStudentAvatar3D(hostNpcAvatar, dt, time, { speed: 0 });
      }

      // Walk movement in 3rd-person or 1st-person stroll
      let walkSpeed = 0;
      if (viewMode === "walk3d" || viewMode === "stroll1p") {
        const inp = joystick.getInputVector();
        if (inp.active) {
          walkTarget = null;
          let fwdX = 0;
          let fwdZ = -1;
          if (viewMode === "stroll1p") {
            fwdX = Math.sin(fpYaw);
            fwdZ = Math.cos(fpYaw);
          } else {
            const camDir = new THREE.Vector3();
            camera.getWorldDirection(camDir);
            camDir.y = 0;
            if (camDir.lengthSq() > 0.001) camDir.normalize();
            fwdX = camDir.x;
            fwdZ = camDir.z;
          }
          const rightX = -fwdZ;
          const rightZ = fwdX;
          const mx = rightX * inp.x + fwdX * -inp.y;
          const mz = rightZ * inp.x + fwdZ * -inp.y;
          const mag = Math.min(1, Math.hypot(mx, mz));
          if (mag > 0.02) {
            walkSpeed = 3.4 * mag;
            playerAvatar.position.x = Math.max(-4.35, Math.min(4.35, playerAvatar.position.x + (mx / mag) * walkSpeed * dt));
            playerAvatar.position.z = Math.max(-4.35, Math.min(4.45, playerAvatar.position.z + (mz / mag) * walkSpeed * dt));
            playerYaw = Math.atan2(mx, mz);
            playerAvatar.rotation.y = playerYaw;
          }
        } else if (walkTarget) {
          const dx = walkTarget.x - playerAvatar.position.x;
          const dz = walkTarget.z - playerAvatar.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.18) {
            walkSpeed = 3.2;
            const step = Math.min(dist, walkSpeed * dt);
            playerAvatar.position.x += (dx / dist) * step;
            playerAvatar.position.z += (dz / dist) * step;
            playerYaw = Math.atan2(dx, dz);
            playerAvatar.rotation.y = playerYaw;
          } else {
            walkTarget = null;
          }
        }

        if (walkSpeed > 0.35) {
          audio.playFootstep(currentRoomArch?.footstepSurface || "hardwood");
          fpBobPhase += dt * 10.5;

          // Seamless doorstep exit when walking right up to the front exit door in Entrance Parlour
          if (
            activeLayout?.activeCell === 4 &&
            !activeLayout?.grid?.[7] &&
            Math.abs(playerAvatar.position.x) < 0.72 &&
            playerAvatar.position.z > 4.38
          ) {
            playerAvatar.position.z = 3.9;
            exitToMainStreet();
            return;
          }
        }
      }

      updateStudentAvatar3D(playerAvatar, dt, time, { speed: walkSpeed });

      if (viewMode === "stroll1p") {
        const bob = walkSpeed > 0.3 ? Math.sin(fpBobPhase) * 0.032 : 0;
        camera.position.set(playerAvatar.position.x, 1.46 + bob, playerAvatar.position.z);
        const lookX = camera.position.x + Math.sin(fpYaw) * Math.cos(fpPitch);
        const lookY = camera.position.y + Math.sin(fpPitch);
        const lookZ = camera.position.z + Math.cos(fpYaw) * Math.cos(fpPitch);
        camera.lookAt(lookX, lookY, lookZ);
      } else {
        if (viewMode === "walk3d" && walkSpeed > 0.3) {
          const offset = new THREE.Vector3().subVectors(camera.position, orbit.target);
          const desired = new THREE.Vector3(playerAvatar.position.x, 1.05, playerAvatar.position.z);
          orbit.target.lerp(desired, 1 - Math.pow(0.015, dt));
          camera.position.copy(orbit.target).add(offset);
        }
        orbit.update();
      }

      if (currentRoomArch) {
        updateRoomWallCutaway(currentRoomArch.cutawayWalls, camera, dt, {
          forceFullWalls: viewMode === "stroll1p"
        });
      }

      if (vfx) {
        vfx.update(dt, {
          emitters: vfxEmitters,
          isNight: host.timeOfDay === "night"
        });
      }
    },
    dispose() {
      host.canvasEl.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      host.canvasEl.removeEventListener("pointerup", onPointerUp);
      orbit.dispose();
      joystick.dispose();
      decorateCtrl.dispose();
      visitorOverlay.dispose();
      disposeObject3D(scene);
    }
  };
}
