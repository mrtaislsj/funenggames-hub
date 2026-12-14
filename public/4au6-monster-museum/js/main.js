// Monster Museum: Fossil Restorers -- Main Application & Choreography Controller
// Strictly printable ASCII, zero SVGs, zero external raster assets.

import { QUESTIONS, WINGS } from "./data/questions.js";
import { CURATOR_AVATARS, GOOFY_PARTS_BY_ID, pickGoofyPart, pickVipDonorForStreak } from "./data/showcaseCatalog.js";
import { PixelAtlas } from "./render/PixelAtlas.js";
import { MuseumStageCanvas } from "./render/MuseumStageCanvas.js";
import { XRayLoupeCanvas } from "./render/XRayLoupeCanvas.js";
import { GalleryPanorama } from "./render/GalleryPanorama.js";
import { AudioEngine } from "./audio/AudioEngine.js";
import { GameState, SPEED_WINDOW_SEC, computeMultiplayerRewards, computeSoloRewards, computeSpeedBonus } from "./core/GameState.js";
import { HubAdapter } from "./net/HubAdapter.js";
import { MultiplayerClient } from "./net/MultiplayerClient.js";

const LETTERS = ["A", "B", "C", "D"];

class MonsterMuseumApp {
  constructor() {
    this.atlas = new PixelAtlas();
    this.audio = new AudioEngine();
    this.hub = new HubAdapter();
    this.mp = new MultiplayerClient(this.hub);
    this.state = new GameState();

    this.hotseatCount = 3;
    this.mpTab = "hotseat"; // hotseat | online
    this.mpLengthMode = "quick";
    this.mpMissCounts = {};
    this.lastOnlineSyncedQ = -1;
    this.onlineMountLocked = false;
    this.reducedMotion = false;
    this.dyslexiaFont = false;
    this.awardInFlight = false;
    this.questionStartMs = 0;
    this.speedTimerId = null;
    this.wingCelebRafId = null;
    this.lastEventAlertedKey = null;

    this._cacheDom();
    this._mountHudIcons();
    this._initCanvases();
    this._bindEvents();
    this._bindMultiplayer();

    this.hub.init().finally(() => {
      this._renderTitleOverlay();
      this._renderQuestion();
    });
  }

  _cacheDom() {
    this.el = {
      hudWingSub: document.getElementById("hud-wing-sub"),
      hudProgress: document.getElementById("hud-progress"),
      hudStreak: document.getElementById("hud-streak"),
      hudFever: document.getElementById("hud-fever"),
      hudScore: document.getElementById("hud-score"),
      btnGalleryMap: document.getElementById("btn-gallery-map"),
      btnBgm: document.getElementById("btn-bgm"),
      labelBgm: document.getElementById("label-bgm"),
      btnSfx: document.getElementById("btn-sfx"),
      labelSfx: document.getElementById("label-sfx"),
      btnDyslexia: document.getElementById("btn-dyslexia"),
      btnMotion: document.getElementById("btn-motion"),
      stageWingPill: document.getElementById("stage-wing-pill"),
      stageEventPill: document.getElementById("stage-event-pill"),
      stageTurnPill: document.getElementById("stage-turn-pill"),
      scrollFossilLabel: document.getElementById("scroll-fossil-label"),
      scrollModeLabel: document.getElementById("scroll-mode-label"),
      speedBarFill: document.getElementById("speed-bar-fill"),
      speedBarLabel: document.getElementById("speed-bar-label"),
      sentenceTokens: document.getElementById("sentence-tokens"),
      studyScroll: document.getElementById("study-scroll"),
      slabsGrid: document.getElementById("slabs-grid"),
      workbenchSocketChip: document.getElementById("workbench-socket-chip"),
      museumPlacard: document.getElementById("museum-placard"),
      titleOverlay: document.getElementById("title-overlay"),
      panoramaOverlay: document.getElementById("panorama-overlay"),
      finaleOverlay: document.getElementById("finale-overlay")
    };
  }

  _mountHudIcons() {
    this.atlas.mountIcon(document.getElementById("icon-brand"), "trowel", 24);
    this.atlas.mountIcon(document.getElementById("icon-score-coin"), "coin", 16);
    this.atlas.mountIcon(document.getElementById("icon-map"), "map", 16);
    this.atlas.mountIcon(document.getElementById("icon-bgm"), "music_on", 16);
    this.atlas.mountIcon(document.getElementById("icon-sfx"), "speaker_on", 16);
  }

  _initCanvases() {
    this.stage = new MuseumStageCanvas(document.getElementById("museum-canvas"), this.atlas);
    this.stage.setStateProvider(() => this._getStageSnapshot());
    this.stage.start();

    this.loupe = new XRayLoupeCanvas(document.getElementById("loupe-canvas"), this.el.studyScroll);

    this.panorama = new GalleryPanorama(
      this.el.panoramaOverlay,
      this.atlas,
      (patchedIds) => {
        this.state.startSolo({ preserveOutcomes: true, questionIdFilter: patchedIds });
        this._renderQuestion();
      },
      (wingIdx) => {
        if (this.state.mode === "solo" && this.state.phase === "PLAYING") {
          const firstIdx = QUESTIONS.findIndex((q) => q.wingIndex === wingIdx);
          if (firstIdx >= 0 && !this.state.isReexcavation) {
            this.state.deckPos = firstIdx;
            this.panorama.close();
            this._renderQuestion();
          }
        }
      }
    );
  }

  _getStageSnapshot() {
    const q = this.state.currentQuestion;
    const wing = this.state.currentWing;
    const activeEvent = this.state.currentFieldEvent;
    const feverActive = this.state.isFeverActive;
    if (this.state.mode === "multiplayer" && this.mp.roomState) {
      const activeP = this.mp.mode === "hotseat" ? this.mp.getActiveHotseatPlayer() : null;
      return {
        mode: "multiplayer",
        wing,
        players: this.mp.roomState.players || [],
        myPlayerId: this.mp.mode === "online" ? this.mp.myId : activeP?.id,
        activeTurnPlayerId: activeP?.id || null,
        avatarId: this.state.avatarId,
        activeEvent,
        feverActive
      };
    }

    const layerStates = this.state.getWingLayerStates(wing);
    const goofyParts = this.state.getWingGoofyParts(wing);
    return {
      mode: "solo",
      wing,
      question: q,
      layerStates,
      goofyParts,
      wingCompleted: this.state.isWingRestored(wing),
      avatarId: this.state.avatarId,
      activeEvent,
      feverActive
    };
  }

  _bindEvents() {
    this.el.btnGalleryMap.addEventListener("click", () => {
      this.audio.ensureBooted();
      this.panorama.open(this.state);
    });

    this.el.btnBgm.addEventListener("click", () => {
      this.audio.ensureBooted();
      const next = !this.audio.bgmEnabled;
      this.audio.setBgmEnabled(next);
      this.el.btnBgm.classList.toggle("active", next);
      this.el.labelBgm.textContent = next ? "BGM ON" : "BGM OFF";
      this.atlas.mountIcon(document.getElementById("icon-bgm"), next ? "music_on" : "music_off", 16);
    });

    this.el.btnSfx.addEventListener("click", () => {
      this.audio.ensureBooted();
      const next = !this.audio.sfxEnabled;
      this.audio.setSfxEnabled(next);
      this.el.btnSfx.classList.toggle("active", next);
      this.el.labelSfx.textContent = next ? "SFX ON" : "SFX OFF";
      this.atlas.mountIcon(document.getElementById("icon-sfx"), next ? "speaker_on" : "speaker_off", 16);
    });

    this.el.btnDyslexia.addEventListener("click", () => {
      this.dyslexiaFont = !this.dyslexiaFont;
      document.documentElement.setAttribute("data-dyslexia", this.dyslexiaFont ? "true" : "false");
      this.el.btnDyslexia.classList.toggle("active", this.dyslexiaFont);
      setTimeout(() => this.loupe.draw(), 30);
    });

    this.el.btnMotion.addEventListener("click", () => {
      this.reducedMotion = !this.reducedMotion;
      document.documentElement.setAttribute("data-motion", this.reducedMotion ? "reduced" : "normal");
      this.el.btnMotion.classList.toggle("active", this.reducedMotion);
      this.stage.setReducedMotion(this.reducedMotion);
      this.loupe.setReducedMotion(this.reducedMotion);
    });

    window.addEventListener("keydown", (ev) => {
      if (ev.target && (ev.target.tagName === "INPUT" || ev.target.tagName === "TEXTAREA")) return;
      if (ev.key === "Escape" && !this.el.panoramaOverlay.classList.contains("hidden")) {
        this.panorama.close();
        return;
      }
      if (!this.el.titleOverlay.classList.contains("hidden") || !this.el.finaleOverlay.classList.contains("hidden")) {
        return;
      }
      const key = ev.key.toLowerCase();
      if (key === "m") {
        this.el.btnBgm.click();
      } else if (key === "g") {
        this.el.btnGalleryMap.click();
      } else if (this.state.phase === "PLAYING") {
        const idxMap = { "1": 0, a: 0, "2": 1, b: 1, "3": 2, c: 2, "4": 3, d: 3 };
        if (key in idxMap) {
          this._handleSelectSlab(idxMap[key]);
        }
      } else if (this.state.phase === "REVEAL_LOUPE" && (ev.key === "Enter" || ev.key === " ")) {
        const mountBtn = document.getElementById("btn-mount-exhibit");
        if (mountBtn && !mountBtn.disabled) {
          ev.preventDefault();
          mountBtn.click();
        }
      }
    });
  }

  _bindMultiplayer() {
    this.mp.on("room_updated", (room) => {
      if (!room) return;
      // Update lobby UI if open
      if (!this.el.titleOverlay.classList.contains("hidden") && this.mpTab === "online") {
        this._renderOnlineLobbyPanel();
      }
      if (this.mp.mode !== "online") return;

      if (room.status === "playing") {
        if (this.state.mode !== "multiplayer") {
          const me = (room.players || []).find((p) => p.id === this.mp.myId);
          const lengthMode = me?.attorneyClass === "full" || room.players?.some((p) => p.meta?.lengthMode === "full") ? "full" : "quick";
          this.state.startMultiplayerDeck({ lengthMode });
          this.el.titleOverlay.classList.add("hidden");
          this.lastOnlineSyncedQ = -1;
        }

        if (room.questionIndex !== this.lastOnlineSyncedQ) {
          this.lastOnlineSyncedQ = room.questionIndex;
          this.onlineMountLocked = false;
          this.state.deckPos = Math.min(room.questionIndex, this.state.totalQuestions - 1);
          this.state.phase = "PLAYING";
          this.state.selectedOptionIndex = null;
          this.state.lastResult = null;
          this._renderQuestion();
        } else if (this.onlineMountLocked) {
          this._refreshOnlineWaitingFooter(room);
        }
      } else if (room.status === "finished" && this.state.phase !== "FINISHED") {
        this.state.phase = "FINISHED";
        this._showMultiplayerPodium(room);
      }
    });
  }

  // --- TITLE & MODE HUB ---
  _renderTitleOverlay() {
    this.el.titleOverlay.classList.remove("hidden");
    const hasSavedProgress = Object.keys(this.state.questionOutcomes).length > 0;
    const savedGold = Object.values(this.state.questionOutcomes).filter((v) => v === "correct").length;

    const avatarsHtml = CURATOR_AVATARS.map((av) => `
      <button type="button" class="avatar-btn ${this.state.avatarId === av.id ? "selected" : ""}" data-avatar-id="${av.id}">
        <span class="av-canvas-slot" data-av-sprite="${av.id}"></span>
        <span>${av.name.split(" ").pop()}</span>
      </button>
    `).join("");

    this.el.titleOverlay.innerHTML = `
      <div class="modal-panel">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">P.4 4A UNIT 6 -- COULD / COULD NOT &amp; REFLEXIVE PRONOUNS</div>
            <h1 class="modal-title">MONSTER MUSEUM: FOSSIL RESTORERS</h1>
          </div>
          <span class="wing-tag-pill">CURATOR: ${this.hub.playerName.toUpperCase()}</span>
        </div>

        <div>
          <div class="socket-label">SELECT YOUR 16-BIT CURATOR AVATAR</div>
          <div class="avatar-picker">${avatarsHtml}</div>
        </div>

        <div class="title-grid">
          <div class="mode-card solo-card">
            <h3>SINGLE PLAYER: 4 MUSEUM WINGS</h3>
            <p>
              Restore 25 fossils across 4 animated wings! Build Speed Bonuses to ignite Golden Fever 2X, foil Baron Von Bone, and laugh at Goofy Parts on misses!
            </p>
            <button type="button" id="btn-start-solo" class="px-btn px-btn-brass">
              START 4-WING EXPEDITION (25Q)
            </button>
            ${hasSavedProgress ? `
              <button type="button" id="btn-continue-solo" class="px-btn px-btn-slate">
                VIEW GALLERY (${savedGold}/25 GOLD RESTORED)
              </button>
            ` : ""}
          </div>

          <div class="mode-card mp-card">
            <h3>MULTIPLAYER (2-6P): CURATOR'S SHOWCASE</h3>
            <p>
              Missed fossils glue goofy parts onto your skeleton (Rubber Duck Skull, Toaster Ribcage!). Clean streaks summon VIP Donors for bonus points!
            </p>
            <div class="mp-tabs">
              <button type="button" id="tab-mp-hotseat" class="px-btn ${this.mpTab === "hotseat" ? "px-btn-emerald" : "px-btn-slate"}">LOCAL HOTSEAT (2-6P)</button>
              <button type="button" id="tab-mp-online" class="px-btn ${this.mpTab === "online" ? "px-btn-emerald" : "px-btn-slate"}">ONLINE ROOM CODE</button>
            </div>
            <div id="mp-setup-panel"></div>
          </div>
        </div>
      </div>
    `;

    // Mount avatar sprites
    this.el.titleOverlay.querySelectorAll("[data-av-sprite]").forEach((slot) => {
      const id = slot.dataset.avSprite;
      const spr = this.atlas.getAvatar(id);
      const c = document.createElement("canvas");
      c.width = 28;
      c.height = 28;
      c.style.imageRendering = "pixelated";
      c.getContext("2d").drawImage(spr, 0, 0, 28, 28);
      slot.appendChild(c);
    });

    this.el.titleOverlay.querySelectorAll(".avatar-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.audio.ensureBooted();
        this.audio.slabHover();
        this.state.avatarId = btn.dataset.avatarId;
        this.state.savePersisted();
        this.el.titleOverlay.querySelectorAll(".avatar-btn").forEach((b) => b.classList.toggle("selected", b === btn));
      });
    });

    this.el.titleOverlay.querySelector("#btn-start-solo")?.addEventListener("click", () => {
      this.audio.ensureBooted();
      this.audio.slabSelect();
      this.mp.leaveRoom();
      this.state.startSolo({ preserveOutcomes: false });
      this.el.titleOverlay.classList.add("hidden");
      this._renderQuestion();
    });

    this.el.titleOverlay.querySelector("#btn-continue-solo")?.addEventListener("click", () => {
      this.audio.ensureBooted();
      this.panorama.open(this.state);
    });

    this.el.titleOverlay.querySelector("#tab-mp-hotseat")?.addEventListener("click", () => {
      this.mpTab = "hotseat";
      this._renderTitleOverlay();
    });

    this.el.titleOverlay.querySelector("#tab-mp-online")?.addEventListener("click", () => {
      this.mpTab = "online";
      this._renderTitleOverlay();
    });

    if (this.mpTab === "hotseat") {
      this._renderHotseatPanel();
    } else {
      this._renderOnlineLobbyPanel();
    }
  }

  _renderHotseatPanel() {
    const panel = this.el.titleOverlay.querySelector("#mp-setup-panel");
    if (!panel) return;
    const countBtns = [2, 3, 4, 5, 6].map((n) => `
      <button type="button" class="hud-btn ${this.hotseatCount === n ? "active" : ""}" data-hs-count="${n}">${n}P</button>
    `).join("");

    const inputsHtml = Array.from({ length: this.hotseatCount }, (_, i) => {
      const defName = i === 0 ? this.hub.playerName : `Curator ${i + 1}`;
      return `<input type="text" class="px-input hs-name-input" data-idx="${i}" value="${defName.replace(/"/g, "")}" maxlength="14" placeholder="Player ${i + 1}" />`;
    }).join("");

    panel.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
        <span class="socket-label">PLAYERS: ${countBtns}</span>
        <span class="socket-label">DECK:
          <button type="button" class="hud-btn ${this.mpLengthMode === "quick" ? "active" : ""}" data-len="quick">12Q</button>
          <button type="button" class="hud-btn ${this.mpLengthMode === "full" ? "active" : ""}" data-len="full">25Q</button>
        </span>
      </div>
      <div class="lobby-roster" style="margin-bottom:10px;">${inputsHtml}</div>
      <button type="button" id="btn-launch-hotseat" class="px-btn px-btn-emerald" style="width:100%;">
        LAUNCH ${this.hotseatCount}-PLAYER SHOWCASE
      </button>
    `;

    panel.querySelectorAll("[data-hs-count]").forEach((b) => {
      b.addEventListener("click", () => {
        this.hotseatCount = Number(b.dataset.hsCount);
        this._renderHotseatPanel();
      });
    });

    panel.querySelectorAll("[data-len]").forEach((b) => {
      b.addEventListener("click", () => {
        this.mpLengthMode = b.dataset.len;
        this._renderHotseatPanel();
      });
    });

    panel.querySelector("#btn-launch-hotseat")?.addEventListener("click", () => {
      this.audio.ensureBooted();
      this.audio.slabSelect();
      const players = Array.from(panel.querySelectorAll(".hs-name-input")).map((inp, idx) => ({
        name: inp.value.trim() || `Curator ${idx + 1}`,
        avatarId: CURATOR_AVATARS[(idx + (idx === 0 ? CURATOR_AVATARS.findIndex((a) => a.id === this.state.avatarId) : 0)) % CURATOR_AVATARS.length].id
      }));
      this.mpMissCounts = {};
      this.mp.startHotseat(players, this.mpLengthMode);
      this.state.startMultiplayerDeck({ lengthMode: this.mpLengthMode });
      this.el.titleOverlay.classList.add("hidden");
      this._renderQuestion();
    });
  }

  _renderOnlineLobbyPanel() {
    const panel = this.el.titleOverlay.querySelector("#mp-setup-panel");
    if (!panel) return;

    if (this.mp.mode === "online" && this.mp.roomState) {
      const r = this.mp.roomState;
      const roster = (r.players || []).map((p) => `
        <div class="lobby-slot">
          <span>${p.name.slice(0, 12)}</span>
          ${p.id === r.hostId ? '<span style="color:#ffd257">[HOST]</span>' : ""}
        </div>
      `).join("");

      panel.innerHTML = `
        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:8px;">
          <span class="wing-tag-pill">ROOM CODE: ${r.roomCode} (${r.players.length}/6)</span>
          <button type="button" id="btn-leave-room" class="hud-btn">LEAVE</button>
        </div>
        <div class="lobby-roster" style="margin-bottom:10px;">${roster}</div>
        ${this.mp.isHost
          ? `<button type="button" id="btn-start-online" class="px-btn px-btn-emerald" style="width:100%;">START SHOWCASE (${r.players.length}/6)</button>`
          : `<div class="socket-label" style="text-align:center;">Waiting for host to launch showcase...</div>`
        }
      `;

      panel.querySelector("#btn-leave-room")?.addEventListener("click", () => {
        this.mp.leaveRoom();
        this._renderOnlineLobbyPanel();
      });

      panel.querySelector("#btn-start-online")?.addEventListener("click", async () => {
        this.audio.ensureBooted();
        await this.mp.startOnlineMatch();
      });
      return;
    }

    panel.innerHTML = `
      <div style="display:flex; align-items:center; gap:6px; margin-bottom:8px; flex-wrap:wrap;">
        <span class="socket-label">DECK:
          <button type="button" class="hud-btn ${this.mpLengthMode === "quick" ? "active" : ""}" data-len="quick">12Q</button>
          <button type="button" class="hud-btn ${this.mpLengthMode === "full" ? "active" : ""}" data-len="full">25Q</button>
        </span>
        <button type="button" id="btn-host-room" class="px-btn px-btn-emerald" style="flex:1;">HOST ROOM</button>
      </div>
      <div style="display:flex; gap:6px;">
        <input type="text" id="input-room-code" class="px-input" maxlength="4" placeholder="CODE" style="width:92px; text-transform:uppercase;" />
        <button type="button" id="btn-join-room" class="px-btn px-btn-brass" style="flex:1;">JOIN ROOM</button>
      </div>
      <div id="mp-lobby-error" style="color:#ff94a8; font-size:11px; margin-top:6px;"></div>
    `;

    panel.querySelectorAll("[data-len]").forEach((b) => {
      b.addEventListener("click", () => {
        this.mpLengthMode = b.dataset.len;
        this._renderOnlineLobbyPanel();
      });
    });

    panel.querySelector("#btn-host-room")?.addEventListener("click", async () => {
      this.audio.ensureBooted();
      try {
        await this.mp.createRoom(this.state.avatarId, this.mpLengthMode);
        this._renderOnlineLobbyPanel();
      } catch (err) {
        panel.querySelector("#mp-lobby-error").textContent = err.message || "Unable to host room.";
      }
    });

    panel.querySelector("#btn-join-room")?.addEventListener("click", async () => {
      this.audio.ensureBooted();
      const code = panel.querySelector("#input-room-code")?.value || "";
      try {
        await this.mp.joinRoom(code, this.state.avatarId);
        this._renderOnlineLobbyPanel();
      } catch (err) {
        panel.querySelector("#mp-lobby-error").textContent = err.message || "Unable to join room.";
      }
    });
  }

  _syncFeverHud() {
    const active = this.state.isFeverActive;
    document.body.classList.toggle("fever-active", active);
    this.audio.setFeverMode(active);
    if (this.el.hudFever) {
      this.el.hudFever.textContent = active
        ? `FEVER 2X (${this.state.feverTurnsLeft})`
        : `FEVER ${this.state.feverCharge}%`;
    }
  }

  _startSpeedBar() {
    this._stopSpeedBar();
    this.questionStartMs = performance.now();
    const update = () => {
      if (this.state.phase !== "PLAYING") {
        this._stopSpeedBar();
        return;
      }
      const elapsedSec = (performance.now() - this.questionStartMs) / 1000;
      const pct = Math.max(0, Math.min(100, (1 - elapsedSec / SPEED_WINDOW_SEC) * 100));
      const sp = computeSpeedBonus(elapsedSec);
      if (this.el.speedBarFill) {
        this.el.speedBarFill.style.width = `${pct.toFixed(1)}%`;
        this.el.speedBarFill.className = `tier-${sp.tier}`;
      }
      if (this.el.speedBarLabel) {
        this.el.speedBarLabel.textContent = sp.bonusPoints > 0
          ? `${sp.label} +${sp.bonusPoints}`
          : "NO RUSH -- TAKE YOUR TIME";
      }
    };
    update();
    this.speedTimerId = setInterval(update, 120);
  }

  _stopSpeedBar() {
    if (this.speedTimerId) {
      clearInterval(this.speedTimerId);
      this.speedTimerId = null;
    }
  }

  // --- QUESTION & WORKBENCH RENDERING ---
  _renderQuestion() {
    const q = this.state.currentQuestion;
    const wing = this.state.currentWing;
    const activeEvent = this.state.currentFieldEvent;

    this.loupe.clear();
    this.el.hudProgress.textContent = `EXHIBIT ${this.state.deckPos + 1} / ${this.state.totalQuestions}`;
    this.el.hudStreak.textContent = `STREAK ${this.state.streak}x`;
    this.el.hudScore.textContent = `${this.state.score} PTS`;
    this._syncFeverHud();

    // Update surprise field event pill & alert
    if (this.el.stageEventPill) {
      if (activeEvent) {
        this.el.stageEventPill.textContent = activeEvent.shortTag;
        this.el.stageEventPill.className = `event-tag-pill event-${activeEvent.id}`;
        const alertKey = `${this.state.mode}-${this.state.deckPos}-${q.id}`;
        if (this.lastEventAlertedKey !== alertKey && this.el.titleOverlay.classList.contains("hidden")) {
          this.lastEventAlertedKey = alertKey;
          this.audio.eventAlert(activeEvent.id);
        }
      } else {
        this.el.stageEventPill.className = "event-tag-pill hidden";
      }
    }

    if (this.state.mode === "multiplayer") {
      const activeP = this.mp.mode === "hotseat" ? this.mp.getActiveHotseatPlayer() : null;
      this.el.stageWingPill.textContent =
        this.mp.mode === "online"
          ? `SHOWCASE ROOM: ${this.mp.roomCode} -- ${wing.title.toUpperCase()}`
          : `COMPETITIVE SHOWCASE -- ${wing.title.toUpperCase()}`;
      if (activeP) {
        this.el.stageTurnPill.textContent = `CURATOR TURN: ${activeP.name.toUpperCase()}`;
        this.el.stageTurnPill.classList.remove("hidden");
      } else {
        this.el.stageTurnPill.textContent = `LIVE ROOM: ${(this.mp.roomState?.players || []).length} CURATORS`;
        this.el.stageTurnPill.classList.remove("hidden");
      }
      this.el.hudWingSub.textContent = `Competitive Curator's Showcase -- Question ${q.id}`;
      this.el.btnGalleryMap.classList.add("hidden");
    } else {
      this.el.stageWingPill.textContent = `WING ${wing.wingNumber}: ${wing.title.toUpperCase()}`;
      this.el.stageTurnPill.classList.add("hidden");
      this.el.hudWingSub.textContent = `${wing.title} -- ${wing.exhibitName}`;
      this.el.btnGalleryMap.classList.remove("hidden");
    }

    this.el.scrollFossilLabel.textContent = `SPECIMEN #${q.id} -- ${q.fossilName.toUpperCase()}`;
    this.el.scrollModeLabel.textContent = activeEvent
      ? activeEvent.bannerPrompt.toUpperCase()
      : "SELECT A CARVED STONE SLAB TO ACTIVATE X-RAY LOUPE";

    // Render sentence tokens
    this.el.sentenceTokens.innerHTML = q.tokens
      .map((tok) => {
        if (typeof tok.blankIndex === "number") {
          return `<span class="blank-socket" data-token-id="${tok.id}" data-blank-idx="${tok.blankIndex}">______</span>`;
        }
        return `<span class="gram-token" data-token-id="${tok.id}">${this._escapeHtml(tok.text)}</span>`;
      })
      .join(" ");

    // Render 4 carved stone fossil fragments
    const isSentenceProof = Boolean(q.optionDiagnostics);
    this.el.slabsGrid.classList.toggle("single-col", isSentenceProof);
    this.el.slabsGrid.innerHTML = q.options
      .map((opt, idx) => `
        <button type="button" class="stone-slab" data-opt-idx="${idx}">
          <span class="slab-key">${LETTERS[idx]}</span>
          <div class="slab-body">
            <div class="slab-text">${this._escapeHtml(opt)}</div>
          </div>
        </button>
      `)
      .join("");

    this.el.slabsGrid.querySelectorAll(".stone-slab").forEach((btn) => {
      btn.addEventListener("mouseenter", () => {
        if (this.state.phase === "PLAYING") this.audio.slabHover();
      });
      btn.addEventListener("click", () => {
        this._handleSelectSlab(Number(btn.dataset.optIdx));
      });
    });

    this.el.workbenchSocketChip.textContent = "EMPTY -- PICK SLAB [A-D]";
    this._renderIdlePlacard(q);
    if (this.state.phase === "PLAYING" && this.el.titleOverlay.classList.contains("hidden")) {
      this._startSpeedBar();
    } else {
      this._stopSpeedBar();
    }
  }

  _renderIdlePlacard(q) {
    this.el.museumPlacard.className = "placard-idle";
    this.el.museumPlacard.innerHTML = `
      <div id="placard-idle-icon"></div>
      <div class="placard-idle-title">WORKBENCH READY FOR EXCAVATION</div>
      <p class="placard-idle-sub">
        Pick a carved stone slab (${LETTERS.join("/")}) to scan grammar runes with the X-Ray Curator's Loupe before mounting <strong>${this._escapeHtml(q.fossilName)}</strong>.
      </p>
    `;
    this.atlas.mountIcon(document.getElementById("placard-idle-icon"), "loupe", 30);
  }

  // --- OPTION SELECTION -> X-RAY LOUPE & PLACARD REVEAL ---
  _handleSelectSlab(optIdx) {
    if (this.state.phase !== "PLAYING") return;
    this._stopSpeedBar();
    const elapsedSec = this.questionStartMs > 0 ? (performance.now() - this.questionStartMs) / 1000 : 99;
    this.audio.ensureBooted();
    this.audio.slabSelect();

    const activeHotseat = this.mp.mode === "hotseat" ? this.mp.getActiveHotseatPlayer() : null;
    const missKey = activeHotseat ? activeHotseat.id : this.mp.myId;
    const prevMissCount = this.mpMissCounts[missKey] || 0;

    // In hotseat, compute streak from that player's own streak
    if (activeHotseat) {
      this.state.streak = activeHotseat.streak || 0;
    }

    const result = this.state.evaluateSelection(optIdx, prevMissCount, missKey.length, { elapsedSec });
    if (!result.isCorrect) {
      this.mpMissCounts[missKey] = prevMissCount + 1;
    }

    this.hub.reportAnswer(result.isCorrect);
    this.el.hudStreak.textContent = `STREAK ${this.state.streak}x`;
    this.el.hudScore.textContent = `${this.state.score} PTS`;
    this._syncFeverHud();
    if (result.feverActivated) {
      this.audio.feverStart();
    }

    const q = result.question;
    const chosenText = q.options[optIdx];
    this.el.workbenchSocketChip.textContent = `[${LETTERS[optIdx]}] ${chosenText.slice(0, 24)}`;

    // Fill blank sockets in Study Scroll
    const parts = chosenText.split(" / ");
    this.el.sentenceTokens.querySelectorAll(".blank-socket").forEach((sock) => {
      const bIdx = Number(sock.dataset.blankIdx);
      sock.textContent = parts[bIdx] !== undefined ? parts[bIdx] : chosenText;
      sock.classList.add(result.isCorrect ? "filled-correct" : "filled-wrong");
    });

    // Highlight clue tokens referenced by runeLinks
    const clueIds = new Set();
    (q.runeLinks || []).forEach((lnk) => {
      clueIds.add(lnk.fromId);
      clueIds.add(lnk.toId);
    });
    this.el.sentenceTokens.querySelectorAll(".gram-token").forEach((tokEl) => {
      if (clueIds.has(tokEl.dataset.tokenId)) {
        tokEl.classList.add("clue-lit");
      }
    });

    // Style carved stone slabs + attach Q23-Q25 X-Ray diagnostics
    this.el.slabsGrid.querySelectorAll(".stone-slab").forEach((btn, idx) => {
      btn.disabled = true;
      if (idx === q.answerIndex) {
        btn.classList.add("slab-correct");
      } else if (idx === optIdx) {
        btn.classList.add("slab-wrong", "anim-slab-selected");
      } else {
        btn.classList.add("slab-dim");
      }
      if (q.optionDiagnostics && q.optionDiagnostics[idx]) {
        const diag = document.createElement("div");
        diag.className = `slab-diag ${idx === q.answerIndex ? "ok" : "bad"}`;
        diag.textContent = q.optionDiagnostics[idx];
        btn.querySelector(".slab-body").appendChild(diag);
      }
    });

    // Activate X-Ray Curator's Loupe & Structural Runes
    this.el.scrollModeLabel.textContent = "X-RAY LOUPE ACTIVE -- STRUCTURAL RUNES LINKED";
    this.loupe.activate(q.runeLinks || [], result.isCorrect);
    this.audio.loupeSweep();
    (q.runeLinks || []).forEach((_, i) => this.audio.runePing(i));

    this._renderRevealPlacard(result);
  }

  _renderRevealPlacard(result) {
    const q = result.question;
    let verdictText = result.isCorrect
      ? `AUTHENTIC FOSSIL MATCH! (+${result.pointsEarned} PTS)`
      : "FRACTURED SPECIMEN -- PLASTER PATCH";
    if (!result.isCorrect && result.goofyPart) {
      verdictText = `MISSED! GLUED: ${result.goofyPart.name.toUpperCase()}`;
    }

    const bonusChips = [];
    if (result.isCorrect && result.speedBonus > 0) {
      bonusChips.push(`<span class="bonus-chip speed">${result.speedLabel} +${result.speedBonus}</span>`);
    }
    if (result.isCorrect && result.feverMultiplier > 1) {
      bonusChips.push(`<span class="bonus-chip fever">${result.feverActivated ? "GOLDEN FEVER IGNITED! 2X" : "GOLDEN FEVER 2X!"}</span>`);
    }
    if (result.event) {
      const evTxt = result.isCorrect ? result.event.winText : result.event.failText;
      bonusChips.push(`<span class="bonus-chip event">${this._escapeHtml(evTxt)}</span>`);
    }
    const bonusStrip = bonusChips.length > 0 ? `<div class="placard-bonus-strip">${bonusChips.join("")}</div>` : "";

    const goofyBanner = !result.isCorrect && result.goofyPart
      ? `
        <div class="placard-gag">
          <span id="placard-goofy-icon" class="hud-icon-slot"></span>
          <div><strong>${result.goofyPart.name}:</strong> ${result.goofyPart.gag}</div>
        </div>
      `
      : "";

    const vipBanner = result.donor
      ? `
        <div class="placard-vip">
          <span id="placard-vip-icon" class="hud-icon-slot"></span>
          <div><strong>VIP DONOR: ${result.donor.name}</strong> (+${result.donor.bonusPoints} PTS) -- "${result.donor.quip}"</div>
        </div>
      `
      : "";

    this.el.museumPlacard.className = "anim-placard";
    this.el.museumPlacard.innerHTML = `
      <div class="placard-top">
        <span class="placard-verdict ${result.isCorrect ? "ok" : "bad"}">${verdictText}</span>
        <span class="placard-rule-pill">${q.ruleTag}</span>
      </div>
      ${bonusStrip}
      <div class="placard-body">
        <strong>Answer: ${LETTERS[q.answerIndex]}. ${this._escapeHtml(q.options[q.answerIndex])}</strong><br/>
        ${this._escapeHtml(q.explanation)}
      </div>
      ${goofyBanner}
      ${vipBanner}
      <button type="button" id="btn-mount-exhibit" class="px-btn ${result.isCorrect ? "px-btn-brass" : "px-btn-crimson"} anim-mount-cta">
        ${result.isCorrect ? "MOUNT EXHIBIT [ENTER]" : (result.goofyPart ? "GLUE GOOFY PART [ENTER]" : "APPLY PLASTER PATCH [ENTER]")}
      </button>
    `;

    if (goofyBanner && result.goofyPart) {
      const slot = document.getElementById("placard-goofy-icon");
      const spr = this.atlas.getGoofyPart(result.goofyPart.id);
      const c = document.createElement("canvas");
      c.width = 28;
      c.height = 24;
      c.style.imageRendering = "pixelated";
      c.getContext("2d").drawImage(spr, 0, 0, 28, 24);
      slot.appendChild(c);
    }

    if (vipBanner && result.donor) {
      const slot = document.getElementById("placard-vip-icon");
      const spr = this.atlas.getDonor(result.donor.id);
      const c = document.createElement("canvas");
      c.width = 28;
      c.height = 28;
      c.style.imageRendering = "pixelated";
      c.getContext("2d").drawImage(spr, 0, 0, 28, 28);
      slot.appendChild(c);
    }

    document.getElementById("btn-mount-exhibit")?.addEventListener("click", () => {
      this._handleMountExhibit(result);
    });
  }

  // --- MOUNT EXHIBIT PARABOLIC FLIGHT & PROGRESSION ---
  _handleMountExhibit(result) {
    if (this.state.phase !== "REVEAL_LOUPE") return;
    this.state.phase = "MOUNTING";
    const btn = document.getElementById("btn-mount-exhibit");
    if (btn) btn.disabled = true;

    const isMp = this.state.mode === "multiplayer";
    const activeHotseat = this.mp.mode === "hotseat" ? this.mp.getActiveHotseatPlayer() : null;
    const targetPlayerId = isMp ? (activeHotseat ? activeHotseat.id : this.mp.myId) : "solo";

    const bannerText = result.isCorrect
      ? (result.feverMultiplier > 1
          ? "GOLDEN FEVER 2X!"
          : result.donor
            ? "VIP STREAK MOUNT!"
            : "FOSSIL RESTORED!")
      : (result.goofyPart ? `${result.goofyPart.name.toUpperCase()}!` : "PLASTER PATCHED");

    this.stage.triggerMountFlight(
      {
        correct: result.isCorrect,
        isMultiplayer: isMp,
        targetPlayerId,
        layerIndex: result.question.layerIndex,
        goofyPartId: result.goofyPart?.id || null,
        bannerText
      },
      async () => {
        if (result.isCorrect) {
          this.audio.mountGolden();
          this.stage.setCuratorMood("cheer", 1.5);
          if (result.event?.id === "fossil_bandit") {
            this.audio.banditFoiled();
            this.stage.triggerBanditFoiled();
            this.stage.triggerVisitorReaction("bandit_win", true);
          } else if (result.event?.id === "amber_surge") {
            this.stage.triggerAmberShower();
            this.stage.triggerVisitorReaction("fever", true);
          } else if (result.event?.id === "critic_visit") {
            this.stage.triggerVisitorReaction("critic_win", true);
          } else {
            this.stage.triggerVisitorReaction(result.feverMultiplier > 1 ? "fever" : "gold", true);
          }
          this.audio.cameraShutter();
          if (result.donor) {
            this.audio.vipFanfare();
            this.stage.triggerVipArrival(targetPlayerId, result.donor);
          }
        } else if (result.goofyPart) {
          this.audio.goofySplat(result.goofyPart.sfx);
          this.stage.setCuratorMood("panic", 1.7);
          const vKind = result.event?.id === "fossil_bandit"
            ? "bandit_fail"
            : result.event?.id === "critic_visit"
              ? "critic_fail"
              : "goofy";
          this.stage.triggerVisitorReaction(vKind, true);
          this.audio.cameraShutter();
        } else {
          this.audio.mountPlaster();
          this.stage.setCuratorMood("panic", 1.2);
        }

        if (this.mp.mode === "hotseat") {
          this.mp.recordHotseatResult({
            scoreDelta: result.pointsEarned,
            streak: result.isCorrect ? (activeHotseat.streak || 0) + 1 : 0,
            isCorrect: result.isCorrect,
            goofyPartId: result.goofyPart?.id || null,
            donor: result.donor
          });
          const nextIdx = this.state.deckPos + 1;
          if (nextIdx >= this.state.totalQuestions) {
            this.mp.advanceHotseatTurn(nextIdx, this.state.totalQuestions);
            this.state.phase = "FINISHED";
            this._showMultiplayerPodium(this.mp.roomState);
          } else {
            this.mp.advanceHotseatTurn(nextIdx, this.state.totalQuestions);
            this.state.advanceDeck();
            this._renderQuestion();
          }
          return;
        }

        if (this.mp.mode === "online") {
          this.onlineMountLocked = true;
          const me = (this.mp.roomState?.players || []).find((p) => p.id === this.mp.myId);
          const prevMeta = me?.meta || {};
          const prevGoofy = Array.isArray(prevMeta.goofyParts) ? prevMeta.goofyParts.slice() : [];
          if (!result.isCorrect && result.goofyPart) prevGoofy.push(result.goofyPart.id);
          await this.mp.submitOnlineResult({
            scoreDelta: result.pointsEarned,
            streak: this.state.streak,
            isCorrect: result.isCorrect,
            goofyParts: prevGoofy,
            mountedCount: (Number(prevMeta.mountedCount) || 0) + (result.isCorrect ? 1 : 0),
            vipDonors: (Number(prevMeta.vipDonors) || 0) + (result.donor ? 1 : 0),
            lastGoofyPart: result.goofyPart?.id || null,
            avatarId: this.state.avatarId,
            exhibitId: prevMeta.exhibitId || WINGS[0].exhibitId
          });
          this._refreshOnlineWaitingFooter(this.mp.roomState);
          return;
        }

        // Single Player progression
        const { finished, wingCompleted } = this.state.advanceDeck();
        if (finished) {
          this.audio.wingComplete();
          this._showSoloFinale();
        } else if (wingCompleted) {
          this.audio.wingComplete();
          this._showWingCelebration(wingCompleted);
        } else {
          this._renderQuestion();
        }
      }
    );
  }

  _refreshOnlineWaitingFooter(room) {
    if (!room) return;
    const players = room.players || [];
    const doneCount = players.filter((p) => p.roundStatus === "mounted" || p.roundStatus === "missed").length;
    const btn = document.getElementById("btn-mount-exhibit");
    if (btn) {
      btn.textContent = `SYNCED (${doneCount}/${players.length} CURATORS)`;
      btn.disabled = true;
    }

    if (this.mp.isHost) {
      let hostBtn = document.getElementById("btn-host-advance");
      if (!hostBtn) {
        hostBtn = document.createElement("button");
        hostBtn.id = "btn-host-advance";
        hostBtn.type = "button";
        hostBtn.className = "px-btn px-btn-emerald";
        this.el.museumPlacard.appendChild(hostBtn);
        hostBtn.addEventListener("click", () => {
          hostBtn.disabled = true;
          this.mp.advanceOnlineQuestion(this.state.totalQuestions);
        });
      }
      hostBtn.textContent = doneCount >= players.length
        ? "NEXT EXHIBIT >>"
        : `ADVANCE ROOM (${doneCount}/${players.length} READY) >>`;
    }
  }

  _showWingCelebration(wing) {
    this._stopSpeedBar();
    if (this.wingCelebRafId) {
      cancelAnimationFrame(this.wingCelebRafId);
      this.wingCelebRafId = null;
    }
    const states = this.state.getWingLayerStates(wing);
    const goofyParts = this.state.getWingGoofyParts(wing);
    const goldCount = states.filter((s) => s === "gold").length;
    this.el.finaleOverlay.classList.remove("hidden");
    this.el.finaleOverlay.innerHTML = `
      <div class="modal-panel" style="max-width:560px; text-align:center;">
        <div class="modal-kicker">WING ${wing.wingNumber} RESTORATION COMPLETE</div>
        <h2 class="modal-title">${wing.exhibitName.toUpperCase()} AWAKENED!</h2>
        <canvas id="wing-celeb-canvas" width="260" height="150" style="margin:12px auto; border:3px solid #d4a24c; image-rendering:pixelated;"></canvas>
        <p style="font-size:14px; color:#f2e4c7; margin-bottom:14px;">
          ${goldCount} / ${wing.questionIds.length} pristine golden fossils restored in <strong>${wing.title}</strong>!${goofyParts.length > 0 ? ` (${goofyParts.length} goofy part${goofyParts.length > 1 ? "s" : ""} attached!)` : ""}
        </p>
        <button type="button" id="btn-enter-next-wing" class="px-btn px-btn-brass" style="width:100%;">
          ENTER NEXT MUSEUM WING >>
        </button>
      </div>
    `;
    const c = document.getElementById("wing-celeb-canvas");
    const ctx = c.getContext("2d");
    const renderFrame = (now) => {
      if (this.el.finaleOverlay.classList.contains("hidden")) {
        this.wingCelebRafId = null;
        return;
      }
      const t = this.reducedMotion ? 0.4 : now / 1000;
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = wing.palette.wallMid;
      ctx.fillRect(0, 0, 260, 150);
      ctx.fillStyle = wing.palette.velvet;
      ctx.fillRect(0, 114, 260, 36);
      ctx.fillStyle = wing.palette.trim;
      ctx.fillRect(0, 112, 260, 3);
      this.atlas.drawExhibit(ctx, wing.exhibitId, 130, 78, {
        scale: 2.3,
        layerStates: states,
        goofyParts,
        t,
        completed: true
      });
      if (!this.reducedMotion) {
        this.wingCelebRafId = requestAnimationFrame(renderFrame);
      }
    };
    this.wingCelebRafId = requestAnimationFrame(renderFrame);

    document.getElementById("btn-enter-next-wing")?.addEventListener("click", () => {
      if (this.wingCelebRafId) {
        cancelAnimationFrame(this.wingCelebRafId);
        this.wingCelebRafId = null;
      }
      this.el.finaleOverlay.classList.add("hidden");
      this._renderQuestion();
    });
  }

  async _showSoloFinale() {
    this._stopSpeedBar();
    this.audio.setFeverMode(false);
    document.body.classList.remove("fever-active");
    const rewards = computeSoloRewards({
      correctCount: this.state.correctCount,
      totalCount: this.state.totalQuestions,
      isReexcavation: this.state.isReexcavation
    });

    const patchedIds = Object.entries(this.state.questionOutcomes)
      .filter(([, v]) => v === "missed")
      .map(([k]) => Number(k));

    this.el.finaleOverlay.classList.remove("hidden");
    this.el.finaleOverlay.innerHTML = `
      <div class="modal-panel" style="max-width:680px; text-align:center;">
        <div class="modal-kicker">GRAND MUSEUM EXHIBITION FINALE</div>
        <h2 class="modal-title">${rewards.rankTitle.toUpperCase()}</h2>
        <div style="display:flex; justify-content:center; gap:12px; flex-wrap:wrap; margin-top:10px;">
          <span class="hud-pill gold">ACCURACY: ${rewards.accuracy}% (${this.state.correctCount}/${this.state.totalQuestions})</span>
          <span class="hud-pill streak">BEST STREAK: ${this.state.bestStreak}x</span>
          <span class="hud-pill">VIP DONORS: ${this.state.vipDonorsCount}</span>
          <span class="hud-pill gold">SCORE: ${this.state.score} PTS</span>
        </div>

        <div class="reward-banner" id="solo-reward-banner">
          <span class="reward-chip"><span id="fin-coin-ic"></span> +${rewards.baseCoins} COINS</span>
          <span class="reward-chip"><span id="fin-bond-ic"></span> CREDITING CLASS BONDS...</span>
        </div>

        <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap; margin-top:14px;">
          <button type="button" id="btn-fin-gallery" class="px-btn px-btn-emerald">4-WING GALLERY PANORAMA</button>
          ${patchedIds.length > 0 ? `<button type="button" id="btn-fin-reexcavate" class="px-btn px-btn-brass">RE-EXCAVATE ${patchedIds.length} PATCHED</button>` : ""}
          <button type="button" id="btn-fin-replay" class="px-btn px-btn-slate">PLAY AGAIN</button>
        </div>
      </div>
    `;

    this.atlas.mountIcon(document.getElementById("fin-coin-ic"), "coin", 20);
    this.atlas.mountIcon(document.getElementById("fin-bond-ic"), "bond_shield", 20);

    document.getElementById("btn-fin-gallery")?.addEventListener("click", () => {
      this.el.finaleOverlay.classList.add("hidden");
      this.panorama.open(this.state);
    });
    document.getElementById("btn-fin-reexcavate")?.addEventListener("click", () => {
      this.el.finaleOverlay.classList.add("hidden");
      this.state.startSolo({ preserveOutcomes: true, questionIdFilter: patchedIds });
      this._renderQuestion();
    });
    document.getElementById("btn-fin-replay")?.addEventListener("click", () => {
      this.el.finaleOverlay.classList.add("hidden");
      this.state.startSolo({ preserveOutcomes: false });
      this._renderQuestion();
    });

    const awardRes = await this.hub.awardPerformance({
      baseCoins: rewards.baseCoins,
      normalizedScore: rewards.normalizedScore,
      kind: rewards.kind,
      reason: rewards.rankTitle
    });
    this._updateRewardBanner(document.getElementById("solo-reward-banner"), rewards.baseCoins, awardRes);
  }

  async _showMultiplayerPodium(room) {
    this._stopSpeedBar();
    this.audio.setFeverMode(false);
    document.body.classList.remove("fever-active");
    this.audio.wingComplete();
    const players = (room?.players || []).slice().sort((a, b) => (b.score || 0) - (a.score || 0));
    const myId = this.mp.mode === "online" ? this.mp.myId : players[0]?.id;
    const myRank = Math.max(1, players.findIndex((p) => p.id === myId) + 1);
    const myPlayer = players[myRank - 1] || players[0];

    const myAccuracy = this.mp.mode === "online"
      ? (this.state.answeredCount > 0 ? Math.round((this.state.correctCount / this.state.answeredCount) * 100) : 80)
      : (myPlayer?.meta?.answeredCount > 0
          ? Math.round(((myPlayer.meta.correctCount || 0) / myPlayer.meta.answeredCount) * 100)
          : 80);

    const rewards = computeMultiplayerRewards({ accuracy: myAccuracy, rank: myRank });

    // Superlative awards
    const mostGoofy = players.slice().sort((a, b) => (b.meta?.goofyParts?.length || 0) - (a.meta?.goofyParts?.length || 0))[0];
    const mostDonors = players.slice().sort((a, b) => (b.meta?.vipDonors || 0) - (a.meta?.vipDonors || 0))[0];

    const podiumRows = players.map((p, i) => {
      const goofyNames = (p.meta?.goofyParts || []).map((id) => GOOFY_PARTS_BY_ID[id]?.name || id).slice(0, 3);
      return `
        <div class="podium-row ${i === 0 ? "rank-1" : ""}">
          <span>#${i + 1} ${this._escapeHtml(p.name)}</span>
          <span style="color:#a7f3d0;">${p.meta?.vipDonors || 0} VIP | ${goofyNames.length} GOOFY</span>
          <span style="color:#ffe38f;">${p.score || 0} PTS</span>
        </div>
      `;
    }).join("");

    this.el.finaleOverlay.classList.remove("hidden");
    this.el.finaleOverlay.innerHTML = `
      <div class="modal-panel" style="max-width:700px;">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">COMPETITIVE CURATOR'S SHOWCASE -- GALA PODIUM</div>
            <h2 class="modal-title">${players[0] ? `${this._escapeHtml(players[0].name.toUpperCase())} WINS THE SHOWCASE!` : "GALA FINALE"}</h2>
          </div>
          <span class="wing-tag-pill">${rewards.rankTitle.toUpperCase()}</span>
        </div>

        <div class="podium-list">${podiumRows}</div>

        <div class="superlative-strip">
          <span class="superlative-pill">GOLDEN TROWEL: ${this._escapeHtml(players[0]?.name || "-")}</span>
          <span class="superlative-pill">VIP PATRON MAGNET: ${this._escapeHtml(mostDonors?.name || "-")}</span>
          <span class="superlative-pill">AVANT-GARDE SKELETON: ${this._escapeHtml(mostGoofy?.name || "-")}</span>
        </div>

        <div class="reward-banner" id="mp-reward-banner">
          <span class="reward-chip"><span id="mp-coin-ic"></span> +${rewards.baseCoins} COINS</span>
          <span class="reward-chip"><span id="mp-bond-ic"></span> CREDITING CLASS BONDS...</span>
        </div>

        <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap; margin-top:12px;">
          <button type="button" id="btn-mp-lobby" class="px-btn px-btn-brass">BACK TO MUSEUM LOBBY</button>
        </div>
      </div>
    `;

    this.atlas.mountIcon(document.getElementById("mp-coin-ic"), "coin", 20);
    this.atlas.mountIcon(document.getElementById("mp-bond-ic"), "bond_shield", 20);

    document.getElementById("btn-mp-lobby")?.addEventListener("click", () => {
      this.el.finaleOverlay.classList.add("hidden");
      this.mp.leaveRoom();
      this.state.mode = "solo";
      this._renderTitleOverlay();
    });

    const awardRes = await this.hub.awardPerformance({
      baseCoins: rewards.baseCoins,
      normalizedScore: rewards.normalizedScore,
      kind: rewards.kind,
      reason: rewards.rankTitle
    });
    this._updateRewardBanner(document.getElementById("mp-reward-banner"), rewards.baseCoins, awardRes);
  }

  _updateRewardBanner(bannerEl, fallbackCoins, awardRes) {
    if (!bannerEl) return;
    const coins = awardRes?.pointsAwarded !== undefined ? awardRes.pointsAwarded : fallbackCoins;
    const bonds = awardRes?.bondsAwarded;
    const dq = awardRes?.dailyQuestBonus ? " (2X DAILY QUEST!)" : "";
    const bondTxt = typeof bonds === "number"
      ? `+${bonds} ${awardRes.bondClass || ""} CLASS BONDS`
      : "+10-25 CLASS BONDS (HUB)";

    bannerEl.innerHTML = `
      <span class="reward-chip"><span id="upd-coin-ic"></span> +${coins} COINS${dq}</span>
      <span class="reward-chip"><span id="upd-bond-ic"></span> ${bondTxt}</span>
    `;
    this.atlas.mountIcon(bannerEl.querySelector("#upd-coin-ic"), "coin", 20);
    this.atlas.mountIcon(bannerEl.querySelector("#upd-bond-ic"), "bond_shield", 20);
  }

  _escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
}

window.addEventListener("DOMContentLoaded", () => {
  window.__monsterMuseumApp = new MonsterMuseumApp();
});
