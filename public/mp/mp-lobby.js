// Student Lobby, Waiting Room, 1.5s Edge-Cached State Sync & Teacher Console for /mp.html
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this file.

import { createMpAudioController, paintProceduralAudioIcon } from "./mp-audio.js?v=2";
import { mountMpPodiumCanvas } from "./mp-canvas.js?v=7";
import { createMpArenaController } from "./mp-arenas.js?v=8";
import { createMpPixelIconCanvas } from "./mp-pixel-art.js?v=1";
import { MP_PRESET_CATALOG, mountMpPublisherPanel, mountMpReportsDashboard } from "./mp-reports.js?v=9";
import { DioramaPreviewManager } from "../live/live-diorama-preview.js?v=7";
import { mpSprites } from "./mp-sprites.js";
import { createMpHubGameWrapper } from "./mp-wrapper.js?v=2";

const POLL_MS = 1500;

export function createMpLobbyController({
  stageEl,
  user,
  headerActionsEl,
  headerPinEl,
  onNotify
}) {
  const audio = createMpAudioController();
  const isStaff = ["admin", "teacher"].includes(String(user?.role || "").toLowerCase()) ||
    String(user?.class || "").toLowerCase() === "staff";

  const state = {
    view: "lobby", // "lobby" | "waiting" | "playing" | "finished" | "admin_publish" | "admin_reports"
    configs: [],
    rooms: [],
    pin: "",
    deck: null,
    roomState: null,
    activeController: null,
    podiumLoop: null
  };

  let pollTimer = null;
  let lobbyDioramaMgr = null;

  function teardownLobbyDioramas() {
    if (lobbyDioramaMgr) {
      lobbyDioramaMgr.destroy();
      lobbyDioramaMgr = null;
    }
  }

  function stopPolling() {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  function cleanupMatch() {
    teardownLobbyDioramas();
    if (state.activeController) {
      state.activeController.destroy();
      state.activeController = null;
    }
    if (state.podiumLoop) {
      state.podiumLoop.destroy();
      state.podiumLoop = null;
    }
  }

  function syncTopActions() {
    headerActionsEl.innerHTML = "";
    if (state.pin) {
      headerPinEl.textContent = `PIN ${state.pin}`;
      headerPinEl.classList.remove("hidden");
    } else {
      headerPinEl.classList.add("hidden");
    }

    if (isStaff) {
      const lobbyBtn = document.createElement("button");
      lobbyBtn.type = "button";
      lobbyBtn.className = `mp-btn ${state.view === "lobby" ? "mp-btn-primary" : ""}`;
      lobbyBtn.textContent = "Room Browser";
      lobbyBtn.addEventListener("click", () => {
        stopPolling();
        cleanupMatch();
        state.pin = "";
        state.view = "lobby";
        loadLobby();
      });

      const pubBtn = document.createElement("button");
      pubBtn.type = "button";
      pubBtn.className = `mp-btn ${state.view === "admin_publish" ? "mp-btn-primary" : ""}`;
      pubBtn.textContent = "Publish Game";
      pubBtn.addEventListener("click", () => {
        stopPolling();
        cleanupMatch();
        state.pin = "";
        state.view = "admin_publish";
        render();
      });

      const repBtn = document.createElement("button");
      repBtn.type = "button";
      repBtn.className = `mp-btn ${state.view === "admin_reports" ? "mp-btn-primary" : ""}`;
      repBtn.textContent = "Reports & Analytics";
      repBtn.addEventListener("click", () => {
        stopPolling();
        cleanupMatch();
        state.pin = "";
        state.view = "admin_reports";
        render();
      });

      headerActionsEl.append(lobbyBtn, pubBtn, repBtn);
    }

    const audioCluster = document.createElement("div");
    audioCluster.className = "mp-audio-cluster";
    const sfxBtn = document.createElement("button");
    sfxBtn.type = "button";
    sfxBtn.className = "mp-btn";
    sfxBtn.style.minHeight = "30px";
    sfxBtn.style.padding = "4px 8px";
    const sfxCvs = document.createElement("canvas");
    sfxCvs.width = 20;
    sfxCvs.height = 20;
    paintProceduralAudioIcon(sfxCvs, { muted: audio.isMuted(), volume: audio.getVolume() });
    sfxBtn.appendChild(sfxCvs);
    const volSlider = document.createElement("input");
    volSlider.type = "range";
    volSlider.min = "0";
    volSlider.max = "100";
    volSlider.value = String(Math.round(audio.getVolume() * 100));
    volSlider.className = "mp-volume-slider";
    sfxBtn.addEventListener("click", () => {
      const m = audio.toggleMute();
      paintProceduralAudioIcon(sfxCvs, { muted: m, volume: audio.getVolume() });
    });
    volSlider.addEventListener("input", () => {
      audio.setVolume(Number(volSlider.value) / 100);
      paintProceduralAudioIcon(sfxCvs, { muted: audio.isMuted(), volume: audio.getVolume() });
    });
    audioCluster.append(sfxBtn, volSlider);
    headerActionsEl.appendChild(audioCluster);

    const backHub = document.createElement("a");
    backHub.href = "/";
    backHub.className = "mp-btn";
    backHub.textContent = "Back to Hub";
    headerActionsEl.appendChild(backHub);
  }

  async function loadLobby() {
    syncTopActions();
    try {
      const res = await fetch("/api/mp/rooms", { credentials: "same-origin", cache: "no-store" });
      const data = await res.json();
      if (data?.ok) {
        state.configs = data.configs || [];
        state.rooms = data.rooms || [];
      }
    } catch {
      onNotify?.("Could not load multiplayer rooms.");
    }
    render();
  }

  async function createRoomFromConfig(configId) {
    try {
      const res = await fetch("/api/mp/room/create", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config_id: configId })
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        onNotify?.(data?.error || "Could not create room.");
        return;
      }
      await joinByPin(data.pin);
    } catch {
      onNotify?.("Network error creating room.");
    }
  }

  async function joinByPin(rawPin) {
    const pin = String(rawPin || "").trim().toUpperCase();
    if (!pin) return;
    try {
      const res = await fetch(`/api/mp/join?pin=${encodeURIComponent(pin)}`, {
        credentials: "same-origin",
        cache: "no-store"
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        onNotify?.(data?.error || "Unable to join room.");
        return;
      }
      state.pin = data.pin;
      state.deck = data.deck;
      state.roomState = data.state;

      const status = data.state?.room?.status;
      if (status === "finished" || status === "closed") {
        enterFinishedView(data.state);
      } else if (status === "playing") {
        enterPlayingView(data.state);
      } else {
        state.view = "waiting";
        render();
        startRoomPolling();
      }
    } catch {
      onNotify?.("Network error joining room.");
    }
  }

  async function startMatch() {
    try {
      const res = await fetch("/api/mp/room/start", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: state.pin, req_ms: Date.now() })
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        onNotify?.(data?.error || "Cannot start match yet.");
        return;
      }
      enterPlayingView(data.state);
    } catch {
      onNotify?.("Network error starting match.");
    }
  }

  function startRoomPolling() {
    stopPolling();
    pollTimer = setInterval(async () => {
      if (document.hidden || !state.pin) return;
      try {
        const res = await fetch(`/api/mp/state?pin=${encodeURIComponent(state.pin)}`, {
          credentials: "same-origin",
          cache: "no-store"
        });
        const data = await res.json();
        if (!res.ok || !data?.ok) return;
        state.roomState = data;

        const st = data.room?.status;
        if (state.view === "waiting" && st === "playing") {
          enterPlayingView(data);
        } else if (state.view === "waiting") {
          renderWaitingRoom();
        } else if (state.view === "playing") {
          if (st === "finished" || st === "closed") {
            enterFinishedView(data);
          } else {
            state.activeController?.updateState?.(data);
          }
        }
      } catch {
        // Ignore transient polling error
      }
    }, POLL_MS);
  }

  function enterPlayingView(roomState) {
    cleanupMatch();
    state.roomState = roomState;
    state.view = "playing";
    syncTopActions();

    const commonDeps = {
      stageEl,
      initialState: roomState,
      deck: state.deck,
      me: roomState.me || user,
      audio,
      onStateUpdated(nextState) {
        state.roomState = nextState;
      },
      onMatchFinished(finalState) {
        enterFinishedView(finalState);
      }
    };

    if (roomState?.room?.track === "hub_game") {
      state.activeController = createMpHubGameWrapper(commonDeps);
    } else {
      state.activeController = createMpArenaController(commonDeps);
    }
    startRoomPolling();
  }

  function enterFinishedView(finalState) {
    stopPolling();
    cleanupMatch();
    state.roomState = finalState;
    state.view = "finished";
    audio.playPodiumFanfare();
    syncTopActions();
    render();
  }

  function renderLobbyView() {
    teardownLobbyDioramas();
    const shell = document.createElement("div");
    shell.className = "mp-lobby-shell";

    // Join by PIN Bar
    const pinPanel = document.createElement("div");
    pinPanel.className = "mp-panel";
    pinPanel.style.display = "flex";
    pinPanel.style.flexWrap = "wrap";
    pinPanel.style.alignItems = "center";
    pinPanel.style.justifyContent = "space-between";
    pinPanel.style.gap = "10px";

    const pLeft = document.createElement("div");
    pLeft.style.display = "flex";
    pLeft.style.alignItems = "center";
    pLeft.style.gap = "10px";
    pLeft.appendChild(createMpPixelIconCanvas("beacon", 2));
    const pTxt = document.createElement("div");
    pTxt.innerHTML = `<strong style='font-family:Orbitron,sans-serif;font-size:15px;'>SELF-PACED MULTIPLAYER ROOMS</strong><div style='font-size:12.5px;color:#94a3b8;'>Class: ${escapeHtml(user.class || "Staff")} — Join a classmate's room or create one from an open teacher deck</div>`;
    pLeft.appendChild(pTxt);

    const pRight = document.createElement("div");
    pRight.style.display = "flex";
    pRight.style.gap = "8px";
    const pinInput = document.createElement("input");
    pinInput.type = "text";
    pinInput.maxLength = 6;
    pinInput.placeholder = "ENTER 6-CHAR PIN";
    pinInput.className = "mp-input";
    pinInput.style.width = "165px";
    pinInput.style.textTransform = "uppercase";
    pinInput.style.fontFamily = "Orbitron, monospace";
    const joinBtn = document.createElement("button");
    joinBtn.type = "button";
    joinBtn.className = "mp-btn mp-btn-primary";
    joinBtn.textContent = "JOIN PIN";
    joinBtn.addEventListener("click", () => joinByPin(pinInput.value));
    pinInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") joinByPin(pinInput.value);
    });
    const refBtn = document.createElement("button");
    refBtn.type = "button";
    refBtn.className = "mp-btn";
    refBtn.textContent = "Refresh";
    refBtn.addEventListener("click", loadLobby);
    pRight.append(pinInput, joinBtn, refBtn);
    pinPanel.append(pLeft, pRight);
    shell.appendChild(pinPanel);

    // Open Teacher Games
    const cfgPanel = document.createElement("div");
    cfgPanel.className = "mp-panel";
    cfgPanel.innerHTML = "<h3 style='margin:0 0 10px;font-family:Orbitron,sans-serif;'>TEACHER-OPENED MULTIPLAYER GAMES</h3>";
    if (state.configs.length === 0) {
      const empty = document.createElement("p");
      empty.style.color = "#94a3b8";
      empty.style.margin = "0";
      empty.textContent = "No multiplayer games are open for your class yet. Check back when your teacher opens one!";
      cfgPanel.appendChild(empty);
    } else {
      const grid = document.createElement("div");
      grid.className = "mp-cards-grid";
      lobbyDioramaMgr = new DioramaPreviewManager();
      state.configs.forEach((c) => {
        const card = document.createElement("div");
        card.className = "mp-card is-open";
        const winTxt = c.win_mode === "target" ? `First to ${c.win_value} Correct` : `${Math.round(c.win_value / 60)} Min Sprint`;
        const presetMeta = MP_PRESET_CATALOG.find((p) => p.id === c.game_id);

        if (presetMeta) {
          const bannerWrap = document.createElement("div");
          bannerWrap.className = "mp-preset-banner-wrap";
          bannerWrap.style.borderRadius = "9px";
          bannerWrap.style.marginBottom = "6px";
          const cvs = document.createElement("canvas");
          cvs.className = "mp-preset-banner-canvas";
          cvs.setAttribute("aria-hidden", "true");
          const pillsRow = document.createElement("div");
          pillsRow.className = "mp-preset-pills-row";
          const rolePill = document.createElement("span");
          rolePill.className = "mp-preset-role-pill";
          rolePill.textContent = presetMeta.mechanicPill;
          const artPill = document.createElement("span");
          artPill.className = `mp-preset-art-pill art-${presetMeta.artStyle}`;
          artPill.textContent = presetMeta.artBadge;
          pillsRow.append(rolePill, artPill);
          bannerWrap.append(cvs, pillsRow);
          card.appendChild(bannerWrap);
          lobbyDioramaMgr.register(cvs, presetMeta.id);
        }

        const metaBlock = document.createElement("div");
        metaBlock.style.display = "flex";
        metaBlock.style.flexDirection = "column";
        metaBlock.style.gap = "5px";
        metaBlock.innerHTML = `
          <div style='display:flex;justify-content:space-between;align-items:center;gap:6px;'>
            <span class='mp-badge mp-badge-mastery'>OPEN</span>
            <span style='font-size:11.5px;color:#94a3b8;font-weight:800;'>Max ${c.max_players} Players</span>
          </div>
          <strong style='font-size:15px;color:#fef08a;'>${escapeHtml(c.game_title)}</strong>
          <div style='font-size:13px;color:#bae6fd;'>Deck: ${escapeHtml(c.deck_title)} (${c.scored_count || 0} Qs)</div>
          <div style='font-size:12px;color:#cbd5e1;'>${escapeHtml(winTxt)}</div>
        `;
        card.appendChild(metaBlock);
        if (c.allow_student_create || isStaff) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "mp-btn mp-btn-gold";
          btn.textContent = "Create My Room";
          btn.addEventListener("click", () => createRoomFromConfig(c.id));
          card.appendChild(btn);
        } else {
          const note = document.createElement("div");
          note.style.fontSize = "12px";
          note.style.color = "#94a3b8";
          note.style.fontWeight = "800";
          note.textContent = "Teacher-hosted only — join a room below when listed!";
          card.appendChild(note);
        }
        grid.appendChild(card);
      });
      cfgPanel.appendChild(grid);
    }
    shell.appendChild(cfgPanel);

    // Open Class Rooms
    const roomPanel = document.createElement("div");
    roomPanel.className = "mp-panel";
    roomPanel.innerHTML = "<h3 style='margin:0 0 10px;font-family:Orbitron,sans-serif;'>ACTIVE CLASS ROOMS</h3>";
    if (state.rooms.length === 0) {
      const empty = document.createElement("p");
      empty.style.color = "#94a3b8";
      empty.style.margin = "0";
      empty.textContent = "No classmate rooms are open yet.";
      roomPanel.appendChild(empty);
    } else {
      const grid = document.createElement("div");
      grid.className = "mp-cards-grid";
      state.rooms.forEach((r) => {
        const card = document.createElement("div");
        card.className = "mp-card";
        card.innerHTML = `
          <div style='display:flex;justify-content:space-between;align-items:center;'>
            <span class='mp-pin-badge'>PIN ${escapeHtml(r.pin)}</span>
            <span class='mp-badge ${r.status === "lobby" ? "mp-badge-mastery" : "mp-badge-developing"}'>${escapeHtml(r.status.toUpperCase())}</span>
          </div>
          <strong>${escapeHtml(r.title)}</strong>
          <div style='font-size:12.5px;color:#94a3b8;'>Host: ${escapeHtml(r.host_name)} | ${r.player_count}/${r.max_players} Players</div>
        `;
        const jb = document.createElement("button");
        jb.type = "button";
        jb.className = "mp-btn mp-btn-primary";
        jb.textContent = r.status === "playing" ? "Join In Progress" : "Join Room";
        jb.addEventListener("click", () => joinByPin(r.pin));
        card.appendChild(jb);
        grid.appendChild(card);
      });
      roomPanel.appendChild(grid);
    }
    shell.appendChild(roomPanel);

    stageEl.innerHTML = "";
    stageEl.appendChild(shell);
  }

  function renderWaitingRoom() {
    syncTopActions();
    const rs = state.roomState;
    const room = rs?.room || {};
    const players = rs?.players || [];
    const isHost = Boolean(rs?.is_host || isStaff);

    const shell = document.createElement("div");
    shell.className = "mp-lobby-shell";

    const card = document.createElement("div");
    card.className = "mp-panel";

    const top = document.createElement("div");
    top.style.display = "flex";
    top.style.flexWrap = "wrap";
    top.style.alignItems = "center";
    top.style.justifyContent = "space-between";
    top.style.gap = "12px";
    top.style.marginBottom = "14px";

    const left = document.createElement("div");
    left.innerHTML = `
      <div class='mp-pin-badge' style='font-size:20px;padding:8px 16px;'>ROOM PIN: ${escapeHtml(room.pin)}</div>
      <h2 style='margin:10px 0 4px;font-family:Orbitron,sans-serif;'>${escapeHtml(room.title || room.game_title)}</h2>
      <div style='color:#94a3b8;font-weight:800;'>Players Joined: ${players.length} / ${room.max_players || 30}</div>
    `;

    const actions = document.createElement("div");
    actions.style.display = "flex";
    actions.style.gap = "10px";
    if (isHost) {
      const startBtn = document.createElement("button");
      startBtn.type = "button";
      startBtn.className = "mp-btn mp-btn-green";
      startBtn.disabled = players.length < 2 && !isStaff;
      startBtn.textContent = players.length < 2 && !isStaff ? "WAIT FOR 2+ PLAYERS..." : "START MATCH";
      startBtn.addEventListener("click", startMatch);
      actions.appendChild(startBtn);
    } else {
      const waitPill = document.createElement("span");
      waitPill.className = "mp-hud-pill cyan";
      waitPill.textContent = "Waiting for room host to click Start Match...";
      actions.appendChild(waitPill);
    }

    const leaveBtn = document.createElement("button");
    leaveBtn.type = "button";
    leaveBtn.className = "mp-btn";
    leaveBtn.textContent = "Leave Room";
    leaveBtn.addEventListener("click", () => {
      stopPolling();
      state.pin = "";
      state.view = "lobby";
      loadLobby();
    });
    actions.appendChild(leaveBtn);

    top.append(left, actions);
    card.appendChild(top);

    const roster = document.createElement("div");
    roster.className = "mp-roster-grid";
    players.forEach((p) => {
      const chip = document.createElement("div");
      chip.className = "mp-roster-chip";
      const cvs = document.createElement("canvas");
      cvs.width = 28;
      cvs.height = 28;
      cvs.className = "mp-pixel-canvas";
      const asset = mpSprites.getCompanionAsset(p.pet_id);
      const ctx = cvs.getContext("2d");
      setTimeout(() => mpSprites.drawSprite(ctx, asset, 14, 14, 24, 24), 40);
      const nameSpan = document.createElement("span");
      nameSpan.textContent = `${p.display_name}${p.login_id === room.host_login_id ? " (HOST)" : ""}`;
      chip.append(cvs, nameSpan);
      roster.appendChild(chip);
    });
    card.appendChild(roster);
    shell.appendChild(card);

    stageEl.innerHTML = "";
    stageEl.appendChild(shell);
  }

  function renderFinishedView() {
    const rs = state.roomState;
    const room = rs?.room || {};
    const players = rs?.players || [];
    const me = rs?.me || players.find((p) => p.login_id.toLowerCase() === String(user.login_id).toLowerCase());

    const shell = document.createElement("div");
    shell.className = "mp-lobby-shell";

    const panel = document.createElement("div");
    panel.className = "mp-panel";
    panel.style.textAlign = "center";
    panel.innerHTML = `
      <h2 style='margin:0 0 6px;font-family:Orbitron,sans-serif;color:#facc15;'>MATCH COMPLETE — ${escapeHtml(room.title || room.game_title)}</h2>
      <div style='font-size:14px;color:#bae6fd;font-weight:800;margin-bottom:12px;'>
        ${me ? `Rank #${me.rank} | ${me.correct_count}/${me.answered_count} Correct | Best Streak ${me.best_streak} | +${me.coins_awarded} Coins & +${me.bonds_awarded} DEFEND! Bonds` : "Match settled"}
      </div>
    `;

    if (me && me.seed_drop && me.seed_drop.tier) {
      // Skyline Greenhouse "Seed Packet Found" canvas badge (zero SVG, zero emoji)
      const seedRow = document.createElement("div");
      seedRow.style.cssText =
        "display:inline-flex;align-items:center;gap:12px;margin:0 auto 12px;padding:8px 14px 8px 8px;border-radius:12px;" +
        "background:linear-gradient(135deg,#052e16,#0b1021);border:2px solid #facc15;text-align:left;";
      const cvs = document.createElement("canvas");
      cvs.width = 44;
      cvs.height = 52;
      const colors = { meadow: ["#84cc16", "#d9f99d", "#365314"], cloudforest: ["#14b8a6", "#99f6e4", "#134e4a"], celestial: ["#8b5cf6", "#facc15", "#2e1065"] };
      const [main, foil, dark] = colors[me.seed_drop.tier] || colors.meadow;
      const g = cvs.getContext("2d");
      g.fillStyle = dark;
      g.fillRect(6, 6, 32, 42);
      g.fillStyle = main;
      g.fillRect(8, 10, 28, 36);
      g.fillStyle = foil;
      for (let x = 8; x < 36; x += 4) g.fillRect(x, 6, 2, 4);
      g.fillStyle = "#fef3c7";
      g.fillRect(11, 18, 22, 16);
      g.fillStyle = main;
      g.beginPath();
      g.ellipse(22, 26, 3, 6, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = foil;
      g.fillRect(11, 38, 22, 3);
      const txt = document.createElement("div");
      txt.innerHTML = `<div style="font-family:Orbitron,sans-serif;font-size:12px;color:#fde047;">SEED PACKET FOUND</div>
        <div style="font-weight:800;color:#bbf7d0;font-size:13px;">${escapeHtml(me.seed_drop.label || "Seed Packet")} - plant it in Skyline Greenhouse</div>`;
      seedRow.append(cvs, txt);
      panel.appendChild(seedRow);
    }

    const podiumCanvas = document.createElement("canvas");
    podiumCanvas.style.width = "100%";
    podiumCanvas.style.maxWidth = "760px";
    podiumCanvas.style.height = "290px";
    podiumCanvas.style.borderRadius = "12px";
    podiumCanvas.style.border = "2px solid rgba(250,204,21,0.45)";
    podiumCanvas.style.margin = "0 auto 14px";
    podiumCanvas.style.display = "block";
    panel.appendChild(podiumCanvas);

    const backBtn = document.createElement("button");
    backBtn.type = "button";
    backBtn.className = "mp-btn mp-btn-primary";
    backBtn.textContent = "BACK TO MULTIPLAYER LOBBY";
    backBtn.addEventListener("click", () => {
      cleanupMatch();
      state.pin = "";
      state.view = "lobby";
      loadLobby();
    });
    panel.appendChild(backBtn);

    shell.appendChild(panel);
    stageEl.innerHTML = "";
    stageEl.appendChild(shell);

    state.podiumLoop = mountMpPodiumCanvas(podiumCanvas, players, user.login_id);
  }

  function render() {
    syncTopActions();
    if (state.view === "admin_publish") {
      stageEl.innerHTML = "";
      const box = document.createElement("div");
      box.className = "mp-lobby-shell";
      stageEl.appendChild(box);
      mountMpPublisherPanel(box, { onNotify });
      return;
    }
    if (state.view === "admin_reports") {
      stageEl.innerHTML = "";
      const box = document.createElement("div");
      box.className = "mp-lobby-shell";
      stageEl.appendChild(box);
      mountMpReportsDashboard(box, { onNotify });
      return;
    }
    if (state.view === "waiting") {
      renderWaitingRoom();
      return;
    }
    if (state.view === "finished") {
      renderFinishedView();
      return;
    }
    renderLobbyView();
  }

  return {
    mount(urlPin = "") {
      if (urlPin) {
        joinByPin(urlPin);
      } else {
        loadLobby();
      }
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
