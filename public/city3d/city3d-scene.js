// Full 3D Main Street Scene Orchestrator (public/city3d/city3d-scene.js)
// Dual Walk/Follow & Diorama Orbit Navigation, Purchased & On-Sale 3D Plots, Connected Hub Landmarks,
// Projected De-Overlapped Sign Chips, CSS 3D Deed Flip-Cards, 2D Minimap, and Celebratory Purchase FX.
// Zero vector markup, zero emojis.

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import {
  ART_STYLE_PALETTES,
  formatResidentLabel,
  QUALITY_PRESETS,
  safeFetchJson,
  TIME_OF_DAY_PRESETS
} from "../shared3d/compat-3d.js";
import { disposeObject3D } from "../shared3d/geometry/world-uv.js";
import { setGlobalArtStyle } from "../shared3d/shaders/atmosphere-shaders.js";
import { buildStudentAvatar3D, updateStudentAvatar3D } from "../shared3d/avatar/student-avatar3d.js";
import { createHudIconCanvas, paintHudIcon } from "../shared3d/ui/hud-icons2d.js";
import { VirtualJoystickController } from "../shared3d/ui/virtual-joystick.js";
import { ProjectedChipLayer } from "../shared3d/ui/projected-chips.js";
import { buildMainStreetWorld, CITY_PLOT_LAYOUT } from "./districts/main-street-world.js";
import { buildAllMainStreetLandmarks, MAIN_STREET_LANDMARKS } from "./buildings/landmarks-builder.js";
import { buildForSalePlotLot, buildOwnedEmptyPlotLot, buildUnderConstructionLot } from "./plots/plot-lot-builder.js";
import { buildPurchasedHouseExterior } from "./buildings/house-exteriors.js";
import { PropertyDeedFlipCard } from "./ui/deed-flip-card.js";
import { StreetMinimap2D } from "./ui/street-minimap.js";

export function createCity3DController({ host, uiRoot, audio, vfx, qualityPreset, timeOfDay, callbacks }) {
  const scene = new THREE.Scene();
  const todPreset = TIME_OF_DAY_PRESETS[timeOfDay] || TIME_OF_DAY_PRESETS.morning;
  scene.fog = new THREE.FogExp2(todPreset.fogColor, todPreset.fogDensity);

  const camera = new THREE.PerspectiveCamera(48, 16 / 9, 0.25, 420);
  camera.position.set(-14, 15.5, 22);

  // Calibrated Sun DirectionalLight + Hemisphere Bounce Light
  const hemiLight = new THREE.HemisphereLight(todPreset.hemiSky, todPreset.hemiGround, todPreset.hemiIntensity);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(todPreset.sunColor, todPreset.sunIntensity);
  sunLight.castShadow = Boolean(qualityPreset.shadows);
  sunLight.shadow.mapSize.set(qualityPreset.shadowMapSize, qualityPreset.shadowMapSize);
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 140;
  sunLight.shadow.camera.left = -56;
  sunLight.shadow.camera.right = 56;
  sunLight.shadow.camera.top = 36;
  sunLight.shadow.camera.bottom = -36;
  sunLight.shadow.bias = -0.0006;
  scene.add(sunLight);

  setGlobalArtStyle("storybook_pbr");

  const world = buildMainStreetWorld({
    timeOfDay,
    ambientTrafficCount: qualityPreset.ambientTraffic
  });
  scene.add(world.root);

  const landmarks = buildAllMainStreetLandmarks();
  scene.add(landmarks.root);

  const plotsRoot = new THREE.Group();
  plotsRoot.name = "CityPlotsGroup";
  scene.add(plotsRoot);

  // Player Strolling Avatar
  const userProfile = callbacks.getUser ? callbacks.getUser() || {} : {};
  const playerAvatar = buildStudentAvatar3D(userProfile, { scale: 1.05 });
  playerAvatar.position.set(-6, 0.1, 0);
  let playerYaw = Math.PI * 0.5;
  playerAvatar.rotation.y = playerYaw;
  scene.add(playerAvatar);

  // OrbitControls for Diorama Fly Mode & Camera Orbiting
  const orbit = new OrbitControls(camera, host.canvasEl);
  orbit.enableDamping = true;
  orbit.dampingFactor = 0.08;
  orbit.maxPolarAngle = Math.PI * 0.47;
  orbit.minDistance = 5.5;
  orbit.maxDistance = 68;
  orbit.target.set(-6, 1.4, 0);

  let navMode = "walk"; // 'walk' | 'orbit'
  let activeFilter = "all"; // 'all' | 'mine' | 'sale' | 'classmates' | 'landmarks'
  let selectedPlotId = null;
  let cityState = null;
  let plotAnimators = [];
  let plotPickTargets = [];
  let vfxEmitters = [world.fountainEmitter, world.streetAmbientEmitter];
  let walkTarget = null;
  let cameraGlide = null;
  let viewportW = 920;
  let viewportH = 580;

  // Raycaster for plot, landmark & tap-to-walk street picking
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  let downPos = null;

  const chipLayer = new ProjectedChipLayer(uiRoot);
  const joystick = new VirtualJoystickController(uiRoot);

  const deedCard = new PropertyDeedFlipCard(uiRoot, {
    onFlipSound: () => audio.playUiTick("flip"),
    onBuyPlot: (plotId) => handleBuyPlot(plotId),
    onBuildHouse: (plotId, bpId) => handleBuildHouse(plotId, bpId),
    onEnterOwnHouse: (plot) => {
      if (typeof callbacks.onEnterHouse === "function") {
        callbacks.onEnterHouse({ visitTarget: "", fromPlotId: plot.id });
      }
    },
    onVisitHouse: (plot) => {
      if (typeof callbacks.onEnterHouse === "function") {
        callbacks.onEnterHouse({
          visitTarget: { className: plot.owner.class, classNumber: plot.owner.class_number },
          fromPlotId: plot.id
        });
      }
    },
    onOpenProfile: (cls, num) => {
      if (typeof callbacks.onOpenStudentProfile === "function") {
        callbacks.onOpenStudentProfile(cls, num);
      }
    }
  });

  const minimap = new StreetMinimap2D(uiRoot, {
    onSelectPlot: (plotId) => focusPlot(plotId, false),
    onSelectLandmark: (lmId) => focusLandmark(lmId)
  });

  // Top & Bottom Crisp High-Contrast Native-DPR HUD Bars
  const hudTop = document.createElement("div");
  hudTop.className = "ch3d-top-hud";

  const titlePill = document.createElement("div");
  titlePill.className = "ch3d-hud-card ch3d-brand-pill";
  const coinIcon = createHudIconCanvas("coin", 18);
  const titleText = document.createElement("div");
  titleText.className = "ch3d-brand-copy";
  const coinBadge = document.createElement("strong");
  coinBadge.className = "ch3d-coin-readout";
  titlePill.append(createHudIconCanvas("street", 18), titleText, coinIcon, coinBadge);

  // Filter & Fly-To Bar
  const filterBar = document.createElement("div");
  filterBar.className = "ch3d-hud-card ch3d-filter-bar";
  const filters = [
    { id: "all", label: "All" },
    { id: "mine", label: "My House" },
    { id: "sale", label: "On Sale" },
    { id: "classmates", label: "Classmates" },
    { id: "landmarks", label: "Landmarks" }
  ];
  const filterBtns = new Map();
  for (const f of filters) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `ch3d-pill-btn${f.id === activeFilter ? " is-active" : ""}`;
    b.textContent = f.label;
    b.addEventListener("click", () => {
      audio.playUiTick("tap");
      activeFilter = f.id;
      for (const [k, btn] of filterBtns.entries()) btn.classList.toggle("is-active", k === f.id);
      syncProjectedChips();
      if (f.id === "mine" && cityState?.plots) {
        const myPlot = cityState.plots.find((p) => p.owner?.isSelf);
        if (myPlot) focusPlot(myPlot.id, false);
        else if (typeof callbacks.onEnterHouse === "function") callbacks.onEnterHouse({ visitTarget: "" });
      } else if (f.id === "sale" && cityState?.plots) {
        const salePlot = cityState.plots.find((p) => !p.claimed);
        if (salePlot) focusPlot(salePlot.id, false);
      }
    });
    filterBtns.set(f.id, b);
    filterBar.appendChild(b);
  }

  // Right Controls: Walk/Orbit Toggle, Time-of-Day, Art Style, Quality, Audio, Direct My House
  const rightControls = document.createElement("div");
  rightControls.className = "ch3d-hud-card ch3d-controls-row";

  const navToggleBtn = document.createElement("button");
  navToggleBtn.type = "button";
  navToggleBtn.className = "ch3d-pill-btn is-active";
  const navIcon = createHudIconCanvas("walk", 16);
  const navLabel = document.createElement("span");
  navLabel.textContent = "Street Walk";
  navToggleBtn.append(navIcon, navLabel);
  navToggleBtn.addEventListener("click", () => {
    audio.playUiTick("tap");
    navMode = navMode === "walk" ? "orbit" : "walk";
    paintHudIcon(navIcon, navMode === "walk" ? "walk" : "orbit");
    navLabel.textContent = navMode === "walk" ? "Street Walk" : "Diorama Fly";
    joystick.setVisible(navMode === "walk");
  });

  const todSelect = document.createElement("select");
  todSelect.className = "ch3d-select";
  todSelect.setAttribute("aria-label", "Time of Day");
  Object.values(TIME_OF_DAY_PRESETS).forEach((p) => {
    const opt = document.createElement("option");
    opt.value = p.id;
    opt.textContent = p.label;
    if (p.id === host.timeOfDay) opt.selected = true;
    todSelect.appendChild(opt);
  });
  todSelect.addEventListener("change", () => {
    audio.playUiTick("tap");
    host.setTimeOfDay(todSelect.value);
  });

  const styleSelect = document.createElement("select");
  styleSelect.className = "ch3d-select";
  styleSelect.setAttribute("aria-label", "3D Art Style");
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

  const qualitySelect = document.createElement("select");
  qualitySelect.className = "ch3d-select";
  qualitySelect.setAttribute("aria-label", "Graphics Quality");
  [
    { id: "auto", label: "Quality: Auto" },
    ...Object.values(QUALITY_PRESETS).map((q) => ({ id: q.id, label: q.label }))
  ].forEach((q) => {
    const opt = document.createElement("option");
    opt.value = q.id;
    opt.textContent = q.label;
    if (q.id === host.qualitySelection) opt.selected = true;
    qualitySelect.appendChild(opt);
  });
  qualitySelect.addEventListener("change", () => {
    audio.playUiTick("tap");
    host.setQuality(qualitySelect.value);
  });

  const soundBtn = document.createElement("button");
  soundBtn.type = "button";
  soundBtn.className = "ch3d-icon-btn";
  soundBtn.title = "Toggle Sound";
  const soundIcon = createHudIconCanvas(audio.muted ? "sound_off" : "sound_on", 17);
  soundBtn.appendChild(soundIcon);
  soundBtn.addEventListener("click", () => {
    const muted = audio.toggleMuted();
    paintHudIcon(soundIcon, muted ? "sound_off" : "sound_on");
  });

  const myHouseBtn = document.createElement("button");
  myHouseBtn.type = "button";
  myHouseBtn.className = "ch3d-btn ch3d-btn-gold ch3d-btn-compact";
  myHouseBtn.append(createHudIconCanvas("home", 15, "#1c2434", "#1c2434"));
  const mhSpan = document.createElement("span");
  mhSpan.textContent = "MY 3D HOUSE";
  myHouseBtn.appendChild(mhSpan);
  myHouseBtn.addEventListener("click", () => {
    audio.playUiTick("tap");
    if (typeof callbacks.onEnterHouse === "function") {
      callbacks.onEnterHouse({ visitTarget: "" });
    }
  });

  rightControls.append(navToggleBtn, todSelect, styleSelect, qualitySelect, soundBtn, myHouseBtn);
  hudTop.append(titlePill, filterBar, rightControls);
  uiRoot.appendChild(hudTop);

  function refreshHudHeader() {
    const pts = callbacks.getHudPoints ? callbacks.getHudPoints() : 0;
    coinBadge.textContent = `${Number(pts || 0).toLocaleString()} Coins`;
    if (!cityState) {
      titleText.innerHTML = `<span class="ch3d-kicker">SUNNY HARBOUR QUARTER</span><strong>Loading Main Street...</strong>`;
      return;
    }
    const avail = cityState.remainingPlots ?? 0;
    titleText.innerHTML = `<span class="ch3d-kicker">SUNNY HARBOUR QUARTER</span><strong>${avail} / ${cityState.totalPlots} Plots For Sale \u00B7 My Land ${cityState.myPlotCount}/${cityState.maxPlotsPerStudent}</strong>`;
  }

  function applySunPosition(preset) {
    const elev = preset.sunElevation;
    const az = preset.sunAzimuth;
    sunLight.position.set(
      Math.cos(elev) * Math.cos(az) * 65,
      Math.sin(elev) * 65,
      Math.cos(elev) * Math.sin(az) * 65
    );
    sunLight.color.set(preset.sunColor);
    sunLight.intensity = preset.sunIntensity;
    hemiLight.color.set(preset.hemiSky);
    hemiLight.groundColor.set(preset.hemiGround);
    hemiLight.intensity = preset.hemiIntensity;
    scene.fog.color.set(preset.fogColor);
    scene.fog.density = preset.fogDensity;
  }
  applySunPosition(todPreset);

  function rebuildCityPlots() {
    disposeObject3D(plotsRoot);
    plotsRoot.clear();
    plotAnimators = [];
    plotPickTargets = [];
    vfxEmitters = [world.fountainEmitter, world.streetAmbientEmitter];

    if (!cityState?.plots) return;
    const winGlow = TIME_OF_DAY_PRESETS[host.timeOfDay]?.windowGlow ?? 0.25;

    for (const plot of cityState.plots) {
      const lay = CITY_PLOT_LAYOUT[plot.id];
      if (!lay) continue;

      const wrapper = new THREE.Group();
      wrapper.position.set(lay.x, 0.08, lay.z);
      wrapper.rotation.y = lay.rotY;

      let lotMesh = null;
      if (!plot.claimed) {
        lotMesh = buildForSalePlotLot(plot, lay);
        vfxEmitters.push({ kind: "for_sale", x: lay.x, y: 0.25, z: lay.z, radius: lay.padW * 0.34 });
      } else if (!plot.house) {
        lotMesh = buildOwnedEmptyPlotLot(plot, lay);
      } else if (plot.house.status === "building") {
        lotMesh = buildUnderConstructionLot(plot, lay);
      } else {
        lotMesh = buildPurchasedHouseExterior(plot, lay);
        if (lotMesh.userData.windowGlowMat) {
          lotMesh.userData.windowGlowMat.emissiveIntensity = 0.22 + winGlow * 1.15;
        }
        if (lotMesh.userData.chimneyOffset) {
          const co = lotMesh.userData.chimneyOffset;
          const rotCos = Math.cos(lay.rotY);
          const rotSin = Math.sin(lay.rotY);
          vfxEmitters.push({
            kind: "chimney",
            x: lay.x + co.dx * rotCos + co.dz * rotSin,
            y: 0.08 + co.dy,
            z: lay.z - co.dx * rotSin + co.dz * rotCos
          });
        }
      }

      if (lotMesh.userData.animateLot) {
        plotAnimators.push(lotMesh.userData.animateLot);
      }
      wrapper.add(lotMesh);

      const hit = new THREE.Mesh(
        new THREE.BoxGeometry(lay.padW, 6.2, lay.padD),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hit.position.y = 3.1;
      hit.userData = { pickKind: "plot", plotId: plot.id };
      wrapper.add(hit);
      plotPickTargets.push(hit);

      plotsRoot.add(wrapper);
    }

    minimap.setPlots(cityState.plots, selectedPlotId);
    syncProjectedChips();
  }

  function syncProjectedChips() {
    if ( cityState?.plots ) {
      for (const plot of cityState.plots) {
        const lay = CITY_PLOT_LAYOUT[plot.id];
        if (!lay) continue;
        const isMine = Boolean(plot.owner?.isSelf);

        let visible = true;
        if (activeFilter === "mine") visible = isMine;
        else if (activeFilter === "sale") visible = !plot.claimed;
        else if (activeFilter === "classmates") visible = plot.claimed && !isMine;
        else if (activeFilter === "landmarks") visible = false;

        let kicker = `${plot.address} \u00B7 ${plot.size.toUpperCase()}`;
        let title = "";
        let action = "";
        let tone = "sale";
        let signY = 2.6;

        if (!plot.claimed) {
          title = `ON SALE \u00B7 ${plot.price.toLocaleString()} Coins`;
          action = "INSPECT";
          tone = "sale";
          signY = 2.45;
        } else {
          title = formatResidentLabel(plot.owner);
          tone = isMine ? "mine" : "owned";
          signY = plot.house ? (plot.size === "mansion" ? 8.6 : plot.size === "large" ? 7.2 : 5.6) : 2.8;
          if (!plot.house) {
            action = isMine ? "BUILD" : "OWNED";
          } else if (plot.house.status === "building") {
            action = "BUILDING";
          } else {
            action = isMine ? "ENTER" : "VISIT";
          }
        }

        chipLayer.upsertChip({
          id: `plot_${plot.id}`,
          worldPos: new THREE.Vector3(lay.x, signY, lay.z),
          kicker,
          title,
          action,
          tone,
          visible,
          selected: selectedPlotId === plot.id,
          priority: isMine ? 3 : !plot.claimed ? 2 : 1,
          maxDist: 72,
          onClick: () => focusPlot(plot.id, true)
        });
      }
    }

    for (const lm of MAIN_STREET_LANDMARKS) {
      const visible = activeFilter === "all" || activeFilter === "landmarks";
      chipLayer.upsertChip({
        id: lm.id,
        worldPos: new THREE.Vector3(lm.x, lm.signHeight, lm.z),
        kicker: lm.subtitle,
        title: lm.name,
        action: lm.actionLabel,
        tone: "landmark",
        visible,
        selected: false,
        priority: 1,
        maxDist: 76,
        onClick: () => activateLandmark(lm)
      });
    }
  }

  function focusPlot(plotId, openDeed = true) {
    if (!cityState?.plots) return;
    const plot = cityState.plots.find((p) => p.id === plotId);
    const lay = CITY_PLOT_LAYOUT[plotId];
    if (!plot || !lay) return;

    audio.playUiTick("tap");
    selectedPlotId = plotId;
    minimap.setPlots(cityState.plots, selectedPlotId);
    syncProjectedChips();

    const frontSign = lay.z < 0 ? 1 : -1;
    walkTarget = new THREE.Vector3(lay.x, 0.1, lay.doorZ);
    cameraGlide = {
      targetLook: new THREE.Vector3(lay.x, 2.3, lay.z),
      targetCam: new THREE.Vector3(lay.x + 2.6, 8.2, lay.z + frontSign * 14.5),
      timer: 0.65
    };

    if (openDeed) {
      const pts = callbacks.getHudPoints ? callbacks.getHudPoints() : 0;
      deedCard.open(plot, cityState, pts);
    }
  }

  function focusLandmark(landmarkId) {
    const lm = MAIN_STREET_LANDMARKS.find((x) => x.id === landmarkId);
    if (!lm) return;
    audio.playUiTick("tap");
    cameraGlide = {
      targetLook: new THREE.Vector3(lm.x, 2.6, lm.z),
      targetCam: new THREE.Vector3(lm.x * 0.72, 10.5, lm.z * 0.62 + (lm.z <= 0 ? 12 : -12)),
      timer: 0.7
    };
  }

  function activateLandmark(lm) {
    audio.playUiTick("tap");
    if (typeof callbacks.onNavigateLandmark === "function") {
      callbacks.onNavigateLandmark(lm);
    }
  }

  async function loadCityState(initialFocusPlotId = "") {
    refreshHudHeader();
    const res = await safeFetchJson("/api/city");
    if (!res.ok || !res.data?.ok) {
      if (typeof callbacks.onNotify === "function") {
        callbacks.onNotify(res.data?.error || "Could not load Main Street.");
      }
      return;
    }
    cityState = res.data;
    if (initialFocusPlotId && CITY_PLOT_LAYOUT[initialFocusPlotId]) {
      selectedPlotId = initialFocusPlotId;
      const lay = CITY_PLOT_LAYOUT[initialFocusPlotId];
      playerAvatar.position.set(lay.x, 0.1, lay.doorZ);
      orbit.target.set(lay.x, 1.8, lay.z * 0.45);
    } else if (!selectedPlotId && cityState.plots?.length) {
      const mine = cityState.plots.find((p) => p.owner?.isSelf);
      selectedPlotId = (mine || cityState.plots[0]).id;
    }
    refreshHudHeader();
    rebuildCityPlots();
  }

  async function handleBuyPlot(plotId) {
    const res = await safeFetchJson("/api/city/buy-plot", {
      method: "POST",
      body: { plotId }
    });
    if (!res.ok || !res.data?.ok) {
      audio.playUiTick("error");
      if (typeof callbacks.onNotify === "function") {
        callbacks.onNotify(res.data?.error || "Could not purchase plot.");
      }
      return;
    }
    audio.playPlotPurchaseFanfare();
    cityState = res.data.city;
    selectedPlotId = plotId;
    if (typeof callbacks.onPointsChanged === "function") {
      callbacks.onPointsChanged(res.data.points);
    }
    refreshHudHeader();
    rebuildCityPlots();

    const lay = CITY_PLOT_LAYOUT[plotId];
    if (lay && vfx) {
      vfx.emitPurchaseCelebration({ x: lay.x, y: 0.5, z: lay.z });
    }
    const bought = cityState.plots.find((p) => p.id === plotId);
    if (bought) {
      deedCard.open(bought, cityState, res.data.points);
    }
    if (typeof callbacks.onNotify === "function") {
      callbacks.onNotify(`Deed signed for ${res.data.plot.address}! Choose a 3D house blueprint to build.`);
    }
  }

  async function handleBuildHouse(plotId, blueprintId) {
    const res = await safeFetchJson("/api/city/build-house", {
      method: "POST",
      body: { plotId, blueprintId }
    });
    if (!res.ok || !res.data?.ok) {
      audio.playUiTick("error");
      if (typeof callbacks.onNotify === "function") {
        callbacks.onNotify(res.data?.error || "Could not start construction.");
      }
      return;
    }
    audio.playPlotPurchaseFanfare();
    cityState = res.data.city;
    if (typeof callbacks.onPointsChanged === "function") {
      callbacks.onPointsChanged(res.data.points);
    }
    refreshHudHeader();
    rebuildCityPlots();

    const lay = CITY_PLOT_LAYOUT[plotId];
    if (lay && vfx) {
      vfx.emitPurchaseCelebration({ x: lay.x, y: 0.8, z: lay.z });
    }
    deedCard.close();
    if (typeof callbacks.onNotify === "function") {
      callbacks.onNotify(`Construction started on ${res.data.blueprint.name} (24-hour build)!`);
    }
  }

  // Canvas pointer click picking (plots, landmarks & tap-to-walk on street)
  function onCanvasPointerDown(e) {
    downPos = { x: e.clientX, y: e.clientY };
  }

  function onCanvasPointerUp(e) {
    if (!downPos) return;
    const moved = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
    downPos = null;
    if (moved > 7) return;

    const rect = host.canvasEl.getBoundingClientRect();
    pointerNdc.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    pointerNdc.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);

    const hits = raycaster.intersectObjects([...plotPickTargets, ...landmarks.pickTargets], false);
    if (hits.length > 0) {
      const ud = hits[0].object.userData;
      if (ud.pickKind === "plot") {
        focusPlot(ud.plotId, true);
        return;
      }
      if (ud.pickKind === "landmark") {
        const lm = MAIN_STREET_LANDMARKS.find((x) => x.id === ud.landmarkId);
        if (lm) activateLandmark(lm);
        return;
      }
    }

    // Tap-to-walk along the Main Street Promenade ground plane
    if (navMode === "walk") {
      const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.1);
      const hitPt = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(groundPlane, hitPt)) {
        hitPt.x = Math.max(-48, Math.min(50, hitPt.x));
        hitPt.z = Math.max(-9.5, Math.min(9.5, hitPt.z));
        walkTarget = hitPt;
        if (vfx) vfx.emitPlacementDust(hitPt, 12, "#fff2c6");
      }
    }
  }

  host.canvasEl.addEventListener("pointerdown", onCanvasPointerDown);
  host.canvasEl.addEventListener("pointerup", onCanvasPointerUp);

  return {
    scene,
    camera,
    async mount(opts = {}) {
      await loadCityState(opts.fromPlotId || "");
    },
    resize(w, h) {
      viewportW = w;
      viewportH = h;
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
    },
    onTimeOfDayChanged(presetKey, preset) {
      applySunPosition(preset);
      world.applyTimeOfDay(presetKey, preset);
      for (const child of plotsRoot.children) {
        const lot = child.children[0];
        if (lot?.userData?.windowGlowMat) {
          lot.userData.windowGlowMat.emissiveIntensity = 0.22 + preset.windowGlow * 1.15;
        }
      }
    },
    onQualityChanged(nextPreset) {
      sunLight.castShadow = Boolean(nextPreset.shadows);
    },
    update(dt, time) {
      world.update(dt, time);
      landmarks.update(time);
      for (let i = 0; i < plotAnimators.length; i += 1) {
        plotAnimators[i](time);
      }

      // Smooth camera glide when inspecting a plot or landmark
      if (cameraGlide && cameraGlide.timer > 0) {
        cameraGlide.timer = Math.max(0, cameraGlide.timer - dt);
        const k = 1 - Math.pow(0.02, dt);
        orbit.target.lerp(cameraGlide.targetLook, k);
        camera.position.lerp(cameraGlide.targetCam, k);
        if (cameraGlide.timer === 0) cameraGlide = null;
      }

      // Player Avatar Street Walk Movement
      let walkSpeed = 0;
      if (navMode === "walk") {
        const inp = joystick.getInputVector();
        if (inp.active) {
          walkTarget = null;
          // Move relative to current camera horizontal azimuth
          const camFwd = new THREE.Vector3();
          camera.getWorldDirection(camFwd);
          camFwd.y = 0;
          if (camFwd.lengthSq() < 0.001) camFwd.set(0, 0, -1);
          camFwd.normalize();
          const camRight = new THREE.Vector3(-camFwd.z, 0, camFwd.x);

          const moveVec = new THREE.Vector3()
            .addScaledVector(camRight, inp.x)
            .addScaledVector(camFwd, -inp.y);
          const mag = Math.min(1, moveVec.length());
          if (mag > 0.02) {
            moveVec.normalize();
            walkSpeed = 4.6 * mag;
            playerAvatar.position.x = Math.max(-49, Math.min(51, playerAvatar.position.x + moveVec.x * walkSpeed * dt));
            playerAvatar.position.z = Math.max(-9.8, Math.min(9.8, playerAvatar.position.z + moveVec.z * walkSpeed * dt));
            playerYaw = Math.atan2(moveVec.x, moveVec.z);
            playerAvatar.rotation.y = playerYaw;
          }
        } else if (walkTarget) {
          const toX = walkTarget.x - playerAvatar.position.x;
          const toZ = walkTarget.z - playerAvatar.position.z;
          const dist = Math.hypot(toX, toZ);
          if (dist > 0.25) {
            walkSpeed = 4.4;
            const step = Math.min(dist, walkSpeed * dt);
            playerAvatar.position.x += (toX / dist) * step;
            playerAvatar.position.z += (toZ / dist) * step;
            playerYaw = Math.atan2(toX, toZ);
            playerAvatar.rotation.y = playerYaw;
          } else {
            walkTarget = null;
          }
        }

        if (walkSpeed > 0.4) {
          const onSidewalk = Math.abs(playerAvatar.position.z) > 4.6;
          audio.playFootstep(onSidewalk ? "marble" : "cobble");
          if (!cameraGlide) {
            const followDelta = new THREE.Vector3().subVectors(camera.position, orbit.target);
            const desiredTarget = new THREE.Vector3(playerAvatar.position.x, 1.35, playerAvatar.position.z);
            orbit.target.lerp(desiredTarget, 1 - Math.pow(0.01, dt));
            camera.position.copy(orbit.target).add(followDelta);
          }
        }
      }

      updateStudentAvatar3D(playerAvatar, dt, time, { speed: walkSpeed });
      orbit.update();

      if (vfx) {
        vfx.update(dt, {
          emitters: vfxEmitters,
          isNight: host.timeOfDay === "night" || host.timeOfDay === "sunset"
        });
      }

      chipLayer.update(camera, viewportW, viewportH, host.qualityPreset.maxVisibleChips);
      minimap.render(playerAvatar.position, playerYaw);
    },
    dispose() {
      host.canvasEl.removeEventListener("pointerdown", onCanvasPointerDown);
      host.canvasEl.removeEventListener("pointerup", onCanvasPointerUp);
      orbit.dispose();
      joystick.dispose();
      chipLayer.dispose();
      deedCard.dispose();
      minimap.dispose();
      disposeObject3D(scene);
    }
  };
}
