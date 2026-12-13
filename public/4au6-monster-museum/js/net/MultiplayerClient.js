// Monster Museum: Fossil Restorers -- 2-6 Player Competitive Showcase Client
// Transports:
// 1. Live Cloudflare Worker + D1 (/api/mp/*) when hosted on funenggames-hub
// 2. BroadcastChannel ("monster_museum_mp_v1") for instant multi-tab local testing
// 3. Local Hotseat (2-6 players on one shared classroom screen)
// Strictly printable ASCII.

import { WINGS } from "../data/questions.js";

const CHANNEL_NAME = "monster_museum_mp_v1";

function generateRoomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 4; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

export class MultiplayerClient {
  constructor(hubAdapter) {
    this.hub = hubAdapter;
    this.mode = "solo"; // solo | hotseat | online
    this.transport = "none"; // api | broadcast | local
    this.roomCode = null;
    this.isHost = false;
    this.roomState = null;
    this.channel = null;
    this.pollTimer = null;
    this.listeners = new Map();

    // Hotseat state (2-6 players)
    this.hotseatPlayers = [];
    this.hotseatTurnIndex = 0;
    this.lengthMode = "quick";
  }

  on(event, fn) {
    if (!this.listeners.has(event)) this.listeners.set(event, []);
    this.listeners.get(event).push(fn);
  }

  emit(event, payload) {
    const fns = this.listeners.get(event) || [];
    for (const fn of fns) fn(payload);
  }

  get myId() {
    return this.hub.playerId;
  }

  get myName() {
    return this.hub.playerName;
  }

  async detectApiSupport() {
    try {
      const res = await fetch("/api/mp/ping", { credentials: "same-origin", cache: "no-store" });
      if (res.ok) {
        const data = await res.json().catch(() => null);
        if (data?.ok) return true;
      }
    } catch {
      // fallback to BroadcastChannel
    }
    return false;
  }

  leaveRoom() {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    if (this.channel) {
      this.channel.close();
      this.channel = null;
    }
    this.mode = "solo";
    this.transport = "none";
    this.roomCode = null;
    this.isHost = false;
    this.roomState = null;
  }

  // --- LOCAL HOTSEAT (2-6 PLAYERS ON ONE SCREEN) ---
  startHotseat(playerConfigs, lengthMode = "quick") {
    this.leaveRoom();
    this.mode = "hotseat";
    this.transport = "local";
    this.lengthMode = lengthMode;
    this.hotseatPlayers = playerConfigs.slice(0, 6).map((p, idx) => ({
      id: `local_${idx + 1}`,
      name: (p.name || `Curator ${idx + 1}`).trim().slice(0, 14),
      score: 0,
      streak: 0,
      roundStatus: idx === 0 ? "hunting" : "ready",
      meta: {
        avatarId: p.avatarId || "diggs",
        exhibitId: WINGS[idx % WINGS.length].exhibitId,
        goofyParts: [],
        mountedCount: 0,
        vipDonors: 0,
        correctCount: 0,
        answeredCount: 0,
        lastOutcome: null,
        lastGoofyPart: null
      }
    }));
    this.hotseatTurnIndex = 0;
    this.roomState = {
      roomCode: "LOCAL",
      game: "4au6-monster-museum",
      status: "playing",
      questionIndex: 0,
      players: this.hotseatPlayers
    };
    this.emit("room_updated", this.roomState);
  }

  getActiveHotseatPlayer() {
    if (this.mode !== "hotseat") return null;
    return this.hotseatPlayers[this.hotseatTurnIndex] || null;
  }

  recordHotseatResult({ scoreDelta, streak, isCorrect, goofyPartId, donor }) {
    if (this.mode !== "hotseat") return;
    const p = this.getActiveHotseatPlayer();
    if (!p) return;
    p.score += Math.max(0, Number(scoreDelta) || 0);
    p.streak = streak;
    p.roundStatus = isCorrect ? "mounted" : "missed";
    p.meta.answeredCount = (p.meta.answeredCount || 0) + 1;
    if (isCorrect) {
      p.meta.correctCount = (p.meta.correctCount || 0) + 1;
      p.meta.mountedCount = (p.meta.mountedCount || 0) + 1;
      p.meta.lastOutcome = "mounted";
      p.meta.lastGoofyPart = null;
      if (donor) p.meta.vipDonors = (p.meta.vipDonors || 0) + 1;
    } else if (goofyPartId) {
      p.meta.goofyParts.push(goofyPartId);
      p.meta.lastOutcome = "missed";
      p.meta.lastGoofyPart = goofyPartId;
    }
    this.emit("room_updated", this.roomState);
  }

  advanceHotseatTurn(nextQuestionIndex, totalQuestions) {
    if (this.mode !== "hotseat") return;
    if (nextQuestionIndex >= totalQuestions) {
      this.roomState.status = "finished";
      this.emit("room_updated", this.roomState);
      return;
    }
    this.hotseatTurnIndex = (this.hotseatTurnIndex + 1) % this.hotseatPlayers.length;
    this.roomState.questionIndex = nextQuestionIndex;
    this.hotseatPlayers.forEach((p, idx) => {
      p.roundStatus = idx === this.hotseatTurnIndex ? "hunting" : "ready";
    });
    this.emit("room_updated", this.roomState);
  }

  // --- ONLINE / LAN ROOM (D1 API OR BROADCASTCHANNEL) ---
  async createRoom(avatarId, lengthMode = "quick") {
    this.leaveRoom();
    this.mode = "online";
    this.isHost = true;
    this.lengthMode = lengthMode;
    const initialMeta = {
      avatarId: avatarId || "diggs",
      exhibitId: WINGS[0].exhibitId,
      goofyParts: [],
      mountedCount: 0,
      vipDonors: 0,
      lengthMode
    };
    const hasApi = await this.detectApiSupport();

    if (hasApi) {
      this.transport = "api";
      const res = await fetch("/api/mp/create", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          game: "4au6-monster-museum",
          attorneyClass: lengthMode,
          meta: initialMeta
        })
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || "Failed to create room.");
      this.roomCode = data.room.roomCode;
      this.roomState = data.room;
      this._startApiPolling();
      this.emit("room_updated", this.roomState);
      return this.roomState;
    }

    this.transport = "broadcast";
    this.roomCode = generateRoomCode();
    this.roomState = {
      roomCode: this.roomCode,
      game: "4au6-monster-museum",
      hostId: this.myId,
      status: "lobby",
      questionIndex: 0,
      players: [
        {
          id: this.myId,
          name: this.myName,
          className: this.hub.playerClass,
          attorneyClass: lengthMode,
          score: 0,
          streak: 0,
          hp: 100,
          roundStatus: "ready",
          meta: initialMeta
        }
      ]
    };
    this._initBroadcastChannel();
    this.emit("room_updated", this.roomState);
    return this.roomState;
  }

  async joinRoom(code, avatarId) {
    const cleanCode = String(code || "").trim().toUpperCase();
    if (cleanCode.length !== 4) throw new Error("Room code must be 4 characters.");

    this.leaveRoom();
    this.mode = "online";
    this.isHost = false;
    this.roomCode = cleanCode;

    const initialMeta = {
      avatarId: avatarId || "amber",
      exhibitId: WINGS[1].exhibitId,
      goofyParts: [],
      mountedCount: 0,
      vipDonors: 0
    };
    const hasApi = await this.detectApiSupport();

    if (hasApi) {
      this.transport = "api";
      const res = await fetch("/api/mp/join", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomCode: cleanCode,
          attorneyClass: "quick",
          meta: initialMeta
        })
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || "Room not found.");
      this.roomState = data.room;
      this._startApiPolling();
      this.emit("room_updated", this.roomState);
      return this.roomState;
    }

    this.transport = "broadcast";
    this._initBroadcastChannel();
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error(`No active Showcase room "${cleanCode}" found in open tabs.`));
      }, 2200);
      this._pendingJoinResolve = (state) => {
        clearTimeout(timeout);
        resolve(state);
      };
      this.channel.postMessage({
        type: "join_req",
        roomCode: cleanCode,
        player: {
          id: this.myId,
          name: this.myName,
          className: this.hub.playerClass,
          score: 0,
          streak: 0,
          hp: 100,
          roundStatus: "ready",
          meta: initialMeta
        }
      });
    });
  }

  async startOnlineMatch() {
    if (this.mode !== "online" || !this.isHost) return;
    if (this.transport === "api") {
      const res = await fetch("/api/mp/start", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roomCode: this.roomCode })
      });
      const data = await res.json();
      if (data.ok) {
        this.roomState = data.room;
        this.emit("room_updated", this.roomState);
      }
      return;
    }

    if (this.transport === "broadcast" && this.roomState) {
      this.roomState.status = "playing";
      this.roomState.questionIndex = 0;
      this.roomState.players.forEach((p, idx) => {
        p.score = 0;
        p.streak = 0;
        p.roundStatus = "hunting";
        p.meta = {
          ...(p.meta || {}),
          exhibitId: WINGS[idx % WINGS.length].exhibitId,
          goofyParts: [],
          mountedCount: 0,
          vipDonors: 0
        };
      });
      this._broadcastState();
      this.emit("room_updated", this.roomState);
    }
  }

  async submitOnlineResult({ scoreDelta, streak, isCorrect, goofyParts, mountedCount, vipDonors, lastGoofyPart, avatarId, exhibitId }) {
    if (this.mode !== "online") return;
    const roundStatus = isCorrect ? "mounted" : "missed";
    const meta = {
      avatarId,
      exhibitId,
      goofyParts: goofyParts.slice(-8),
      mountedCount,
      vipDonors,
      lastOutcome: roundStatus,
      lastGoofyPart: lastGoofyPart || null
    };

    if (this.transport === "api") {
      const res = await fetch("/api/mp/action", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomCode: this.roomCode,
          scoreDelta,
          streak,
          hp: 100,
          roundStatus,
          meta
        })
      });
      const data = await res.json().catch(() => null);
      if (data?.ok) {
        this.roomState = data.room;
        this.emit("room_updated", this.roomState);
      }
      return;
    }

    if (this.transport === "broadcast") {
      this.channel.postMessage({
        type: "player_action",
        roomCode: this.roomCode,
        playerId: this.myId,
        scoreDelta,
        streak,
        roundStatus,
        meta
      });
      if (this.isHost) {
        this._applyLocalBcAction(this.myId, scoreDelta, streak, roundStatus, meta);
      }
    }
  }

  async advanceOnlineQuestion(totalQuestions) {
    if (this.mode !== "online" || !this.isHost) return;
    if (this.transport === "api") {
      const res = await fetch("/api/mp/action", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomCode: this.roomCode,
          advanceQuestion: true,
          totalQuestions
        })
      });
      const data = await res.json().catch(() => null);
      if (data?.ok) {
        this.roomState = data.room;
        this.emit("room_updated", this.roomState);
      }
      return;
    }

    if (this.transport === "broadcast" && this.roomState) {
      if (this.roomState.questionIndex + 1 >= totalQuestions) {
        this.roomState.status = "finished";
      } else {
        this.roomState.questionIndex += 1;
        this.roomState.players.forEach((p) => {
          p.roundStatus = "hunting";
        });
      }
      this._broadcastState();
      this.emit("room_updated", this.roomState);
    }
  }

  _startApiPolling() {
    if (this.pollTimer) clearInterval(this.pollTimer);
    this.pollTimer = setInterval(async () => {
      if (!this.roomCode || this.mode !== "online") return;
      try {
        const res = await fetch(`/api/mp/state?roomCode=${encodeURIComponent(this.roomCode)}`, {
          credentials: "same-origin",
          cache: "no-store"
        });
        const data = await res.json().catch(() => null);
        if (data?.ok && data.room) {
          this.roomState = data.room;
          this.emit("room_updated", this.roomState);
        }
      } catch {
        // ignore transient poll hiccup
      }
    }, 1400);
  }

  _initBroadcastChannel() {
    this.channel = new BroadcastChannel(CHANNEL_NAME);
    this.channel.onmessage = (ev) => {
      const msg = ev.data;
      if (!msg || msg.roomCode !== this.roomCode) return;

      if (msg.type === "join_req" && this.isHost && this.roomState) {
        if (this.roomState.players.length >= 6 && !this.roomState.players.some((p) => p.id === msg.player.id)) {
          return;
        }
        const idx = this.roomState.players.findIndex((p) => p.id === msg.player.id);
        if (idx >= 0) {
          this.roomState.players[idx] = { ...this.roomState.players[idx], ...msg.player };
        } else {
          const exIdx = this.roomState.players.length % WINGS.length;
          msg.player.meta = { ...(msg.player.meta || {}), exhibitId: WINGS[exIdx].exhibitId };
          this.roomState.players.push(msg.player);
        }
        this._broadcastState();
        this.emit("room_updated", this.roomState);
      } else if (msg.type === "state_sync" && !this.isHost) {
        this.roomState = msg.roomState;
        if (this._pendingJoinResolve) {
          this._pendingJoinResolve(this.roomState);
          this._pendingJoinResolve = null;
        }
        this.emit("room_updated", this.roomState);
      } else if (msg.type === "player_action" && this.isHost && this.roomState) {
        this._applyLocalBcAction(msg.playerId, msg.scoreDelta, msg.streak, msg.roundStatus, msg.meta);
      }
    };
  }

  _applyLocalBcAction(playerId, scoreDelta, streak, roundStatus, meta) {
    const p = this.roomState.players.find((x) => x.id === playerId);
    if (!p) return;
    p.score += Math.max(0, Number(scoreDelta) || 0);
    p.streak = streak;
    p.roundStatus = roundStatus;
    if (meta) p.meta = meta;
    this._broadcastState();
    this.emit("room_updated", this.roomState);
  }

  _broadcastState() {
    if (!this.channel || !this.roomState) return;
    this.channel.postMessage({
      type: "state_sync",
      roomCode: this.roomCode,
      roomState: this.roomState
    });
  }
}
