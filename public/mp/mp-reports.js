// Teacher Gatekeeper Publisher ("Publish to Multiplayer (Mode B)") &
// Performance Analytics Reports Dashboard (Overview, Per-Student Logs, Weakest-First Items,
// 1-Click Review Deck Generator, UTF-8 CSV Export).
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this file.

import { createMpPixelIconCanvas } from "./mp-pixel-art.js?v=1";
import { DioramaPreviewManager } from "../live/live-diorama-preview.js?v=7";
import { getSharedLiveAudio } from "../live/live-audio.js?v=6";

const PUBLIC_CLASSES = ["3A", "3B", "3C", "3D", "4A", "4B", "4C"];
const ADMIN_CLASSES = [...PUBLIC_CLASSES, "4D"];

export const MP_PRESET_CATALOG = Object.freeze([
  {
    id: "mp_boss_raid",
    title: "OSRS Dragon & Titan Raid",
    mechanicPill: "CO-OP BOSS RAID",
    engine: "ENGINE_D_PIXEL_HD2D",
    engineBadge: "HD-2D",
    artStyle: "PIXEL_HD2D",
    artBadge: "PIXEL",
    readabilitySurface: "dark-frosted",
    rule: "Volcanic basalt bridge, knight slashes/bolts/heals, Fire Dragon & Stone Titan, treasure chest clear."
  },
  {
    id: "mp_grand_prix",
    title: "Skyway & Circuit Grand Prix",
    mechanicPill: "3D CIRCUIT RACE",
    engine: "ENGINE_A_THREE_3D",
    engineBadge: "3D",
    artStyle: "NEON_HYPER_ARCADE",
    artBadge: "NEON 3D",
    readabilitySurface: "dark-frosted",
    rule: "3D elevated twilight neon-cloud circuit, banked boost pads, leaning 3D hover-karts & laser gate."
  },
  {
    id: "mp_gold_rush",
    title: "Crystal Cavern Gold Rush",
    mechanicPill: "GPU MINING RUSH",
    engine: "ENGINE_B_PIXI_GPU2D",
    engineBadge: "GPU 2D",
    artStyle: "NEON_HYPER_ARCADE",
    artBadge: "BIOLUM",
    readabilitySurface: "dark-frosted",
    rule: "Deep indigo crystal cavern, pulsing faceted gem clusters, miners & overflowing nugget carts."
  },
  {
    id: "mp_territory",
    title: "Four-Banner Kingdom Siege",
    mechanicPill: "4-BANNER SIEGE",
    engine: "ENGINE_E_CANVAS_ART",
    engineBadge: "ART 2D",
    artStyle: "PAINTERLY_STORYBOOK",
    artBadge: "PAINTERLY",
    readabilitySurface: "warm-parchment",
    rule: "Sunlit alpine valley, Crimson/Cobalt/Emerald/Gold stone towers, flaming volleys & golden horn waves."
  },
  {
    id: "mp_pet_arena",
    title: "Safari Companion Showdown",
    mechanicPill: "3D CREATURE DUEL",
    engine: "ENGINE_A_THREE_3D",
    engineBadge: "3D",
    artStyle: "PAINTERLY_STORYBOOK",
    artBadge: "CEL 3D",
    readabilitySurface: "warm-parchment",
    rule: "3D golden-hour savanna ruins, wind-swaying grass, sculpted 3D wildlife companions & star-lit podium."
  }
]);

function escapeCsvCell(val) {
  let s = String(val ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function mountMpPublisherPanel(container, { preselectedSetId = null, onChanged = null, onNotify = null } = {}) {
  const notify = (msg) => {
    if (typeof onNotify === "function") onNotify(msg);
  };
  const sfx = getSharedLiveAudio();
  let presetDioramaMgr = null;

  function teardownPresetDioramas() {
    if (presetDioramaMgr) {
      presetDioramaMgr.destroy();
      presetDioramaMgr = null;
    }
  }

  let state = {
    loading: true,
    loadError: "",
    configs: [],
    sets: [],
    arenaGames: [],
    hubGames: [],
    setId: preselectedSetId ? Number(preselectedSetId) : 0,
    track: "arena",
    gameId: "mp_boss_raid",
    selectedClasses: [], // empty = All Public Classes
    winMode: "timed",
    winValue: 300,
    maxPlayers: 30,
    allowStudentCreate: true,
    saving: false
  };

  async function loadData() {
    state.loading = true;
    state.loadError = "";
    render();
    try {
      const res = await fetch("/api/mp/config", { credentials: "same-origin", cache: "no-store" });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok) {
        state.configs = data.configs || [];
        state.sets = (data.sets || []).filter((s) => s.scoredCount > 0);
        state.arenaGames = data.arena_games || [];
        state.hubGames = data.hub_games || [];
        if (preselectedSetId) {
          state.setId = Number(preselectedSetId);
        } else if (!state.setId && state.sets.length > 0) {
          state.setId = state.sets[0].id;
        }
        const curList = state.track === "arena" ? state.arenaGames : state.hubGames;
        if (curList.length > 0 && !curList.some((g) => g.id === state.gameId)) {
          state.gameId = curList[0].id;
        }
      } else {
        state.loadError = data?.error || `Could not load Multiplayer configs (HTTP ${res.status}).`;
        notify(state.loadError);
      }
    } catch {
      state.loadError = "Failed to load Multiplayer Mode B configurations (network error).";
      notify(state.loadError);
    } finally {
      state.loading = false;
      render();
    }
  }

  async function publishConfig() {
    if (!state.setId) {
      notify("Select a Saved LIVE Deck with Test Knowledge items first.");
      return;
    }
    state.saving = true;
    render();
    try {
      const res = await fetch("/api/mp/config", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          set_id: state.setId,
          track: state.track,
          game_id: state.gameId,
          class_filter: state.selectedClasses.join(","),
          win_mode: state.winMode,
          win_value: state.winValue,
          max_players: state.maxPlayers,
          allow_student_create: state.allowStudentCreate ? 1 : 0,
          is_open: 1
        })
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        notify(data?.error || "Could not open Multiplayer config.");
      } else {
        notify("Published to Multiplayer (Mode B)!");
        await loadData();
        onChanged?.(data.config);
      }
    } catch {
      notify("Network error while publishing Mode B config.");
    } finally {
      state.saving = false;
      render();
    }
  }

  async function toggleConfigField(cfg, patch) {
    try {
      const res = await fetch("/api/mp/config", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: cfg.id, ...patch })
      });
      const data = await res.json();
      if (data?.ok) {
        notify(patch.is_open === false ? "Closed Mode B config and locked active rooms." : "Updated Mode B config.");
        await loadData();
        onChanged?.(data.config);
      } else {
        notify(data?.error || "Update failed.");
      }
    } catch {
      notify("Network error updating config.");
    }
  }

  async function hostRoomForConfig(cfg) {
    try {
      const res = await fetch("/api/mp/room/create", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config_id: cfg.id })
      });
      const data = await res.json();
      if (data?.ok && data.pin) {
        window.location.href = `/mp.html?pin=${encodeURIComponent(data.pin)}`;
      } else {
        notify(data?.error || "Failed to host room.");
      }
    } catch {
      notify("Network error creating room.");
    }
  }

  function render() {
    teardownPresetDioramas();
    container.innerHTML = "";
    const wrap = document.createElement("div");
    wrap.style.display = "flex";
    wrap.style.flexDirection = "column";
    wrap.style.gap = "14px";

    const head = document.createElement("div");
    head.style.display = "flex";
    head.style.alignItems = "center";
    head.style.justifyContent = "space-between";
    head.style.flexWrap = "wrap";
    head.style.gap = "8px";
    const titleBox = document.createElement("div");
    titleBox.style.display = "flex";
    titleBox.style.alignItems = "center";
    titleBox.style.gap = "8px";
    titleBox.appendChild(createMpPixelIconCanvas("beacon", 2));
    const h3 = document.createElement("h3");
    h3.style.margin = "0";
    h3.style.fontFamily = "Orbitron, sans-serif";
    h3.textContent = "PUBLISH TO MULTIPLAYER (MODE B)";
    titleBox.appendChild(h3);
    const refBtn = document.createElement("button");
    refBtn.type = "button";
    refBtn.className = "mp-btn";
    refBtn.textContent = "Refresh";
    refBtn.addEventListener("click", loadData);
    head.append(titleBox, refBtn);
    wrap.appendChild(head);

    if (state.loading) {
      const ld = document.createElement("div");
      ld.textContent = "Loading Saved LIVE Decks & Multiplayer configs...";
      wrap.appendChild(ld);
      container.appendChild(wrap);
      return;
    }

    if (state.loadError) {
      const errBanner = document.createElement("div");
      errBanner.style.padding = "10px 14px";
      errBanner.style.borderRadius = "10px";
      errBanner.style.border = "1px solid rgba(248, 113, 113, 0.55)";
      errBanner.style.background = "rgba(127, 29, 29, 0.45)";
      errBanner.style.color = "#fecaca";
      errBanner.style.fontSize = "13px";
      errBanner.style.fontWeight = "800";
      errBanner.textContent = `Load error: ${state.loadError}`;
      wrap.appendChild(errBanner);
    }

    // Config Builder Card
    const form = document.createElement("div");
    form.className = "mp-panel";
    form.style.display = "grid";
    form.style.gridTemplateColumns = "repeat(auto-fit, minmax(220px, 1fr))";
    form.style.gap = "12px";

    // 1. Saved LIVE Deck
    const deckBox = document.createElement("div");
    deckBox.innerHTML = "<label style='display:block;font-size:12px;font-weight:800;color:#94a3b8;margin-bottom:4px;'>1. SAVED LIVE DECK (REQUIRED)</label>";
    const deckSel = document.createElement("select");
    deckSel.className = "mp-select";
    deckSel.style.width = "100%";
    if (state.sets.length === 0) {
      const opt = document.createElement("option");
      opt.value = "0";
      opt.textContent = "No saved decks with Test Knowledge items";
      deckSel.appendChild(opt);
    } else {
      state.sets.forEach((s) => {
        const opt = document.createElement("option");
        opt.value = String(s.id);
        opt.textContent = `${s.title} (${s.scoredCount} items)`;
        opt.selected = Number(state.setId) === Number(s.id);
        deckSel.appendChild(opt);
      });
    }
    deckSel.addEventListener("change", () => {
      state.setId = Number(deckSel.value) || 0;
    });
    deckBox.appendChild(deckSel);

    // 2. Track & Game Picker
    const gameBox = document.createElement("div");
    gameBox.innerHTML = "<label style='display:block;font-size:12px;font-weight:800;color:#94a3b8;margin-bottom:4px;'>2. TRACK & GAME</label>";
    const trackSel = document.createElement("select");
    trackSel.className = "mp-select";
    trackSel.style.width = "100%";
    trackSel.style.marginBottom = "6px";
    [
      { id: "arena", label: "Track 2: 5 Dedicated Question-First Arenas" },
      { id: "hub_game", label: "Track 1: All Hub Games (Unlocked & Solo-Locked)" }
    ].forEach((tr) => {
      const o = document.createElement("option");
      o.value = tr.id;
      o.textContent = tr.label;
      o.selected = state.track === tr.id;
      trackSel.appendChild(o);
    });
    trackSel.addEventListener("change", () => {
      state.track = trackSel.value;
      const list = state.track === "arena" ? (state.arenaGames.length ? state.arenaGames : MP_PRESET_CATALOG) : state.hubGames;
      if (list.length > 0) state.gameId = list[0].id;
      render();
    });

    gameBox.appendChild(trackSel);

    // Synced hidden input so underlying form/preset value is always addressable in DOM
    const hiddenPresetInput = document.createElement("input");
    hiddenPresetInput.type = "hidden";
    hiddenPresetInput.name = "mp_preset_game_id";
    hiddenPresetInput.value = state.gameId;
    gameBox.appendChild(hiddenPresetInput);

    if (state.track === "hub_game") {
      const gameSel = document.createElement("select");
      gameSel.className = "mp-select";
      gameSel.style.width = "100%";
      const activeGames = state.hubGames;
      if (activeGames.length === 0) {
        const emptyOpt = document.createElement("option");
        emptyOpt.value = "";
        emptyOpt.textContent = "No games loaded — click Refresh";
        emptyOpt.disabled = true;
        emptyOpt.selected = true;
        gameSel.appendChild(emptyOpt);
      } else {
        activeGames.forEach((g) => {
          const o = document.createElement("option");
          o.value = g.id;
          const lockSuffix = g.locked ? " [Solo Locked]" : "";
          o.textContent = (g.tag ? `[${g.tag}] ${g.title}` : g.title) + lockSuffix;
          o.selected = state.gameId === g.id;
          gameSel.appendChild(o);
        });
      }
      gameSel.addEventListener("change", () => {
        state.gameId = gameSel.value;
        hiddenPresetInput.value = state.gameId;
      });
      gameBox.appendChild(gameSel);
    } else {
      const activePresetMeta =
        MP_PRESET_CATALOG.find((p) => p.id === state.gameId) || MP_PRESET_CATALOG[0];
      const selectedSummary = document.createElement("div");
      selectedSummary.className = "mp-preset-selected-readout";
      selectedSummary.textContent = `Selected Arena: ${activePresetMeta.title}`;
      gameBox.appendChild(selectedSummary);
    }

    // 3. Win Condition & Max Players (2-50)
    const rulesBox = document.createElement("div");
    rulesBox.innerHTML = "<label style='display:block;font-size:12px;font-weight:800;color:#94a3b8;margin-bottom:4px;'>3. WIN CONDITION & ROOM CAP (2-50)</label>";
    const winSel = document.createElement("select");
    winSel.className = "mp-select";
    winSel.style.width = "100%";
    winSel.style.marginBottom = "6px";
    [
      { mode: "timed", val: 180, label: "Timed Sprint: 3 Minutes" },
      { mode: "timed", val: 300, label: "Timed Sprint: 5 Minutes" },
      { mode: "timed", val: 480, label: "Timed Sprint: 8 Minutes" },
      { mode: "target", val: 15, label: "Target Sprint: First to 15 Correct" },
      { mode: "target", val: 25, label: "Target Sprint: First to 25 Correct" }
    ].forEach((w) => {
      const o = document.createElement("option");
      o.value = `${w.mode}:${w.val}`;
      o.textContent = w.label;
      o.selected = state.winMode === w.mode && Number(state.winValue) === w.val;
      winSel.appendChild(o);
    });
    winSel.addEventListener("change", () => {
      const [m, v] = winSel.value.split(":");
      state.winMode = m;
      state.winValue = Number(v);
    });

    const capRow = document.createElement("div");
    capRow.style.display = "flex";
    capRow.style.alignItems = "center";
    capRow.style.gap = "6px";
    const capInput = document.createElement("input");
    capInput.type = "number";
    capInput.min = "2";
    capInput.max = "50";
    capInput.value = String(state.maxPlayers);
    capInput.className = "mp-input";
    capInput.style.width = "76px";
    capInput.addEventListener("change", () => {
      state.maxPlayers = Math.max(2, Math.min(50, Math.round(Number(capInput.value) || 30)));
      capInput.value = String(state.maxPlayers);
    });
    capRow.appendChild(capInput);
    [4, 12, 30, 50].forEach((preset) => {
      const pb = document.createElement("button");
      pb.type = "button";
      pb.className = `mp-chip-btn ${state.maxPlayers === preset ? "active" : ""}`;
      pb.textContent = String(preset);
      pb.addEventListener("click", () => {
        state.maxPlayers = preset;
        render();
      });
      capRow.appendChild(pb);
    });
    rulesBox.append(winSel, capRow);

    // 4. Target Classes + Allow Student Create
    const clsBox = document.createElement("div");
    clsBox.innerHTML = "<label style='display:block;font-size:12px;font-weight:800;color:#94a3b8;margin-bottom:4px;'>4. TARGET CLASSES & PERMISSION</label>";
    const chips = document.createElement("div");
    chips.className = "mp-class-chips";
    const allBtn = document.createElement("button");
    allBtn.type = "button";
    allBtn.className = `mp-chip-btn ${state.selectedClasses.length === 0 ? "active" : ""}`;
    allBtn.textContent = "All (3A-4C)";
    allBtn.addEventListener("click", () => {
      state.selectedClasses = [];
      render();
    });
    chips.appendChild(allBtn);

    ADMIN_CLASSES.forEach((cls) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `mp-chip-btn ${state.selectedClasses.includes(cls) ? "active" : ""}`;
      b.textContent = cls === "4D" ? "4D [HIDDEN]" : cls;
      b.addEventListener("click", () => {
        if (state.selectedClasses.includes(cls)) {
          state.selectedClasses = state.selectedClasses.filter((c) => c !== cls);
        } else {
          state.selectedClasses = [...state.selectedClasses, cls];
        }
        render();
      });
      chips.appendChild(b);
    });

    const allowLbl = document.createElement("label");
    allowLbl.style.display = "flex";
    allowLbl.style.alignItems = "center";
    allowLbl.style.gap = "8px";
    allowLbl.style.marginTop = "8px";
    allowLbl.style.fontSize = "12.5px";
    allowLbl.style.fontWeight = "800";
    const allowChk = document.createElement("input");
    allowChk.type = "checkbox";
    allowChk.checked = state.allowStudentCreate;
    allowChk.addEventListener("change", () => {
      state.allowStudentCreate = allowChk.checked;
    });
    allowLbl.append(allowChk, document.createTextNode("Allow students to Create Rooms for this game+deck"));
    clsBox.append(chips, allowLbl);

    form.append(deckBox, gameBox, rulesBox, clsBox);

    // 2B. 5-Card Interactive Visual Preset Grid for Track 2 Dedicated Arenas
    if (state.track === "arena") {
      const presetSection = document.createElement("div");
      presetSection.style.gridColumn = "1 / -1";
      presetSection.style.marginTop = "4px";

      const presetHeader = document.createElement("label");
      presetHeader.style.display = "block";
      presetHeader.style.fontSize = "12px";
      presetHeader.style.fontWeight = "900";
      presetHeader.style.letterSpacing = "0.06em";
      presetHeader.style.color = "#fef08a";
      presetHeader.style.marginBottom = "8px";
      presetHeader.textContent =
        "SELECT TRACK 2 DEDICATED ARENA PRESET (LIVE PREVIEW OF EACH ARENA'S OWN RENDER ENGINE)";
      presetSection.appendChild(presetHeader);

      const presetGrid = document.createElement("div");
      presetGrid.className = "mp-preset-picker-grid";
      presetDioramaMgr = new DioramaPreviewManager();
      const presetCardMap = new Map();

      const mergedPresets = MP_PRESET_CATALOG.map((meta) => {
        const serverRow = state.arenaGames.find((g) => g.id === meta.id);
        return {
          ...meta,
          title: serverRow?.title || meta.title
        };
      });

      mergedPresets.forEach((preset) => {
        const card = document.createElement("button");
        card.type = "button";
        card.className = `mp-preset-card ${state.gameId === preset.id ? "is-selected" : ""}`;
        card.dataset.presetId = preset.id;
        card.setAttribute("aria-pressed", state.gameId === preset.id ? "true" : "false");

        ["tl", "tr", "bl", "br"].forEach((pos) => {
          const rv = document.createElement("span");
          rv.className = `mp-card-rivet rivet-${pos}`;
          rv.setAttribute("aria-hidden", "true");
          card.appendChild(rv);
        });

        const bannerWrap = document.createElement("div");
        bannerWrap.className = "mp-preset-banner-wrap";
        const cvs = document.createElement("canvas");
        cvs.className = "mp-preset-banner-canvas";
        cvs.setAttribute("aria-hidden", "true");

        const pillsRow = document.createElement("div");
        pillsRow.className = "mp-preset-pills-row";
        const rolePill = document.createElement("span");
        rolePill.className = "mp-preset-role-pill";
        rolePill.textContent = preset.mechanicPill;
        const enginePill = document.createElement("span");
        enginePill.className = "mp-preset-engine-pill";
        enginePill.textContent = preset.engineBadge || "3D";
        const artPill = document.createElement("span");
        artPill.className = `mp-preset-art-pill art-${preset.artStyle}`;
        artPill.textContent = preset.artBadge;
        pillsRow.append(rolePill, enginePill, artPill);

        bannerWrap.append(cvs);
        presetDioramaMgr.register(cvs, preset.id);

        const body = document.createElement("div");
        body.className = "mp-preset-card-body";
        const titleEl = document.createElement("div");
        titleEl.className = "mp-preset-card-title";
        titleEl.textContent = preset.title;
        const ruleEl = document.createElement("div");
        ruleEl.className = "mp-preset-card-rule";
        ruleEl.textContent = preset.rule;
        body.append(pillsRow, titleEl, ruleEl);

        card.append(bannerWrap, body);
        card.addEventListener("click", () => {
          state.gameId = preset.id;
          hiddenPresetInput.value = preset.id;
          sfx.play("lock_in");
          presetCardMap.forEach((el, k) => {
            el.classList.toggle("is-selected", k === preset.id);
            el.setAttribute("aria-pressed", k === preset.id ? "true" : "false");
          });
          const readout = gameBox.querySelector(".mp-preset-selected-readout");
          if (readout) {
            readout.textContent = `Selected Arena: ${preset.title}`;
          }
        });
        presetCardMap.set(preset.id, card);
        presetGrid.appendChild(card);
      });

      presetSection.appendChild(presetGrid);
      form.appendChild(presetSection);
    }

    const publishRow = document.createElement("div");
    publishRow.style.display = "flex";
    publishRow.style.justifyContent = "flex-end";
    const pubBtn = document.createElement("button");
    pubBtn.type = "button";
    pubBtn.className = "mp-btn mp-btn-green";
    pubBtn.disabled = state.saving || state.sets.length === 0;
    pubBtn.textContent = state.saving ? "PUBLISHING..." : "OPEN MULTIPLAYER GAME";
    pubBtn.addEventListener("click", publishConfig);
    publishRow.appendChild(pubBtn);

    wrap.append(form, publishRow);

    // Active / Past Configs Table
    const listWrap = document.createElement("div");
    listWrap.className = "mp-table-wrap";
    const table = document.createElement("table");
    table.className = "mp-table";
    table.innerHTML =
      "<thead><tr><th>Game & Deck</th><th>Classes</th><th>Rules</th><th>Student Create</th><th>Status</th><th>Actions</th></tr></thead>";
    const tbody = document.createElement("tbody");

    if (state.configs.length === 0) {
      const tr = document.createElement("tr");
      tr.innerHTML = "<td colspan='6' style='text-align:center;color:#94a3b8;'>No multiplayer games published yet.</td>";
      tbody.appendChild(tr);
    } else {
      state.configs.forEach((cfg) => {
        const tr = document.createElement("tr");
        const td1 = document.createElement("td");
        td1.innerHTML = `<strong>${escapeHtml(cfg.game_title)}</strong><div style='font-size:12px;color:#94a3b8;'>Deck: ${escapeHtml(cfg.deck_title)}</div>`;
        const td2 = document.createElement("td");
        td2.textContent = cfg.class_filter || "All (3A-4C)";
        const td3 = document.createElement("td");
        td3.textContent = `${cfg.win_mode === "target" ? `${cfg.win_value} Correct` : `${Math.round(cfg.win_value / 60)}m`} | Max ${cfg.max_players}`;
        const td4 = document.createElement("td");
        const allowBtn = document.createElement("button");
        allowBtn.type = "button";
        allowBtn.className = `mp-btn ${cfg.allow_student_create ? "mp-btn-primary" : ""}`;
        allowBtn.style.minHeight = "30px";
        allowBtn.textContent = cfg.allow_student_create ? "ALLOWED" : "TEACHER ONLY";
        allowBtn.addEventListener("click", () => toggleConfigField(cfg, { allow_student_create: !cfg.allow_student_create }));
        td4.appendChild(allowBtn);

        const td5 = document.createElement("td");
        const openBtn = document.createElement("button");
        openBtn.type = "button";
        openBtn.className = `mp-btn ${cfg.is_open ? "mp-btn-green" : "mp-btn-danger"}`;
        openBtn.style.minHeight = "30px";
        openBtn.textContent = cfg.is_open ? "OPEN" : "CLOSED";
        openBtn.addEventListener("click", () => toggleConfigField(cfg, { is_open: !cfg.is_open }));
        td5.appendChild(openBtn);

        const td6 = document.createElement("td");
        const hostBtn = document.createElement("button");
        hostBtn.type = "button";
        hostBtn.className = "mp-btn mp-btn-gold";
        hostBtn.style.minHeight = "30px";
        hostBtn.disabled = !cfg.is_open;
        hostBtn.textContent = "Host Room";
        hostBtn.addEventListener("click", () => hostRoomForConfig(cfg));
        td6.appendChild(hostBtn);

        tr.append(td1, td2, td3, td4, td5, td6);
        tbody.appendChild(tr);
      });
    }
    table.appendChild(tbody);
    listWrap.appendChild(table);
    wrap.appendChild(listWrap);

    container.appendChild(wrap);
  }

  loadData();
  return { reload: loadData };
}

function buildPerformanceReportCsv(report, mode) {
  const isLive = mode === "live";
  const lines = [];
  const pushRow = (cells) => lines.push(cells.map(escapeCsvCell).join(","));

  // 1. Class-Level Overall Summary
  pushRow(["=== SECTION 1: CLASS SUMMARY ==="]);
  pushRow(
    isLive
      ? ["Class", "Rooms Played", "Students", "Total Answers", "Scored Answers", "Correct", "Accuracy (%)", "Avg Points"]
      : ["Class", "Rooms Played", "Students", "Answered", "Correct", "Accuracy (%)", "Avg Time (s)", "Coins Awarded", "Bonds Awarded"]
  );
  for (const c of report.class_summary || []) {
    pushRow(
      isLive
        ? [c.class_name, c.rooms_played, c.students_count, c.answered_count, c.scored_answered_count, c.correct_count, c.accuracy_pct, c.avg_points]
        : [c.class_name, c.rooms_played, c.students_count, c.answered_count, c.correct_count, c.accuracy_pct, c.avg_response_sec, c.coins_awarded, c.bonds_awarded]
    );
  }
  lines.push("");

  // 2. Class Performance in Each Question
  pushRow(["=== SECTION 2: CLASS PERFORMANCE BY QUESTION ==="]);
  pushRow(
    isLive
      ? ["Class", "Deck", "Q#", "Type", "Question", "Correct Answer", "Attempts", "Correct", "Accuracy (%)"]
      : ["Class", "Deck", "Q#", "Type", "Question", "Correct Answer", "Attempts", "Correct", "Accuracy (%)", "Avg Time (s)"]
  );
  for (const ci of report.class_items || []) {
    const accCell = ci.accuracy_pct === null || ci.accuracy_pct === undefined ? "N/A (Unscored)" : ci.accuracy_pct;
    pushRow(
      isLive
        ? [ci.class_name, ci.set_title, `Q${ci.question_number ?? ci.item_index + 1}`, ci.item_type, ci.prompt, ci.correct_display, ci.attempts, ci.correct_count, accCell]
        : [ci.class_name, ci.set_title, `Q${ci.question_number ?? ci.item_index + 1}`, ci.item_type, ci.prompt, ci.correct_display, ci.attempts, ci.correct_count, accCell, ci.avg_response_sec]
    );
  }
  lines.push("");

  // 3. Individual Student Overall Summary
  pushRow(["=== SECTION 3: INDIVIDUAL STUDENT SUMMARY ==="]);
  pushRow(
    isLive
      ? ["Class", "Class No.", "Student Name", "Login ID", "Rooms Played", "Total Answers", "Scored Answers", "Correct", "Accuracy (%)", "Total Points", "Best Streak", "Mastery"]
      : ["Class", "Class No.", "Student Name", "Login ID", "Rooms Played", "Answered", "Correct", "Accuracy (%)", "Best Streak", "Avg Time (s)", "Coins", "Bonds", "Mastery"]
  );
  const sortedStudents = (report.students || []).slice().sort(
    (a, b) =>
      String(a.class_name || "").localeCompare(String(b.class_name || "")) ||
      (Number(a.class_number) || 0) - (Number(b.class_number) || 0) ||
      String(a.display_name || "").localeCompare(String(b.display_name || ""))
  );
  for (const s of sortedStudents) {
    pushRow(
      isLive
        ? [s.class_name, s.class_number || "", s.display_name, s.login_id, s.rooms_played, s.answered_count, s.scored_answered_count, s.correct_count, s.accuracy_pct, s.total_points, s.best_streak, s.mastery_label]
        : [s.class_name, s.class_number || "", s.display_name, s.login_id, s.rooms_played, s.answered_count, s.correct_count, s.accuracy_pct, s.best_streak, s.avg_response_sec, s.coins_awarded, s.bonds_awarded, s.mastery_label]
    );
  }
  lines.push("");

  // 4. Individual Student Performance in Each Question
  pushRow(["=== SECTION 4: INDIVIDUAL STUDENT PERFORMANCE BY QUESTION ==="]);
  pushRow(
    isLive
      ? ["Class", "Class No.", "Student Name", "Login ID", "Room PIN", "Deck", "Q#", "Type", "Question", "Student Answer", "Correct Answer", "Result", "Points"]
      : ["Class", "Class No.", "Student Name", "Login ID", "Room PIN", "Deck", "Q#", "Type", "Question", "Student Answer", "Correct Answer", "Result", "Points", "Response Time (s)"]
  );
  for (const s of sortedStudents) {
    const logs = (s.answers_log || []).slice().sort(
      (a, b) => (Number(a.set_id) || 0) - (Number(b.set_id) || 0) || (Number(a.item_index) || 0) - (Number(b.item_index) || 0) || (Number(a.answered_ms) || 0) - (Number(b.answered_ms) || 0)
    );
    for (const a of logs) {
      const resultLabel = a.is_correct === null ? "Recorded (Unscored)" : a.is_correct ? "Correct" : "Wrong";
      const qLabel = `Q${a.question_number ?? (Number(a.item_index) || 0) + 1}`;
      pushRow(
        isLive
          ? [s.class_name, s.class_number || "", s.display_name, s.login_id, a.pin, a.set_title || "", qLabel, a.item_type || "", a.prompt, a.answer_text, a.correct_display || "", resultLabel, a.points_awarded ?? 0]
          : [s.class_name, s.class_number || "", s.display_name, s.login_id, a.pin, a.set_title || "", qLabel, a.item_type || "", a.prompt, a.answer_text, a.correct_display || "", resultLabel, a.points_awarded ?? 0, a.response_sec ?? 0]
      );
    }
  }

  return "\uFEFF" + lines.join("\r\n");
}

export function mountLiveReportsDashboard(container, opts = {}) {
  return mountMpReportsDashboard(container, { ...opts, initialMode: "live" });
}

export function mountMpReportsDashboard(container, { onNotify = null, initialMode = "mp" } = {}) {
  const notify = (msg) => {
    if (typeof onNotify === "function") onNotify(msg);
  };
  const sfx = getSharedLiveAudio();
  let presetDioramaMgr = null;

  function teardownPresetDioramas() {
    if (presetDioramaMgr) {
      presetDioramaMgr.destroy();
      presetDioramaMgr = null;
    }
  }

  let state = {
    mode: initialMode === "live" ? "live" : "mp", // "mp" | "live"
    loading: true,
    loadError: "",
    classFilter: "",
    configId: "",
    setId: "",
    pin: "",
    report: null,
    expandedStudent: null
  };

  async function loadReports() {
    state.loading = true;
    state.loadError = "";
    render();
    try {
      const qs = new URLSearchParams();
      if (state.classFilter) qs.set("class", state.classFilter);
      if (state.mode === "mp" && state.configId) qs.set("configId", state.configId);
      if (state.mode === "live" && state.setId) qs.set("setId", state.setId);
      if (state.pin) qs.set("pin", state.pin);
      const endpoint = state.mode === "live" ? "/api/live/reports" : "/api/mp/reports";
      const res = await fetch(`${endpoint}?${qs.toString()}`, { credentials: "same-origin", cache: "no-store" });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok) {
        state.report = data;
      } else {
        state.report = null;
        state.loadError = data?.error || `Could not load reports (HTTP ${res.status}).`;
        notify(state.loadError);
      }
    } catch {
      state.report = null;
      state.loadError = "Network error loading reports.";
      notify(state.loadError);
    } finally {
      state.loading = false;
      render();
    }
  }

  async function generateReviewDeck() {
    if (state.mode !== "mp") return;
    try {
      const res = await fetch("/api/mp/reports/review-deck", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          class_filter: state.classFilter,
          config_id: state.configId || null,
          pin: state.pin
        })
      });
      const data = await res.json();
      if (res.ok && data?.ok) {
        notify(`Created Review Deck "${data.set?.title}" (${data.item_count} missed items)!`);
      } else {
        notify(data?.error || "Could not generate Review Deck.");
      }
    } catch {
      notify("Network error generating Review Deck.");
    }
  }

  function exportCsv() {
    const r = state.report;
    if (!r) {
      notify("No report data loaded to export.");
      return;
    }
    const csvText = buildPerformanceReportCsv(r, state.mode);
    const blob = new Blob([csvText], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const prefix = state.mode === "live" ? "live-report" : "mp-report";
    const scope = state.pin ? `pin-${state.pin}` : state.classFilter || "all";
    a.download = `${prefix}-${scope}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function render() {
    teardownPresetDioramas();
    container.innerHTML = "";
    const wrap = document.createElement("div");
    wrap.style.display = "flex";
    wrap.style.flexDirection = "column";
    wrap.style.gap = "14px";

    // Mode Switcher Bar (LIVE Mode A vs Multiplayer Mode B)
    const modeBar = document.createElement("div");
    modeBar.style.display = "flex";
    modeBar.style.alignItems = "center";
    modeBar.style.justifyContent = "space-between";
    modeBar.style.flexWrap = "wrap";
    modeBar.style.gap = "8px";

    const modeTabs = document.createElement("div");
    modeTabs.style.display = "flex";
    modeTabs.style.gap = "8px";
    modeTabs.style.flexWrap = "wrap";

    [
      { id: "mp", label: "Multiplayer (Mode B) Reports" },
      { id: "live", label: "LIVE (Mode A) Reports" }
    ].forEach((tab) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `mp-btn ${state.mode === tab.id ? "mp-btn-primary" : ""}`;
      btn.textContent = tab.label;
      btn.addEventListener("click", () => {
        if (state.mode === tab.id) return;
        state.mode = tab.id;
        state.configId = "";
        state.setId = "";
        state.pin = "";
        state.expandedStudent = null;
        loadReports();
      });
      modeTabs.appendChild(btn);
    });
    modeBar.appendChild(modeTabs);
    wrap.appendChild(modeBar);

    // Filter Bar
    const filterBar = document.createElement("div");
    filterBar.className = "mp-panel";
    filterBar.style.display = "flex";
    filterBar.style.flexWrap = "wrap";
    filterBar.style.alignItems = "center";
    filterBar.style.gap = "8px";

    const clsSel = document.createElement("select");
    clsSel.className = "mp-select";
    const allOpt = document.createElement("option");
    allOpt.value = "";
    allOpt.textContent = "All Classes (3A-4C)";
    clsSel.appendChild(allOpt);
    ADMIN_CLASSES.forEach((c) => {
      const o = document.createElement("option");
      o.value = c;
      o.textContent = c === "4D" ? "4D [HIDDEN]" : c;
      o.selected = state.classFilter === c;
      clsSel.appendChild(o);
    });
    clsSel.addEventListener("change", () => {
      state.classFilter = clsSel.value;
      loadReports();
    });
    filterBar.appendChild(clsSel);

    if (state.mode === "mp") {
      const cfgSel = document.createElement("select");
      cfgSel.className = "mp-select";
      const anyCfg = document.createElement("option");
      anyCfg.value = "";
      anyCfg.textContent = "All Opened MP Games";
      cfgSel.appendChild(anyCfg);
      (state.report?.available_configs || []).forEach((c) => {
        const o = document.createElement("option");
        o.value = String(c.id);
        o.textContent = `${c.title} (${c.class_filter || "All"})`;
        o.selected = String(state.configId) === String(c.id);
        cfgSel.appendChild(o);
      });
      cfgSel.addEventListener("change", () => {
        state.configId = cfgSel.value;
        loadReports();
      });
      filterBar.appendChild(cfgSel);
    } else {
      const setSel = document.createElement("select");
      setSel.className = "mp-select";
      const anySet = document.createElement("option");
      anySet.value = "";
      anySet.textContent = "All LIVE Decks";
      setSel.appendChild(anySet);
      (state.report?.available_sets || []).forEach((s) => {
        const o = document.createElement("option");
        o.value = String(s.id);
        o.textContent = `${s.title} (${s.item_count} items)`;
        o.selected = String(state.setId) === String(s.id);
        setSel.appendChild(o);
      });
      setSel.addEventListener("change", () => {
        state.setId = setSel.value;
        loadReports();
      });
      filterBar.appendChild(setSel);
    }

    const recentRooms = state.report?.recent_rooms || [];
    if (recentRooms.length > 0) {
      const roomSel = document.createElement("select");
      roomSel.className = "mp-select";
      const anyPin = document.createElement("option");
      anyPin.value = "";
      anyPin.textContent = "All Rooms (Recent)";
      roomSel.appendChild(anyPin);
      recentRooms.slice(0, 25).forEach((rm) => {
        const o = document.createElement("option");
        o.value = rm.pin;
        const dt = rm.created_ms ? new Date(rm.created_ms).toISOString().slice(5, 10) : "";
        o.textContent = `PIN ${rm.pin} — ${rm.title || rm.game_id || "Room"}${dt ? ` (${dt})` : ""}`;
        o.selected = state.pin === rm.pin;
        roomSel.appendChild(o);
      });
      roomSel.addEventListener("change", () => {
        state.pin = roomSel.value;
        loadReports();
      });
      filterBar.appendChild(roomSel);
    }

    const pinInput = document.createElement("input");
    pinInput.type = "text";
    pinInput.maxLength = 6;
    pinInput.placeholder = "Room PIN...";
    pinInput.value = state.pin;
    pinInput.className = "mp-input";
    pinInput.style.width = "108px";
    pinInput.addEventListener("change", () => {
      state.pin = pinInput.value.trim().toUpperCase();
      loadReports();
    });

    const refBtn = document.createElement("button");
    refBtn.type = "button";
    refBtn.className = "mp-btn mp-btn-primary";
    refBtn.textContent = "Refresh";
    refBtn.addEventListener("click", loadReports);

    const csvBtn = document.createElement("button");
    csvBtn.type = "button";
    csvBtn.className = "mp-btn mp-btn-green";
    csvBtn.disabled = !state.report;
    csvBtn.appendChild(createMpPixelIconCanvas("csv", 1));
    csvBtn.appendChild(document.createTextNode(state.mode === "live" ? "Download LIVE Report (CSV)" : "Download MP Report (CSV)"));
    csvBtn.addEventListener("click", exportCsv);

    filterBar.append(pinInput, refBtn, csvBtn);
    wrap.appendChild(filterBar);

    if (state.loadError) {
      const errBox = document.createElement("div");
      errBox.className = "mp-panel";
      errBox.style.borderColor = "rgba(248, 113, 113, 0.55)";
      errBox.style.color = "#fecaca";
      errBox.textContent = `Load error: ${state.loadError}`;
      wrap.appendChild(errBox);
    }

    if (state.loading || !state.report) {
      const p = document.createElement("div");
      p.className = "mp-panel";
      p.textContent = state.loading ? "Crunching class, student & question analytics..." : "No report data yet.";
      wrap.appendChild(p);
      container.appendChild(wrap);
      return;
    }

    const isLive = state.mode === "live";
    const ov = state.report.overview || {};
    const kpiGrid = document.createElement("div");
    kpiGrid.className = "mp-kpi-grid";
    const kpiList = isLive
      ? [
          { label: "LIVE Sessions", val: ov.total_rooms ?? 0 },
          { label: "Students", val: ov.participating_students ?? 0 },
          { label: "Total Answers", val: ov.total_answers ?? 0 },
          { label: "Avg Accuracy", val: `${ov.avg_accuracy_pct ?? 0}%` },
          { label: "Deck Completion", val: `${ov.deck_completion_pct ?? 0}%` }
        ]
      : [
          { label: "Rooms Played", val: ov.total_rooms ?? 0 },
          { label: "Students", val: ov.participating_students ?? 0 },
          { label: "Avg Accuracy", val: `${ov.avg_accuracy_pct ?? 0}%` },
          { label: "Median Speed", val: `${ov.median_response_sec ?? 0}s` },
          { label: "Deck Completion", val: `${ov.deck_completion_pct ?? 0}%` }
        ];
    kpiList.forEach((k) => {
      const c = document.createElement("div");
      c.className = "mp-kpi-card";
      c.innerHTML = `<div class='mp-kpi-label'>${escapeHtml(k.label)}</div><div class='mp-kpi-val'>${escapeHtml(String(k.val))}</div>`;
      kpiGrid.appendChild(c);
    });
    wrap.appendChild(kpiGrid);

    // Class Performance Summary Table
    const classRows = state.report.class_summary || [];
    const clsPanel = document.createElement("div");
    clsPanel.className = "mp-panel";
    clsPanel.innerHTML = "<h4 style='margin:0 0 10px;font-family:Orbitron,sans-serif;'>CLASS PERFORMANCE SUMMARY</h4>";
    const clsWrap = document.createElement("div");
    clsWrap.className = "mp-table-wrap";
    const clsTable = document.createElement("table");
    clsTable.className = "mp-table";
    clsTable.innerHTML = isLive
      ? "<thead><tr><th>Class</th><th>Rooms</th><th>Students</th><th>Correct / Scored</th><th>Total Answers</th><th>Class Accuracy</th><th>Avg Points</th></tr></thead>"
      : "<thead><tr><th>Class</th><th>Rooms</th><th>Students</th><th>Correct / Ans</th><th>Class Accuracy</th><th>Avg Time</th><th>Coins & Bonds</th></tr></thead>";
    const clsBody = document.createElement("tbody");
    if (classRows.length === 0) {
      clsBody.innerHTML = "<tr><td colspan='7' style='text-align:center;color:#94a3b8;'>No class data recorded for this filter.</td></tr>";
    } else {
      classRows.forEach((c) => {
        const tr = document.createElement("tr");
        const badgeCls = c.accuracy_pct < 60 ? "mp-badge-support" : c.accuracy_pct < 85 ? "mp-badge-developing" : "mp-badge-mastery";
        tr.innerHTML = isLive
          ? `
            <td><strong>${escapeHtml(c.class_name)}</strong></td>
            <td>${c.rooms_played}</td>
            <td>${c.students_count}</td>
            <td>${c.correct_count} / ${c.scored_answered_count}</td>
            <td>${c.answered_count}</td>
            <td><span class='mp-badge ${badgeCls}'>${c.accuracy_pct}%</span></td>
            <td>${c.avg_points}</td>
          `
          : `
            <td><strong>${escapeHtml(c.class_name)}</strong></td>
            <td>${c.rooms_played}</td>
            <td>${c.students_count}</td>
            <td>${c.correct_count} / ${c.answered_count}</td>
            <td><span class='mp-badge ${badgeCls}'>${c.accuracy_pct}%</span></td>
            <td>${c.avg_response_sec}s</td>
            <td>+${c.coins_awarded}c / +${c.bonds_awarded}b</td>
          `;
        clsBody.appendChild(tr);
      });
    }
    clsTable.appendChild(clsBody);
    clsWrap.appendChild(clsTable);
    clsPanel.appendChild(clsWrap);
    wrap.appendChild(clsPanel);

    // Per-Student Performance Table
    const stuPanel = document.createElement("div");
    stuPanel.className = "mp-panel";
    stuPanel.innerHTML = "<h4 style='margin:0 0 10px;font-family:Orbitron,sans-serif;'>PER-STUDENT PERFORMANCE (CLICK ROW FOR PER-QUESTION LOG)</h4>";
    const stuWrap = document.createElement("div");
    stuWrap.className = "mp-table-wrap";
    const stuTable = document.createElement("table");
    stuTable.className = "mp-table";
    stuTable.innerHTML = isLive
      ? "<thead><tr><th>Student</th><th>Class</th><th>Correct / Scored</th><th>Accuracy</th><th>Best Streak</th><th>Total Points</th><th>Mastery</th></tr></thead>"
      : "<thead><tr><th>Student</th><th>Class</th><th>Correct / Ans</th><th>Accuracy</th><th>Best Streak</th><th>Avg Time</th><th>Coins & Bonds</th><th>Mastery</th></tr></thead>";
    const stuBody = document.createElement("tbody");

    const students = state.report.students || [];
    const stuColSpan = isLive ? 7 : 8;
    if (students.length === 0) {
      stuBody.innerHTML = `<tr><td colspan='${stuColSpan}' style='text-align:center;color:#94a3b8;'>No student answers recorded for this filter.</td></tr>`;
    } else {
      students.forEach((s) => {
        const tr = document.createElement("tr");
        tr.style.cursor = "pointer";
        const badgeCls =
          s.mastery_tier === "needs_support"
            ? "mp-badge-support"
            : s.mastery_tier === "developing"
              ? "mp-badge-developing"
              : "mp-badge-mastery";
        const noLabel = s.class_number ? ` #${s.class_number}` : "";

        tr.innerHTML = isLive
          ? `
            <td><strong>${escapeHtml(s.display_name)}</strong><span style='color:#94a3b8;font-size:11.5px;'>${escapeHtml(noLabel)}</span></td>
            <td>${escapeHtml(s.class_name)}</td>
            <td>${s.correct_count} / ${s.scored_answered_count} <span style='color:#94a3b8;font-size:11.5px;'>(${s.answered_count} total)</span></td>
            <td><strong>${s.accuracy_pct}%</strong></td>
            <td>${s.best_streak}</td>
            <td>${s.total_points}</td>
            <td><span class='mp-badge ${badgeCls}'>${escapeHtml(s.mastery_label)}</span></td>
          `
          : `
            <td><strong>${escapeHtml(s.display_name)}</strong><span style='color:#94a3b8;font-size:11.5px;'>${escapeHtml(noLabel)}</span></td>
            <td>${escapeHtml(s.class_name)}</td>
            <td>${s.correct_count} / ${s.answered_count}</td>
            <td><strong>${s.accuracy_pct}%</strong></td>
            <td>${s.best_streak}</td>
            <td>${s.avg_response_sec}s</td>
            <td>+${s.coins_awarded}c / +${s.bonds_awarded}b</td>
            <td><span class='mp-badge ${badgeCls}'>${escapeHtml(s.mastery_label)}</span></td>
          `;
        tr.addEventListener("click", () => {
          state.expandedStudent = state.expandedStudent === s.login_id ? null : s.login_id;
          render();
        });
        stuBody.appendChild(tr);

        if (state.expandedStudent === s.login_id) {
          const logTr = document.createElement("tr");
          const td = document.createElement("td");
          td.colSpan = stuColSpan;
          td.style.background = "rgba(5, 10, 24, 0.9)";
          const logItems = (s.answers_log || []).map((a) => {
            const statusColor = a.is_correct === null ? "#38bdf8" : a.is_correct ? "#4ade80" : "#f87171";
            const statusText = a.is_correct === null ? "RECORDED" : a.is_correct ? "OK" : "WRONG";
            const qNum = a.question_number ?? (Number(a.item_index) || 0) + 1;
            const timePart = !isLive && a.response_sec !== undefined ? ` (${a.response_sec}s)` : "";
            return `<div style='padding:4px 0;border-bottom:1px solid rgba(148,163,184,0.15);'>
              <span style='color:${statusColor};font-weight:900;'>[${statusText}]</span>
              <strong>Q${qNum}: ${escapeHtml(a.prompt)}</strong> — Answered: <em>${escapeHtml(a.answer_text)}</em>${timePart}
              ${a.is_correct === false && a.correct_display ? `| Correct: <span style='color:#86efac;'>${escapeHtml(a.correct_display)}</span>` : ""}
            </div>`;
          }).join("");
          td.innerHTML = logItems || "No individual item logs.";
          logTr.appendChild(td);
          stuBody.appendChild(logTr);
        }
      });
    }
    stuTable.appendChild(stuBody);
    stuWrap.appendChild(stuTable);
    stuPanel.appendChild(stuWrap);
    wrap.appendChild(stuPanel);

    // Question-by-Question Item Analysis (Sorted Weakest-First + Per-Class Breakdown)
    const classItemsByKey = new Map();
    for (const ci of state.report.class_items || []) {
      const k = `${ci.set_id}:${ci.item_index}`;
      if (!classItemsByKey.has(k)) classItemsByKey.set(k, []);
      classItemsByKey.get(k).push(ci);
    }

    const itemPanel = document.createElement("div");
    itemPanel.className = "mp-panel";
    const itemHead = document.createElement("div");
    itemHead.style.display = "flex";
    itemHead.style.alignItems = "center";
    itemHead.style.justifyContent = "space-between";
    itemHead.style.flexWrap = "wrap";
    itemHead.style.gap = "8px";
    itemHead.style.marginBottom = "10px";
    const ih4 = document.createElement("h4");
    ih4.style.margin = "0";
    ih4.style.fontFamily = "Orbitron,sans-serif";
    ih4.textContent = "QUESTION-BY-QUESTION ANALYSIS (OVERALL & BY CLASS)";
    itemHead.appendChild(ih4);
    if (!isLive) {
      const revBtn = document.createElement("button");
      revBtn.type = "button";
      revBtn.className = "mp-btn mp-btn-gold";
      revBtn.textContent = "Create Review Deck from Missed Questions (<70%)";
      revBtn.addEventListener("click", generateReviewDeck);
      itemHead.appendChild(revBtn);
    }

    const itemWrap = document.createElement("div");
    itemWrap.className = "mp-table-wrap";
    const itemTable = document.createElement("table");
    itemTable.className = "mp-table";
    itemTable.innerHTML = isLive
      ? "<thead><tr><th>Question</th><th>Type</th><th>Overall Accuracy</th><th>By Class</th><th>Most Common Wrong Answers</th></tr></thead>"
      : "<thead><tr><th>Question</th><th>Type</th><th>Overall Accuracy</th><th>By Class</th><th>Avg Time</th><th>Most Common Wrong Answers</th></tr></thead>";
    const itemBody = document.createElement("tbody");

    const items = state.report.items || [];
    const itemColSpan = isLive ? 5 : 6;
    if (items.length === 0) {
      itemBody.innerHTML = `<tr><td colspan='${itemColSpan}' style='text-align:center;color:#94a3b8;'>No item attempts yet.</td></tr>`;
    } else {
      items.forEach((it) => {
        const tr = document.createElement("tr");
        const wrongTxt = (it.common_wrong_answers || []).map((w) => `${w.text} (${w.count})`).join(" | ") || "-";
        const isUnscored = it.accuracy_pct === null || it.accuracy_pct === undefined;
        const badgeCls = isUnscored
          ? "mp-badge-developing"
          : it.below_70
            ? "mp-badge-support"
            : it.accuracy_pct < 85
              ? "mp-badge-developing"
              : "mp-badge-mastery";
        const accLabel = isUnscored ? `Unscored (${it.attempts})` : `${it.accuracy_pct}% (${it.correct_count}/${it.attempts})`;
        const perClassList = classItemsByKey.get(`${it.set_id}:${it.item_index}`) || [];
        const perClassHtml = perClassList.length > 0
          ? perClassList
              .map((ci) => {
                const cAcc = ci.accuracy_pct === null || ci.accuracy_pct === undefined
                  ? `${ci.attempts} ans`
                  : `${ci.accuracy_pct}% (${ci.correct_count}/${ci.attempts})`;
                return `<span style='display:inline-block;margin:2px 4px 2px 0;padding:2px 6px;border-radius:6px;background:rgba(30,41,59,0.85);border:1px solid rgba(148,163,184,0.28);font-size:11.5px;'><strong>${escapeHtml(ci.class_name)}</strong>: ${escapeHtml(cAcc)}</span>`;
              })
              .join("")
          : "-";
        const qNum = it.question_number ?? (Number(it.item_index) || 0) + 1;
        const ansSub = it.correct_display ? `<div style='font-size:11.5px;color:#86efac;'>Ans: ${escapeHtml(it.correct_display)}</div>` : "";

        tr.innerHTML = isLive
          ? `
            <td><strong>Q${qNum}: ${escapeHtml(it.prompt)}</strong>${ansSub}</td>
            <td>${escapeHtml(it.item_type)}</td>
            <td><span class='mp-badge ${badgeCls}'>${escapeHtml(accLabel)}</span></td>
            <td>${perClassHtml}</td>
            <td style='color:#fca5a5;'>${escapeHtml(wrongTxt)}</td>
          `
          : `
            <td><strong>Q${qNum}: ${escapeHtml(it.prompt)}</strong>${ansSub}</td>
            <td>${escapeHtml(it.item_type)}</td>
            <td><span class='mp-badge ${badgeCls}'>${escapeHtml(accLabel)}</span></td>
            <td>${perClassHtml}</td>
            <td>${it.avg_response_sec}s</td>
            <td style='color:#fca5a5;'>${escapeHtml(wrongTxt)}</td>
          `;
        itemBody.appendChild(tr);
      });
    }
    itemTable.appendChild(itemBody);
    itemWrap.appendChild(itemTable);
    itemPanel.append(itemHead, itemWrap);
    wrap.appendChild(itemPanel);

    container.appendChild(wrap);
  }

  loadReports();
  return { reload: loadReports };
}

function escapeHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
