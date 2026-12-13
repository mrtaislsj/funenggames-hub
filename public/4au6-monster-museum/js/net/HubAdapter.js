// Monster Museum: Fossil Restorers -- FunEngGames-Hub Bridge Adapter
// Integrates with /api/me, window.FunEngHub, and /api/points for Coins + DEFEND! Class Bonds.
// Strictly printable ASCII.

export class HubAdapter {
  constructor() {
    this.isHubHosted = false;
    this.user = null;
    this.playerId = this._getOrCreateLocalId();
    this.playerName = "Curator";
    this.playerClass = "";
    this.submittedRunIds = new Set();
  }

  _getOrCreateLocalId() {
    try {
      let id = sessionStorage.getItem("mm4a_player_id");
      if (!id) {
        id = "c_" + Math.random().toString(36).slice(2, 10);
        sessionStorage.setItem("mm4a_player_id", id);
      }
      return id;
    } catch {
      return "c_" + Math.random().toString(36).slice(2, 10);
    }
  }

  async init() {
    if (document.getElementById("funeng-hub-bar") || window.FunEngHub) {
      this.isHubHosted = true;
      document.body.classList.add("hub-hosted");
    }

    try {
      const res = await fetch("/api/me", { credentials: "same-origin", cache: "no-store" });
      if (res.ok) {
        const data = await res.json().catch(() => null);
        if (data?.ok && data.user) {
          this.isHubHosted = true;
          document.body.classList.add("hub-hosted");
          this.user = data.user;
          this.playerId = data.user.login_id || this.playerId;
          this.playerName = data.user.display_name || data.user.full_name || "Student";
          this.playerClass = data.user.class || "";
          return this.user;
        }
      }
    } catch {
      // Standalone mode
    }

    try {
      const saved = localStorage.getItem("mm4a_nickname");
      if (saved) this.playerName = saved;
    } catch {
      // ignore
    }
    return null;
  }

  setNickname(name) {
    const clean = String(name || "").trim().slice(0, 18);
    if (!clean) return;
    this.playerName = clean;
    try {
      localStorage.setItem("mm4a_nickname", clean);
    } catch {
      // ignore
    }
  }

  reportAnswer(isCorrect) {
    if (window.FunEngHub && typeof window.FunEngHub.reportAnswer === "function") {
      window.FunEngHub.reportAnswer(Boolean(isCorrect));
    }
  }

  async awardPerformance({ baseCoins, normalizedScore, kind = "complete", reason = "Monster Museum Restored" }) {
    const runId = `4au6-monster-museum-${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    if (this.submittedRunIds.has(runId)) return null;
    this.submittedRunIds.add(runId);

    const payload = {
      points: Math.max(1, Math.min(100, Math.round(Number(baseCoins) || 15))),
      score: Math.max(0, Math.min(1000, Math.round(Number(normalizedScore) || 0))),
      runId,
      reason,
      kind
    };

    try {
      if (window.FunEngHub && typeof window.FunEngHub.awardPoints === "function") {
        const result = await window.FunEngHub.awardPoints(payload);
        if (result) return result;
      }

      const res = await fetch("/api/points", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          game: "4au6-monster-museum",
          points: payload.points,
          score: payload.score,
          runId: payload.runId,
          kind: payload.kind
        })
      });
      if (!res.ok) return null;
      return await res.json().catch(() => null);
    } catch {
      return null;
    }
  }
}
