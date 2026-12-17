// Dedicated Stationary Classroom Readability Plane (Native-DPR DOM Layer, z-index > Canvas)
// Guarantees effortless back-of-room (6-8m) projector legibility and 4:3 iPad visualViewport safety:
// - 100% outside pixel buffers, bloom halos, fog, scanlines, vignettes, and chromatic aberration
// - 100% stationary (NEVER receives trauma shake, zoom-punch, hit-stop, or tilt)
// - High-contrast backing surfaces (`dark-frosted` >= 13:1 contrast, `warm-parchment` >= 14:1 contrast)
// - Clean humanist sans-serif typography for all labels, metrics, climax plaques & `[display name] · [class number]` pills
// Strictly ZERO SVGs and ZERO Unicode emojis anywhere in this module.

function hexToLuminance(hex) {
  const s = String(hex || "#141926").replace("#", "");
  const full = s.length === 3 ? s[0] + s[0] + s[1] + s[1] + s[2] + s[2] : s.padEnd(6, "0");
  const n = parseInt(full.slice(0, 6), 16) || 0;
  const lin = (c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  const r = lin((n >> 16) & 255);
  const g = lin((n >> 8) & 255);
  const b = lin(n & 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function computeContrastRatio(hexA, hexB) {
  const l1 = hexToLuminance(hexA);
  const l2 = hexToLuminance(hexB);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

export const READABILITY_SURFACES = Object.freeze({
  "dark-frosted": Object.freeze({
    id: "dark-frosted",
    bgRgba: "rgba(12, 16, 28, 0.90)",
    bgHexApprox: "#0c101c",
    textHex: "#f4f7fb",
    mutedHex: "#c3d0e6",
    borderRgba: "rgba(148, 197, 255, 0.46)",
    accentHex: "#fae27a"
  }),
  "warm-parchment": Object.freeze({
    id: "warm-parchment",
    bgRgba: "rgba(250, 246, 236, 0.94)",
    bgHexApprox: "#faf6ec",
    textHex: "#141926",
    mutedHex: "#3c465c",
    borderRgba: "rgba(168, 122, 56, 0.56)",
    accentHex: "#8c3b16"
  })
});

export function formatClassroomNameplate(player) {
  if (!player) return "PLAYER";
  if (player.pin_label) return String(player.pin_label);
  const name = String(player.display_name || player.login_id || "PLAYER").trim();
  const num = player.class_number !== undefined && player.class_number !== null && String(player.class_number) !== "" && Number(player.class_number) > 0
    ? String(player.class_number)
    : "";
  return num ? `${name} \u00B7 ${num}` : name;
}

export class ClassroomReadabilityPlane {
  constructor() {
    this.rootEl = null;
    this.topStatusEl = null;
    this.rosterStripEl = null;
    this.climaxBannerEl = null;
    this.surfaceId = "dark-frosted";
    this._lastSig = "";
  }

  mount(parentContainerEl, surfaceId = "dark-frosted") {
    this.dispose();
    if (!parentContainerEl || typeof document === "undefined") return;

    const root = document.createElement("div");
    root.className = "live-stage-readability-overlay";
    root.dataset.readabilitySurface = surfaceId;

    const topRow = document.createElement("div");
    topRow.className = "live-readability-top-row";

    const statusPill = document.createElement("div");
    statusPill.className = "live-readability-status-pill";
    topRow.appendChild(statusPill);

    const climaxBanner = document.createElement("div");
    climaxBanner.className = "live-readability-climax-card hidden";

    const rosterStrip = document.createElement("div");
    rosterStrip.className = "live-readability-nameplate-strip";

    root.append(topRow, climaxBanner, rosterStrip);
    parentContainerEl.appendChild(root);

    this.rootEl = root;
    this.topStatusEl = statusPill;
    this.climaxBannerEl = climaxBanner;
    this.rosterStripEl = rosterStrip;
    this.setSurface(surfaceId);
  }

  setSurface(surfaceId = "dark-frosted") {
    const resolved = READABILITY_SURFACES[surfaceId] ? surfaceId : "dark-frosted";
    this.surfaceId = resolved;
    if (this.rootEl) {
      this.rootEl.dataset.readabilitySurface = resolved;
    }
    // Synchronize document body readability surface token so question & answer cards match mood
    if (typeof document !== "undefined" && document.body) {
      document.body.dataset.liveReadability = resolved;
    }
  }

  update(snapshot, modeMeta = {}) {
    if (!this.rootEl) return;
    const room = snapshot?.room || {};
    const ms = room.mode_state || {};
    const players = Array.isArray(snapshot?.players) ? snapshot.players : [];

    const summaryText = this._summarizeModeTelemetry(room.game_mode || modeMeta.id, ms);
    const winner = ms.climax_winner || "";
    const reason = ms.climax_reason || "";
    const topPlayers = players.slice(0, 6);
    const sig = [
      this.surfaceId,
      modeMeta.engineBadge || "",
      summaryText,
      winner,
      reason,
      topPlayers.map((p) => `${formatClassroomNameplate(p)}:${p.team_id || ""}:${p.score || 0}`).join(",")
    ].join("|");

    if (sig === this._lastSig) return;
    this._lastSig = sig;

    if (this.topStatusEl) {
      this.topStatusEl.textContent = summaryText;
      this.topStatusEl.classList.toggle("hidden", !summaryText);
    }

    if (this.climaxBannerEl) {
      if (winner) {
        const isLoss = winner === "coop_loss";
        this.climaxBannerEl.classList.remove("hidden");
        this.climaxBannerEl.dataset.outcome = isLoss ? "loss" : "win";
        const headline =
          winner === "coop_win"
            ? "MISSION ACCOMPLISHED!"
            : isLoss
              ? "DEFENSE BREACHED!"
              : `TEAM ${String(winner).toUpperCase()} VICTORY!`;
        this.climaxBannerEl.innerHTML = "";
        const hEl = document.createElement("div");
        hEl.className = "live-readability-climax-title";
        hEl.textContent = headline;
        this.climaxBannerEl.appendChild(hEl);
        if (reason) {
          const subEl = document.createElement("div");
          subEl.className = "live-readability-climax-sub";
          subEl.textContent = reason;
          this.climaxBannerEl.appendChild(subEl);
        }
      } else {
        this.climaxBannerEl.classList.add("hidden");
      }
    }

    if (this.rosterStripEl) {
      this.rosterStripEl.innerHTML = "";
      for (const p of topPlayers) {
        const chip = document.createElement("span");
        chip.className = "live-readability-nameplate-pill";
        if (p.team_id) {
          chip.dataset.team = String(p.team_id).toUpperCase();
        }
        chip.textContent = formatClassroomNameplate(p);
        this.rosterStripEl.appendChild(chip);
      }
    }
  }

  _summarizeModeTelemetry(modeId, ms) {
    if (!ms || typeof ms !== "object") return "";
    if (modeId === "boss_raid" && ms.boss_max_hp) {
      return `${ms.boss_name || "RAID BOSS"} HP: ${ms.boss_hp ?? 0}/${ms.boss_max_hp}  |  PARTY HP: ${ms.room_hp ?? 300}`;
    }
    if (modeId === "tug_of_war" && ms.rope_pos !== undefined) {
      const rp = Math.round(Number(ms.rope_pos) || 0);
      return rp === 0 ? "ROPE DEADLOCKED AT CENTER" : rp < 0 ? `TEAM A PULLING (+${Math.abs(rp)}%)` : `TEAM B PULLING (+${rp}%)`;
    }
    if (modeId === "mecha_hangar" && ms.mechs) {
      return `CRIMSON MECH TIER ${ms.mechs.A?.tiers_built ?? 1}/5  |  COBALT MECH TIER ${ms.mechs.B?.tiers_built ?? 1}/5`;
    }
    if (modeId === "clockwork_vault" && ms.target_rings) {
      return `VAULT RINGS LOCKED: ${ms.rings_locked ?? 0}/${ms.target_rings}  |  ALARM: ${ms.alarm_pct ?? 0}%`;
    }
    if (modeId === "midnight_orchestra") {
      return `SYMPHONY STEMS AWAKE: ${ms.sections_awake ?? 1}/6  |  HARMONY: ${ms.harmony_pct ?? 60}%`;
    }
    if (modeId === "mega_claw") {
      return `HYDRAULIC GRIP: ${ms.grip_psi ?? 35} PSI  |  LOOT CAPSULES: ${ms.capsules_won ?? 0}`;
    }
    if (modeId === "origami_fold") {
      return `WASHI FOLDS — RED: ${ms.fold_a ?? 0}/12  |  GOLD: ${ms.fold_b ?? 0}/12`;
    }
    if (modeId === "skyline_stack") {
      return `TOWER FLOORS — TEAM A: ${ms.floors_a ?? 1}F  |  TEAM B: ${ms.floors_b ?? 1}F`;
    }
    return "";
  }

  dispose() {
    if (this.rootEl && this.rootEl.parentNode) {
      this.rootEl.parentNode.removeChild(this.rootEl);
    }
    this.rootEl = null;
    this.topStatusEl = null;
    this.rosterStripEl = null;
    this.climaxBannerEl = null;
    this._lastSig = "";
  }
}
