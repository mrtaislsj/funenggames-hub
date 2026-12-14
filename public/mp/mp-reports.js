// Teacher Gatekeeper Publisher ("Publish to Multiplayer (Mode B)") &
// Performance Analytics Reports Dashboard (Overview, Per-Student Logs, Weakest-First Items,
// 1-Click Review Deck Generator, UTF-8 CSV Export).
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this file.

import { createMpPixelIconCanvas } from "./mp-pixel-art.js";

const PUBLIC_CLASSES = ["3A", "3B", "3C", "3D", "4A", "4B", "4C"];
const ADMIN_CLASSES = [...PUBLIC_CLASSES, "4D"];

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
      const list = state.track === "arena" ? state.arenaGames : state.hubGames;
      if (list.length > 0) state.gameId = list[0].id;
      render();
    });

    const gameSel = document.createElement("select");
    gameSel.className = "mp-select";
    gameSel.style.width = "100%";
    const activeGames = state.track === "arena" ? state.arenaGames : state.hubGames;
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
    });
    gameBox.append(trackSel, gameSel);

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

export function mountMpReportsDashboard(container, { onNotify = null } = {}) {
  const notify = (msg) => {
    if (typeof onNotify === "function") onNotify(msg);
  };

  let state = {
    loading: true,
    classFilter: "",
    configId: "",
    pin: "",
    report: null,
    expandedStudent: null
  };

  async function loadReports() {
    state.loading = true;
    render();
    try {
      const qs = new URLSearchParams();
      if (state.classFilter) qs.set("class", state.classFilter);
      if (state.configId) qs.set("configId", state.configId);
      if (state.pin) qs.set("pin", state.pin);
      const res = await fetch(`/api/mp/reports?${qs.toString()}`, { credentials: "same-origin", cache: "no-store" });
      const data = await res.json();
      if (data?.ok) {
        state.report = data;
      } else {
        notify(data?.error || "Could not load reports.");
      }
    } catch {
      notify("Network error loading reports.");
    } finally {
      state.loading = false;
      render();
    }
  }

  async function generateReviewDeck() {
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
    if (!r) return;
    const lines = [];
    lines.push(["SECTION", "Class/Type", "Name/Prompt", "Answered/Attempts", "Correct", "Accuracy%", "BestStreak/TopWrong", "AvgTime(s)", "Coins", "Bonds", "Mastery"].map(escapeCsvCell).join(","));
    for (const s of r.students || []) {
      lines.push([
        "STUDENT",
        s.class_name,
        s.display_name,
        s.answered_count,
        s.correct_count,
        s.accuracy_pct,
        s.best_streak,
        s.avg_response_sec,
        s.coins_awarded,
        s.bonds_awarded,
        s.mastery_label
      ].map(escapeCsvCell).join(","));
    }
    for (const it of r.items || []) {
      const wrongSummary = (it.common_wrong_answers || []).map((w) => `${w.text} (${w.count})`).join("; ");
      lines.push([
        "ITEM",
        it.item_type,
        it.prompt,
        it.attempts,
        it.correct_count,
        it.accuracy_pct,
        wrongSummary,
        it.avg_response_sec,
        "",
        "",
        it.below_70 ? "Needs Review (<70%)" : "OK"
      ].map(escapeCsvCell).join(","));
    }
    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mp-report-${state.classFilter || "all"}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function render() {
    container.innerHTML = "";
    const wrap = document.createElement("div");
    wrap.style.display = "flex";
    wrap.style.flexDirection = "column";
    wrap.style.gap = "14px";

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

    const cfgSel = document.createElement("select");
    cfgSel.className = "mp-select";
    const anyCfg = document.createElement("option");
    anyCfg.value = "";
    anyCfg.textContent = "All Opened Configs";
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

    const pinInput = document.createElement("input");
    pinInput.type = "text";
    pinInput.maxLength = 6;
    pinInput.placeholder = "Room PIN...";
    pinInput.value = state.pin;
    pinInput.className = "mp-input";
    pinInput.style.width = "110px";
    pinInput.addEventListener("change", () => {
      state.pin = pinInput.value.trim().toUpperCase();
      loadReports();
    });

    const refBtn = document.createElement("button");
    refBtn.type = "button";
    refBtn.className = "mp-btn mp-btn-primary";
    refBtn.textContent = "Refresh Reports";
    refBtn.addEventListener("click", loadReports);

    const csvBtn = document.createElement("button");
    csvBtn.type = "button";
    csvBtn.className = "mp-btn mp-btn-green";
    csvBtn.appendChild(createMpPixelIconCanvas("csv", 1));
    csvBtn.appendChild(document.createTextNode("Export CSV Report"));
    csvBtn.addEventListener("click", exportCsv);

    filterBar.append(clsSel, cfgSel, pinInput, refBtn, csvBtn);
    wrap.appendChild(filterBar);

    if (state.loading || !state.report) {
      const p = document.createElement("div");
      p.className = "mp-panel";
      p.textContent = state.loading ? "Crunching student & item analytics..." : "No report data yet.";
      wrap.appendChild(p);
      container.appendChild(wrap);
      return;
    }

    const ov = state.report.overview || {};
    const kpiGrid = document.createElement("div");
    kpiGrid.className = "mp-kpi-grid";
    [
      { label: "Rooms Played", val: ov.total_rooms ?? 0 },
      { label: "Students", val: ov.participating_students ?? 0 },
      { label: "Avg Accuracy", val: `${ov.avg_accuracy_pct ?? 0}%` },
      { label: "Median Speed", val: `${ov.median_response_sec ?? 0}s` },
      { label: "Deck Completion", val: `${ov.deck_completion_pct ?? 0}%` }
    ].forEach((k) => {
      const c = document.createElement("div");
      c.className = "mp-kpi-card";
      c.innerHTML = `<div class='mp-kpi-label'>${escapeHtml(k.label)}</div><div class='mp-kpi-val'>${escapeHtml(String(k.val))}</div>`;
      kpiGrid.appendChild(c);
    });
    wrap.appendChild(kpiGrid);

    // Per-Student Performance Table
    const stuPanel = document.createElement("div");
    stuPanel.className = "mp-panel";
    stuPanel.innerHTML = "<h4 style='margin:0 0 10px;font-family:Orbitron,sans-serif;'>PER-STUDENT PERFORMANCE (CLICK ROW FOR ANSWER LOG)</h4>";
    const stuWrap = document.createElement("div");
    stuWrap.className = "mp-table-wrap";
    const stuTable = document.createElement("table");
    stuTable.className = "mp-table";
    stuTable.innerHTML =
      "<thead><tr><th>Student</th><th>Class</th><th>Correct / Ans</th><th>Accuracy</th><th>Best Streak</th><th>Avg Time</th><th>Coins & Bonds</th><th>Mastery</th></tr></thead>";
    const stuBody = document.createElement("tbody");

    const students = state.report.students || [];
    if (students.length === 0) {
      stuBody.innerHTML = "<tr><td colspan='8' style='text-align:center;color:#94a3b8;'>No student answers recorded for this filter.</td></tr>";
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

        tr.innerHTML = `
          <td><strong>${escapeHtml(s.display_name)}</strong></td>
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
          td.colSpan = 8;
          td.style.background = "rgba(5, 10, 24, 0.9)";
          const logItems = (s.answers_log || []).map((a) =>
            `<div style='padding:4px 0;border-bottom:1px solid rgba(148,163,184,0.15);'>
              <span style='color:${a.is_correct ? "#4ade80" : "#f87171"};font-weight:900;'>[${a.is_correct ? "OK" : "WRONG"}]</span>
              <strong>${escapeHtml(a.prompt)}</strong> — Answered: <em>${escapeHtml(a.answer_text)}</em> (${a.response_sec}s)
              ${a.is_correct ? "" : `| Correct: <span style='color:#86efac;'>${escapeHtml(a.correct_display)}</span>`}
            </div>`
          ).join("");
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

    // Question-by-Question Item Analysis (Sorted Weakest-First)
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
    ih4.style.fontFamily = "Orbitron, sans-serif";
    ih4.textContent = "QUESTION-BY-QUESTION ANALYSIS (SORTED WEAKEST-FIRST)";
    const revBtn = document.createElement("button");
    revBtn.type = "button";
    revBtn.className = "mp-btn mp-btn-gold";
    revBtn.textContent = "Create Review Deck from Missed Questions (<70%)";
    revBtn.addEventListener("click", generateReviewDeck);
    itemHead.append(ih4, revBtn);

    const itemWrap = document.createElement("div");
    itemWrap.className = "mp-table-wrap";
    const itemTable = document.createElement("table");
    itemTable.className = "mp-table";
    itemTable.innerHTML =
      "<thead><tr><th>Question</th><th>Type</th><th>Class Accuracy</th><th>Avg Time</th><th>Most Common Wrong Answers</th></tr></thead>";
    const itemBody = document.createElement("tbody");

    const items = state.report.items || [];
    if (items.length === 0) {
      itemBody.innerHTML = "<tr><td colspan='5' style='text-align:center;color:#94a3b8;'>No item attempts yet.</td></tr>";
    } else {
      items.forEach((it) => {
        const tr = document.createElement("tr");
        const wrongTxt = (it.common_wrong_answers || []).map((w) => `${w.text} (${w.count})`).join(" | ") || "-";
        const badgeCls = it.below_70 ? "mp-badge-support" : it.accuracy_pct < 85 ? "mp-badge-developing" : "mp-badge-mastery";
        tr.innerHTML = `
          <td><strong>${escapeHtml(it.prompt)}</strong><div style='font-size:11.5px;color:#86efac;'>Ans: ${escapeHtml(it.correct_display)}</div></td>
          <td>${escapeHtml(it.item_type)}</td>
          <td><span class='mp-badge ${badgeCls}'>${it.accuracy_pct}% (${it.correct_count}/${it.attempts})</span></td>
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
