// Backend State Machines for Batch A — 20 Standard A/B/C/D (or True/False) LIVE Room Modes
// Modes 18-37: 10 Team vs. Team + 9 Co-Op + 1 Solo Arena.
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this module.

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export const BATCH_A_MODES = Object.freeze({
  // --- TEAM VS TEAM (10 MODES) ---
  prism_relay: {
    id: "prism_relay",
    name: "Prism Relay",
    category: "team",
    batch: "A",
    pipeline: "CINEMATIC_NOIR_VOLUMETRIC",
    icon: "prism",
    defaultTeams: 2,
    minTeams: 2,
    maxTeams: 2,
    teamNames: ["Ruby Prism", "Cyan Prism"],
    teamColors: ["#f43f5e", "#38bdf8"],
    palette: ["#38bdf8", "#f43f5e", "#0a0e1a"],
    tagline: "Rotate glass mirrors to route refractive laser beams into the central crystal core!"
  },
  neon_domino: {
    id: "neon_domino",
    name: "Neon Domino Chain",
    category: "team",
    batch: "A",
    pipeline: "NEON_HYPER_ARCADE",
    icon: "domino",
    defaultTeams: 2,
    minTeams: 2,
    maxTeams: 2,
    teamNames: ["Magenta Pulse", "Cyan Pulse"],
    teamColors: ["#f02e7e", "#14c2e8"],
    palette: ["#14c2e8", "#f02e7e", "#0b091e"],
    tagline: "Stand up 12 curving neon dominoes to strike the suspended brass gong first!"
  },
  cyber_sumo: {
    id: "cyber_sumo",
    name: "Cyber Sumo Ring",
    category: "team",
    batch: "A",
    pipeline: "NEON_HYPER_ARCADE",
    icon: "sumo",
    defaultTeams: 2,
    minTeams: 2,
    maxTeams: 2,
    teamNames: ["Solar Puck", "Ion Puck"],
    teamColors: ["#f97316", "#14c2e8"],
    palette: ["#f97316", "#14c2e8", "#0c0921"],
    tagline: "Charge hover-puck mass and slam your rival across the plasma-bumper ring!"
  },
  sandcastle_tide: {
    id: "sandcastle_tide",
    name: "Sandcastle Tide Duel",
    category: "team",
    batch: "A",
    pipeline: "PAINTERLY_STORYBOOK",
    icon: "sandcastle",
    defaultTeams: 2,
    minTeams: 2,
    maxTeams: 2,
    teamNames: ["Coral Keep", "Lagoon Keep"],
    teamColors: ["#e05368", "#3f8fc9"],
    palette: ["#f2c14e", "#3f8fc9", "#364675"],
    tagline: "Pack wet-sand walls while surging ocean tide waves crash against rival towers!"
  },
  torch_relay: {
    id: "torch_relay",
    name: "Torch Relay Track",
    category: "team",
    batch: "A",
    pipeline: "NEON_HYPER_ARCADE",
    icon: "torch",
    defaultTeams: 2,
    minTeams: 2,
    maxTeams: 2,
    teamNames: ["Blaze Runners", "Volt Runners"],
    teamColors: ["#f97316", "#38bdf8"],
    palette: ["#f97316", "#fad02c", "#0c0921"],
    tagline: "Feed drafting wind-trail speed into your active Torchbearer each stadium leg!"
  },
  origami_fold: {
    id: "origami_fold",
    name: "Origami Fold-Off",
    category: "team",
    batch: "A",
    pipeline: "PAPERCRAFT_SHADOWTHEATER",
    icon: "origami",
    defaultTeams: 2,
    minTeams: 2,
    maxTeams: 2,
    teamNames: ["Vermilion Washi", "Jade Washi"],
    teamColors: ["#c94a38", "#2d7a78"],
    palette: ["#c94a38", "#e8b44c", "#1e1526"],
    tagline: "Execute 12 crisp 2.5D polygon folds to launch an articulated paper dragon!"
  },
  shadowbox_puppet: {
    id: "shadowbox_puppet",
    name: "Shadowbox Puppet Duel",
    category: "team",
    batch: "A",
    pipeline: "PAPERCRAFT_SHADOWTHEATER",
    icon: "puppet",
    defaultTeams: 2,
    minTeams: 2,
    maxTeams: 2,
    teamNames: ["Phoenix Rod", "Dragon Rod"],
    teamColors: ["#d95b43", "#2d7a78"],
    palette: ["#e8b44c", "#c94a38", "#24172b"],
    tagline: "Spar behind backlit parchment with Lantern Flare parries over the Jade Pearl!"
  },
  scrap_magnet: {
    id: "scrap_magnet",
    name: "Scrap-Magnet Roll-Up",
    category: "team",
    batch: "A",
    pipeline: "BRUSHED_TACTILE_DIORAMA",
    icon: "magnet",
    defaultTeams: 2,
    minTeams: 2,
    maxTeams: 2,
    teamNames: ["Crimson Coil", "Cobalt Coil"],
    teamColors: ["#e84a5f", "#2b7de0"],
    palette: ["#c98a32", "#2b7de0", "#141829"],
    tagline: "Roll electromagnets across a sunny workshop to accrete gears and smash pins!"
  },
  grand_seesaw: {
    id: "grand_seesaw",
    name: "Grand Balance Seesaw",
    category: "team",
    batch: "A",
    pipeline: "BRUSHED_TACTILE_DIORAMA",
    icon: "seesaw",
    defaultTeams: 2,
    minTeams: 2,
    maxTeams: 2,
    teamNames: ["Ruby Big-Top", "Azure Big-Top"],
    teamColors: ["#e84a5f", "#2b7de0"],
    palette: ["#e84a5f", "#f7d47c", "#161c30"],
    tagline: "Drop watermelons, pianos, and anvils onto the rival plank to tip the fulcrum!"
  },
  kite_duel: {
    id: "kite_duel",
    name: "Kite-String Sky Duel",
    category: "team",
    batch: "A",
    pipeline: "PAINTERLY_STORYBOOK",
    icon: "kite",
    defaultTeams: 2,
    minTeams: 2,
    maxTeams: 2,
    teamNames: ["Sunburst Kite", "Zephyr Kite"],
    teamColors: ["#d96b43", "#3f8f7b"],
    palette: ["#f2c14e", "#3f8f7b", "#364675"],
    tagline: "Climb windy coastal ridges and trigger Crosswind Squalls where taut strings cross!"
  },

  // --- FULL-ROOM CO-OP (9 MODES) ---
  clockwork_vault: {
    id: "clockwork_vault",
    name: "Clockwork Vault Heist",
    category: "coop",
    batch: "A",
    pipeline: "BRUSHED_TACTILE_DIORAMA",
    icon: "vault",
    defaultTeams: 0,
    minTeams: 0,
    maxTeams: 0,
    palette: ["#c98a32", "#f7d47c", "#141829"],
    tagline: "Lock 5 concentric brass tumbler rings by hitting 70% accuracy before the alarm fills!"
  },
  lighthouse_fog: {
    id: "lighthouse_fog",
    name: "Lighthouse Fogbreak",
    category: "coop",
    batch: "A",
    pipeline: "CINEMATIC_NOIR_VOLUMETRIC",
    icon: "lighthouse",
    defaultTeams: 0,
    minTeams: 0,
    maxTeams: 0,
    palette: ["#f2b644", "#20a4c9", "#0a0e1a"],
    tagline: "Boost Fresnel beam wattage to guide the cargo vessel safely through jagged fog cliffs!"
  },
  blackout_skyline: {
    id: "blackout_skyline",
    name: "Blackout Skyline",
    category: "coop",
    batch: "A",
    pipeline: "CINEMATIC_NOIR_VOLUMETRIC",
    icon: "skyline",
    defaultTeams: 0,
    minTeams: 0,
    maxTeams: 0,
    palette: ["#f2b644", "#9ef2ff", "#0b101f"],
    tagline: "Fire high-voltage relays across rain-soaked cables to light all 6 city districts!"
  },
  abyssal_flare: {
    id: "abyssal_flare",
    name: "Abyssal Flare Dive",
    category: "coop",
    batch: "A",
    pipeline: "CINEMATIC_NOIR_VOLUMETRIC",
    icon: "abyss",
    defaultTeams: 0,
    minTeams: 0,
    maxTeams: 0,
    palette: ["#20a4c9", "#f2b644", "#0a0e1a"],
    tagline: "Launch blinding sonar flares from the diving bell to repel trench shadow tentacles!"
  },
  midnight_orchestra: {
    id: "midnight_orchestra",
    name: "Midnight Orchestra Rescue",
    category: "coop",
    batch: "A",
    pipeline: "CINEMATIC_NOIR_VOLUMETRIC",
    icon: "orchestra",
    defaultTeams: 0,
    minTeams: 0,
    maxTeams: 0,
    palette: ["#f2b644", "#d9385a", "#0b101f"],
    tagline: "Awaken 6 live synchronized musical stems from lone percussion to full symphony!"
  },
  ant_picnic: {
    id: "ant_picnic",
    name: "Ant Colony Picnic Heist",
    category: "coop",
    batch: "A",
    pipeline: "PIXEL_HD2D",
    icon: "ant",
    defaultTeams: 0,
    minTeams: 0,
    maxTeams: 0,
    palette: ["#d9264e", "#8cf0b6", "#0d0b1c"],
    tagline: "Chain worker ants to haul giant strawberry shortcake slices before the shadow lands!"
  },
  chameleon_stealth: {
    id: "chameleon_stealth",
    name: "Chameleon Camouflage Stealth",
    category: "coop",
    batch: "A",
    pipeline: "CINEMATIC_NOIR_VOLUMETRIC",
    icon: "chameleon",
    defaultTeams: 0,
    minTeams: 0,
    maxTeams: 0,
    palette: ["#20a4c9", "#9de0be", "#0a0e1a"],
    tagline: "Crossfade chameleon skin patterns to match gallery walls before the Owl Searchlight!"
  },
  mega_claw: {
    id: "mega_claw",
    name: "Mega Arcade Claw Drop",
    category: "coop",
    batch: "A",
    pipeline: "BRUSHED_TACTILE_DIORAMA",
    icon: "claw",
    defaultTeams: 0,
    minTeams: 0,
    maxTeams: 0,
    palette: ["#e84a5f", "#f7d47c", "#141829"],
    tagline: "Build hydraulic Grip PSI and drop the swinging chrome claw to hoist the Crown Relic!"
  },
  pinball_fever: {
    id: "pinball_fever",
    name: "Pinball Fever Cabinet",
    category: "coop",
    batch: "A",
    pipeline: "BRUSHED_TACTILE_DIORAMA",
    icon: "pinball",
    defaultTeams: 0,
    minTeams: 0,
    maxTeams: 0,
    palette: ["#2b7de0", "#f7d47c", "#141829"],
    tagline: "Plunge gleaming chrome spheres into pop-bumpers to ignite 10-ball Multiball Fever!"
  },

  // --- SOLO ARENA (1 MODE) ---
  spin_top_royale: {
    id: "spin_top_royale",
    name: "Spin-Top Arena Royale",
    category: "solo",
    batch: "A",
    pipeline: "NEON_HYPER_ARCADE",
    icon: "spintop",
    defaultTeams: 0,
    minTeams: 0,
    maxTeams: 0,
    palette: ["#14c2e8", "#fad02c", "#0b091e"],
    tagline: "Charge gyro RPM to knock rivals into Ghost Orbit as the sky-ring shrinks!"
  }
});

export function isBatchAMode(modeId) {
  return Object.prototype.hasOwnProperty.call(BATCH_A_MODES, modeId);
}

export function initBatchAModeState(modeId, base) {
  switch (modeId) {
    case "prism_relay":
      return { ...base, mirror_a: 1, mirror_b: 1, charge_a: 0, charge_b: 0, splitter_a: false, splitter_b: false, crack_a: 0, crack_b: 0 };
    case "neon_domino":
      return { ...base, domino_a: 0, domino_b: 0, gap_a: 0, gap_b: 0, impulse_a: 0, impulse_b: 0 };
    case "cyber_sumo":
      return { ...base, puck_pos: 0, mass_a: 50, mass_b: 50, round_force_a: 0, round_force_b: 0 };
    case "sandcastle_tide":
      return { ...base, wall_a: 100, wall_b: 100, wave_a: 0, wave_b: 0, crabs_a: 0, crabs_b: 0 };
    case "torch_relay":
      return { ...base, lap_a: 0, lap_b: 0, speed_a: 50, speed_b: 50, bearer_a: "", bearer_b: "" };
    case "origami_fold":
      return { ...base, fold_a: 0, fold_b: 0, crumple_a: 0, crumple_b: 0, dragons_a: 0, dragons_b: 0 };
    case "shadowbox_puppet":
      return { ...base, pearl_pos: 0, tangle_a: 0, tangle_b: 0 };
    case "scrap_magnet":
      return { ...base, magnet_a: 20, magnet_b: 20, pins_a: 0, pins_b: 0 };
    case "grand_seesaw":
      return { ...base, tilt_deg: 0, torque_a: 0, torque_b: 0, weights_dropped: [] };
    case "kite_duel":
      return { ...base, kite_a: 45, kite_b: 45, squall_active: false };
    case "clockwork_vault":
      return { ...base, rings_locked: 0, target_rings: 5, alarm_pct: 0, round_correct: 0, round_answered: 0 };
    case "lighthouse_fog":
      return { ...base, beam_wattage: 55, ship_progress: 0, target_progress: 100, round_correct: 0, round_answered: 0 };
    case "blackout_skyline":
      return { ...base, districts_lit: 0, target_districts: 6, grid_charge: 0, faults: 0, round_correct: 0, round_answered: 0 };
    case "abyssal_flare":
      return { ...base, depth_m: 200, target_depth: 1000, hull_hp: 100, shadow_dist: 60, round_correct: 0, round_answered: 0 };
    case "midnight_orchestra":
      return { ...base, sections_awake: 1, target_sections: 6, harmony_pct: 60, round_correct: 0, round_answered: 0 };
    case "ant_picnic":
      return { ...base, food_progress: 0, slices_hauled: 0, target_slices: 5, shadow_close: 15, round_correct: 0, round_answered: 0 };
    case "chameleon_stealth":
      return { ...base, pattern_id: 0, camo_match: 50, owl_alert: 0, stealth_clears: 0, round_correct: 0, round_answered: 0 };
    case "mega_claw":
      return { ...base, grip_psi: 35, capsules_won: 0, crown_hoisted: false, claw_dropping: false, round_correct: 0, round_answered: 0 };
    case "pinball_fever":
      return { ...base, jackpot_pts: 0, target_pts: 2500, multiball: 1, tilt_warn: false, letters_lit: 1, round_correct: 0, round_answered: 0 };
    case "spin_top_royale":
      return { ...base, ring_radius: 100, rpm_by_player: {}, ghost_orbit: {}, streak_in_ghost: {} };
    default:
      return base;
  }
}

export function prepareBatchAModeRound(modeState, ctx = {}, nowMs = Date.now(), pushModeEvent) {
  const modeId = modeState.mode_id;
  const itemIndex = Number(ctx.itemIndex) || 0;
  modeState.round_correct = 0;
  modeState.round_answered = 0;

  if (modeId === "cyber_sumo") {
    modeState.round_force_a = 0;
    modeState.round_force_b = 0;
  } else if (modeId === "sandcastle_tide") {
    modeState.wave_a = 0;
    modeState.wave_b = 0;
  } else if (modeId === "shadowbox_puppet") {
    modeState.stance_votes_a = { crane_high: 0, tiger_mid: 0, serpent_low: 0 };
    modeState.stance_votes_b = { crane_high: 0, tiger_mid: 0, serpent_low: 0 };
  } else if (modeId === "ant_picnic") {
    modeState.trail_votes = { shortcut_log: 0, grass_cover: 0 };
  } else if (modeId === "chameleon_stealth") {
    modeState.pattern_id = itemIndex % 4;
    modeState.camo_match = 35;
  } else if (modeId === "mega_claw") {
    modeState.claw_dropping = false;
  } else if (modeId === "pinball_fever") {
    modeState.tilt_warn = false;
  } else if (modeId === "spin_top_royale") {
    modeState.ring_radius = Math.max(48, 100 - itemIndex * 6);
  }
  pushModeEvent(modeState, "batch_a_round_ready", { round_index: itemIndex }, nowMs);
  return modeState;
}

export function applyBatchAModeAnswer(modeState, ctx = {}, nowMs = Date.now(), pushModeEvent) {
  const modeId = modeState.mode_id;
  const teamId = ctx.teamId === "B" ? "B" : "A";
  const isA = teamId === "A";
  const isCorrect = Boolean(ctx.isCorrect);
  const streak = Number(ctx.nextStreak) || 0;
  const elapsedMs = Math.max(0, Number(ctx.elapsedMs) || 0);
  const limitMs = Math.max(5000, Number(ctx.limitMs) || 20000);
  const fast = elapsedMs <= limitMs * 0.45;
  const recklessFast = !isCorrect && elapsedMs < 2000;
  const loginKey = String(ctx.loginId || "").toLowerCase();
  const displayName = String(ctx.displayName || ctx.loginId || "Player");

  let bonusPoints = 0;
  modeState.round_answered = (Number(modeState.round_answered) || 0) + 1;
  if (isCorrect) modeState.round_correct = (Number(modeState.round_correct) || 0) + 1;

  switch (modeId) {
    case "prism_relay": {
      if (isCorrect) {
        const keyM = isA ? "mirror_a" : "mirror_b";
        const keyC = isA ? "charge_a" : "charge_b";
        modeState[keyM] = clamp((Number(modeState[keyM]) || 1) + 1, 1, 6);
        const gain = (streak >= 3 && fast ? 18 : 11);
        if (streak >= 3 && fast) {
          modeState[isA ? "splitter_a" : "splitter_b"] = true;
          bonusPoints += 35;
        }
        modeState[keyC] = clamp((Number(modeState[keyC]) || 0) + gain, 0, 100);
        pushModeEvent(modeState, "prism_align", { team: teamId, charge: modeState[keyC], splitter: streak >= 3 }, nowMs);
        if (modeState[keyC] >= 100 && !modeState.climax_winner) {
          modeState.climax_winner = teamId;
          modeState.climax_reason = `${isA ? "Ruby" : "Cyan"} Prism energised the Central Crystal Core!`;
        }
      } else {
        const keyC = isA ? "charge_a" : "charge_b";
        modeState[keyC] = clamp((Number(modeState[keyC]) || 0) - 8, 0, 100);
        modeState[isA ? "crack_a" : "crack_b"] = (Number(modeState[isA ? "crack_a" : "crack_b"]) || 0) + 1;
        pushModeEvent(modeState, "prism_crack", { team: teamId }, nowMs);
      }
      break;
    }

    case "neon_domino": {
      const gapKey = isA ? "gap_a" : "gap_b";
      const domKey = isA ? "domino_a" : "domino_b";
      if (isCorrect) {
        if ((Number(modeState[gapKey]) || 0) > 0) {
          modeState[gapKey] -= 1;
          pushModeEvent(modeState, "domino_repair", { team: teamId }, nowMs);
        } else {
          const step = fast ? 2 : 1;
          modeState[domKey] = clamp((Number(modeState[domKey]) || 0) + step, 0, 12);
          if (fast) bonusPoints += 25;
          pushModeEvent(modeState, "domino_raise", { team: teamId, count: modeState[domKey], impulse: fast }, nowMs);
          if (modeState[domKey] >= 12 && !modeState.climax_winner) {
            modeState.climax_winner = teamId;
            modeState.climax_reason = `${isA ? "Magenta" : "Cyan"} Domino Chain struck the Brass Gong!`;
            pushModeEvent(modeState, "domino_gong_hit", { team: teamId }, nowMs);
          }
        }
      } else {
        modeState[gapKey] = clamp((Number(modeState[gapKey]) || 0) + 1, 0, 3);
        pushModeEvent(modeState, "domino_gap", { team: teamId }, nowMs);
      }
      break;
    }

    case "cyber_sumo": {
      const mKey = isA ? "mass_a" : "mass_b";
      const fKey = isA ? "round_force_a" : "round_force_b";
      if (isCorrect) {
        modeState[mKey] = clamp((Number(modeState[mKey]) || 50) + (fast ? 9 : 6), 20, 140);
        modeState[fKey] = (Number(modeState[fKey]) || 0) + (fast ? 16 : 10);
        pushModeEvent(modeState, "sumo_charge", { team: teamId, mass: modeState[mKey] }, nowMs);
      } else {
        modeState[mKey] = clamp((Number(modeState[mKey]) || 50) - 6, 20, 140);
        pushModeEvent(modeState, "sumo_vent", { team: teamId }, nowMs);
      }
      break;
    }

    case "sandcastle_tide": {
      const myWall = isA ? "wall_a" : "wall_b";
      const myWave = isA ? "wave_a" : "wave_b";
      if (isCorrect) {
        modeState[myWall] = clamp((Number(modeState[myWall]) || 100) + 6, 0, 120);
        modeState[myWave] = (Number(modeState[myWave]) || 0) + (fast ? 14 : 9);
        pushModeEvent(modeState, "sand_pack", { team: teamId }, nowMs);
      } else if (recklessFast) {
        modeState[myWall] = clamp((Number(modeState[myWall]) || 100) - 10, 0, 120);
        modeState[isA ? "crabs_a" : "crabs_b"] = (Number(modeState[isA ? "crabs_a" : "crabs_b"]) || 0) + 1;
        pushModeEvent(modeState, "crab_leak", { team: teamId, player: displayName }, nowMs);
      }
      break;
    }

    case "torch_relay": {
      const lapKey = isA ? "lap_a" : "lap_b";
      const spdKey = isA ? "speed_a" : "speed_b";
      const brKey = isA ? "bearer_a" : "bearer_b";
      if (!modeState[brKey]) modeState[brKey] = displayName;
      if (isCorrect) {
        const isBearer = modeState[brKey] === displayName;
        const boost = isBearer ? 14 : 8;
        modeState[spdKey] = clamp((Number(modeState[spdKey]) || 50) + boost, 25, 130);
        modeState[lapKey] = clamp((Number(modeState[lapKey]) || 0) + boost, 0, 100);
        if (isBearer) bonusPoints += 30;
        pushModeEvent(modeState, "torch_boost", { team: teamId, lap: modeState[lapKey] }, nowMs);
        if (modeState[lapKey] >= 100 && !modeState.climax_winner) {
          modeState.climax_winner = teamId;
          modeState.climax_reason = `${isA ? "Blaze" : "Volt"} Runners broke the photo-finish tape!`;
        }
      } else {
        modeState[spdKey] = clamp((Number(modeState[spdKey]) || 50) - 10, 25, 130);
        pushModeEvent(modeState, "hurdle_stumble", { team: teamId }, nowMs);
      }
      break;
    }

    case "origami_fold": {
      const crKey = isA ? "crumple_a" : "crumple_b";
      const fdKey = isA ? "fold_a" : "fold_b";
      if (isCorrect) {
        if ((Number(modeState[crKey]) || 0) > 0) {
          modeState[crKey] -= 1;
          pushModeEvent(modeState, "origami_smooth", { team: teamId }, nowMs);
        } else {
          modeState[fdKey] = clamp((Number(modeState[fdKey]) || 0) + 1, 0, 12);
          pushModeEvent(modeState, "origami_crease", { team: teamId, fold: modeState[fdKey] }, nowMs);
          if (modeState[fdKey] >= 12 && !modeState.climax_winner) {
            modeState[isA ? "dragons_a" : "dragons_b"] += 1;
            modeState.climax_winner = teamId;
            modeState.climax_reason = `${isA ? "Vermilion" : "Jade"} Paper Dragon took flight!`;
          }
        }
      } else {
        modeState[crKey] = clamp((Number(modeState[crKey]) || 0) + 1, 0, 3);
        pushModeEvent(modeState, "origami_crumple", { team: teamId }, nowMs);
      }
      break;
    }

    case "shadowbox_puppet": {
      const dir = isA ? -1 : 1;
      if (isCorrect) {
        const push = fast ? 15 : 9;
        modeState.pearl_pos = clamp((Number(modeState.pearl_pos) || 0) + dir * push, -100, 100);
        if (fast) bonusPoints += 25;
        pushModeEvent(modeState, "lantern_parry", { team: teamId, pearl_pos: modeState.pearl_pos, flare: fast }, nowMs);
        if (Math.abs(modeState.pearl_pos) >= 100 && !modeState.climax_winner) {
          modeState.climax_winner = modeState.pearl_pos <= -100 ? "A" : "B";
          modeState.climax_reason = `${isA ? "Phoenix" : "Dragon"} Shadow Warrior claimed the Jade Pearl!`;
        }
      } else {
        modeState[isA ? "tangle_a" : "tangle_b"] = 1;
        pushModeEvent(modeState, "rod_tangle", { team: teamId }, nowMs);
      }
      break;
    }

    case "scrap_magnet": {
      const mgKey = isA ? "magnet_a" : "magnet_b";
      if (isCorrect) {
        modeState[mgKey] = clamp((Number(modeState[mgKey]) || 20) + (fast ? 12 : 8), 10, 100);
        pushModeEvent(modeState, "magnet_accrete", { team: teamId, size: modeState[mgKey] }, nowMs);
        if (modeState[mgKey] >= 100 && !modeState.climax_winner) {
          modeState.climax_winner = teamId;
          modeState.climax_reason = `${isA ? "Crimson" : "Cobalt"} Electromagnet bowled a giant workshop strike!`;
        }
      } else {
        modeState[mgKey] = clamp((Number(modeState[mgKey]) || 20) - 6, 10, 100);
        pushModeEvent(modeState, "magnet_repel", { team: teamId }, nowMs);
      }
      break;
    }

    case "grand_seesaw": {
      // Dropping weights onto RIVAL's side tips plank toward rival (+ for B, - for A)
      const weights = ["duck", "watermelon", "piano", "anvil"];
      const wKind = streak >= 3 ? "anvil" : fast ? "piano" : weights[streak % 2];
      const mass = wKind === "anvil" ? 16 : wKind === "piano" ? 12 : wKind === "watermelon" ? 8 : 5;
      if (isCorrect) {
        const dir = isA ? 1 : -1;
        modeState.tilt_deg = clamp((Number(modeState.tilt_deg) || 0) + dir * mass * 0.75, -35, 35);
        pushModeEvent(modeState, "seesaw_drop", { team: teamId, target: isA ? "B" : "A", weight: wKind, tilt_deg: modeState.tilt_deg }, nowMs);
        if (Math.abs(modeState.tilt_deg) >= 35 && !modeState.climax_winner) {
          modeState.climax_winner = modeState.tilt_deg >= 35 ? "A" : "B";
          modeState.climax_reason = "Rival side tipped straight into the circus foam pit!";
        }
      } else if (recklessFast) {
        const selfDir = isA ? -1 : 1;
        modeState.tilt_deg = clamp((Number(modeState.tilt_deg) || 0) + selfDir * 9, -35, 35);
        pushModeEvent(modeState, "seesaw_misfire", { team: teamId, weight: "anvil", tilt_deg: modeState.tilt_deg }, nowMs);
      }
      break;
    }

    case "kite_duel": {
      const kKey = isA ? "kite_a" : "kite_b";
      const oppKey = isA ? "kite_b" : "kite_a";
      if (isCorrect) {
        modeState[kKey] = clamp((Number(modeState[kKey]) || 45) + (fast ? 10 : 7), 10, 100);
        if (streak >= 3) {
          modeState.squall_active = true;
          modeState[oppKey] = clamp((Number(modeState[oppKey]) || 45) - 6, 10, 100);
          bonusPoints += 30;
          pushModeEvent(modeState, "kite_squall_cut", { team: teamId }, nowMs);
        } else {
          pushModeEvent(modeState, "kite_climb", { team: teamId, alt: modeState[kKey] }, nowMs);
        }
        if (modeState[kKey] >= 100 && !modeState.climax_winner) {
          modeState.climax_winner = teamId;
          modeState.climax_reason = `${isA ? "Sunburst" : "Zephyr"} Kite crowned the coastal ridge zenith!`;
        }
      } else {
        modeState[kKey] = clamp((Number(modeState[kKey]) || 45) - 6, 10, 100);
      }
      break;
    }

    // --- CO-OP LIVE FEEDBACK ---
    case "clockwork_vault":
      if (!isCorrect) {
        modeState.alarm_pct = clamp((Number(modeState.alarm_pct) || 0) + 7, 0, 100);
        pushModeEvent(modeState, "vault_pin_rattle", { alarm_pct: modeState.alarm_pct }, nowMs);
      } else {
        pushModeEvent(modeState, "vault_gear_tick", {}, nowMs);
      }
      break;

    case "lighthouse_fog":
      modeState.beam_wattage = clamp((Number(modeState.beam_wattage) || 55) + (isCorrect ? 6 : -5), 15, 100);
      pushModeEvent(modeState, isCorrect ? "fresnel_polish" : "salt_spray_glare", { wattage: modeState.beam_wattage }, nowMs);
      break;

    case "blackout_skyline":
      if (isCorrect) {
        modeState.grid_charge = clamp((Number(modeState.grid_charge) || 0) + 14, 0, 100);
        if (modeState.grid_charge >= 100) {
          modeState.grid_charge = 0;
          modeState.districts_lit = clamp((Number(modeState.districts_lit) || 0) + 1, 0, 6);
          pushModeEvent(modeState, "district_energized", { districts_lit: modeState.districts_lit }, nowMs);
          if (modeState.districts_lit >= 6 && !modeState.climax_winner) {
            modeState.climax_winner = "coop_win";
            modeState.climax_reason = "All 6 metropolis skyline districts restored to full power!";
          }
        } else {
          pushModeEvent(modeState, "relay_arc", { grid_charge: modeState.grid_charge }, nowMs);
        }
      } else {
        modeState.faults = (Number(modeState.faults) || 0) + 1;
        pushModeEvent(modeState, "transformer_fault", {}, nowMs);
      }
      break;

    case "abyssal_flare":
      if (isCorrect) {
        modeState.shadow_dist = clamp((Number(modeState.shadow_dist) || 60) + 5, 15, 100);
        pushModeEvent(modeState, "sonar_pulse", {}, nowMs);
      } else {
        modeState.shadow_dist = clamp((Number(modeState.shadow_dist) || 60) - 7, 10, 100);
        pushModeEvent(modeState, "floodlight_dim", {}, nowMs);
      }
      break;

    case "midnight_orchestra":
      if (isCorrect) {
        modeState.harmony_pct = clamp((Number(modeState.harmony_pct) || 60) + 6, 0, 100);
        pushModeEvent(modeState, "note_spark", { sections_awake: modeState.sections_awake }, nowMs);
      } else {
        modeState.harmony_pct = clamp((Number(modeState.harmony_pct) || 60) - 6, 0, 100);
        pushModeEvent(modeState, "sour_note", {}, nowMs);
      }
      break;

    case "ant_picnic":
      if (isCorrect) {
        modeState.food_progress = clamp((Number(modeState.food_progress) || 0) + 15, 0, 100);
        if (modeState.food_progress >= 100) {
          modeState.food_progress = 0;
          modeState.slices_hauled = (Number(modeState.slices_hauled) || 0) + 1;
          pushModeEvent(modeState, "picnic_slice_stored", { slices_hauled: modeState.slices_hauled }, nowMs);
          if (modeState.slices_hauled >= (Number(modeState.target_slices) || 5) && !modeState.climax_winner) {
            modeState.climax_winner = "coop_win";
            modeState.climax_reason = "The Ant Colony hauled the entire strawberry shortcake feast underground!";
          }
        } else {
          pushModeEvent(modeState, "ant_march", {}, nowMs);
        }
      } else {
        modeState.shadow_close = clamp((Number(modeState.shadow_close) || 15) + 8, 0, 100);
        pushModeEvent(modeState, "ant_crumb_scatter", {}, nowMs);
      }
      break;

    case "chameleon_stealth":
      if (isCorrect) {
        modeState.camo_match = clamp((Number(modeState.camo_match) || 35) + 12, 0, 100);
        pushModeEvent(modeState, "camo_blend", { camo_match: modeState.camo_match }, nowMs);
      } else {
        modeState.owl_alert = clamp((Number(modeState.owl_alert) || 0) + 9, 0, 100);
        pushModeEvent(modeState, "pollen_sneeze", { owl_alert: modeState.owl_alert }, nowMs);
      }
      break;

    case "mega_claw":
      if (isCorrect) {
        modeState.grip_psi = clamp((Number(modeState.grip_psi) || 35) + 9, 10, 100);
        pushModeEvent(modeState, "claw_psi_build", { grip_psi: modeState.grip_psi }, nowMs);
      } else {
        modeState.grip_psi = clamp((Number(modeState.grip_psi) || 35) - 7, 10, 100);
        pushModeEvent(modeState, "claw_valve_slip", {}, nowMs);
      }
      break;

    case "pinball_fever":
      if (isCorrect) {
        if (streak >= 3) modeState.multiball = clamp((Number(modeState.multiball) || 1) + 2, 1, 12);
        const pts = (fast ? 140 : 90) * Math.min(4, Number(modeState.multiball) || 1);
        modeState.jackpot_pts = (Number(modeState.jackpot_pts) || 0) + pts;
        modeState.letters_lit = clamp(1 + Math.floor(modeState.jackpot_pts / 420), 1, 5);
        pushModeEvent(modeState, "pinball_bumper_hit", { pts, multiball: modeState.multiball }, nowMs);
        if (modeState.jackpot_pts >= (Number(modeState.target_pts) || 2500) && !modeState.climax_winner) {
          modeState.climax_winner = "coop_win";
          modeState.climax_reason = "FEVER JACKPOT UNLOCKED! Multiball Wizard Score achieved!";
        }
      } else {
        modeState.tilt_warn = true;
        pushModeEvent(modeState, "pinball_tilt_warn", {}, nowMs);
      }
      break;

    case "spin_top_royale": {
      modeState.rpm_by_player = modeState.rpm_by_player || {};
      modeState.ghost_orbit = modeState.ghost_orbit || {};
      modeState.streak_in_ghost = modeState.streak_in_ghost || {};
      const curRpm = Number(modeState.rpm_by_player[loginKey]) ?? 60;

      if (modeState.ghost_orbit[loginKey]) {
        if (isCorrect) {
          modeState.streak_in_ghost[loginKey] = (Number(modeState.streak_in_ghost[loginKey]) || 0) + 1;
          if (modeState.streak_in_ghost[loginKey] >= 2) {
            delete modeState.ghost_orbit[loginKey];
            modeState.streak_in_ghost[loginKey] = 0;
            modeState.rpm_by_player[loginKey] = 75;
            bonusPoints += 40;
            pushModeEvent(modeState, "spintop_slingshot_return", { player: displayName }, nowMs);
          }
        } else {
          modeState.streak_in_ghost[loginKey] = 0;
        }
      } else if (isCorrect) {
        modeState.rpm_by_player[loginKey] = clamp(curRpm + (fast ? 18 : 11), 20, 120);
        if (fast) bonusPoints += 25;
        pushModeEvent(modeState, "spintop_clash", { player: displayName, rpm: modeState.rpm_by_player[loginKey] }, nowMs);
      } else {
        const nextRpm = curRpm - 22;
        if (nextRpm <= 15) {
          modeState.ghost_orbit[loginKey] = true;
          modeState.rpm_by_player[loginKey] = 25;
          pushModeEvent(modeState, "spintop_ring_out", { player: displayName }, nowMs);
        } else {
          modeState.rpm_by_player[loginKey] = nextRpm;
        }
      }
      break;
    }

    default:
      break;
  }

  return {
    bonusPoints,
    modeFeedback: { mode_id: modeId, bonus_points: bonusPoints }
  };
}

export function resolveBatchAModeRound(modeState, ctx = {}, nowMs = Date.now(), pushModeEvent) {
  const modeId = modeState.mode_id;
  const players = Array.isArray(ctx.players) ? ctx.players : [];
  const accPct = modeState.round_answered > 0
    ? Math.round((modeState.round_correct / modeState.round_answered) * 100)
    : 0;

  if (modeId === "cyber_sumo") {
    const net = (Number(modeState.round_force_a) || 0) - (Number(modeState.round_force_b) || 0);
    modeState.puck_pos = clamp((Number(modeState.puck_pos) || 0) + clamp(net, -34, 34), -100, 100);
    pushModeEvent(modeState, "sumo_slam", { puck_pos: modeState.puck_pos, net }, nowMs);
    if (Math.abs(modeState.puck_pos) >= 100 && !modeState.climax_winner) {
      modeState.climax_winner = modeState.puck_pos >= 100 ? "A" : "B";
      modeState.climax_reason = `${modeState.puck_pos >= 100 ? "Solar" : "Ion"} Hover-Puck blasted its rival out of the ring!`;
    }
  } else if (modeId === "sandcastle_tide") {
    modeState.wall_b = clamp((Number(modeState.wall_b) || 100) - Math.round((Number(modeState.wave_a) || 0) * 0.8), 0, 120);
    modeState.wall_a = clamp((Number(modeState.wall_a) || 100) - Math.round((Number(modeState.wave_b) || 0) * 0.8), 0, 120);
    pushModeEvent(modeState, "tide_surge", { wall_a: modeState.wall_a, wall_b: modeState.wall_b }, nowMs);
    if ((modeState.wall_a <= 0 || modeState.wall_b <= 0) && !modeState.climax_winner) {
      modeState.climax_winner = modeState.wall_b <= 0 ? "A" : "B";
      modeState.climax_reason = "Surging high tide toppled the rival Sandcastle Flag Tower!";
    }
  } else if (modeId === "shadowbox_puppet") {
    const pickTop = (votes) => {
      const v = votes || {};
      let best = "";
      let max = 0;
      for (const k of ["crane_high", "tiger_mid", "serpent_low"]) {
        const n = Number(v[k]) || 0;
        if (n > max) {
          max = n;
          best = k;
        }
      }
      return best;
    };
    const stA = pickTop(modeState.stance_votes_a);
    const stB = pickTop(modeState.stance_votes_b);
    if (stA && stB && stA !== stB) {
      // Crane beats Serpent; Serpent beats Tiger; Tiger beats Crane
      const aWins =
        (stA === "crane_high" && stB === "serpent_low") ||
        (stA === "serpent_low" && stB === "tiger_mid") ||
        (stA === "tiger_mid" && stB === "crane_high");
      const shift = aWins ? -18 : 18;
      modeState.pearl_pos = clamp((Number(modeState.pearl_pos) || 0) + shift, -100, 100);
      pushModeEvent(
        modeState,
        "shadow_stance_clash",
        { stance_a: stA, stance_b: stB, winner: aWins ? "A" : "B", pearl_pos: modeState.pearl_pos },
        nowMs
      );
      if (Math.abs(modeState.pearl_pos) >= 100 && !modeState.climax_winner) {
        modeState.climax_winner = modeState.pearl_pos <= -100 ? "A" : "B";
        modeState.climax_reason = `${aWins ? "Phoenix" : "Dragon"} Shadow Warrior out-bluffed its rival for the Jade Pearl!`;
      }
    }
    modeState.stance_votes_a = { crane_high: 0, tiger_mid: 0, serpent_low: 0 };
    modeState.stance_votes_b = { crane_high: 0, tiger_mid: 0, serpent_low: 0 };
  } else if (modeId === "torch_relay" && players.length > 0) {
    // Rotate active Torchbearer on each squad for the next leg
    const teamA = players.filter((p) => p.team_id === "A");
    const teamB = players.filter((p) => p.team_id === "B");
    const rIdx = (Number(ctx.itemIndex) || 0) + 1;
    if (teamA.length) modeState.bearer_a = teamA[rIdx % teamA.length].display_name || teamA[0].login_id;
    if (teamB.length) modeState.bearer_b = teamB[rIdx % teamB.length].display_name || teamB[0].login_id;
    pushModeEvent(modeState, "torch_handoff", { bearer_a: modeState.bearer_a, bearer_b: modeState.bearer_b }, nowMs);
  } else if (modeId === "clockwork_vault") {
    if (accPct >= 68) {
      modeState.rings_locked = clamp((Number(modeState.rings_locked) || 0) + 1, 0, 5);
      pushModeEvent(modeState, "vault_ring_locked", { rings_locked: modeState.rings_locked }, nowMs);
      if (modeState.rings_locked >= 5 && !modeState.climax_winner) {
        modeState.climax_winner = "coop_win";
        modeState.climax_reason = "All 5 Steampunk Tumbler Rings aligned — the Gold Vault swung open!";
      }
    } else {
      modeState.alarm_pct = clamp((Number(modeState.alarm_pct) || 0) + 18, 0, 100);
      if (modeState.alarm_pct >= 100 && !modeState.climax_winner) {
        modeState.climax_winner = "coop_loss";
        modeState.climax_reason = "Vault Security Alarm hit 100% lockdown!";
      }
    }
  } else if (modeId === "lighthouse_fog") {
    if (accPct >= 65) {
      modeState.ship_progress = clamp((Number(modeState.ship_progress) || 0) + 22, 0, 100);
      pushModeEvent(modeState, "ship_channel_clear", { ship_progress: modeState.ship_progress }, nowMs);
      if (modeState.ship_progress >= 100 && !modeState.climax_winner) {
        modeState.climax_winner = "coop_win";
        modeState.climax_reason = "Fresnel Fogbreak guided the vessel safely into harbour!";
      }
    }
  } else if (modeId === "abyssal_flare") {
    if (accPct >= 65) {
      modeState.depth_m = clamp((Number(modeState.depth_m) || 200) + 160, 200, 1000);
      modeState.shadow_dist = 85;
      pushModeEvent(modeState, "abyssal_flare_launch", { depth_m: modeState.depth_m }, nowMs);
      if (modeState.depth_m >= 1000 && !modeState.climax_winner) {
        modeState.climax_winner = "coop_win";
        modeState.climax_reason = "Diving Bell reached the 1,000m Bioluminescent Trench Floor!";
      }
    } else {
      modeState.hull_hp = clamp((Number(modeState.hull_hp) || 100) - 20, 0, 100);
      if (modeState.hull_hp <= 0 && !modeState.climax_winner) {
        modeState.climax_winner = "coop_loss";
        modeState.climax_reason = "Trench tentacles breached the Diving Bell hull!";
      }
    }
  } else if (modeId === "midnight_orchestra") {
    if (accPct >= 65) {
      modeState.sections_awake = clamp((Number(modeState.sections_awake) || 1) + 1, 1, 6);
      pushModeEvent(modeState, "orchestra_section_awake", { sections_awake: modeState.sections_awake }, nowMs);
      if (modeState.sections_awake >= 6 && !modeState.climax_winner && ctx.isFinalItem) {
        modeState.climax_winner = "coop_win";
        modeState.climax_reason = "Full 6-Stem Grand Symphony awakened in thunderous harmony!";
      }
    }
  } else if (modeId === "chameleon_stealth") {
    if ((Number(modeState.camo_match) || 0) >= 70 || accPct >= 68) {
      modeState.stealth_clears = (Number(modeState.stealth_clears) || 0) + 1;
      pushModeEvent(modeState, "owl_sweep_evaded", { stealth_clears: modeState.stealth_clears }, nowMs);
      if (modeState.stealth_clears >= 5 && !modeState.climax_winner) {
        modeState.climax_winner = "coop_win";
        modeState.climax_reason = "Chameleon vanished cleanly past every Mechanical Owl scan!";
      }
    } else {
      modeState.owl_alert = clamp((Number(modeState.owl_alert) || 0) + 25, 0, 100);
      pushModeEvent(modeState, "owl_alert_spike", { owl_alert: modeState.owl_alert }, nowMs);
    }
  } else if (modeId === "mega_claw") {
    const qNum = (Number(ctx.itemIndex) || 0) + 1;
    if (qNum % 3 === 0 || ctx.isFinalItem || (Number(modeState.grip_psi) || 0) >= 85) {
      modeState.claw_dropping = true;
      modeState.capsules_won = (Number(modeState.capsules_won) || 0) + 1;
      if ((Number(modeState.grip_psi) || 0) >= 75) {
        modeState.crown_hoisted = true;
        if (!modeState.climax_winner) {
          modeState.climax_winner = "coop_win";
          modeState.climax_reason = "Hydraulic Claw hoisted the Sleeping Crown Relic!";
        }
      }
      pushModeEvent(modeState, "claw_drop_hoist", { capsules_won: modeState.capsules_won, crown: modeState.crown_hoisted }, nowMs);
    }
  }
  return modeState;
}

function claimBatchABeat2Slot(modeState, loginKey) {
  if (!modeState || typeof modeState !== "object") return false;
  const lk = String(loginKey || "").trim().toLowerCase();
  if (!lk) return true;
  const roundKey = Number(modeState.beats?.round ?? modeState.round_index ?? 0);
  if (modeState.beat2_applied_round !== roundKey) {
    modeState.beat2_applied_round = roundKey;
    modeState.beat2_applied_players = {};
  }
  modeState.beat2_applied_players = modeState.beat2_applied_players || {};
  if (modeState.beat2_applied_players[lk]) return false;
  if (Object.keys(modeState.beat2_applied_players).length < 80) {
    modeState.beat2_applied_players[lk] = 1;
  }
  return true;
}

function defaultPushBatchAEvent(modeState, type, payload, nowMs) {
  const nextSeq = (Number(modeState.event_seq) || 0) + 1;
  modeState.event_seq = nextSeq;
  const list = Array.isArray(modeState.events) ? modeState.events : [];
  list.push({ seq: nextSeq, type, ts: nowMs, ...payload });
  if (list.length > 36) list.splice(0, list.length - 36);
  modeState.events = list;
}

// Applies Batch A (#18-#37) Beat 2 Action Toy & Wrong-Answer Recovery Chore mutations directly to modeState.
// Guarded by once-per-player-per-round idempotency and compact per-round state pruning for D1 safety.
export function applyBatchABeatEffect(
  modeState,
  { player = null, branch = "toy", detail = {}, payload = {}, swing = false, nowMs = Date.now() } = {},
  pushModeEvent = defaultPushBatchAEvent
) {
  if (!modeState || typeof modeState !== "object") return { applied: false };
  const modeId = String(modeState.mode_id || "");
  if (!isBatchAMode(modeId)) return { applied: false };
  const loginKey = String(player?.login_id || "").trim().toLowerCase();
  if (!claimBatchABeat2Slot(modeState, loginKey)) {
    return { applied: false, duplicate: true };
  }

  const displayName = String(player?.display_name || player?.login_id || "Player").slice(0, 36);
  const teamId = player?.team_id === "B" ? "B" : "A";
  const isA = teamId === "A";
  const rivalId = isA ? "B" : "A";
  const choice = String(detail?.choice || "").toLowerCase();
  const prec = clamp(Number(detail?.precision) || 0, 0, 1);
  const mult = swing ? 2 : 1;
  const emit = typeof pushModeEvent === "function" ? pushModeEvent : defaultPushBatchAEvent;

  switch (modeId) {
    case "prism_relay": {
      const mKey = isA ? "mirror_a" : "mirror_b";
      const cKey = isA ? "charge_a" : "charge_b";
      const crKey = isA ? "crack_a" : "crack_b";
      const aKey = isA ? "angle_a" : "angle_b";
      if (branch === "toy") {
        const angle = choice === "tilt_left" ? -45 : choice === "tilt_right" ? 45 : 0;
        modeState[aKey] = angle;
        modeState[mKey] = clamp((Number(modeState[mKey]) || 1) + 1, 1, 6);
        const gain = Math.round((8 + prec * 10) * mult);
        modeState[cKey] = clamp((Number(modeState[cKey]) || 0) + gain, 0, 100);
        if (prec >= 0.75) modeState[isA ? "splitter_a" : "splitter_b"] = true;
        emit(modeState, "prism_beam_routed", { team: teamId, angle, charge: modeState[cKey] }, nowMs);
      } else {
        modeState[crKey] = Math.max(0, (Number(modeState[crKey]) || 0) - 1);
        modeState[cKey] = clamp((Number(modeState[cKey]) || 0) + 5, 0, 100);
        emit(modeState, "prism_lens_cleaned", { team: teamId, player: displayName }, nowMs);
      }
      break;
    }

    case "neon_domino": {
      const dKey = isA ? "domino_a" : "domino_b";
      const oppDKey = isA ? "domino_b" : "domino_a";
      const gKey = isA ? "gap_a" : "gap_b";
      const impKey = isA ? "impulse_a" : "impulse_b";
      if (branch === "toy") {
        if (choice === "bumper") {
          modeState[oppDKey] = clamp((Number(modeState[oppDKey]) || 0) - 1, 0, 12);
          modeState[dKey] = clamp((Number(modeState[dKey]) || 0) + 1, 0, 12);
          emit(modeState, "domino_bumper_hit", { from: teamId, to: rivalId, rival_count: modeState[oppDKey] }, nowMs);
        } else {
          const step = choice === "shortcut" && prec >= 0.45 ? 2 : 1;
          modeState[dKey] = clamp((Number(modeState[dKey]) || 0) + step, 0, 12);
          modeState[impKey] = (Number(modeState[impKey]) || 0) + 1;
          emit(modeState, "domino_branch_slotted", { team: teamId, branch: choice || "fast_loop", count: modeState[dKey] }, nowMs);
        }
        if (modeState[dKey] >= 12 && !modeState.climax_winner) {
          modeState.climax_winner = teamId;
          modeState.climax_reason = `${isA ? "Magenta" : "Cyan"} Domino Chain struck the Brass Gong!`;
          emit(modeState, "domino_gong_hit", { team: teamId }, nowMs);
        }
      } else {
        modeState[gKey] = Math.max(0, (Number(modeState[gKey]) || 0) - 1);
        emit(modeState, "domino_slab_steadied", { team: teamId, player: displayName }, nowMs);
      }
      break;
    }

    case "cyber_sumo": {
      const mKey = isA ? "mass_a" : "mass_b";
      const fKey = isA ? "round_force_a" : "round_force_b";
      const dir = isA ? 1 : -1;
      if (branch === "toy") {
        const vec = ["bull_rush", "feint_left", "feint_right"].includes(choice) ? choice : "bull_rush";
        const force = Math.round((8 + prec * 12) * (vec === "bull_rush" ? 1.15 : 1) * mult);
        modeState[fKey] = (Number(modeState[fKey]) || 0) + force;
        modeState[mKey] = clamp((Number(modeState[mKey]) || 50) + (vec !== "bull_rush" ? 6 : 4), 20, 150);
        modeState.puck_pos = clamp((Number(modeState.puck_pos) || 0) + dir * Math.round(force * 0.45), -100, 100);
        emit(modeState, "sumo_vector_slam", { team: teamId, vector: vec, force, puck_pos: modeState.puck_pos }, nowMs);
      } else {
        modeState[mKey] = clamp((Number(modeState[mKey]) || 50) + 5, 20, 150);
        emit(modeState, "sumo_boots_magnetised", { team: teamId, player: displayName }, nowMs);
      }
      break;
    }

    case "sandcastle_tide": {
      const wKey = isA ? "wall_a" : "wall_b";
      const wvKey = isA ? "wave_a" : "wave_b";
      const crKey = isA ? "crabs_a" : "crabs_b";
      if (branch === "toy") {
        if (choice === "moat") {
          modeState[wvKey] = (Number(modeState[wvKey]) || 0) + Math.round((12 + prec * 10) * mult);
          emit(modeState, "moat_channel_dug", { team: teamId, wave: modeState[wvKey] }, nowMs);
        } else if (choice === "shoo_crab") {
          modeState[crKey] = Math.max(0, (Number(modeState[crKey]) || 0) - 2);
          modeState[wKey] = clamp((Number(modeState[wKey]) || 100) + 6, 0, 120);
          emit(modeState, "crab_shooed", { team: teamId, crabs: modeState[crKey] }, nowMs);
        } else {
          modeState[wKey] = clamp((Number(modeState[wKey]) || 100) + Math.round((10 + prec * 8) * mult), 0, 120);
          emit(modeState, "battlement_packed", { team: teamId, wall: modeState[wKey] }, nowMs);
        }
      } else {
        modeState[wKey] = clamp((Number(modeState[wKey]) || 100) + 5, 0, 120);
        emit(modeState, "wet_sand_scooped", { team: teamId, player: displayName }, nowMs);
      }
      break;
    }

    case "torch_relay": {
      const lapKey = isA ? "lap_a" : "lap_b";
      const spdKey = isA ? "speed_a" : "speed_b";
      if (branch === "toy") {
        const surge = Math.round((7 + prec * 11) * mult);
        modeState[spdKey] = clamp((Number(modeState[spdKey]) || 50) + surge, 25, 140);
        modeState[lapKey] = clamp((Number(modeState[lapKey]) || 0) + surge, 0, 100);
        emit(modeState, "baton_pass_surge", { team: teamId, precision: prec, lap: modeState[lapKey] }, nowMs);
      } else {
        modeState[spdKey] = clamp((Number(modeState[spdKey]) || 50) + 5, 25, 140);
        modeState[lapKey] = clamp((Number(modeState[lapKey]) || 0) + 3, 0, 100);
        emit(modeState, "pennant_cheer_boost", { team: teamId, player: displayName }, nowMs);
      }
      break;
    }

    case "origami_fold": {
      const fdKey = isA ? "fold_a" : "fold_b";
      const crKey = isA ? "crumple_a" : "crumple_b";
      const drKey = isA ? "dragons_a" : "dragons_b";
      if (branch === "toy") {
        const seqLen = Array.isArray(detail?.sequence) ? detail.sequence.length : 0;
        const steps = prec >= 0.7 || seqLen >= 2 ? 2 : 1;
        modeState[fdKey] = clamp((Number(modeState[fdKey]) || 0) + steps, 0, 12);
        emit(modeState, "origami_crease_swiped", { team: teamId, fold: modeState[fdKey], precision: prec }, nowMs);
        if (modeState[fdKey] >= 12 && !modeState.climax_winner) {
          modeState[drKey] = (Number(modeState[drKey]) || 0) + 1;
          modeState.climax_winner = teamId;
          modeState.climax_reason = `${isA ? "Vermilion" : "Jade"} Paper Dragon took flight!`;
        }
      } else {
        modeState[crKey] = Math.max(0, (Number(modeState[crKey]) || 0) - 1);
        emit(modeState, "origami_wrinkle_smoothed", { team: teamId, player: displayName }, nowMs);
      }
      break;
    }

    case "shadowbox_puppet": {
      const dir = isA ? -1 : 1;
      const vKey = isA ? "stance_votes_a" : "stance_votes_b";
      const tKey = isA ? "tangle_a" : "tangle_b";
      if (branch === "toy") {
        const st = ["crane_high", "tiger_mid", "serpent_low"].includes(choice) ? choice : "crane_high";
        modeState[vKey] = modeState[vKey] || { crane_high: 0, tiger_mid: 0, serpent_low: 0 };
        modeState[vKey][st] = (Number(modeState[vKey][st]) || 0) + 1;
        modeState.pearl_pos = clamp((Number(modeState.pearl_pos) || 0) + dir * Math.round((6 + prec * 6) * mult), -100, 100);
        emit(modeState, "puppet_stance_locked", { team: teamId, stance: st, pearl_pos: modeState.pearl_pos }, nowMs);
      } else {
        modeState[tKey] = 0;
        modeState.pearl_pos = clamp((Number(modeState.pearl_pos) || 0) + dir * 3, -100, 100);
        emit(modeState, "lantern_wick_trimmed", { team: teamId, player: displayName }, nowMs);
      }
      break;
    }

    case "scrap_magnet": {
      const mgKey = isA ? "magnet_a" : "magnet_b";
      const oppKey = isA ? "magnet_b" : "magnet_a";
      const pinKey = isA ? "pins_a" : "pins_b";
      if (branch === "toy") {
        if (choice === "repel") {
          const shove = Math.round((7 + prec * 8) * mult);
          modeState[oppKey] = clamp((Number(modeState[oppKey]) || 20) - shove, 10, 100);
          modeState[mgKey] = clamp((Number(modeState[mgKey]) || 20) + 4, 10, 100);
          emit(modeState, "magnet_repel_pulse", { from: teamId, to: rivalId, rival_magnet: modeState[oppKey] }, nowMs);
        } else {
          const pull = Math.round((9 + prec * 10) * mult);
          modeState[mgKey] = clamp((Number(modeState[mgKey]) || 20) + pull, 10, 100);
          modeState[pinKey] = (Number(modeState[pinKey]) || 0) + 1;
          emit(modeState, "magnet_attract_sweep", { team: teamId, size: modeState[mgKey] }, nowMs);
        }
      } else {
        modeState[mgKey] = clamp((Number(modeState[mgKey]) || 20) + 5, 10, 100);
        emit(modeState, "coil_wound", { team: teamId, player: displayName }, nowMs);
      }
      break;
    }

    case "grand_seesaw": {
      const dir = isA ? 1 : -1;
      const tqKey = isA ? "torque_a" : "torque_b";
      if (branch === "toy") {
        const torque =
          choice === "melon_far" ? 7 + prec * 5 : choice === "balloon_lift" ? 6 + prec * 4 : 9 + prec * 6;
        const delta = torque * (swing ? 1.5 : 1);
        modeState[tqKey] = Math.round((Number(modeState[tqKey]) || 0) + delta);
        modeState.tilt_deg = clamp(Number(((Number(modeState.tilt_deg) || 0) + dir * delta * 0.65).toFixed(1)), -35, 35);
        modeState.weights_dropped = Array.isArray(modeState.weights_dropped) ? modeState.weights_dropped : [];
        modeState.weights_dropped.push({ team: teamId, item: choice || "piano_near" });
        if (modeState.weights_dropped.length > 12) {
          modeState.weights_dropped.splice(0, modeState.weights_dropped.length - 12);
        }
        emit(modeState, "seesaw_weight_placed", { team: teamId, item: choice || "piano_near", tilt_deg: modeState.tilt_deg }, nowMs);
      } else {
        modeState.tilt_deg = clamp(Number(((Number(modeState.tilt_deg) || 0) + dir * 2.5).toFixed(1)), -35, 35);
        emit(modeState, "fulcrum_bolt_tensioned", { team: teamId, player: displayName }, nowMs);
      }
      break;
    }

    case "kite_duel": {
      const kKey = isA ? "kite_a" : "kite_b";
      const oppKey = isA ? "kite_b" : "kite_a";
      if (branch === "toy") {
        if (choice === "dive_slice") {
          const cut = Math.round((7 + prec * 8) * mult);
          modeState[oppKey] = clamp((Number(modeState[oppKey]) || 45) - cut, 10, 100);
          modeState[kKey] = clamp((Number(modeState[kKey]) || 45) + 4, 10, 100);
          modeState.squall_active = true;
          emit(modeState, "kite_string_sliced", { from: teamId, to: rivalId, rival_alt: modeState[oppKey] }, nowMs);
        } else if (choice === "slack") {
          modeState.squall_active = false;
          modeState[kKey] = clamp((Number(modeState[kKey]) || 45) + 6, 10, 100);
          emit(modeState, "kite_slack_dodge", { team: teamId, alt: modeState[kKey] }, nowMs);
        } else {
          modeState[kKey] = clamp((Number(modeState[kKey]) || 45) + Math.round((8 + prec * 9) * mult), 10, 100);
          emit(modeState, "kite_thermal_climb", { team: teamId, alt: modeState[kKey] }, nowMs);
        }
      } else {
        modeState[kKey] = clamp((Number(modeState[kKey]) || 45) + 4, 10, 100);
        emit(modeState, "kite_spool_reeled", { team: teamId, player: displayName }, nowMs);
      }
      break;
    }

    case "clockwork_vault": {
      if (branch === "toy") {
        const gain = Math.round((22 + prec * 34) * mult);
        modeState.tumbler_charge = (Number(modeState.tumbler_charge) || 0) + gain;
        if (modeState.tumbler_charge >= 100) {
          modeState.tumbler_charge -= 100;
          modeState.rings_locked = clamp((Number(modeState.rings_locked) || 0) + 1, 0, modeState.target_rings || 5);
          emit(modeState, "vault_tumbler_clicked", { player: displayName, rings_locked: modeState.rings_locked }, nowMs);
        } else {
          emit(modeState, "vault_dial_aligned", { player: displayName, precision: prec, charge: modeState.tumbler_charge }, nowMs);
        }
      } else {
        modeState.alarm_pct = Math.max(0, (Number(modeState.alarm_pct) || 0) - 8);
        emit(modeState, "vault_pinion_oiled", { player: displayName, alarm_pct: modeState.alarm_pct }, nowMs);
      }
      break;
    }

    case "lighthouse_fog": {
      if (branch === "toy") {
        const sec = ["left_reef", "channel", "right_shoal"].includes(choice) ? choice : "channel";
        modeState.beam_sector = sec;
        modeState.beam_wattage = clamp((Number(modeState.beam_wattage) || 55) + Math.round(6 + prec * 8), 15, 100);
        const shipGain = (sec === "channel" ? 10 : 7) * mult;
        modeState.ship_progress = clamp((Number(modeState.ship_progress) || 0) + shipGain, 0, 100);
        emit(modeState, "fresnel_sector_swept", { player: displayName, sector: sec, ship_progress: modeState.ship_progress }, nowMs);
      } else {
        modeState.beam_wattage = clamp((Number(modeState.beam_wattage) || 55) + 6, 15, 100);
        emit(modeState, "fresnel_spray_wiped", { player: displayName, wattage: modeState.beam_wattage }, nowMs);
      }
      break;
    }

    case "blackout_skyline": {
      const valid = ["hospital", "rail", "tower", "harbour", "park", "spire"];
      if (branch === "toy") {
        const dist = valid.includes(choice) ? choice : "hospital";
        modeState.lit_map = modeState.lit_map && typeof modeState.lit_map === "object" ? modeState.lit_map : {};
        const isNew = !modeState.lit_map[dist];
        modeState.lit_map[dist] = 1;
        modeState.grid_charge = clamp((Number(modeState.grid_charge) || 0) + Math.round((16 + prec * 14) * mult), 0, 100);
        const mappedCount = Object.keys(modeState.lit_map).filter((k) => valid.includes(k)).length;
        if (isNew || modeState.grid_charge >= 100) {
          if (modeState.grid_charge >= 100) modeState.grid_charge -= 60;
          modeState.districts_lit = clamp(Math.max(Number(modeState.districts_lit) || 0, mappedCount), 0, 6);
        }
        emit(modeState, "district_circuit_routed", { player: displayName, district: dist, districts_lit: modeState.districts_lit }, nowMs);
      } else {
        modeState.faults = Math.max(0, (Number(modeState.faults) || 0) - 1);
        modeState.grid_charge = clamp((Number(modeState.grid_charge) || 0) + 10, 0, 100);
        emit(modeState, "breaker_fuse_reset", { player: displayName, faults: modeState.faults }, nowMs);
      }
      break;
    }

    case "abyssal_flare": {
      if (branch === "toy") {
        if (choice === "hull_weld") {
          modeState.hull_hp = clamp((Number(modeState.hull_hp) || 80) + 16, 0, 100);
          emit(modeState, "diving_hull_welded", { player: displayName, hull_hp: modeState.hull_hp }, nowMs);
        } else if (choice === "dive_deeper") {
          const drop = Math.round((45 + prec * 35) * mult);
          modeState.depth_m = clamp((Number(modeState.depth_m) || 200) + drop, 200, 1000);
          modeState.pearls = (Number(modeState.pearls) || 0) + 2 * mult;
          emit(modeState, "abyssal_dive_surge", { player: displayName, depth_m: modeState.depth_m, pearls: modeState.pearls }, nowMs);
        } else {
          modeState.shadow_dist = clamp((Number(modeState.shadow_dist) || 60) + 14, 15, 100);
          modeState.sonar_pings = (Number(modeState.sonar_pings) || 0) + 1;
          modeState.pearls = (Number(modeState.pearls) || 0) + 1;
          emit(modeState, "sonar_room_ping", { player: displayName, shadow_dist: modeState.shadow_dist }, nowMs);
        }
      } else {
        modeState.hull_hp = clamp((Number(modeState.hull_hp) || 80) + 8, 0, 100);
        emit(modeState, "hull_rivets_sealed", { player: displayName, hull_hp: modeState.hull_hp }, nowMs);
      }
      break;
    }

    case "midnight_orchestra": {
      const validStems = ["percussion", "bass", "woodwinds", "strings", "brass", "lead"];
      if (branch === "toy") {
        const stem = validStems.includes(choice) ? choice : validStems[(Number(modeState.sections_awake) || 1) % 6];
        modeState.woken_stems = modeState.woken_stems && typeof modeState.woken_stems === "object" ? modeState.woken_stems : { percussion: 1 };
        modeState.woken_stems[stem] = 1;
        const count = Object.keys(modeState.woken_stems).filter((k) => validStems.includes(k)).length;
        modeState.sections_awake = clamp(Math.max(Number(modeState.sections_awake) || 1, count), 1, 6);
        modeState.harmony_pct = clamp((Number(modeState.harmony_pct) || 60) + Math.round((7 + prec * 10) * mult), 0, 100);
        emit(modeState, "orchestra_stem_cued", { player: displayName, stem, sections_awake: modeState.sections_awake }, nowMs);
      } else {
        modeState.harmony_pct = clamp((Number(modeState.harmony_pct) || 60) + 6, 0, 100);
        emit(modeState, "metronome_steadied", { player: displayName, harmony_pct: modeState.harmony_pct }, nowMs);
      }
      break;
    }

    case "ant_picnic": {
      if (branch === "toy") {
        const trail = choice === "grass_cover" ? "grass_cover" : "shortcut_log";
        modeState.trail_votes = modeState.trail_votes || { shortcut_log: 0, grass_cover: 0 };
        modeState.trail_votes[trail] = (Number(modeState.trail_votes[trail]) || 0) + 1;
        if (trail === "grass_cover") {
          modeState.shadow_close = Math.max(0, (Number(modeState.shadow_close) || 15) - 6);
        }
        const push = Math.round(((trail === "shortcut_log" ? 16 : 12) + prec * 14) * mult);
        modeState.food_progress = (Number(modeState.food_progress) || 0) + push;
        while (modeState.food_progress >= 100) {
          modeState.food_progress -= 100;
          modeState.slices_hauled = (Number(modeState.slices_hauled) || 0) + 1;
          emit(modeState, "picnic_slice_stored", { slices_hauled: modeState.slices_hauled }, nowMs);
        }
        emit(modeState, "ant_trail_heave", { player: displayName, trail, food_progress: modeState.food_progress }, nowMs);
      } else {
        modeState.shadow_close = Math.max(0, (Number(modeState.shadow_close) || 15) - 5);
        modeState.food_progress = clamp((Number(modeState.food_progress) || 0) + 6, 0, 100);
        emit(modeState, "leaf_dew_brushed", { player: displayName }, nowMs);
      }
      break;
    }

    case "chameleon_stealth": {
      const patterns = ["stripe", "dots", "damask", "check"];
      const targetPat = patterns[(Number(modeState.pattern_id) || 0) % 4];
      if (branch === "toy") {
        const exact = choice === targetPat;
        modeState.camo_match = clamp((Number(modeState.camo_match) || 40) + (exact ? 18 : 8) * mult, 0, 100);
        if (exact) modeState.owl_alert = Math.max(0, (Number(modeState.owl_alert) || 0) - 8);
        emit(modeState, "chameleon_pattern_locked", { player: displayName, pattern: choice, exact, camo_match: modeState.camo_match }, nowMs);
      } else {
        modeState.owl_alert = Math.max(0, (Number(modeState.owl_alert) || 0) - 10);
        emit(modeState, "stealth_breath_calmed", { player: displayName, owl_alert: modeState.owl_alert }, nowMs);
      }
      break;
    }

    case "mega_claw": {
      if (branch === "toy") {
        const target = ["capsule_left", "crown_relic", "capsule_right"].includes(choice) ? choice : "capsule_left";
        modeState.grip_psi = clamp((Number(modeState.grip_psi) || 35) + Math.round((8 + prec * 12) * mult), 10, 100);
        if (prec >= 0.55) {
          modeState.capsules_won = (Number(modeState.capsules_won) || 0) + 1;
          if (target === "crown_relic" && (swing || prec >= 0.78) && (Number(modeState.grip_psi) || 0) >= 65) {
            modeState.crown_hoisted = true;
          }
        }
        emit(modeState, "claw_gantry_locked", { player: displayName, target, precision: prec, capsules_won: modeState.capsules_won }, nowMs);
      } else {
        modeState.grip_psi = clamp((Number(modeState.grip_psi) || 35) + 9, 10, 100);
        emit(modeState, "hydraulic_psi_pumped", { player: displayName, grip_psi: modeState.grip_psi }, nowMs);
      }
      break;
    }

    case "pinball_fever": {
      if (branch === "toy") {
        const side = choice === "right_flipper" ? "right_flipper" : "left_flipper";
        modeState.idol_hits = (Number(modeState.idol_hits) || 0) + (prec >= 0.5 ? 2 : 1);
        if (modeState.idol_hits >= 4) {
          modeState.idol_hits -= 4;
          modeState.multiball = clamp((Number(modeState.multiball) || 1) + 1, 1, 12);
          emit(modeState, "pinball_multiball_surge", { multiball: modeState.multiball }, nowMs);
        }
        const pts = Math.round((85 + prec * 115) * Math.min(4, Number(modeState.multiball) || 1) * mult);
        modeState.jackpot_pts = (Number(modeState.jackpot_pts) || 0) + pts;
        modeState.letters_lit = clamp(1 + Math.floor(modeState.jackpot_pts / 420), 1, 5);
        emit(modeState, "pinball_flipper_smack", { player: displayName, side, pts, jackpot_pts: modeState.jackpot_pts }, nowMs);
      } else {
        modeState.tilt_warn = false;
        modeState.jackpot_pts = (Number(modeState.jackpot_pts) || 0) + 60;
        emit(modeState, "bumper_coils_relit", { player: displayName }, nowMs);
      }
      break;
    }

    case "spin_top_royale": {
      modeState.rpm_by_player = modeState.rpm_by_player || {};
      modeState.ghost_orbit = modeState.ghost_orbit || {};
      // Keep D1 map compact at <= 60 players
      const keys = Object.keys(modeState.rpm_by_player);
      if (keys.length >= 60 && !(loginKey in modeState.rpm_by_player)) {
        delete modeState.rpm_by_player[keys[0]];
      }
      const cur = Number(modeState.rpm_by_player[loginKey]) || 60;
      if (branch === "toy") {
        const gain = Math.round((12 + prec * 18) * mult);
        modeState.rpm_by_player[loginKey] = clamp(cur + gain, 20, 140);
        if (choice === "slingshot" && modeState.ghost_orbit[loginKey]) {
          delete modeState.ghost_orbit[loginKey];
        }
        emit(modeState, "spintop_ripcord_launch", { player: displayName, style: choice || "ripcord", rpm: modeState.rpm_by_player[loginKey] }, nowMs);
      } else {
        modeState.rpm_by_player[loginKey] = clamp(cur + 10, 20, 140);
        emit(modeState, "spintop_bearing_polished", { player: displayName, rpm: modeState.rpm_by_player[loginKey] }, nowMs);
      }
      break;
    }

    default:
      break;
  }

  return { applied: true };
}
