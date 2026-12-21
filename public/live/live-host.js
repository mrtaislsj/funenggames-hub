// Big-Screen Projector Host Console for LIVE Whole-Class Interactive System (Mode A)
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this file.

import {
  CHOICE_COLORS,
  LIVE_THEME_LIST,
  LiveVisualTokens,
  createCompanionElement,
  createLivePixelIconCanvas,
  mountInteractivePinCanvas,
  mountInteractiveSliderCanvas,
  paintLivePixelIcon,
  renderBarChartCanvas,
  renderCountdownBarCanvas,
  renderPodiumCanvas,
  renderWordCloudCanvas
} from "./live-canvas.js?v=7";
import { getSharedLiveAudio, paintProceduralAudioIcon } from "./live-audio.js?v=8";
import { createModeCrestCanvas } from "./live-stage.js?v=7";
import { MultiRenderHost } from "./engines/multi-render-host.js?v=6";
import { DioramaPreviewManager } from "./live-diorama-preview.js?v=9";
import {
  CLIENT_BOSS_ROSTER,
  CLIENT_GAME_MODE_LIST,
  getClientModeMeta,
  registerAllLiveModeRenderers
} from "./modes/index.js?v=11";
import { createLiveBuilderController, downloadDeckCsv } from "./live-builder.js?v=10";
import { mountLiveReportsDashboard } from "../mp/mp-reports.js?v=9";
import { MODE_BEAT_SPECS } from "./ui/mode-beat-specs.js?v=4";
import { mountBeatCues, mountClimaxPlaque } from "./ui/beat-orchestrator.js?v=4";
import { renderMedallionStrip } from "./ui/medallions.js?v=1";

const ALL_CLASSES = ["3A", "3B", "3C", "3D", "4A", "4B", "4C", "4D"];
const BRAINSTORM_GROUPS = ["", "Group A", "Group B", "Group C", "Group D"];
const SETTING_DEBOUNCE_MS = 250;

function parseYouTubeEmbedUrl(rawUrl) {
  if (!rawUrl) return "";
  try {
    const u = new URL(rawUrl);
    let vid = "";
    if (u.hostname.includes("youtu.be")) {
      vid = u.pathname.slice(1).split("/")[0];
    } else if (u.hostname.includes("youtube.com") || u.hostname.includes("youtube-nocookie.com")) {
      if (u.pathname.startsWith("/embed/")) {
        vid = u.pathname.split("/embed/")[1]?.split("/")[0] || "";
      } else {
        vid = u.searchParams.get("v") || "";
      }
    }
    if (/^[a-zA-Z0-9_-]{6,20}$/.test(vid)) {
      return `https://www.youtube-nocookie.com/embed/${vid}?rel=0`;
    }
  } catch {
    // Not a YouTube URL
  }
  return "";
}

export function createLiveHostController({
  container,
  headerActionsEl,
  headerPinEl,
  onThemeChanged,
  onVisualStateChanged,
  onLiveActiveChanged,
  onNotify
}) {
  const audio = getSharedLiveAudio();
  audio.setStemLoopAllowed?.(true);

  const state = {
    mode: "launcher", // "launcher" | "builder" | "room"
    sets: [],
    selectedSetId: null,
    selectedClasses: [], // empty = All Classes
    themeId: "stadium",
    gameMode: "classic",
    modeFilterTab: "all",
    teamCount: 2,
    bossId: "kbd",
    sceneState: "lobby",
    lastBurstKey: "",
    lastClimaxKey: "",
    lastTickSecondKey: "",
    mirrorOnIpad: true,
    randomizeQuestions: false,
    randomizeAnswers: false,
    pacingMode: "fast_arcade",
    warmupDemo: false,
    hintPreReveal: false,
    activeRoomPreview: null,
    pin: "",
    snapshot: null,
    lastRenderKey: "",
    lastPlayerCount: 0,
    autoTimerTriggeredFor: ""
  };

  // Persistent Multi-Renderer Host Shell (6 Engines + Stationary Classroom Readability Plane)
  const theaterShell = document.createElement("div");
  theaterShell.className = "live-theater-shell";
  const theaterTopSlot = document.createElement("div");
  theaterTopSlot.className = "live-theater-hud-slot";
  const theaterCanvasWrap = document.createElement("div");
  theaterCanvasWrap.className = "live-theater-canvas-wrap";
  const theaterRibbon = document.createElement("div");
  theaterRibbon.className = "live-theater-mode-ribbon";
  const theaterHostMount = document.createElement("div");
  theaterHostMount.className = "live-multirender-host-mount";
  theaterCanvasWrap.append(theaterRibbon, theaterHostMount);
  const theaterHudSlot = document.createElement("div");
  theaterHudSlot.className = "live-theater-hud-slot";
  theaterShell.append(theaterTopSlot, theaterCanvasWrap, theaterHudSlot);

  const stageRenderer = new MultiRenderHost(theaterHostMount, { audio, aspect: "16:9", isPreview: false, beatLoop: true });
  registerAllLiveModeRenderers(stageRenderer);
  let stageTopMountEl = container;
  let stageMountEl = container;
  let lastRibbonMode = "";
  let dioramaManager = null;

  function teardownDioramaPreviews() {
    if (dioramaManager) {
      dioramaManager.destroy();
      dioramaManager = null;
    }
  }

  function teardownTheaterStage() {
    teardownDioramaPreviews();
    stageRenderer.stop();
    stageTopMountEl = container;
    stageMountEl = container;
    lastRibbonMode = "";
  }

  function prepareRoomStageTargets(room) {
    teardownDioramaPreviews();
    const gm = String(room?.game_mode || "classic");
    if (!container.contains(theaterShell) || container.children.length !== 1) {
      container.innerHTML = "";
      container.appendChild(theaterShell);
    }
    theaterTopSlot.innerHTML = "";
    theaterHudSlot.innerHTML = "";
    theaterShell.classList.toggle("is-classic-theater", gm === "classic");
    theaterShell.classList.toggle("is-reveal-climax", room.phase === "reveal" || room.phase === "podium");

    if (lastRibbonMode !== gm) {
      lastRibbonMode = gm;
      const meta = getClientModeMeta(gm);
      theaterRibbon.innerHTML = "";
      theaterRibbon.appendChild(createModeCrestCanvas(meta.icon, 20, meta.primary, meta.accent));
      const lbl = document.createElement("span");
      lbl.textContent = `${meta.name.toUpperCase()} // ${meta.engineBadge || "3D"} // ${meta.stylePill || meta.artBadge || "AAA STAGE"}`;
      theaterRibbon.appendChild(lbl);
    }

    stageRenderer.setMode(gm);
    stageRenderer.updateSnapshot(state.snapshot);
    stageRenderer.start();
    stageTopMountEl = theaterTopSlot;
    stageMountEl = theaterHudSlot;
  }

  let pollTimer = null;
  let clockTimer = null;
  let countdownCanvasEl = null;
  let pollAborter = null;
  const pendingControlTimers = new Map();
  const inFlightControlAborters = new Map();
  const optimisticRoomPatch = {};

  function cancelDebouncedSlot(slotKey) {
    const timer = pendingControlTimers.get(slotKey);
    if (timer) {
      clearTimeout(timer);
      pendingControlTimers.delete(slotKey);
    }
    const aborter = inFlightControlAborters.get(slotKey);
    if (aborter) {
      aborter.abort();
      inFlightControlAborters.delete(slotKey);
    }
  }

  function cancelAllDebouncedControls() {
    for (const key of [...pendingControlTimers.keys(), ...inFlightControlAborters.keys()]) {
      cancelDebouncedSlot(key);
    }
    for (const k of Object.keys(optimisticRoomPatch)) {
      delete optimisticRoomPatch[k];
    }
  }

  function clearOptimisticFieldForSlot(slotKey) {
    if (slotKey === "theme") delete optimisticRoomPatch.theme_id;
    else if (slotKey === "mirror") delete optimisticRoomPatch.mirror_on_ipad;
    else if (slotKey === "classes") delete optimisticRoomPatch.class_filter;
    else if (slotKey === "goto") delete optimisticRoomPatch.current_index;
  }

  function scheduleDebouncedControl(slotKey, action, extra = {}, explicitPin = "") {
    const targetPin = String(explicitPin || state.pin || "").trim();
    if (!targetPin) return;
    cancelDebouncedSlot(slotKey);

    const timerId = setTimeout(async () => {
      pendingControlTimers.delete(slotKey);
      const controller = typeof AbortController === "function" ? new AbortController() : null;
      if (controller) {
        inFlightControlAborters.set(slotKey, controller);
      }
      try {
        const res = await fetch("/api/live/control", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pin: targetPin, action, ...extra }),
          signal: controller ? controller.signal : undefined
        });
        const data = await res.json().catch(() => null);
        if (controller && inFlightControlAborters.get(slotKey) === controller) {
          inFlightControlAborters.delete(slotKey);
        }
        clearOptimisticFieldForSlot(slotKey);
        if (res.ok && data?.ok) {
          audio.play("lock");
          if (state.mode === "room" && state.pin === targetPin) {
            await pollRoomOnce(true);
          }
        } else if (data?.error) {
          notify(data.error);
        }
      } catch (err) {
        if (err && err.name === "AbortError") {
          return;
        }
        if (controller && inFlightControlAborters.get(slotKey) === controller) {
          inFlightControlAborters.delete(slotKey);
        }
        clearOptimisticFieldForSlot(slotKey);
      }
    }, SETTING_DEBOUNCE_MS);

    pendingControlTimers.set(slotKey, timerId);
  }

  function notify(msg) {
    if (typeof onNotify === "function") onNotify(msg);
  }

  function setTheme(themeId) {
    state.themeId = themeId || "stadium";
    LiveVisualTokens.applyThemeTokens(state.themeId);
    if (typeof onThemeChanged === "function") onThemeChanged(state.themeId);
  }

  function emitSceneState(nextScene, burstKind = "") {
    const changed = state.sceneState !== nextScene;
    state.sceneState = nextScene;
    if (typeof onVisualStateChanged === "function" && (changed || burstKind)) {
      onVisualStateChanged({ sceneState: nextScene, burst: burstKind });
    }
  }

  const builder = createLiveBuilderController({
    container,
    getThemeId: () => state.themeId,
    onThemePreview: (tid) => setTheme(tid),
    onNotify: notify,
    onCancel: () => {
      state.mode = "launcher";
      loadSetsAndRender();
    },
    onSaved: (savedSet) => {
      state.mode = "launcher";
      state.selectedSetId = savedSet?.id || state.selectedSetId;
      loadSetsAndRender();
    }
  });

  function renderHeaderControls() {
    if (headerPinEl) {
      if (state.mode === "room" && state.pin && state.snapshot?.room?.status !== "ended") {
        headerPinEl.classList.remove("hidden");
        headerPinEl.textContent = `PIN: ${state.pin}`;
      } else {
        headerPinEl.classList.add("hidden");
        headerPinEl.textContent = "";
      }
    }

    if (!headerActionsEl) return;
    headerActionsEl.innerHTML = "";

    // Procedural Canvas Audio Mute Toggle + Master Volume Slider
    const audioCluster = document.createElement("div");
    audioCluster.className = "live-audio-hud-cluster";
    const sfxBtn = document.createElement("button");
    sfxBtn.type = "button";
    sfxBtn.className = "live-btn";
    sfxBtn.style.padding = "5px 10px";
    const sfxIcon = document.createElement("canvas");
    sfxIcon.width = 22;
    sfxIcon.height = 22;
    paintProceduralAudioIcon(sfxIcon, { muted: audio.isMuted(), volume: audio.getVolume() });
    const sfxLbl = document.createElement("span");
    sfxLbl.textContent = audio.isEnabled() ? "AUDIO" : "MUTED";
    sfxBtn.append(sfxIcon, sfxLbl);

    const volSlider = document.createElement("input");
    volSlider.type = "range";
    volSlider.min = "0";
    volSlider.max = "100";
    volSlider.value = String(Math.round(audio.getVolume() * 100));
    volSlider.className = "live-volume-slider";
    volSlider.title = "Master Procedural Synth Volume";

    sfxBtn.addEventListener("click", () => {
      const on = audio.toggle();
      paintProceduralAudioIcon(sfxIcon, { muted: !on, volume: audio.getVolume() });
      sfxLbl.textContent = on ? "AUDIO" : "MUTED";
    });
    volSlider.addEventListener("input", () => {
      const v = Number(volSlider.value) / 100;
      audio.setVolume(v);
      paintProceduralAudioIcon(sfxIcon, { muted: audio.isMuted(), volume: audio.getVolume() });
      sfxLbl.textContent = audio.isEnabled() ? "AUDIO" : "MUTED";
    });
    audioCluster.append(sfxBtn, volSlider);
    headerActionsEl.appendChild(audioCluster);

    if (state.mode === "room" && state.snapshot?.room) {
      const room = state.snapshot.room;

      // Mid-session Theme Selector (instant UI preview + 250ms debounced sync)
      const themeSel = document.createElement("select");
      themeSel.className = "live-select";
      themeSel.style.width = "auto";
      themeSel.title = "Switch 32-Bit Room Theme Mid-Session";
      LIVE_THEME_LIST.forEach((t) => {
        const o = document.createElement("option");
        o.value = t.id;
        o.textContent = `Theme: ${t.name}`;
        if (t.id === room.theme_id) o.selected = true;
        themeSel.appendChild(o);
      });
      themeSel.addEventListener("change", () => {
        const nextTheme = themeSel.value || "stadium";
        room.theme_id = nextTheme;
        optimisticRoomPatch.theme_id = nextTheme;
        setTheme(nextTheme);
        state.lastRenderKey = "";
        renderRoomStage();
        scheduleDebouncedControl("theme", "set_theme", { theme_id: nextTheme });
      });
      headerActionsEl.appendChild(themeSel);

      // Mid-session Mirror Question Text on iPads toggle (instant UI preview + 250ms debounced sync)
      const mirBtn = document.createElement("button");
      mirBtn.type = "button";
      mirBtn.className = "live-btn";
      mirBtn.textContent = room.mirror_on_ipad ? "iPad Text: ON" : "iPad Text: OFF";
      mirBtn.addEventListener("click", () => {
        const nextMirror = room.mirror_on_ipad ? 0 : 1;
        room.mirror_on_ipad = nextMirror;
        optimisticRoomPatch.mirror_on_ipad = nextMirror;
        mirBtn.textContent = nextMirror ? "iPad Text: ON" : "iPad Text: OFF";
        scheduleDebouncedControl("mirror", "set_mirror", { mirror_on_ipad: nextMirror });
      });
      headerActionsEl.appendChild(mirBtn);

      // Mid-session Deck Item Quick-Jump Preview Selector (250ms debounced sync)
      if (Number(room.total_items) > 1 && room.phase !== "lobby" && room.phase !== "podium" && room.phase !== "ended") {
        const itemSel = document.createElement("select");
        itemSel.className = "live-select";
        itemSel.style.width = "auto";
        itemSel.title = "Jump to Deck Item (Debounced 250ms)";
        for (let idx = 0; idx < Number(room.total_items); idx += 1) {
          const o = document.createElement("option");
          o.value = String(idx);
          o.textContent = `Item ${idx + 1} / ${room.total_items}`;
          if (idx === Number(room.current_index)) o.selected = true;
          itemSel.appendChild(o);
        }
        itemSel.addEventListener("change", () => {
          const nextIdx = Number(itemSel.value) || 0;
          room.current_index = nextIdx;
          optimisticRoomPatch.current_index = nextIdx;
          const itemCounterEl = container.querySelector("[data-live-item-counter]");
          if (itemCounterEl) {
            itemCounterEl.textContent = `ITEM ${nextIdx + 1} / ${room.total_items}`;
          }
          scheduleDebouncedControl("goto", "goto", { index: nextIdx });
        });
        headerActionsEl.appendChild(itemSel);
      }

      if (room.status !== "ended") {
        const endBtn = document.createElement("button");
        endBtn.type = "button";
        endBtn.className = "live-btn live-btn-danger";
        endBtn.textContent = "End Live Session";
        endBtn.addEventListener("click", async () => {
          await sendControl("end");
          stopRoomPolling();
          state.mode = "launcher";
          state.pin = "";
          state.snapshot = null;
          if (typeof onLiveActiveChanged === "function") onLiveActiveChanged(false);
          loadSetsAndRender();
        });
        headerActionsEl.appendChild(endBtn);
      }
    }

    if (state.mode !== "room") {
      const repBtn = document.createElement("button");
      repBtn.type = "button";
      repBtn.className = `live-btn ${state.mode === "reports" ? "live-btn-primary" : ""}`;
      repBtn.textContent = state.mode === "reports" ? "Back to Launcher" : "Reports & CSV";
      repBtn.addEventListener("click", () => {
        if (state.mode === "reports") {
          state.mode = "launcher";
          loadSetsAndRender();
        } else {
          stopRoomPolling();
          state.mode = "reports";
          renderReportsView();
        }
      });
      headerActionsEl.appendChild(repBtn);
    }

    const hubBtn = document.createElement("a");
    hubBtn.href = "/";
    hubBtn.className = "live-btn";
    hubBtn.style.textDecoration = "none";
    hubBtn.textContent = "Back to Hub";
    headerActionsEl.appendChild(hubBtn);
  }

  async function loadSetsAndRender() {
    try {
      const [setsRes, activeRes] = await Promise.all([
        fetch("/api/live/sets", { credentials: "same-origin" }),
        fetch("/api/live/active", { credentials: "same-origin" })
      ]);
      const setsData = await setsRes.json().catch(() => ({}));
      const activeData = await activeRes.json().catch(() => ({}));
      state.sets = Array.isArray(setsData?.sets) ? setsData.sets : [];
      state.activeRoomPreview = activeData?.active ? activeData.room : null;
      if (typeof onLiveActiveChanged === "function") {
        onLiveActiveChanged(Boolean(state.activeRoomPreview));
      }
      if (!state.selectedSetId && state.sets.length > 0) {
        state.selectedSetId = state.sets[0].id;
      }
    } catch {
      notify("Could not load Live decks.");
    }
    if (state.mode === "launcher") {
      renderLauncher();
    }
  }

  function renderReportsView() {
    teardownTheaterStage();
    emitSceneState("lobby");
    renderHeaderControls();
    container.innerHTML = "";
    const box = document.createElement("div");
    box.style.width = "100%";
    box.style.maxWidth = "1280px";
    box.style.margin = "0 auto";
    container.appendChild(box);
    mountLiveReportsDashboard(box, { onNotify: notify });
  }

  function renderLauncher() {
    teardownTheaterStage();
    emitSceneState("lobby");
    renderHeaderControls();
    container.innerHTML = "";

    // Resume banner if a Live session is currently open
    if (state.activeRoomPreview) {
      const resumeBar = document.createElement("div");
      resumeBar.className = "live-panel";
      resumeBar.style.borderColor = "#ef4444";
      resumeBar.style.display = "flex";
      resumeBar.style.justifyContent = "space-between";
      resumeBar.style.alignItems = "center";
      resumeBar.style.flexWrap = "wrap";
      resumeBar.style.gap = "12px";

      const clsTxt = state.activeRoomPreview.class_filter || "All Classes";
      resumeBar.innerHTML = `
        <div>
          <div style="font-family:var(--live-font-display); font-weight:900; color:#fca5a5;">
            ACTIVE LIVE SESSION RUNNING — PIN ${escapeHtml(state.activeRoomPreview.pin)}
          </div>
          <div style="font-size:13px; color:var(--live-muted); margin-top:3px;">
            Deck: ${escapeHtml(state.activeRoomPreview.title)} | Target: <span data-active-room-target="1">${escapeHtml(clsTxt)}</span> (Student Arcade Locked)
          </div>
        </div>
        <div style="display:flex; gap:8px;">
          <button type="button" class="live-btn live-btn-primary" data-resume-pin="1">Resume Projector Stage</button>
          <button type="button" class="live-btn live-btn-danger" data-end-existing="1">End &amp; Unlock Classes</button>
        </div>
      `;
      container.appendChild(resumeBar);

      resumeBar.querySelector("[data-resume-pin]")?.addEventListener("click", () => {
        enterRoom(state.activeRoomPreview.pin);
      });
      resumeBar.querySelector("[data-end-existing]")?.addEventListener("click", async () => {
        await fetch("/api/live/control", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pin: state.activeRoomPreview.pin, action: "end" })
        });
        notify("Ended Live session and unlocked student Arcade & Activity Zone.");
        loadSetsAndRender();
      });
    }

    const setupCard = document.createElement("div");
    setupCard.className = "live-panel";

    setupCard.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:16px;">
        <div>
          <h1 style="margin:0; font-family:var(--live-font-display); font-size:22px;">TEACHER LIVE HOST STUDIO</h1>
          <div style="font-size:13px; color:var(--live-muted); margin-top:3px;">
            Whole-Class Interactive Quiz, Polls, Word Cloud, Brainstorm &amp; Slides — Zero-Cost Edge Sync
          </div>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
          <button
            type="button"
            class="live-btn live-btn-gold live-btn-circle-plus"
            data-new-deck="1"
            title="Create / Import Deck"
            aria-label="Create / Import Deck"
          >+</button>
        </div>
      </div>
    `;

    // 1. Multi-Class Targeting Chips
    const clsSec = document.createElement("div");
    clsSec.style.marginBottom = "16px";
    clsSec.innerHTML = `<label class="live-field-label">1. Target Classes (Auto-Redirects &amp; Locks Arcade Only For Selected Classes)</label>`;
    const clsChips = document.createElement("div");
    clsChips.className = "live-chip-row";

    const allChip = document.createElement("button");
    allChip.type = "button";
    allChip.className = `live-chip ${state.selectedClasses.length === 0 ? "is-selected" : ""}`;
    allChip.textContent = "All Classes (3A-4C)";
    const classChipMap = new Map();
    function syncLauncherClassChipVisuals() {
      allChip.classList.toggle("is-selected", state.selectedClasses.length === 0);
      classChipMap.forEach((chipEl, clsKey) => {
        chipEl.classList.toggle("is-selected", state.selectedClasses.includes(clsKey));
      });
      if (state.activeRoomPreview?.pin) {
        const nextFilter = state.selectedClasses.join(",");
        state.activeRoomPreview.class_filter = nextFilter;
        const previewTargetEl = container.querySelector("[data-active-room-target]");
        if (previewTargetEl) {
          previewTargetEl.textContent = nextFilter || "All Classes";
        }
        scheduleDebouncedControl("classes", "set_classes", { class_filter: nextFilter }, state.activeRoomPreview.pin);
      }
    }

    allChip.addEventListener("click", () => {
      state.selectedClasses = [];
      syncLauncherClassChipVisuals();
    });
    clsChips.appendChild(allChip);

    ALL_CLASSES.forEach((cls) => {
      const chip = document.createElement("button");
      chip.type = "button";
      const picked = state.selectedClasses.includes(cls);
      chip.className = `live-chip ${picked ? "is-selected" : ""}`;
      chip.textContent = cls === "4D" ? "4D (Hidden)" : cls;
      chip.addEventListener("click", () => {
        if (state.selectedClasses.includes(cls)) {
          state.selectedClasses = state.selectedClasses.filter((c) => c !== cls);
        } else {
          state.selectedClasses = [...state.selectedClasses, cls];
        }
        syncLauncherClassChipVisuals();
      });
      classChipMap.set(cls, chip);
      clsChips.appendChild(chip);
    });
    clsSec.appendChild(clsChips);
    setupCard.appendChild(clsSec);

    // 2. 8 Switchable 32-Bit Room Themes (instant in-place preview + 250ms debounced sync if active room open)
    const thmSec = document.createElement("div");
    thmSec.style.marginBottom = "16px";
    thmSec.innerHTML = `<label class="live-field-label">2. 32-Bit Live Stage Theme (Switchable Mid-Session)</label>`;
    const thmGrid = document.createElement("div");
    thmGrid.className = "live-chip-row";
    const themeChipMap = new Map();
    LIVE_THEME_LIST.forEach((t) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = `live-chip ${state.themeId === t.id ? "is-selected" : ""}`;
      chip.textContent = t.name;
      chip.title = t.sub;
      chip.addEventListener("click", () => {
        setTheme(t.id);
        themeChipMap.forEach((el, tid) => {
          el.classList.toggle("is-selected", tid === t.id);
        });
        if (state.activeRoomPreview?.pin) {
          scheduleDebouncedControl("theme", "set_theme", { theme_id: t.id }, state.activeRoomPreview.pin);
        }
      });
      themeChipMap.set(t.id, chip);
      thmGrid.appendChild(chip);
    });
    thmSec.appendChild(thmGrid);
    setupCard.appendChild(thmSec);

    // 3. iPad Question Mirror & Randomization Options
    const optSec = document.createElement("div");
    optSec.style.marginBottom = "18px";
    optSec.style.display = "flex";
    optSec.style.flexWrap = "wrap";
    optSec.style.gap = "14px 22px";
    optSec.style.alignItems = "center";

    function makeOptionToggle(checked, labelText, onChange) {
      const lbl = document.createElement("label");
      lbl.style.display = "inline-flex";
      lbl.style.alignItems = "center";
      lbl.style.gap = "8px";
      lbl.style.fontWeight = "800";
      lbl.style.cursor = "pointer";
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = checked;
      cb.addEventListener("change", () => onChange(cb.checked));
      lbl.append(cb, document.createTextNode(labelText));
      return lbl;
    }

    optSec.append(
      makeOptionToggle(state.mirrorOnIpad, "Mirror Question & Prompt Text on Student iPads (ON recommended)", (val) => {
        state.mirrorOnIpad = val;
        if (state.activeRoomPreview?.pin) {
          scheduleDebouncedControl(
            "mirror",
            "set_mirror",
            { mirror_on_ipad: state.mirrorOnIpad ? 1 : 0 },
            state.activeRoomPreview.pin
          );
        }
      }),
      makeOptionToggle(state.randomizeQuestions, "Randomise Questions", (val) => {
        state.randomizeQuestions = val;
      }),
      makeOptionToggle(state.randomizeAnswers, "Randomise Answers", (val) => {
        state.randomizeAnswers = val;
      }),
      makeOptionToggle(state.warmupDemo, "Short Warm-Up Demo (non-scored Beat 2 hint on round 1)", (val) => {
        state.warmupDemo = val;
        syncPacingToActiveRoom();
      }),
      makeOptionToggle(state.hintPreReveal, "Show Hint Pre-Reveal (off = explanation waits for Reveal)", (val) => {
        state.hintPreReveal = val;
        syncPacingToActiveRoom();
      })
    );
    setupCard.appendChild(optSec);

    // 3A. Pacing switch: Fast Arcade (exam revision) vs. Calm Guided (introducing new grammar)
    const paceSec = document.createElement("div");
    paceSec.className = "live-pacing-section";
    const paceLbl = document.createElement("label");
    paceLbl.className = "live-field-label";
    paceLbl.textContent = "Pacing (Beat 2 action-toy timing)";
    const paceRow = document.createElement("div");
    paceRow.className = "live-chip-row";
    const PACES = [
      { id: "fast_arcade", label: "Fast Arcade", sub: "Crisp 3-5s action toys for revision" },
      { id: "calm_guided", label: "Calm Guided", sub: "Unhurried reading and gentler toys for new grammar" }
    ];
    const paceChips = new Map();
    PACES.forEach((p) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = `live-chip live-pacing-chip ${state.pacingMode === p.id ? "is-selected" : ""}`;
      chip.title = p.sub;
      const strong = document.createElement("strong");
      strong.textContent = p.label;
      const small = document.createElement("small");
      small.textContent = p.sub;
      chip.append(strong, small);
      chip.addEventListener("click", () => {
        state.pacingMode = p.id;
        paceChips.forEach((el, id) => el.classList.toggle("is-selected", id === p.id));
        audio.play("lock_in");
        syncPacingToActiveRoom();
      });
      paceChips.set(p.id, chip);
      paceRow.appendChild(chip);
    });
    paceSec.append(paceLbl, paceRow);
    setupCard.appendChild(paceSec);

    // 3B. Categorized Tabbed 32-Bit / Arcade Marquee Mode Selector (ALL 50 / TEAM / CO-OP / SOLO / PARTY & STRATEGY)
    const modeSec = document.createElement("div");
    modeSec.className = "live-marquee-selector-section";

    const headerRow = document.createElement("div");
    headerRow.className = "live-marquee-header-row";
    const headLbl = document.createElement("label");
    headLbl.className = "live-field-label";
    headLbl.style.marginBottom = "0";
    headLbl.textContent = `3. SELECT LIVE ROOM GAME MODE (${CLIENT_GAME_MODE_LIST.length} LIVE DIORAMAS)`;
    const selectedReadout = document.createElement("span");
    selectedReadout.className = "live-marquee-selected-pill";
    headerRow.append(headLbl, selectedReadout);
    modeSec.appendChild(headerRow);

    const TABS = [
      { id: "all", label: `ALL ${CLIENT_GAME_MODE_LIST.length}` },
      { id: "team", label: "TEAM VS. TEAM" },
      { id: "coop", label: "CO-OP" },
      { id: "solo", label: "SOLO" },
      { id: "extended", label: "PARTY & STRATEGY" }
    ];

    const tabBar = document.createElement("div");
    tabBar.className = "live-marquee-tabs";
    tabBar.setAttribute("role", "tablist");
    modeSec.appendChild(tabBar);

    const subOptsHost = document.createElement("div");
    modeSec.appendChild(subOptsHost);

    const gridViewport = document.createElement("div");
    gridViewport.className = "live-marquee-grid-viewport";
    const cardsGrid = document.createElement("div");
    cardsGrid.className = "live-mode-picker-grid live-marquee-cards-grid";
    gridViewport.appendChild(cardsGrid);
    modeSec.appendChild(gridViewport);

    function matchesModeTab(m, tabId) {
      if (tabId === "all") return true;
      if (tabId === "extended") return m.category === "extended" || m.batch === "B";
      if (tabId === "solo") return (m.category === "solo" || m.category === "classic") && m.batch !== "B";
      return m.category === tabId && m.batch !== "B";
    }

    function syncSelectedReadout() {
      const activeMeta = getClientModeMeta(state.gameMode);
      selectedReadout.textContent = `ACTIVE: ${activeMeta.name.toUpperCase()} [${activeMeta.engineBadge || "3D"} / ${activeMeta.stylePill || activeMeta.artBadge || "PIXEL"}]`;
    }

    function renderModeSubOptions() {
      subOptsHost.innerHTML = "";
      const activeMeta = getClientModeMeta(state.gameMode);
      if (activeMeta.supportsBossSelect) {
        const bar = document.createElement("div");
        bar.className = "live-mode-subopts";
        const lbl = document.createElement("strong");
        lbl.style.fontFamily = "var(--live-font-display)";
        lbl.style.fontSize = "12px";
        lbl.style.color = "#fde047";
        lbl.textContent = "SELECT OSRS RAID BOSS:";
        bar.appendChild(lbl);
        CLIENT_BOSS_ROSTER.forEach((b) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = `live-chip ${state.bossId === b.id ? "is-selected" : ""}`;
          btn.textContent = `${b.name} (${b.hp} HP)`;
          btn.addEventListener("click", () => {
            state.bossId = b.id;
            renderModeSubOptions();
          });
          bar.appendChild(btn);
        });
        subOptsHost.appendChild(bar);
      } else if (activeMeta.supportsTeamCount) {
        const bar = document.createElement("div");
        bar.className = "live-mode-subopts";
        const lbl = document.createElement("strong");
        lbl.style.fontFamily = "var(--live-font-display)";
        lbl.style.fontSize = "12px";
        lbl.style.color = "#fde047";
        lbl.textContent = "TEAM SQUAD LANES:";
        bar.appendChild(lbl);
        [2, 3, 4].forEach((cnt) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = `live-chip ${state.teamCount === cnt ? "is-selected" : ""}`;
          btn.textContent = `${cnt} Teams`;
          btn.addEventListener("click", () => {
            state.teamCount = cnt;
            renderModeSubOptions();
          });
          bar.appendChild(btn);
        });
        subOptsHost.appendChild(bar);
      }
    }

    const cardElMap = new Map();

    function renderMarqueeGrid() {
      teardownDioramaPreviews();
      cardsGrid.innerHTML = "";
      cardElMap.clear();
      dioramaManager = new DioramaPreviewManager();

      const filtered = CLIENT_GAME_MODE_LIST.filter((m) => matchesModeTab(m, state.modeFilterTab));
      filtered.forEach((m) => {
        const card = document.createElement("button");
        card.type = "button";
        card.className = `live-mode-card ${state.gameMode === m.id ? "is-selected" : ""}`;
        card.dataset.artStyle = m.pipeline || m.artStyle || "PIXEL_HD2D";

        ["tl", "tr", "bl", "br"].forEach((pos) => {
          const rivet = document.createElement("span");
          rivet.className = `live-card-rivet rivet-${pos}`;
          rivet.setAttribute("aria-hidden", "true");
          card.appendChild(rivet);
        });

        const bannerWrap = document.createElement("div");
        bannerWrap.className = "live-mode-diorama-wrap";
        const dioramaCanvas = document.createElement("canvas");
        dioramaCanvas.className = "live-mode-diorama-canvas";
        dioramaCanvas.setAttribute("aria-hidden", "true");

        const badgeBar = document.createElement("div");
        badgeBar.className = "live-mode-diorama-badges";
        const catTag = document.createElement("span");
        catTag.className = "live-mode-cat-tag";
        catTag.textContent = m.rolePill || (m.categoryLabel || "SOLO").toUpperCase();
        const engineTag = document.createElement("span");
        engineTag.className = "live-mode-engine-tag";
        engineTag.textContent = m.engineBadge || "ART 2D";
        const artTag = document.createElement("span");
        const styleKey = m.pipeline || m.artStyle || "PIXEL_HD2D";
        artTag.className = `live-mode-art-tag art-${styleKey}`;
        artTag.textContent = m.stylePill || m.artBadge || "PIXEL";
        badgeBar.append(catTag, engineTag, artTag);

        bannerWrap.append(dioramaCanvas);
        dioramaManager.register(dioramaCanvas, m.id);

        const body = document.createElement("div");
        body.className = "live-mode-card-body";
        const titleRow = document.createElement("div");
        titleRow.className = "live-mode-card-title-row";
        const crest = createModeCrestCanvas(m.icon, 24, m.primary, m.accent);
        crest.style.flexShrink = "0";
        const titleEl = document.createElement("div");
        titleEl.className = "live-mode-card-title";
        titleEl.textContent = m.name;
        titleRow.append(crest, titleEl);

        const descEl = document.createElement("div");
        descEl.className = "live-mode-card-desc";
        descEl.textContent = m.desc;
        const mech = MODE_BEAT_SPECS[m.id];
        const mechEl = document.createElement("div");
        mechEl.className = "live-mode-card-mechanic";
        if (mech) {
          const verb = document.createElement("strong");
          verb.textContent = mech.verb;
          const hook = document.createElement("span");
          hook.textContent = `${mech.hook} // Toy: ${mech.toy.label} // Chore: ${mech.chore.label}`;
          mechEl.append(verb, hook);
        }
        body.append(badgeBar, titleRow, mechEl, descEl);

        card.append(bannerWrap, body);
        card.addEventListener("click", () => {
          state.gameMode = m.id;
          audio.play("lock_in");
          cardElMap.forEach((el, key) => el.classList.toggle("is-selected", key === m.id));
          syncSelectedReadout();
          renderModeSubOptions();
        });
        cardElMap.set(m.id, card);
        cardsGrid.appendChild(card);
      });
    }

    function renderTabButtons() {
      tabBar.innerHTML = "";
      TABS.forEach((tab) => {
        const count = CLIENT_GAME_MODE_LIST.filter((m) => matchesModeTab(m, tab.id)).length;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.setAttribute("role", "tab");
        const active = state.modeFilterTab === tab.id;
        btn.setAttribute("aria-selected", active ? "true" : "false");
        btn.className = `live-marquee-tab ${active ? "is-active" : ""}`;
        btn.textContent = tab.id === "all" ? `ALL ${count}` : `${tab.label} (${count})`;
        btn.addEventListener("click", () => {
          if (state.modeFilterTab === tab.id) return;
          state.modeFilterTab = tab.id;
          audio.play("lock_in");
          renderTabButtons();
          renderMarqueeGrid();
        });
        tabBar.appendChild(btn);
      });
    }

    setupCard.appendChild(modeSec);
    syncSelectedReadout();
    renderTabButtons();
    renderModeSubOptions();
    renderMarqueeGrid();

    // 4. Question Sets List
    const listHead = document.createElement("label");
    listHead.className = "live-field-label";
    listHead.textContent = `4. Select Deck to Launch (${state.sets.length} Saved)`;
    setupCard.appendChild(listHead);

    if (state.sets.length === 0) {
      const empty = document.createElement("div");
      empty.style.padding = "20px";
      empty.style.borderRadius = "10px";
      empty.style.background = "rgba(8,13,28,0.8)";
      empty.style.color = "var(--live-muted)";
      empty.textContent =
        "No Live decks saved yet. Click the yellow '+' button above to create or import a deck!";
      setupCard.appendChild(empty);
    } else {
      const deckList = document.createElement("div");
      deckList.style.display = "flex";
      deckList.style.flexDirection = "column";
      deckList.style.gap = "10px";

      state.sets.forEach((s) => {
        const card = document.createElement("div");
        card.style.display = "flex";
        card.style.justifyContent = "space-between";
        card.style.alignItems = "center";
        card.style.flexWrap = "wrap";
        card.style.gap = "10px";
        card.style.padding = "12px 15px";
        card.style.borderRadius = "10px";
        card.style.background = "rgba(10, 16, 36, 0.9)";
        card.style.border =
          state.selectedSetId === s.id
            ? "2.5px solid var(--live-accent)"
            : "1.5px solid rgba(148, 163, 184, 0.35)";

        const meta = document.createElement("div");
        meta.innerHTML = `
          <div style="font-weight:900; font-size:16px;">[${escapeHtml(s.grade_tag)}] ${escapeHtml(s.title)}</div>
          <div style="font-size:12.5px; color:var(--live-muted); margin-top:2px;">
            ${s.item_count} items (${s.scored_count} scored, ${s.opinion_count} opinion, ${s.slide_count} slides)
          </div>
        `;

        const btns = document.createElement("div");
        btns.style.display = "flex";
        btns.style.gap = "8px";
        btns.style.flexWrap = "wrap";

        const launchBtn = document.createElement("button");
        launchBtn.type = "button";
        launchBtn.className = "live-btn live-btn-success live-btn-icon";
        launchBtn.title = "Launch LIVE Room";
        launchBtn.setAttribute("aria-label", "Launch LIVE Room");
        launchBtn.appendChild(createLivePixelIconCanvas("play", 2));
        launchBtn.addEventListener("click", () => launchRoomWithSet(s.id));

        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.className = "live-btn live-btn-icon";
        editBtn.title = "Edit Deck";
        editBtn.setAttribute("aria-label", "Edit Deck");
        editBtn.appendChild(createLivePixelIconCanvas("pencil", 2));
        editBtn.addEventListener("click", () => {
          teardownTheaterStage();
          state.mode = "builder";
          renderHeaderControls();
          builder.openEdit(s);
        });

        const exportBtn = document.createElement("button");
        exportBtn.type = "button";
        exportBtn.className = "live-btn live-btn-icon";
        exportBtn.title = "Export CSV";
        exportBtn.setAttribute("aria-label", "Export CSV");
        exportBtn.appendChild(createLivePixelIconCanvas("download", 2));
        exportBtn.addEventListener("click", () => {
          const filename = downloadDeckCsv(s);
          notify(`Exported "${s.title}" to ${filename}`);
        });

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "live-btn live-btn-danger live-btn-icon";
        delBtn.title = "Delete Deck";
        delBtn.setAttribute("aria-label", "Delete Deck");
        delBtn.appendChild(createLivePixelIconCanvas("trash", 2));
        delBtn.addEventListener("click", async () => {
          await fetch("/api/live/sets", {
            method: "POST",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "delete", id: s.id })
          });
          loadSetsAndRender();
        });

        btns.append(launchBtn, editBtn, exportBtn, delBtn);
        card.append(meta, btns);
        deckList.appendChild(card);
      });

      setupCard.appendChild(deckList);
    }

    container.appendChild(setupCard);

    setupCard.querySelector("[data-new-deck]")?.addEventListener("click", () => {
      teardownTheaterStage();
      state.mode = "builder";
      renderHeaderControls();
      builder.openNew();
    });
  }

  function beatConfigPayload() {
    return {
      pacing_mode: state.pacingMode,
      warmup_demo: state.warmupDemo ? 1 : 0,
      show_hint_pre_reveal: state.hintPreReveal ? 1 : 0
    };
  }

  function syncPacingToActiveRoom() {
    const pin = state.activeRoomPreview?.pin || (state.mode === "room" ? state.pin : "");
    if (!pin) return;
    scheduleDebouncedControl("pacing", "set_pacing", beatConfigPayload(), pin);
  }

  async function launchRoomWithSet(setId) {
    try {
      const res = await fetch("/api/live/create", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          set_id: setId,
          theme_id: state.themeId,
          game_mode: state.gameMode,
          team_count: state.teamCount,
          boss_id: state.bossId,
          randomize_questions: state.randomizeQuestions ? 1 : 0,
          randomize_answers: state.randomizeAnswers ? 1 : 0,
          class_filter: state.selectedClasses.join(","),
          mirror_on_ipad: state.mirrorOnIpad ? 1 : 0,
          pacing_mode: state.pacingMode,
          warmup_demo: state.warmupDemo ? 1 : 0,
          show_hint_pre_reveal: state.hintPreReveal ? 1 : 0
        })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        notify(data.error || "Could not create Live room.");
        return;
      }
      audio.play("join");
      if (typeof onLiveActiveChanged === "function") onLiveActiveChanged(true);
      enterRoom(data.pin);
    } catch {
      notify("Network error creating Live room.");
    }
  }

  function enterRoom(pin) {
    state.mode = "room";
    state.pin = String(pin);
    state.lastRenderKey = "";
    state.lastPlayerCount = 0;
    const url = new URL(window.location.href);
    url.searchParams.set("pin", state.pin);
    window.history.replaceState({}, "", url.toString());
    startRoomPolling();
  }

  function stopRoomPolling() {
    cancelAllDebouncedControls();
    if (pollAborter) {
      pollAborter.abort();
      pollAborter = null;
    }
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
    if (clockTimer) {
      clearInterval(clockTimer);
      clockTimer = null;
    }
  }

  function startRoomPolling() {
    stopRoomPolling();
    pollRoomOnce();
    pollTimer = setInterval(() => {
      if (!document.hidden) pollRoomOnce();
    }, 1000);
    clockTimer = setInterval(tickCountdownClock, 250);
  }

  async function pollRoomOnce(forceSync = false) {
    if (!state.pin) return;
    if (pollAborter) {
      if (!forceSync) return;
      pollAborter.abort();
    }
    const controller = typeof AbortController === "function" ? new AbortController() : null;
    pollAborter = controller;
    try {
      const q = forceSync ? "&sync=1" : "";
      const res = await fetch(`/api/live/state?pin=${encodeURIComponent(state.pin)}${q}`, {
        credentials: "same-origin",
        cache: "no-store",
        signal: controller ? controller.signal : undefined
      });
      const data = await res.json();
      if (!res.ok || !data.ok) return;

      // Preserve optimistic in-flight debounced settings so polling never flickers backward
      if (data.room) {
        if (optimisticRoomPatch.theme_id !== undefined) {
          data.room.theme_id = optimisticRoomPatch.theme_id;
        }
        if (optimisticRoomPatch.mirror_on_ipad !== undefined) {
          data.room.mirror_on_ipad = optimisticRoomPatch.mirror_on_ipad;
        }
        if (optimisticRoomPatch.class_filter !== undefined) {
          data.room.class_filter = optimisticRoomPatch.class_filter;
        }
      }

      const prevPhase = state.snapshot?.room?.phase;
      if (data.player_count > state.lastPlayerCount && data.room.phase === "lobby") {
        audio.play("join");
      }
      if (prevPhase === "question" && data.room.phase === "reveal") {
        audio.play("reveal");
      }
      state.lastPlayerCount = data.player_count;
      state.snapshot = data;
      setTheme(data.room.theme_id);

      if (data.room.game_mode) {
        stageRenderer.updateSnapshot(data);
        const winner = data.room?.mode_state?.climax_winner;
        const cKey = winner ? `${data.room.pin}:${winner}` : "";
        if (cKey && state.lastClimaxKey !== cKey) {
          state.lastClimaxKey = cKey;
          audio.play(winner === "coop_loss" ? "defeat_climax" : "victory_climax");
        }
      }

      const renderKey = [
        data.room.state_version,
        data.room.phase,
        data.room.current_index,
        data.room.theme_id,
        data.room.game_mode || "classic",
        data.room.mirror_on_ipad,
        data.room.class_filter || "",
        data.room.spotlight || "",
        data.answered_count,
        data.player_count
      ].join("|");

      if (renderKey !== state.lastRenderKey) {
        state.lastRenderKey = renderKey;
        renderRoomStage();
      }
    } catch {
      // Ignore transient network hiccup or aborted poll
    } finally {
      if (pollAborter === controller) {
        pollAborter = null;
      }
    }
  }

  function tickCountdownClock() {
    const snap = state.snapshot;
    if (!snap?.room || !snap?.item) return;
    if (snap.room.phase !== "question") return;
    const totalSec = Number(snap.item.time_limit) || 0;
    if (totalSec <= 0) return;

    const elapsedSec = Math.max(0, (Date.now() - (Number(snap.room.phase_started_ms) || Date.now())) / 1000);
    const rem = Math.max(0, totalSec - elapsedSec);
    if (countdownCanvasEl) {
      renderCountdownBarCanvas(countdownCanvasEl, rem, totalSec, snap.room.theme_id || state.themeId);
    }
    emitSceneState(rem > 0 && rem <= 5 ? "urgent" : "question");
    if (rem > 0 && rem <= 5) {
      const secCeil = Math.ceil(rem);
      const tickKey = `${snap.room.pin}:${snap.room.current_index}:${secCeil}`;
      if (state.lastTickSecondKey !== tickKey) {
        state.lastTickSecondKey = tickKey;
        audio.play("countdown_tick", { urgency: Math.max(1, 6 - secCeil) });
      }
    }

    const timerKey = `${snap.room.pin}:${snap.room.current_index}:${snap.room.phase_started_ms}`;
    if (rem <= 0 && state.autoTimerTriggeredFor !== timerKey) {
      state.autoTimerTriggeredFor = timerKey;
      sendControl("skip_timer");
    }
  }

  async function sendControl(action, extra = {}) {
    if (!state.pin) return;
    try {
      const res = await fetch("/api/live/control", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: state.pin, action, ...extra })
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        if (action === "reveal") audio.play("reveal");
        else if (action === "finish") audio.play("podium");
        else audio.play("lock");
        await pollRoomOnce(true);
      } else if (data?.error) {
        notify(data.error);
      }
    } catch {
      notify("Control action failed.");
    }
  }

  function renderRoomStage() {
    renderHeaderControls();
    countdownCanvasEl = null;

    const snap = state.snapshot;
    if (!snap?.room) return;
    const { room, item, aggregates, players } = snap;
    if (room.beat_config) {
      state.pacingMode = room.beat_config.pacing === "calm_guided" ? "calm_guided" : "fast_arcade";
      state.warmupDemo = Boolean(room.beat_config.warmup_demo);
      state.hintPreReveal = Boolean(room.beat_config.show_hint_pre_reveal);
    }
    prepareRoomStageTargets(room);

    const burstKey = `${room.pin}:${room.current_index}:${room.phase}`;
    if (room.phase === "lobby") {
      emitSceneState("lobby");
    } else if (room.phase === "podium" || room.phase === "ended") {
      const shouldBurst = room.phase === "podium" && state.lastBurstKey !== burstKey;
      if (shouldBurst) state.lastBurstKey = burstKey;
      emitSceneState("podium", shouldBurst ? "podium" : "");
    } else if (room.phase === "reveal" || room.phase === "leaderboard") {
      const shouldBurst = room.phase === "reveal" && state.lastBurstKey !== burstKey;
      if (shouldBurst) state.lastBurstKey = burstKey;
      emitSceneState("reveal", shouldBurst ? "reveal" : "");
    } else {
      emitSceneState("question");
    }

    // LOBBY PHASE
    if (room.phase === "lobby") {
      const hero = document.createElement("div");
      hero.className = "live-lobby-hero";
      let lobbyClasses = room.class_filter
        ? room.class_filter.split(",").map((c) => c.trim().toUpperCase()).filter(Boolean)
        : [];
      const targetTxt = lobbyClasses.length ? `Classes: ${lobbyClasses.join(",")}` : "All Classes (3A-4C)";
      hero.innerHTML = `
        <div style="flex:1; min-width:260px;">
          <div style="font-size:13px; font-weight:900; letter-spacing:0.08em; color:var(--live-muted);">
            JOIN AUTOMATICALLY OR AT /live.html — <span data-lobby-target-label="1">${escapeHtml(targetTxt)}</span>
          </div>
          <div class="live-giant-pin">${escapeHtml(room.pin)}</div>
          <div style="font-size:15px; font-weight:800; margin-top:4px;">
            Deck: ${escapeHtml(room.set_title)} (${room.total_items} items) // Mode: <span style="color:var(--live-accent);">${escapeHtml(getClientModeMeta(room.game_mode).name)}</span>
          </div>
          <div class="live-chip-row" data-lobby-class-chips="1" style="margin-top:10px;"></div>
          <div style="margin-top:10px; display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <span style="font-size:12px; font-weight:900; color:var(--live-muted);">MODE:</span>
            <select class="live-select" data-lobby-mode-sel="1" style="width:auto; padding:5px 10px; font-size:12.5px;"></select>
            <button type="button" class="live-chip ${room.randomize_questions ? "is-selected" : ""}" data-lobby-rand-q="1">
              Randomise Questions: ${room.randomize_questions ? "ON" : "OFF"}
            </button>
            <button type="button" class="live-chip ${room.randomize_answers ? "is-selected" : ""}" data-lobby-rand-a="1">
              Randomise Answers: ${room.randomize_answers ? "ON" : "OFF"}
            </button>
            <button type="button" class="live-chip is-selected" data-lobby-pacing="1">
              Pacing: ${state.pacingMode === "calm_guided" ? "Calm Guided" : "Fast Arcade"}
            </button>
            <button type="button" class="live-chip ${state.warmupDemo ? "is-selected" : ""}" data-lobby-warmup="1">
              Warm-Up Demo: ${state.warmupDemo ? "ON" : "OFF"}
            </button>
            <button type="button" class="live-chip ${state.hintPreReveal ? "is-selected" : ""}" data-lobby-hint="1">
              Show Hint Pre-Reveal: ${state.hintPreReveal ? "ON" : "OFF"}
            </button>
          </div>
        </div>
        <div style="display:flex; flex-direction:column; gap:10px; align-items:flex-end;">
          <div style="font-family:var(--live-font-num); font-variant-numeric:tabular-nums; font-size:20px; font-weight:900; color:var(--live-accent-2);">
            ${snap.player_count} Players Ready
          </div>
          <button type="button" class="live-btn live-btn-success" style="font-size:16px; padding:12px 24px;" data-start-btn="1">
            START LIVE SESSION &gt;&gt;
          </button>
        </div>
      `;
      stageTopMountEl.appendChild(hero);
      hero.querySelector("[data-start-btn]")?.addEventListener("click", () => sendControl("start"));
      const lobbyModeSel = hero.querySelector("[data-lobby-mode-sel]");
      if (lobbyModeSel) {
        CLIENT_GAME_MODE_LIST.forEach((m) => {
          const opt = document.createElement("option");
          opt.value = m.id;
          opt.textContent = `${m.categoryLabel}: ${m.name}`;
          if (m.id === (room.game_mode || "classic")) opt.selected = true;
          lobbyModeSel.appendChild(opt);
        });
        lobbyModeSel.addEventListener("change", () => {
          sendControl("set_game_mode", {
            game_mode: lobbyModeSel.value,
            team_count: state.teamCount,
            boss_id: state.bossId
          });
        });
      }
      hero.querySelector("[data-lobby-rand-q]")?.addEventListener("click", () => {
        sendControl("set_options", { randomize_questions: !room.randomize_questions });
      });
      hero.querySelector("[data-lobby-rand-a]")?.addEventListener("click", () => {
        sendControl("set_options", { randomize_answers: !room.randomize_answers });
      });
      hero.querySelector("[data-lobby-pacing]")?.addEventListener("click", () => {
        state.pacingMode = state.pacingMode === "calm_guided" ? "fast_arcade" : "calm_guided";
        sendControl("set_pacing", beatConfigPayload());
      });
      hero.querySelector("[data-lobby-warmup]")?.addEventListener("click", () => {
        state.warmupDemo = !state.warmupDemo;
        sendControl("set_pacing", beatConfigPayload());
      });
      hero.querySelector("[data-lobby-hint]")?.addEventListener("click", () => {
        state.hintPreReveal = !state.hintPreReveal;
        sendControl("set_pacing", beatConfigPayload());
      });

      const lobbyChipHost = hero.querySelector("[data-lobby-class-chips]");
      const lobbyTargetLabel = hero.querySelector("[data-lobby-target-label]");
      if (lobbyChipHost) {
        const lobbyChipMap = new Map();
        const lobbyAllChip = document.createElement("button");
        lobbyAllChip.type = "button";
        lobbyAllChip.className = `live-chip ${lobbyClasses.length === 0 ? "is-selected" : ""}`;
        lobbyAllChip.textContent = "All Classes (3A-4C)";

        const applyLobbyClassesPreviewAndSync = () => {
          const ordered = ALL_CLASSES.filter((c) => lobbyClasses.includes(c));
          const all7PublicOnly =
            !ordered.includes("4D") && ordered.length === ALL_CLASSES.length - 1;
          const nextCsv = ordered.length === 0 || all7PublicOnly ? "" : ordered.join(",");
          lobbyClasses = nextCsv ? nextCsv.split(",") : [];
          room.class_filter = nextCsv;
          optimisticRoomPatch.class_filter = nextCsv;
          lobbyAllChip.classList.toggle("is-selected", lobbyClasses.length === 0);
          lobbyChipMap.forEach((btnEl, clsKey) => {
            btnEl.classList.toggle("is-selected", lobbyClasses.includes(clsKey));
          });
          if (lobbyTargetLabel) {
            lobbyTargetLabel.textContent = nextCsv ? `Classes: ${nextCsv}` : "All Classes (3A-4C)";
          }
          scheduleDebouncedControl("classes", "set_classes", { class_filter: nextCsv });
        };

        lobbyAllChip.addEventListener("click", () => {
          lobbyClasses = [];
          applyLobbyClassesPreviewAndSync();
        });
        lobbyChipHost.appendChild(lobbyAllChip);

        ALL_CLASSES.forEach((cls) => {
          const cBtn = document.createElement("button");
          cBtn.type = "button";
          cBtn.className = `live-chip ${lobbyClasses.includes(cls) ? "is-selected" : ""}`;
          cBtn.textContent = cls === "4D" ? "4D (Hidden)" : cls;
          cBtn.addEventListener("click", () => {
            if (lobbyClasses.includes(cls)) {
              lobbyClasses = lobbyClasses.filter((x) => x !== cls);
            } else {
              lobbyClasses = [...lobbyClasses, cls];
            }
            applyLobbyClassesPreviewAndSync();
          });
          lobbyChipMap.set(cls, cBtn);
          lobbyChipHost.appendChild(cBtn);
        });
      }

      const rosterPanel = document.createElement("div");
      rosterPanel.className = "live-panel";
      rosterPanel.innerHTML = `<div style="font-family:var(--live-font-display); font-weight:900; font-size:14px;">
        CONNECTED CLASSROOM IPADS (CLICK X TO KICK)
      </div>`;
      const grid = document.createElement("div");
      grid.className = "live-roster-grid";
      if (!players.length) {
        const waitEl = document.createElement("div");
        waitEl.style.color = "var(--live-muted)";
        waitEl.style.padding = "12px 0";
        waitEl.textContent = "Waiting for targeted student iPads to auto-join...";
        rosterPanel.appendChild(waitEl);
      } else {
        players.forEach((p) => {
          const pill = document.createElement("div");
          pill.className = "live-player-pill";
          const left = document.createElement("div");
          left.className = "live-player-pill-left";
          left.appendChild(createCompanionElement(p.pet_id, 30));
          const txt = document.createElement("span");
          txt.style.overflow = "hidden";
          txt.style.textOverflow = "ellipsis";
          txt.style.whiteSpace = "nowrap";
          const teamTag = p.team_id ? ` [Team ${p.team_id}]` : p.role_class ? ` [${p.role_class.toUpperCase()}]` : "";
          txt.textContent = `${p.pin_label} ${p.display_name}${teamTag}`;
          left.appendChild(txt);

          const kick = document.createElement("button");
          kick.type = "button";
          kick.className = "live-kick-btn";
          kick.textContent = "X";
          kick.title = `Remove ${p.display_name}`;
          kick.addEventListener("click", () => sendControl("kick", { login_id: p.login_id }));

          pill.append(left, kick);
          grid.appendChild(pill);
        });
        rosterPanel.appendChild(grid);
      }
      stageMountEl.appendChild(rosterPanel);
      return;
    }

    // PODIUM / ENDED PHASE
    if (room.phase === "podium" || room.phase === "ended") {
      renderPodiumStage(snap);
      return;
    }

    // LEADERBOARD INTERLUDE PHASE
    if (room.phase === "leaderboard") {
      renderLeaderboardStage(snap);
      return;
    }

    // ACTIVE ITEM STAGE (QUESTION / VOTING / REVEAL / SLIDE)
    const controlStrip = document.createElement("div");
    controlStrip.className = "live-panel";
    controlStrip.style.padding = "12px 16px";
    controlStrip.style.display = "flex";
    controlStrip.style.justifyContent = "space-between";
    controlStrip.style.alignItems = "center";
    controlStrip.style.flexWrap = "wrap";
    controlStrip.style.gap = "12px";

    const statusCluster = document.createElement("div");
    statusCluster.style.display = "flex";
    statusCluster.style.alignItems = "center";
    statusCluster.style.gap = "14px";
    statusCluster.style.flexWrap = "wrap";
    statusCluster.innerHTML = `
      <span data-live-item-counter="1" style="font-family:var(--live-font-num); font-variant-numeric:tabular-nums; font-weight:900; color:var(--live-accent);">
        ITEM ${room.current_index + 1} / ${room.total_items}
      </span>
      <span style="font-weight:900; font-size:14px;">
        ${item?.type === "slide" ? "TEACHING SLIDE" : `ANSWERS: ${snap.answered_count} / ${snap.player_count}`}
      </span>
    `;

    if (room.phase === "question" && item && item.time_limit > 0) {
      countdownCanvasEl = document.createElement("canvas");
      countdownCanvasEl.style.width = "210px";
      countdownCanvasEl.style.height = "26px";
      statusCluster.appendChild(countdownCanvasEl);
    }

    const actionBtns = document.createElement("div");
    actionBtns.style.display = "flex";
    actionBtns.style.gap = "8px";
    actionBtns.style.flexWrap = "wrap";

    const isLastItem = room.current_index + 1 >= room.total_items;

    if (room.phase === "question") {
      if (item?.type === "brainstorm") {
        const voteBtn = document.createElement("button");
        voteBtn.type = "button";
        voteBtn.className = "live-btn live-btn-gold";
        voteBtn.textContent = "Start Brainstorm Voting (2 Votes)";
        voteBtn.addEventListener("click", () => sendControl("start_voting"));
        actionBtns.appendChild(voteBtn);
      } else {
        const skipBtn = document.createElement("button");
        skipBtn.type = "button";
        skipBtn.className = "live-btn";
        skipBtn.textContent = "Skip Timer";
        skipBtn.addEventListener("click", () => sendControl("skip_timer"));
        actionBtns.appendChild(skipBtn);
      }
      const revBtn = document.createElement("button");
      revBtn.type = "button";
      revBtn.className = "live-btn live-btn-primary";
      revBtn.textContent = "Reveal Answer / Results";
      revBtn.addEventListener("click", () => sendControl("reveal"));
      actionBtns.appendChild(revBtn);
    } else if (room.phase === "voting") {
      const revBtn = document.createElement("button");
      revBtn.type = "button";
      revBtn.className = "live-btn live-btn-primary";
      revBtn.textContent = "Lock Votes & Reveal Top Ideas";
      revBtn.addEventListener("click", () => sendControl("reveal"));
      actionBtns.appendChild(revBtn);
    } else if (room.phase === "reveal" || room.phase === "slide") {
      if (room.phase === "reveal" && !isLastItem) {
        const lbBtn = document.createElement("button");
        lbBtn.type = "button";
        lbBtn.className = "live-btn";
        lbBtn.textContent = "Leaderboard";
        lbBtn.addEventListener("click", () => sendControl("leaderboard"));
        actionBtns.appendChild(lbBtn);
      }
      if (!isLastItem) {
        const nextBtn = document.createElement("button");
        nextBtn.type = "button";
        nextBtn.className = "live-btn live-btn-success";
        nextBtn.textContent = "Next Item >>";
        nextBtn.addEventListener("click", () => sendControl("next"));
        actionBtns.appendChild(nextBtn);
      }
    }

    const finBtn = document.createElement("button");
    finBtn.type = "button";
    finBtn.className = "live-btn live-btn-gold";
    finBtn.textContent = isLastItem ? "Finish & Pay Podium Rewards" : "Finish Early & Podium";
    finBtn.addEventListener("click", () => sendControl("finish"));
    actionBtns.appendChild(finBtn);

    controlStrip.append(statusCluster, actionBtns);
    stageTopMountEl.appendChild(controlStrip);

    if (!item) return;

    // Question / Slide Prompt Banner
    const qBanner = document.createElement("div");
    qBanner.className = "live-question-banner";
    qBanner.innerHTML = `
      <div style="font-size:12px; font-weight:900; letter-spacing:0.1em; color:var(--live-accent); text-transform:uppercase;">
        ${escapeHtml(item.type.replace("_", " "))} ${room.phase === "voting" ? "// CLASS VOTING ROUND" : ""}
      </div>
      <h2 class="live-question-prompt">${escapeHtml(item.title || item.prompt)}</h2>
    `;
    if (item.image_url && item.type !== "pin_answer" && item.type !== "drop_pin") {
      const media = document.createElement("div");
      media.className = "live-stage-media";
      const img = document.createElement("img");
      img.src = item.image_url;
      img.alt = "";
      media.appendChild(img);
      qBanner.appendChild(media);
    }
    stageTopMountEl.appendChild(qBanner);

    // Beat 1 / Beat 4 cues (swing twist + warm-up demo) and Beat 3 climax + explanation on reveal
    if (room.phase === "question") {
      mountBeatCues({ host: stageTopMountEl, snapshot: snap });
    } else if (room.phase === "reveal") {
      mountClimaxPlaque({ host: stageTopMountEl, snapshot: snap });
      if (item.explanation) {
        const why = document.createElement("div");
        why.className = "live-reveal-explanation";
        const k = document.createElement("strong");
        k.textContent = "WHY?";
        const p = document.createElement("p");
        p.textContent = item.explanation;
        why.append(k, p);
        stageTopMountEl.appendChild(why);
      }
    }

    renderProjectorBodyForItem(item, room, aggregates);
    tickCountdownClock();
  }

  function renderProjectorBodyForItem(item, room, aggregates) {
    const stageBox = document.createElement("div");
    stageBox.className = "live-panel";

    if (item.type === "slide") {
      if (item.body_text) {
        const p = document.createElement("p");
        p.style.fontSize = "clamp(18px, 2.3vw, 26px)";
        p.style.fontWeight = "800";
        p.style.lineHeight = "1.55";
        p.style.whiteSpace = "pre-line";
        p.style.textAlign = "center";
        p.style.maxWidth = "920px";
        p.style.margin = "8px auto 16px";
        p.textContent = item.body_text;
        stageBox.appendChild(p);
      }
      if (item.video_url) {
        const ytEmbed = parseYouTubeEmbedUrl(item.video_url);
        const vidWrap = document.createElement("div");
        vidWrap.style.display = "flex";
        vidWrap.style.justifyContent = "center";
        if (ytEmbed) {
          const ifr = document.createElement("iframe");
          ifr.src = ytEmbed;
          ifr.style.width = "min(780px, 92vw)";
          ifr.style.height = "430px";
          ifr.style.border = "3px solid var(--live-border)";
          ifr.style.borderRadius = "10px";
          ifr.allow = "fullscreen";
          ifr.allowFullscreen = true;
          vidWrap.appendChild(ifr);
        } else {
          const vid = document.createElement("video");
          vid.src = item.video_url;
          vid.controls = true;
          vid.style.maxWidth = "min(780px, 92vw)";
          vid.style.maxHeight = "430px";
          vid.style.borderRadius = "10px";
          vidWrap.appendChild(vid);
        }
        stageBox.appendChild(vidWrap);
      }
      stageMountEl.appendChild(stageBox);
      return;
    }

    const activeTheme = room.theme_id || state.themeId || "stadium";

    if (item.type === "quiz" || item.type === "true_false" || item.type === "poll") {
      const displayLabels = item.type === "true_false" ? ["TRUE", "FALSE"] : item.options;
      const counts = aggregates?.option_counts || new Array(displayLabels.length).fill(0);
      const correctList =
        item.type === "quiz"
          ? item.correct_indices || [0]
          : item.type === "true_false"
            ? [Number(item.correct_index) || 0]
            : null;

      if (room.phase === "reveal" || item.type === "poll") {
        const chartWrap = document.createElement("div");
        chartWrap.style.display = "flex";
        chartWrap.style.justifyContent = "center";
        chartWrap.style.marginBottom = "16px";
        const chartCvs = document.createElement("canvas");
        renderBarChartCanvas(chartCvs, {
          labels: displayLabels,
          counts,
          correctIndices: room.phase === "reveal" ? correctList : null,
          colors: CHOICE_COLORS,
          itemType: item.type,
          themeId: activeTheme,
          animate: room.phase === "reveal"
        });
        chartWrap.appendChild(chartCvs);
        stageBox.appendChild(chartWrap);
      }

      const grid = document.createElement("div");
      grid.className = "live-options-grid";
      displayLabels.forEach((opt, idx) => {
        const tok = LiveVisualTokens.getChoiceStyle(activeTheme, item.type, idx);
        const card = document.createElement("div");
        const isCorrect = Array.isArray(correctList) && correctList.includes(idx);
        card.className = `live-choice-btn ${
          room.phase === "reveal" && correctList ? (isCorrect ? "is-correct-reveal" : "is-dimmed") : ""
        }`;
        LiveVisualTokens.applyChoiceButtonStyle(card, tok);
        card.style.cursor = "default";
        if (item.type === "true_false") {
          card.style.minHeight = "96px";
          card.style.fontSize = "clamp(20px, 2.6vw, 28px)";
          card.style.fontFamily = "var(--live-font-display)";
          card.style.letterSpacing = "var(--live-display-tracking, 0.05em)";
        }
        card.appendChild(LiveVisualTokens.createChoiceEmblemCanvas(activeTheme, item.type, idx, 38));
        const lbl = document.createElement("span");
        lbl.style.flex = "1";
        lbl.textContent = opt;
        card.appendChild(lbl);

        if (room.phase === "reveal" || item.type === "poll") {
          const badge = document.createElement("strong");
          badge.style.fontFamily = "var(--live-font-num)";
          badge.style.fontVariantNumeric = "tabular-nums";
          badge.style.padding = "3px 10px";
          badge.style.borderRadius = "999px";
          badge.style.background = "rgba(8, 13, 26, 0.55)";
          badge.textContent = `${counts[idx] || 0}`;
          card.appendChild(badge);
        }
        grid.appendChild(card);
      });
      stageBox.appendChild(grid);
      stageMountEl.appendChild(stageBox);
      return;
    }

    if (item.type === "type_answer") {
      if (room.phase !== "reveal") {
        stageBox.innerHTML = `<div style="text-align:center; padding:26px; font-size:20px; font-weight:900; color:var(--live-muted);">
          Students are typing their short answers on their iPads (&lt;= 20 characters)...
        </div>`;
      } else {
        const ansBanner = document.createElement("div");
        ansBanner.style.textAlign = "center";
        ansBanner.style.marginBottom = "16px";
        ansBanner.innerHTML = `
          <div style="font-size:13px; color:#86efac; font-weight:900;">ACCEPTED CORRECT ANSWERS</div>
          <div style="font-size:28px; font-weight:900; color:#fde047;">
            ${escapeHtml((item.acceptable_answers || []).join("  /  "))}
          </div>
        `;
        stageBox.appendChild(ansBanner);

        const wall = document.createElement("div");
        wall.className = "live-cards-wall";
        (aggregates?.typed_groups || []).forEach((g) => {
          const c = document.createElement("div");
          c.className = "live-idea-card";
          c.style.borderColor = g.is_correct ? "#4ade80" : "#f43f5e";
          c.innerHTML = `
            <div class="live-idea-text">${escapeHtml(g.text)}</div>
            <div class="live-idea-meta">
              <span>${g.is_correct ? "CORRECT" : "TRY AGAIN"}</span>
              <strong>x${g.count}</strong>
            </div>
          `;
          wall.appendChild(c);
        });
        stageBox.appendChild(wall);
      }
      stageMountEl.appendChild(stageBox);
      return;
    }

    if (item.type === "puzzle") {
      const list = document.createElement("div");
      list.className = "live-puzzle-list";
      const displayTiles = room.phase === "reveal" ? item.items || [] : item.shuffled_items || item.items || [];
      const hdr = document.createElement("div");
      hdr.style.fontWeight = "900";
      hdr.style.marginBottom = "10px";
      hdr.style.color = room.phase === "reveal" ? "#86efac" : "var(--live-muted)";
      hdr.textContent =
        room.phase === "reveal"
          ? `CORRECT ORDER (${aggregates?.correct_count || 0} / ${aggregates?.total_count || 0} students matched!)`
          : "Arrange these tiles into the right order on your iPad:";
      stageBox.appendChild(hdr);

      displayTiles.forEach((t, idx) => {
        const tile = document.createElement("div");
        tile.className = "live-puzzle-tile";
        tile.style.cursor = "default";
        const left = document.createElement("div");
        left.style.display = "flex";
        left.style.alignItems = "center";
        left.style.gap = "10px";
        left.append(LiveVisualTokens.createPuzzleBadgeElement(idx, activeTheme), document.createTextNode(t));
        tile.appendChild(left);
        list.appendChild(tile);
      });
      stageBox.appendChild(list);
      stageMountEl.appendChild(stageBox);
      return;
    }

    if (item.type === "slider") {
      const host = document.createElement("div");
      host.style.display = "flex";
      host.style.flexDirection = "column";
      host.style.alignItems = "center";
      host.style.gap = "10px";
      const sliderWrap = document.createElement("div");
      sliderWrap.style.width = "100%";
      sliderWrap.style.display = "flex";
      sliderWrap.style.justifyContent = "center";
      mountInteractiveSliderCanvas(sliderWrap, {
        min: item.min,
        max: item.max,
        step: item.step,
        unit: item.unit,
        initialValue: room.phase === "reveal" ? item.target_value : Math.round((item.min + item.max) / 2),
        disabled: true,
        revealTarget: room.phase === "reveal" ? item.target_value : null,
        revealMargin: room.phase === "reveal" ? item.margin : 0,
        submittedValues: room.phase === "reveal" ? aggregates?.slider_values || [] : [],
        themeId: activeTheme
      });
      host.appendChild(sliderWrap);
      if (room.phase === "reveal") {
        const cap = document.createElement("div");
        cap.style.fontWeight = "900";
        cap.style.fontSize = "18px";
        cap.style.color = "#86efac";
        const u = item.unit ? ` ${item.unit}` : "";
        cap.textContent = `Target: ${item.target_value}${u} (Allowed margin: +/- ${item.margin}${u})`;
        host.appendChild(cap);
      }
      stageBox.appendChild(host);
      stageMountEl.appendChild(stageBox);
      return;
    }

    if (item.type === "pin_answer" || item.type === "drop_pin") {
      const wrap = document.createElement("div");
      wrap.style.display = "flex";
      wrap.style.justifyContent = "center";
      const showPins = item.type === "drop_pin" || room.phase === "reveal";
      mountInteractivePinCanvas(wrap, {
        imageUrl: item.image_url,
        targetZone: item.type === "pin_answer" && room.phase === "reveal" ? item.target : null,
        pins: showPins ? aggregates?.pins || [] : [],
        themeId: activeTheme,
        interactive: false
      });
      stageBox.appendChild(wrap);
      stageMountEl.appendChild(stageBox);
      return;
    }

    if (item.type === "word_cloud") {
      const wrap = document.createElement("div");
      wrap.style.display = "flex";
      wrap.style.justifyContent = "center";
      const wcCanvas = document.createElement("canvas");
      renderWordCloudCanvas(wcCanvas, aggregates?.words || [], activeTheme);
      wrap.appendChild(wcCanvas);
      stageBox.appendChild(wrap);
      stageMountEl.appendChild(stageBox);
      return;
    }

    if (item.type === "brainstorm") {
      const ideas = aggregates?.ideas || [];
      const help = document.createElement("div");
      help.style.fontSize = "13px";
      help.style.color = "var(--live-muted)";
      help.style.marginBottom = "10px";
      help.textContent =
        room.phase === "question"
          ? "Group similar ideas using the dropdown on each card (or drag one card onto another to merge groups), then click Start Brainstorm Voting!"
          : "Students are casting up to 2 votes on their favorite ideas!";
      stageBox.appendChild(help);

      const currentGroups = {};
      ideas.forEach((idObj) => {
        if (idObj.group) currentGroups[idObj.id] = idObj.group;
      });

      const wall = document.createElement("div");
      wall.className = "live-cards-wall";
      ideas.forEach((idea) => {
        const card = document.createElement("div");
        card.className = "live-idea-card";
        card.draggable = true;
        card.dataset.ideaId = idea.id;

        card.addEventListener("dragstart", (e) => {
          e.dataTransfer?.setData("text/plain", idea.id);
        });
        card.addEventListener("dragover", (e) => {
          e.preventDefault();
        });
        card.addEventListener("drop", (e) => {
          e.preventDefault();
          const draggedId = e.dataTransfer?.getData("text/plain");
          if (!draggedId || draggedId === idea.id) return;
          const targetGrp = currentGroups[idea.id] || "Group A";
          currentGroups[idea.id] = targetGrp;
          currentGroups[draggedId] = targetGrp;
          sendControl("group_ideas", { groups: currentGroups });
        });

        const topRow = document.createElement("div");
        topRow.style.display = "flex";
        topRow.style.justifyContent = "space-between";
        topRow.style.alignItems = "center";
        topRow.style.gap = "6px";

        const grpSel = document.createElement("select");
        grpSel.className = "live-select";
        grpSel.style.padding = "3px 6px";
        grpSel.style.fontSize = "11.5px";
        grpSel.style.width = "auto";
        BRAINSTORM_GROUPS.forEach((g) => {
          const o = document.createElement("option");
          o.value = g;
          o.textContent = g || "Ungrouped";
          if ((idea.group || "") === g) o.selected = true;
          grpSel.appendChild(o);
        });
        grpSel.addEventListener("change", () => {
          currentGroups[idea.id] = grpSel.value;
          scheduleDebouncedControl("group_ideas", "group_ideas", { groups: { ...currentGroups } });
        });

        const voteChip = document.createElement("strong");
        voteChip.style.color = "#fde047";
        voteChip.style.fontFamily = "var(--live-font-num)";
        voteChip.style.fontVariantNumeric = "tabular-nums";
        voteChip.textContent = `Votes: ${idea.votes_count}`;
        topRow.append(grpSel, voteChip);

        const body = document.createElement("div");
        body.className = "live-idea-text";
        body.textContent = idea.text;

        const foot = document.createElement("div");
        foot.className = "live-idea-meta";
        foot.textContent = idea.author_label;

        card.append(topRow, body, foot);
        wall.appendChild(card);
      });
      stageBox.appendChild(wall);
      stageMountEl.appendChild(stageBox);
      return;
    }

    if (item.type === "open_ended") {
      const responses = aggregates?.responses || [];
      const spotlightId = room.spotlight;
      const spotlightResp = spotlightId
        ? responses.find((r) => String(r.id).toLowerCase() === String(spotlightId).toLowerCase())
        : null;

      if (spotlightResp) {
        const spot = document.createElement("div");
        spot.style.padding = "24px";
        spot.style.marginBottom = "16px";
        spot.style.borderRadius = "12px";
        spot.style.background = "rgba(30, 58, 138, 0.45)";
        spot.style.border = "3px solid #fde047";
        spot.innerHTML = `
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
            <strong style="color:var(--live-accent); font-family:var(--live-font-display);">SPOTLIGHT RESPONSE — ${escapeHtml(
              spotlightResp.author_label
            )}</strong>
            <button type="button" class="live-btn" data-clear-spot="1">Close Spotlight</button>
          </div>
          <div style="font-size:clamp(22px, 3vw, 34px); font-weight:900; line-height:1.4;">
            "${escapeHtml(spotlightResp.text)}"
          </div>
        `;
        spot.querySelector("[data-clear-spot]")?.addEventListener("click", () => {
          sendControl("spotlight", { login_id: null });
        });
        stageBox.appendChild(spot);
      }

      const hint = document.createElement("div");
      hint.style.fontSize = "12.5px";
      hint.style.color = "var(--live-muted)";
      hint.style.marginBottom = "10px";
      hint.textContent = "Click any student response card below to zoom it into Projector Spotlight:";
      stageBox.appendChild(hint);

      const wall = document.createElement("div");
      wall.className = "live-cards-wall";
      responses.forEach((r) => {
        const card = document.createElement("div");
        card.className = "live-idea-card";
        card.style.cursor = "pointer";
        card.innerHTML = `
          <div class="live-idea-text">${escapeHtml(r.text)}</div>
          <div class="live-idea-meta">
            <span>${escapeHtml(r.author_label)}</span>
            <span style="color:var(--live-accent);">[Spotlight]</span>
          </div>
        `;
        card.addEventListener("click", () => {
          room.spotlight = r.id;
          renderRoomStage();
          scheduleDebouncedControl("spotlight", "spotlight", { login_id: r.id });
        });
        wall.appendChild(card);
      });
      stageBox.appendChild(wall);
      stageMountEl.appendChild(stageBox);
      return;
    }

    if (item.type === "scale_nps") {
      const buckets = aggregates?.buckets || {};
      const labels = [];
      const counts = [];
      for (let v = item.min; v <= item.max; v += 1) {
        labels.push(String(v));
        counts.push(Number(buckets[v]) || 0);
      }
      const npsPart = aggregates?.nps !== null && aggregates?.nps !== undefined ? `  |  NPS: ${aggregates.nps}` : "";
      const summary = `Average: ${aggregates?.mean || 0} / ${item.max}${npsPart} (${
        aggregates?.total_ratings || 0
      } ratings)`;

      const wrap = document.createElement("div");
      wrap.style.display = "flex";
      wrap.style.flexDirection = "column";
      wrap.style.alignItems = "center";
      wrap.style.gap = "8px";
      const chartCvs = document.createElement("canvas");
      renderBarChartCanvas(chartCvs, {
        labels,
        counts,
        summaryText: summary,
        themeId: activeTheme
      });
      const ends = document.createElement("div");
      ends.style.display = "flex";
      ends.style.justifyContent = "space-between";
      ends.style.width = "min(740px, 100%)";
      ends.style.fontSize = "13px";
      ends.style.fontWeight = "800";
      ends.style.color = "var(--live-muted)";
      ends.innerHTML = `<span>${item.min}: ${escapeHtml(item.low_label)}</span><span>${item.max}: ${escapeHtml(
        item.high_label
      )}</span>`;
      wrap.append(chartCvs, ends);
      stageBox.appendChild(wrap);
      stageMountEl.appendChild(stageBox);
    }
  }

  function renderLeaderboardStage(snap) {
    const panel = document.createElement("div");
    panel.className = "live-panel";
    panel.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
        <h2 style="margin:0; font-family:var(--live-font-display);">LIVE STANDINGS</h2>
        <button type="button" class="live-btn live-btn-success" data-lb-next="1">Next Item &gt;&gt;</button>
      </div>
    `;
    panel.querySelector("[data-lb-next]")?.addEventListener("click", () => sendControl("next"));

    const list = document.createElement("div");
    list.style.display = "flex";
    list.style.flexDirection = "column";
    list.style.gap = "8px";

    (snap.players || []).slice(0, 8).forEach((p, idx) => {
      const row = document.createElement("div");
      row.className = "live-player-pill";
      row.style.padding = "10px 16px";
      row.style.fontSize = "16px";
      const left = document.createElement("div");
      left.className = "live-player-pill-left";
      const rk = document.createElement("strong");
      rk.style.fontFamily = "var(--live-font-num)";
      rk.style.fontVariantNumeric = "tabular-nums";
      rk.style.width = "36px";
      rk.style.color = idx < 3 ? "#fde047" : "#94a3b8";
      rk.textContent = `#${idx + 1}`;
      left.append(rk, createCompanionElement(p.pet_id, 34));
      const nm = document.createElement("span");
      nm.textContent = `${p.pin_label} — ${p.display_name}`;
      left.appendChild(nm);

      const right = document.createElement("div");
      right.style.fontFamily = "var(--live-font-num)";
      right.style.fontVariantNumeric = "tabular-nums";
      right.style.color = "#fde047";
      right.textContent = `${p.score} pts${p.streak >= 2 ? ` (${p.streak}x streak)` : ""}`;
      row.append(left, right);
      list.appendChild(row);
    });

    panel.appendChild(list);
    stageMountEl.appendChild(panel);
  }

  function renderPodiumStage(snap) {
    const rewards = Array.isArray(snap.podium_rewards) ? snap.podium_rewards : [];
    const topPlayers = rewards.length ? rewards : snap.players || [];

    const hero = document.createElement("div");
    hero.className = "live-panel";
    hero.style.textAlign = "center";

    const topBar = document.createElement("div");
    topBar.style.display = "flex";
    topBar.style.justifyContent = "space-between";
    topBar.style.alignItems = "center";
    topBar.style.flexWrap = "wrap";
    topBar.style.gap = "10px";
    topBar.style.marginBottom = "12px";
    topBar.innerHTML = `
      <h2 style="margin:0; font-family:var(--live-font-display); color:var(--live-accent);">
        CHAMPIONSHIP PODIUM — COINS &amp; DEFEND! BONDS CREDITED
      </h2>
    `;

    if (snap.room.status !== "ended") {
      const endBtn = document.createElement("button");
      endBtn.type = "button";
      endBtn.className = "live-btn live-btn-danger";
      endBtn.textContent = "End Live Session & Unlock Student Arcade";
      endBtn.addEventListener("click", async () => {
        await sendControl("end");
        if (typeof onLiveActiveChanged === "function") onLiveActiveChanged(false);
      });
      topBar.appendChild(endBtn);
    } else {
      const doneBtn = document.createElement("button");
      doneBtn.type = "button";
      doneBtn.className = "live-btn live-btn-primary";
      doneBtn.textContent = "Back to Host Studio";
      doneBtn.addEventListener("click", () => {
        stopRoomPolling();
        state.mode = "launcher";
        state.pin = "";
        state.snapshot = null;
        loadSetsAndRender();
      });
      topBar.appendChild(doneBtn);
    }
    hero.appendChild(topBar);

    const podiumWrap = document.createElement("div");
    podiumWrap.style.display = "flex";
    podiumWrap.style.justifyContent = "center";
    podiumWrap.style.marginBottom = "16px";
    const podCvs = document.createElement("canvas");
    renderPodiumCanvas(podCvs, topPlayers.slice(0, 3), snap.room.theme_id || state.themeId);
    podiumWrap.appendChild(podCvs);
    hero.appendChild(podiumWrap);
    const medals = snap.room?.mode_state?.beats?.medallions || [];
    if (medals.length) {
      const medalHead = document.createElement("h3");
      medalHead.className = "live-medallion-heading";
      medalHead.textContent = "POST-MATCH MEDALLIONS";
      hero.appendChild(medalHead);
      renderMedallionStrip(hero, medals, { size: 76 });
    }
    stageMountEl.appendChild(hero);

    // Top 3 Most-Missed Questions Review
    const missed = Array.isArray(snap.top_missed) ? snap.top_missed : [];
    if (missed.length > 0) {
      const missedBox = document.createElement("div");
      missedBox.className = "live-panel";
      missedBox.innerHTML = `<h3 style="margin:0 0 10px; font-family:var(--live-font-display); font-size:16px; color:#fca5a5;">
        TOP ${missed.length} MOST-MISSED QUESTIONS REVIEW
      </h3>`;
      const mList = document.createElement("div");
      mList.style.display = "grid";
      mList.style.gridTemplateColumns = "repeat(auto-fit, minmax(260px, 1fr))";
      mList.style.gap = "10px";
      missed.forEach((m) => {
        const card = document.createElement("div");
        card.className = "live-idea-card";
        card.style.borderColor = "#f87171";
        card.innerHTML = `
          <div style="font-size:12px; font-weight:900; color:#fca5a5;">
            Q${m.item_index + 1} (${m.accuracy_pct}% Class Accuracy — ${m.correct_count}/${m.total_count})
          </div>
          <div class="live-idea-text">${escapeHtml(m.prompt)}</div>
          <div style="font-size:13px; font-weight:900; color:#86efac;">
            Correct: ${escapeHtml(m.correct_summary)}
          </div>
        `;
        mList.appendChild(card);
      });
      missedBox.appendChild(mList);
      stageMountEl.appendChild(missedBox);
    }

    // Personalized Rewards Table
    if (rewards.length > 0) {
      const rwBox = document.createElement("div");
      rwBox.className = "live-panel";
      rwBox.innerHTML = `<h3 style="margin:0 0 10px; font-family:var(--live-font-display); font-size:16px;">
        CLASS REWARD BREAKDOWN (COINS &amp; DEFEND! BONDS)
      </h3>`;
      const grid = document.createElement("div");
      grid.className = "live-roster-grid";
      grid.style.gridTemplateColumns = "repeat(auto-fill, minmax(250px, 1fr))";
      rewards.forEach((r) => {
        const card = document.createElement("div");
        card.className = "live-player-pill";
        card.style.flexDirection = "column";
        card.style.alignItems = "flex-start";
        const bonusTxt = r.bonus_coins > 0 ? ` + ${r.bonus_coins} (${r.bonus_label})` : "";
        card.innerHTML = `
          <div style="display:flex; justify-content:space-between; width:100%;">
            <strong>#${r.rank} ${escapeHtml(r.class_name)} ${escapeHtml(r.display_name)}</strong>
            <span style="color:var(--live-accent); font-family:var(--live-font-num); font-variant-numeric:tabular-nums;">${r.score} pts</span>
          </div>
          <div style="font-size:12px; color:#86efac;">
            +${r.total_coins} Coins &amp; +${r.total_bonds} Bonds (Perf ${r.perf_coins}${escapeHtml(bonusTxt)})
          </div>
        `;
        grid.appendChild(card);
      });
      rwBox.appendChild(grid);
      stageMountEl.appendChild(rwBox);
    }
  }

  return {
    mount(initialPin = "") {
      if (initialPin && /^\d{6}$/.test(initialPin)) {
        enterRoom(initialPin);
      } else {
        loadSetsAndRender();
      }
    },
    destroy() {
      teardownTheaterStage();
      stopRoomPolling();
    }
  };
}

function escapeHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
