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
              ? "DEFENCE BREACHED!"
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
    const swingSuffix = ms.beats?.swing_active && ms.beats?.swing_label ? `  |  ${ms.beats.swing_label.toUpperCase()}` : "";
    let core = "";
    if (modeId === "classic") {
      const locks = Object.keys(ms.bounty_locks || {}).length;
      core = locks > 0 ? `CROWN BOUNTIES LOCKED: ${locks}` : "";
    } else if (modeId === "boss_raid" && ms.boss_max_hp) {
      core = `${ms.boss_name || "RAID BOSS"} HP: ${ms.boss_hp ?? 0}/${ms.boss_max_hp}  |  PARTY HP: ${ms.room_hp ?? 300}`;
    } else if (modeId === "tug_of_war" && ms.rope_pos !== undefined) {
      const rp = Math.round(Number(ms.rope_pos) || 0);
      core = rp === 0 ? "ROPE DEADLOCKED AT CENTRE" : rp < 0 ? `TEAM A PULLING (+${Math.abs(rp)}%)` : `TEAM B PULLING (+${rp}%)`;
    } else if (modeId === "trebuchet_siege" && ms.keeps) {
      core = `RED KEEP WALL: ${ms.keeps.A?.wall_hp ?? 120}  |  BLUE KEEP WALL: ${ms.keeps.B?.wall_hp ?? 120}`;
    } else if (modeId === "dragon_boat" && ms.lanes) {
      const parts = Object.entries(ms.lanes).map(([k, l]) => `TEAM ${k}: ${Math.round((Number(l.distance) || 0) / 10)}%`);
      core = parts.join("  |  ");
    } else if (modeId === "gravity_pegboard" && ms.team_scores) {
      core = `RUBY DROP: ${ms.team_scores.A ?? 0} PTS  |  SAPPHIRE DROP: ${ms.team_scores.B ?? 0} PTS`;
    } else if (modeId === "reactor_overload" && ms.cores) {
      core = `AMBER CORE: ${Math.min(100, ms.cores.A?.charge ?? 0)}% (${ms.cores.A?.heat ?? 25} DEG)  |  CYAN CORE: ${Math.min(100, ms.cores.B?.charge ?? 0)}% (${ms.cores.B?.heat ?? 25} DEG)`;
    } else if (modeId === "mecha_hangar" && ms.mechs) {
      core = `CRIMSON MECH TIER ${ms.mechs.A?.tier ?? ms.mechs.A?.tiers_built ?? 0}/5  |  COBALT MECH TIER ${ms.mechs.B?.tier ?? ms.mechs.B?.tiers_built ?? 0}/5`;
    } else if (modeId === "potion_cauldron" && ms.cauldrons) {
      core = `AMETHYST BREWS: ${ms.cauldrons.A?.brewed ?? 0}/${ms.target_potions ?? 5}  |  EMERALD BREWS: ${ms.cauldrons.B?.brewed ?? 0}/${ms.target_potions ?? 5}`;
    } else if (modeId === "minecart_switchback") {
      core = `CANYON GEMS: ${ms.gems ?? 0}  |  NITRO BOOST: ${ms.boost_pct ?? 0}%`;
    } else if (modeId === "lava_shaft") {
      core = `AIRLOCK DECKS: ${ms.deck ?? 0}/${ms.target_decks ?? 6}  |  LIFT: ${ms.lift_altitude ?? 60}M vs MAGMA: ${ms.magma_altitude ?? 0}M`;
    } else if (modeId === "ufo_tractor_snap") {
      core = `TRACTOR BEAM: ${ms.beam_integrity ?? 100}%  |  RESCUED PODS: ${ms.crates_saved ?? 0}`;
    } else if (modeId === "orbital_meteor") {
      core = `STATION HULL: ${ms.station_hp ?? 100}%  |  ASTEROIDS SHATTERED: ${ms.meteors_destroyed ?? 0}`;
    } else if (modeId === "ramen_rush") {
      core = `TICKETS SERVED: ${ms.tickets_cleared ?? 0}/${ms.target_tickets ?? 8}  |  KITCHEN CLOCK: ${ms.kitchen_clock_sec ?? 180}S`;
    } else if (modeId === "laser_floor") {
      core = `VAULT SWEEP ACTIVE  |  DROPPED THIS ROUND: ${(ms.dropped_players || []).length}`;
    } else if (modeId === "crown_island") {
      core = ms.crown_holder_name ? `CROWN LEADER: ${ms.crown_holder_name.toUpperCase()}` : "CLIMBING TOWARDS CROWN SUMMIT";
    } else if (modeId === "sky_dock_balloon") {
      core = `STORM FRONT ALTITUDE: ${ms.storm_altitude ?? 80}M`;
    } else if (modeId === "prism_relay") {
      core = `RUBY BEAM: ${ms.charge_a ?? 0}%  |  CYAN BEAM: ${ms.charge_b ?? 0}%`;
    } else if (modeId === "neon_domino") {
      core = `MAGENTA CHAIN: ${ms.domino_a ?? 0}/12  |  CYAN CHAIN: ${ms.domino_b ?? 0}/12`;
    } else if (modeId === "cyber_sumo") {
      const pp = Math.round(Number(ms.puck_pos) || 0);
      core = pp === 0 ? "HOVER-PUCKS CLASHING AT CENTRE" : pp > 0 ? `SOLAR PUCK PUSHING (+${pp}%)` : `ION PUCK PUSHING (+${Math.abs(pp)}%)`;
    } else if (modeId === "sandcastle_tide") {
      core = `CORAL KEEP: ${ms.wall_a ?? 100}%  |  LAGOON KEEP: ${ms.wall_b ?? 100}%`;
    } else if (modeId === "torch_relay") {
      core = `BLAZE LAP: ${ms.lap_a ?? 0}%  |  VOLT LAP: ${ms.lap_b ?? 0}%`;
    } else if (modeId === "origami_fold") {
      core = `WASHI FOLDS — VERMILION: ${ms.fold_a ?? 0}/12  |  JADE: ${ms.fold_b ?? 0}/12`;
    } else if (modeId === "shadowbox_puppet") {
      const jp = Math.round(Number(ms.pearl_pos) || 0);
      core = jp === 0 ? "JADE PEARL POISED AT CENTRE" : jp < 0 ? `PHOENIX CLAIMING PEARL (+${Math.abs(jp)}%)` : `DRAGON CLAIMING PEARL (+${jp}%)`;
    } else if (modeId === "scrap_magnet") {
      core = `CRIMSON MAGNET: ${ms.magnet_a ?? 20}%  |  COBALT MAGNET: ${ms.magnet_b ?? 20}%`;
    } else if (modeId === "grand_seesaw") {
      core = `CIRCUS PLANK TILT: ${Number(ms.tilt_deg ?? 0).toFixed(1)} DEG`;
    } else if (modeId === "kite_duel") {
      core = `SUNBURST KITE: ${ms.kite_a ?? 45}M  |  ZEPHYR KITE: ${ms.kite_b ?? 45}M`;
    } else if (modeId === "clockwork_vault") {
      core = `VAULT RINGS LOCKED: ${ms.rings_locked ?? 0}/${ms.target_rings ?? 5}  |  ALARM: ${ms.alarm_pct ?? 0}%`;
    } else if (modeId === "lighthouse_fog") {
      core = `VESSEL PROGRESS: ${ms.ship_progress ?? 0}%  |  FRESNEL BEAM: ${ms.beam_wattage ?? 55}W`;
    } else if (modeId === "blackout_skyline") {
      core = `DISTRICTS ENERGISED: ${ms.districts_lit ?? 0}/${ms.target_districts ?? 6}  |  GRID CHARGE: ${ms.grid_charge ?? 0}%`;
    } else if (modeId === "abyssal_flare") {
      core = `DIVE DEPTH: ${ms.depth_m ?? 200}M/${ms.target_depth ?? 1000}M  |  HULL: ${ms.hull_hp ?? 100}%`;
    } else if (modeId === "midnight_orchestra") {
      core = `SYMPHONY STEMS AWAKE: ${ms.sections_awake ?? 1}/6  |  HARMONY: ${ms.harmony_pct ?? 60}%`;
    } else if (modeId === "ant_picnic") {
      core = `SLICES HAULED: ${ms.slices_hauled ?? 0}/${ms.target_slices ?? 5}  |  CARRY: ${ms.food_progress ?? 0}%`;
    } else if (modeId === "chameleon_stealth") {
      core = `CAMO MATCH: ${ms.camo_match ?? 50}%  |  OWL ALERT: ${ms.owl_alert ?? 0}%`;
    } else if (modeId === "mega_claw") {
      core = `HYDRAULIC GRIP: ${ms.grip_psi ?? 35} PSI  |  LOOT CAPSULES: ${ms.capsules_won ?? 0}${ms.crown_hoisted ? " (CROWN!)" : ""}`;
    } else if (modeId === "pinball_fever") {
      core = `JACKPOT SCORE: ${ms.jackpot_pts ?? 0}/${ms.target_pts ?? 2500}  |  MULTIBALL x${ms.multiball ?? 1}`;
    } else if (modeId === "spin_top_royale") {
      const activeTops = Math.max(0, Object.keys(ms.rpm_by_player || {}).length - Object.keys(ms.ghost_orbit || {}).length);
      core = `SKY-RING RADIUS: ${ms.ring_radius ?? 100}%  |  ACTIVE TOPS: ${activeTops}`;
    } else if (modeId === "skyline_stack") {
      core = `TOWER FLOORS — TEAM A: ${ms.floors_a ?? 1}F  |  TEAM B: ${ms.floors_b ?? 1}F`;
    } else if (modeId === "neon_turf") {
      const grid = Array.isArray(ms.turf_grid) ? ms.turf_grid : [];
      const count = (t) => grid.filter((c) => c === t).length;
      core = `TURF HEXES — TEAM A: ${count("A")}/16  |  TEAM B: ${count("B")}/16`;
    } else if (modeId === "signal_breach") {
      core = `FIREWALL SHIELD: ${ms.firewall_hp ?? 80}%  |  CIPHER STEP: ${ms.cipher_progress ?? 0}/3`;
    } else if (modeId === "high_stakes_vault") {
      const banked = Object.values(ms.banked_gold || {}).reduce((a, b) => a + (Number(b) || 0), 0);
      core = `CLASS GOLD BANKED: ${banked}  |  CHESTS STILL SEALED`;
    } else if (modeId === "meteor_rush") {
      const gems = Object.values(ms.gems_by_player || {}).reduce((a, b) => a + (Number(b) || 0), 0);
      core = `CRYSTAL GEMS SNATCHED THIS ROUND: ${gems}`;
    } else if (modeId === "pixel_mosaic") {
      core = `CLASS MURAL REVEALED: ${Math.round((Number(ms.mosaic_revealed) || 0) * 100)}%`;
    } else if (modeId === "double_agent") {
      const bots = Array.isArray(ms.bot_suspects) && ms.bot_suspects.length ? "  |  BOT SUSPECTS ACTIVE" : "";
      core = `REACTOR STABILITY: ${ms.reactor_stability ?? 75}%${bots}`;
    } else if (modeId === "hivemind_outlier") {
      core = "FOLLOW THE CROWD OR BRAVE SOLO PICK?";
    } else if (modeId === "bluff_bounty") {
      core = `BANQUET BOUNTY POOL: ${ms.bounty_pool ?? 100}`;
    } else if (modeId === "hot_potato") {
      core = `FUSE HOLDER: ${String(ms.fuse_holder || "FUSE CORE").toUpperCase()}  |  FUSE HEAT: ${ms.fuse_charge ?? 20}%`;
    } else if (modeId === "blind_auction") {
      core = `CRATE TIER ${ms.crate_tier ?? 1}  |  TOP BID: ${ms.top_bid ?? 0}${ms.top_bidder ? ` (${String(ms.top_bidder).toUpperCase()})` : ""}`;
    } else if (modeId === "crowd_stock") {
      const s = ms.stocks || {};
      core = `ALPHA ${s.alpha ?? 100}  |  BETA ${s.beta ?? 100}  |  GAMMA ${s.gamma ?? 100}  |  DELTA ${s.delta ?? 100}`;
    } else if (modeId === "kitchen_relay") {
      const d = ms.dishes_by_team || {};
      core = `DINER ORDERS SERVED — RED: ${d.A ?? 0}  |  BLUE: ${d.B ?? 0}`;
    }
    return core ? `${core}${swingSuffix}` : swingSuffix ? swingSuffix.slice(5) : "";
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
