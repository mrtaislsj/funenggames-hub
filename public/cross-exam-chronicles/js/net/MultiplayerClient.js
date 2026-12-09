// Cross-Exam Chronicles — FunEngGames-Hub Multiplayer Client
// Transport Priority:
// 1. Live Cloudflare Worker + D1 API (/api/mp/*) when hosted on funenggames-hub
// 2. BroadcastChannel ("cross_exam_mp_v1") for instant multi-tab local testing / demos
// 3. Local Hotseat (2-4 players on one shared classroom screen)

const CHANNEL_NAME = "cross_exam_mp_v1";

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

    // Local hotseat roster
    this.hotseatPlayers = [];
    this.hotseatTurnIndex = 0;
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
      // No Worker MP endpoint on this host — will use BroadcastChannel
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

  // --- LOCAL HOTSEAT (2-4 PLAYERS ON ONE DEVICE) ---
  startHotseat(playerConfigs) {
    this.leaveRoom();
    this.mode = "hotseat";
    this.transport = "local";
    this.hotseatPlayers = playerConfigs.map((p, idx) => ({
      id: `local_${idx + 1}`,
      name: p.name || `Attorney ${idx + 1}`,
      attorneyClass: p.attorneyClass || "literalist",
      score: 0,
      streak: 0,
      hp: 100,
      roundStatus: idx === 0 ? "hunting" : "waiting"
    }));
    this.hotseatTurnIndex = 0;
    this.roomState = {
      roomCode: "LOCAL",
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

  recordHotseatResult({ scoreDelta, streak, hp }) {
    if (this.mode !== "hotseat") return;
    const p = this.getActiveHotseatPlayer();
    if (!p) return;
    p.score += scoreDelta;
    p.streak = streak;
    p.hp = hp;
    p.roundStatus = "solved";
    this.emit("room_updated", this.roomState);
  }

  advanceHotseatTurn(nextQuestionIndex) {
    if (this.mode !== "hotseat") return;
    this.hotseatTurnIndex = (this.hotseatTurnIndex + 1) % this.hotseatPlayers.length;
    this.roomState.questionIndex = nextQuestionIndex;
    this.hotseatPlayers.forEach((p, idx) => {
      p.roundStatus = idx === this.hotseatTurnIndex ? "hunting" : "waiting";
    });
    this.emit("room_updated", this.roomState);
  }

  // --- ONLINE / LAN ROOM (CLOUDFLARE D1 API OR BROADCASTCHANNEL) ---
  async createRoom(attorneyClass) {
    this.leaveRoom();
    this.mode = "online";
    this.isHost = true;
    const hasApi = await this.detectApiSupport();

    if (hasApi) {
      this.transport = "api";
      const res = await fetch("/api/mp/create", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          game: "cross-exam-chronicles",
          attorneyClass,
          playerName: this.myName
        })
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || "Failed to create room");
      this.roomCode = data.room.roomCode;
      this.roomState = data.room;
      this._startApiPolling();
      this.emit("room_updated", this.roomState);
      return this.roomState;
    }

    // Instant BroadcastChannel live room for multi-tab play
    this.transport = "broadcast";
    this.roomCode = generateRoomCode();
    this.roomState = {
      roomCode: this.roomCode,
      hostId: this.myId,
      status: "lobby",
      questionIndex: 0,
      players: [
        {
          id: this.myId,
          name: this.myName,
          className: this.hub.playerClass,
          attorneyClass,
          score: 0,
          streak: 0,
          hp: 100,
          roundStatus: "ready"
        }
      ]
    };
    this._initBroadcastChannel();
    this.emit("room_updated", this.roomState);
    return this.roomState;
  }

  async joinRoom(code, attorneyClass) {
    const cleanCode = (code || "").trim().toUpperCase();
    if (cleanCode.length !== 4) throw new Error("Room code must be 4 characters.");

    this.leaveRoom();
    this.mode = "online";
    this.isHost = false;
    this.roomCode = cleanCode;

    const hasApi = await this.detectApiSupport();
    if (hasApi) {
      this.transport = "api";
      const res = await fetch("/api/mp/join", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomCode: cleanCode,
          attorneyClass,
          playerName: this.myName
        })
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || "Room not found");
      this.roomState = data.room;
      this._startApiPolling();
      this.emit("room_updated", this.roomState);
      return this.roomState;
    }

    // BroadcastChannel join handshake
    this.transport = "broadcast";
    this._initBroadcastChannel();

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error(`No active room "${cleanCode}" found in open tabs. (Host a room first or deploy /api/mp/* to funenggames-hub!)`));
      }, 2200);

      const onJoined = (state) => {
        clearTimeout(timeout);
        resolve(state);
      };
      this._pendingJoinResolve = onJoined;

      this.channel.postMessage({
        type: "join_req",
        roomCode: cleanCode,
        player: {
          id: this.myId,
          name: this.myName,
          className: this.hub.playerClass,
          attorneyClass,
          score: 0,
          streak: 0,
          hp: 100,
          roundStatus: "ready"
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
      if (data.ok) this._applyRoomState(data.room);
      return;
    }

    if (this.transport === "broadcast" && this.roomState) {
      const next = JSON.parse(JSON.stringify(this.roomState));
      next.status = "playing";
      next.questionIndex = 0;
      next.players.forEach((p) => {
        p.roundStatus = "hunting";
        p.score = 0;
        p.streak = 0;
        p.hp = 100;
      });
      this._applyRoomState(next);
      this._broadcastState();
    }
  }

  async sendProgress({ roundStatus, scoreDelta = 0, streak = 0, hp = 100 }) {
    if (this.mode !== "online") return;
    if (this.transport === "api") {
      try {
        const res = await fetch("/api/mp/action", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            roomCode: this.roomCode,
            roundStatus,
            scoreDelta,
            streak,
            hp
          })
        });
        const data = await res.json().catch(() => null);
        if (data?.ok && data.room) this._applyRoomState(data.room);
      } catch {
        // retry on next poll
      }
      return;
    }

    if (this.transport === "broadcast") {
      if (this.isHost) {
        this._updateLocalPlayer(this.myId, { roundStatus, scoreDelta, streak, hp });
      } else {
        this.channel.postMessage({
          type: "player_action",
          roomCode: this.roomCode,
          playerId: this.myId,
          payload: { roundStatus, scoreDelta, streak, hp }
        });
      }
    }
  }

  async hostAdvanceQuestion(totalQuestions) {
    if (this.mode !== "online" || !this.isHost || !this.roomState) return;
    const nextIdx = this.roomState.questionIndex + 1;
    const finished = nextIdx >= totalQuestions;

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
      if (data?.ok && data.room) this._applyRoomState(data.room);
      return;
    }

    if (this.transport === "broadcast") {
      const next = JSON.parse(JSON.stringify(this.roomState));
      if (finished) {
        next.status = "finished";
      } else {
        next.questionIndex = nextIdx;
        next.players.forEach((p) => {
          if (p.roundStatus !== "mistrial") p.roundStatus = "hunting";
        });
      }
      this._applyRoomState(next);
      this._broadcastState();
    }
  }

  _updateLocalPlayer(playerId, { roundStatus, scoreDelta, streak, hp }) {
    if (!this.roomState) return;
    const p = this.roomState.players.find((pl) => pl.id === playerId);
    if (!p) return;
    p.roundStatus = roundStatus;
    p.score += scoreDelta || 0;
    p.streak = streak;
    p.hp = hp;
    this._broadcastState();
    this._applyRoomState(this.roomState);
  }

  _initBroadcastChannel() {
    this.channel = new BroadcastChannel(CHANNEL_NAME);
    this.channel.onmessage = (ev) => {
      const msg = ev.data;
      if (!msg || msg.roomCode !== this.roomCode) return;

      if (msg.type === "join_req" && this.isHost && this.roomState) {
        if (!this.roomState.players.some((p) => p.id === msg.player.id)) {
          this.roomState.players.push(msg.player);
        }
        this._broadcastState();
        this._applyRoomState(this.roomState);
      } else if (msg.type === "player_action" && this.isHost) {
        this._updateLocalPlayer(msg.playerId, msg.payload);
      } else if (msg.type === "state_sync" && !this.isHost) {
        if (this._pendingJoinResolve) {
          const fn = this._pendingJoinResolve;
          this._pendingJoinResolve = null;
          fn(msg.room);
        }
        this._applyRoomState(msg.room);
      }
    };
  }

  _broadcastState() {
    if (this.channel && this.roomState) {
      this.channel.postMessage({
        type: "state_sync",
        roomCode: this.roomCode,
        room: this.roomState
      });
    }
  }

  _startApiPolling() {
    if (this.pollTimer) clearInterval(this.pollTimer);
    this.pollTimer = setInterval(async () => {
      if (!this.roomCode) return;
      try {
        const res = await fetch(`/api/mp/state?roomCode=${encodeURIComponent(this.roomCode)}`, {
          credentials: "same-origin",
          cache: "no-store"
        });
        const data = await res.json().catch(() => null);
        if (data?.ok && data.room) {
          this._applyRoomState(data.room);
        }
      } catch {
        // transient network hiccup
      }
    }, 900);
  }

  _applyRoomState(nextRoom) {
    const prevStatus = this.roomState?.status;
    const prevQ = this.roomState?.questionIndex;
    this.roomState = JSON.parse(JSON.stringify(nextRoom));
    this.emit("room_updated", this.roomState);

    if (prevStatus !== "playing" && this.roomState.status === "playing") {
      this.emit("match_started", this.roomState);
    } else if (
      this.roomState.status === "playing" &&
      typeof prevQ === "number" &&
      this.roomState.questionIndex !== prevQ
    ) {
      this.emit("question_synced", this.roomState.questionIndex);
    } else if (prevStatus !== "finished" && this.roomState.status === "finished") {
      this.emit("match_finished", this.roomState);
    }
  }
}
