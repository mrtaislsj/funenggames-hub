// Cross-Exam Chronicles — FunEngGames-Hub Bridge Adapter
// Automatically integrates with /api/me, window.FunEngHub, and #funeng-hub-bar when hosted in funenggames-hub.

export class HubAdapter {
  constructor() {
    this.isHubHosted = false;
    this.user = null;
    this.playerId = this._getOrCreateLocalId();
    this.playerName = "Counselor";
    this.playerClass = "";
  }

  _getOrCreateLocalId() {
    try {
      let id = sessionStorage.getItem("cec_player_id");
      if (!id) {
        id = "p_" + Math.random().toString(36).slice(2, 10);
        sessionStorage.setItem("cec_player_id", id);
      }
      return id;
    } catch {
      return "p_" + Math.random().toString(36).slice(2, 10);
    }
  }

  async init() {
    // Detect injected funeng-hub-bar so our top HUD never collides with it
    if (document.getElementById("funeng-hub-bar") || window.FunEngHub) {
      this.isHubHosted = true;
      document.body.classList.add("hub-hosted");
    }

    // Fetch authenticated student profile from funenggames-hub /api/me if available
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
      // Standalone mode (not hosted inside funenggames-hub)
    }

    // Fallback saved nickname for standalone play
    try {
      const saved = localStorage.getItem("cec_nickname");
      if (saved) this.playerName = saved;
    } catch {
      // ignore
    }
    return null;
  }

  setNickname(name) {
    const clean = (name || "").trim().slice(0, 18);
    if (!clean) return;
    this.playerName = clean;
    try {
      localStorage.setItem("cec_nickname", clean);
    } catch {
      // ignore
    }
  }

  reportAnswer(isCorrect) {
    if (window.FunEngHub && typeof window.FunEngHub.reportAnswer === "function") {
      window.FunEngHub.reportAnswer(Boolean(isCorrect));
    }
  }

  reportCompletion({ won, score, accuracy, isMultiplayer = false, placedFirst = false }) {
    // Map performance into funenggames-hub's 15-30 coin scale
    let coins = 15;
    if (accuracy >= 90 || placedFirst) coins = 30;
    else if (accuracy >= 75) coins = 25;
    else if (accuracy >= 50 || won) coins = 20;

    const source = isMultiplayer
      ? placedFirst
        ? "Courtroom Duel Winner"
        : "Courtroom Duel Complete"
      : won
      ? "Case Solved"
      : "Trial Practice";

    window.dispatchEvent(
      new CustomEvent("funeng:complete", {
        detail: {
          source,
          score: Math.max(0, Math.round(score || 0)),
          points: coins,
          cooldownMs: 1500
        }
      })
    );
  }
}
