// Cross-Exam Chronicles — Pre-Trial Title, Multiplayer Lobby, Attorney Class & Relic Loadout
import { ATTORNEY_CLASSES, RELICS } from "../core/CombatMath.js";
import { createPixelIconCanvas } from "../render/PixelArtEngine.js";

export class CaseSelect {
  constructor(overlayEl, storage, hubAdapter, mpClient, callbacks) {
    this.overlayEl = overlayEl;
    this.storage = storage;
    this.hub = hubAdapter;
    this.mp = mpClient;
    this.callbacks = callbacks; // { onStartSolo, onStartHotseat, onOnlineMatchReady }

    this.playMode = "solo"; // solo | online | hotseat
    this.selectedClass = "literalist";
    this.selectedRelics = new Set(["highlighter", "ironclad"]);
    this.hotseatNames = ["Attorney 1", "Attorney 2"];
    this.joinCodeInput = "";
    this.lobbyError = "";

    this.mp.on("room_updated", () => {
      if (!this.overlayEl.classList.contains("hidden") && this.playMode === "online") {
        this.render();
      }
    });

    this.mp.on("match_started", () => {
      this.hide();
      this.callbacks.onOnlineMatchReady(this.selectedClass, [...this.selectedRelics]);
    });
  }

  show() {
    this.render();
    this.overlayEl.classList.remove("hidden");
  }

  hide() {
    this.overlayEl.classList.add("hidden");
  }

  render() {
    const rank = this.storage.getRank();
    const xp = this.storage.data.totalXp;
    const hubBadge = this.hub.isHubHosted
      ? `FUNENG HUB: ${this.hub.playerName}${this.hub.playerClass ? ` (${this.hub.playerClass})` : ""}`
      : `PLAYER: ${this.hub.playerName}`;

    this.overlayEl.innerHTML = `
      <div class="modal-card">
        <div class="title-banner">
          <h1>CROSS-EXAM CHRONICLES</h1>
          <p>16-Bit Courtroom Close-Reading RPG • Locate Exact Textual Evidence to Unlock Every Rebuttal</p>
          <div style="margin-top:10px; font-family: var(--font-pixel); font-size:9.5px; color:#ffd659; line-height:1.8;">
            ${hubBadge} &nbsp;|&nbsp; RANK: ${rank.toUpperCase()} &nbsp;|&nbsp; CAREER XP: ${xp}
          </div>
        </div>

        <div class="mode-tabs">
          <button class="mode-tab ${this.playMode === "solo" ? "active" : ""}" data-mode="solo">
            SOLO TRIAL<br><span style="font-family:var(--font-ui); font-size:11px; color:#d8cbb8;">Single-Player RPG</span>
          </button>
          <button class="mode-tab ${this.playMode === "online" ? "active" : ""}" data-mode="online">
            ONLINE ROOM DUEL<br><span style="font-family:var(--font-ui); font-size:11px; color:#9ecbff;">FunEng Hub / Multi-Tab</span>
          </button>
          <button class="mode-tab ${this.playMode === "hotseat" ? "active" : ""}" data-mode="hotseat">
            LOCAL VERSUS (2-4P)<br><span style="font-family:var(--font-ui); font-size:11px; color:#b8f5cd;">Same-Screen Pass &amp; Play</span>
          </button>
        </div>

        <div id="mp-mode-panel"></div>

        <div style="font-family:var(--font-pixel); font-size:10px; color:#ffd659; margin-bottom:8px;">
          1. SELECT ATTORNEY SPECIALIZATION
        </div>
        <div class="loadout-grid" id="class-grid"></div>

        <div style="font-family:var(--font-pixel); font-size:10px; color:#ffd659; margin-bottom:8px;">
          2. EQUIP BRIEFCASE RELICS (PASSIVE PERKS)
        </div>
        <div class="relic-row" id="relic-grid"></div>

        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-top:8px;">
          <a href="./studio/studio.html" class="px-btn" style="text-decoration:none;">
            EDUCATOR CASE STUDIO
          </a>
          <div id="primary-action-slot"></div>
        </div>
      </div>
    `;

    // Bind mode tabs
    this.overlayEl.querySelectorAll(".mode-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextMode = btn.dataset.mode;
        if (nextMode !== "online" && this.mp.mode === "online") {
          this.mp.leaveRoom();
        }
        this.playMode = nextMode;
        this.lobbyError = "";
        this.render();
      });
    });

    this._renderModePanel();
    this._renderClassCards();
    this._renderRelicCards();
    this._renderPrimaryAction();
  }

  _renderModePanel() {
    const panel = this.overlayEl.querySelector("#mp-mode-panel");
    if (this.playMode === "solo") {
      panel.innerHTML = "";
      return;
    }

    if (this.playMode === "hotseat") {
      panel.innerHTML = `
        <div class="mp-lobby-box">
          <div style="font-family:var(--font-pixel); font-size:10px; color:#34d375; margin-bottom:8px;">
            LOCAL COURTROOM DUEL — 2 TO 4 ATTORNEYS ON ONE SCREEN
          </div>
          <div id="hotseat-list" style="display:grid; grid-template-columns:repeat(2, 1fr); gap:8px; margin-bottom:8px;"></div>
          <div style="display:flex; gap:8px;">
            <button id="btn-add-player" class="px-btn" ${this.hotseatNames.length >= 4 ? "disabled" : ""}>+ ADD PLAYER</button>
            <button id="btn-rem-player" class="px-btn" ${this.hotseatNames.length <= 2 ? "disabled" : ""}>- REMOVE</button>
          </div>
        </div>
      `;
      const list = panel.querySelector("#hotseat-list");
      this.hotseatNames.forEach((name, idx) => {
        const inp = document.createElement("input");
        inp.className = "mp-input";
        inp.value = name;
        inp.placeholder = `Attorney ${idx + 1}`;
        inp.addEventListener("input", (e) => {
          this.hotseatNames[idx] = e.target.value;
        });
        list.appendChild(inp);
      });
      panel.querySelector("#btn-add-player").addEventListener("click", () => {
        if (this.hotseatNames.length < 4) {
          this.hotseatNames.push(`Attorney ${this.hotseatNames.length + 1}`);
          this.render();
        }
      });
      panel.querySelector("#btn-rem-player").addEventListener("click", () => {
        if (this.hotseatNames.length > 2) {
          this.hotseatNames.pop();
          this.render();
        }
      });
      return;
    }

    // Online Room Lobby
    const room = this.mp.roomState;
    if (!room || this.mp.mode !== "online") {
      panel.innerHTML = `
        <div class="mp-lobby-box">
          <div style="font-family:var(--font-pixel); font-size:10px; color:#58a6ff; margin-bottom:10px;">
            LIVE COURTROOM ROOM (FUNENG HUB CLOUD D1 / MULTI-TAB SYNC)
          </div>
          <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center; margin-bottom:10px;">
            <label style="font-family:var(--font-pixel); font-size:9px; color:#ffd659;">ATTORNEY NAME:</label>
            <input id="mp-nick-input" class="mp-input" style="width:200px;" value="${this.hub.playerName}" ${this.hub.isHubHosted ? "readonly" : ""} />
          </div>
          <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center;">
            <button id="btn-create-room" class="px-btn px-btn-gold">CREATE ROOM</button>
            <span style="font-family:var(--font-pixel); font-size:9px; color:#a8957e;">OR</span>
            <input id="mp-code-input" class="mp-input" style="width:120px; text-transform:uppercase; letter-spacing:3px; text-align:center;" maxlength="4" placeholder="CODE" value="${this.joinCodeInput}" />
            <button id="btn-join-room" class="px-btn px-btn-blue">JOIN ROOM</button>
          </div>
          ${this.lobbyError ? `<div style="margin-top:8px; color:#ff7b7b; font-size:13px; font-weight:700;">${this.lobbyError}</div>` : ""}
        </div>
      `;

      const nickInput = panel.querySelector("#mp-nick-input");
      if (nickInput && !this.hub.isHubHosted) {
        nickInput.addEventListener("input", (e) => this.hub.setNickname(e.target.value));
      }
      const codeInput = panel.querySelector("#mp-code-input");
      codeInput.addEventListener("input", (e) => {
        this.joinCodeInput = e.target.value.toUpperCase();
      });

      panel.querySelector("#btn-create-room").addEventListener("click", async () => {
        this.lobbyError = "";
        try {
          await this.mp.createRoom(this.selectedClass);
          this.render();
        } catch (err) {
          this.lobbyError = err.message || "Could not create room.";
          this.render();
        }
      });

      panel.querySelector("#btn-join-room").addEventListener("click", async () => {
        this.lobbyError = "";
        try {
          await this.mp.joinRoom(codeInput.value, this.selectedClass);
          this.render();
        } catch (err) {
          this.lobbyError = err.message || "Could not join room.";
          this.render();
        }
      });
    } else {
      const transportLabel =
        this.mp.transport === "api" ? "FUNENG HUB CLOUD SYNC" : "MULTI-TAB LIVE SYNC";
      const playersHtml = room.players
        .map(
          (p) => `
          <div class="mp-player-chip ${p.id === room.hostId ? "active-turn" : ""}">
            <strong>${p.name}</strong>
            <span class="mp-status-tag">${p.id === room.hostId ? "HOST" : "READY"}</span>
          </div>`
        )
        .join("");

      panel.innerHTML = `
        <div class="mp-lobby-box">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:10px;">
            <div>
              <div style="font-family:var(--font-pixel); font-size:9px; color:#58a6ff; margin-bottom:4px;">
                ROOM CODE (${transportLabel})
              </div>
              <div class="mp-code-display">${room.roomCode}</div>
            </div>
            <button id="btn-leave-room" class="px-btn">LEAVE ROOM</button>
          </div>
          <div style="font-family:var(--font-pixel); font-size:9px; color:#ffd659; margin-bottom:6px;">
            CONNECTED ATTORNEYS (${room.players.length}):
          </div>
          <div class="mp-players-strip" style="margin-bottom:8px;">${playersHtml}</div>
          <div style="font-size:12.5px; color:#b8d4ff;">
            ${this.mp.isHost
              ? "Share the 4-letter Room Code with classmates (or open a second tab to test!), then click START COURTROOM DUEL below."
              : "Connected! Waiting for the Host to start the courtroom duel..."}
          </div>
        </div>
      `;

      panel.querySelector("#btn-leave-room").addEventListener("click", () => {
        this.mp.leaveRoom();
        this.render();
      });
    }
  }

  _renderClassCards() {
    const classGrid = this.overlayEl.querySelector("#class-grid");
    Object.values(ATTORNEY_CLASSES).forEach((cls) => {
      const card = document.createElement("div");
      card.className = "class-card" + (this.selectedClass === cls.id ? " selected" : "");
      const head = document.createElement("div");
      head.className = "class-card-head";
      head.appendChild(createPixelIconCanvas(cls.icon, 2));
      const name = document.createElement("div");
      name.className = "class-name";
      name.textContent = cls.name;
      head.appendChild(name);

      const desc = document.createElement("div");
      desc.className = "class-desc";
      desc.textContent = cls.perkShort;

      card.appendChild(head);
      card.appendChild(desc);
      card.addEventListener("click", () => {
        this.selectedClass = cls.id;
        this.render();
      });
      classGrid.appendChild(card);
    });
  }

  _renderRelicCards() {
    const relicGrid = this.overlayEl.querySelector("#relic-grid");
    Object.values(RELICS).forEach((rel) => {
      const card = document.createElement("div");
      card.className = "relic-card" + (this.selectedRelics.has(rel.id) ? " selected" : "");
      card.appendChild(createPixelIconCanvas(rel.icon, 2));

      const body = document.createElement("div");
      body.innerHTML = `
        <div style="font-family:var(--font-pixel); font-size:9px; color:#fff0a8; margin-bottom:4px;">${rel.name}</div>
        <div style="font-size:12.5px; color:#d8cbb8; line-height:1.35;">${rel.desc}</div>
      `;
      card.appendChild(body);
      card.addEventListener("click", () => {
        if (this.selectedRelics.has(rel.id)) this.selectedRelics.delete(rel.id);
        else this.selectedRelics.add(rel.id);
        this.render();
      });
      relicGrid.appendChild(card);
    });
  }

  _renderPrimaryAction() {
    const slot = this.overlayEl.querySelector("#primary-action-slot");
    if (this.playMode === "solo") {
      slot.innerHTML = `<button id="btn-start-trial" class="px-btn px-btn-primary" style="font-size:12px; padding:12px 22px;">ENTER COURTROOM &amp; BEGIN TRIAL</button>`;
      slot.querySelector("#btn-start-trial").addEventListener("click", () => {
        this.hide();
        this.callbacks.onStartSolo(this.selectedClass, [...this.selectedRelics]);
      });
    } else if (this.playMode === "hotseat") {
      slot.innerHTML = `<button id="btn-start-hotseat" class="px-btn px-btn-primary" style="font-size:12px; padding:12px 22px;">START ${this.hotseatNames.length}-PLAYER LOCAL DUEL</button>`;
      slot.querySelector("#btn-start-hotseat").addEventListener("click", () => {
        this.hide();
        const configs = this.hotseatNames.map((n, i) => ({
          name: (n || "").trim() || `Attorney ${i + 1}`,
          attorneyClass: this.selectedClass
        }));
        this.callbacks.onStartHotseat(configs, this.selectedClass, [...this.selectedRelics]);
      });
    } else if (this.playMode === "online") {
      if (this.mp.roomState && this.mp.isHost) {
        slot.innerHTML = `<button id="btn-start-online" class="px-btn px-btn-primary" style="font-size:12px; padding:12px 22px;">START COURTROOM DUEL (${this.mp.roomState.players.length}P)</button>`;
        slot.querySelector("#btn-start-online").addEventListener("click", () => {
          this.mp.startOnlineMatch();
        });
      } else if (this.mp.roomState && !this.mp.isHost) {
        slot.innerHTML = `<button class="px-btn" disabled>WAITING FOR HOST...</button>`;
      } else {
        slot.innerHTML = `<span style="font-family:var(--font-pixel); font-size:9px; color:#9ecbff;">CREATE OR JOIN A ROOM ABOVE</span>`;
      }
    }
  }
}
