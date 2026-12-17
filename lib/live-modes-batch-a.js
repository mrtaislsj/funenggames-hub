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
          modeState.climax_reason = `${isA ? "Ruby" : "Cyan"} Prism energized the Central Crystal Core!`;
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
        modeState.climax_reason = "Fresnel Fogbreak guided the vessel safely into harbor!";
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
