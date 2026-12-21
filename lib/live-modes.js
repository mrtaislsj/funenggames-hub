// Backend State Machine for All 50 LIVE Room Game Modes (17 Core + 20 Batch A + 13 Batch B)
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this module.

import {
  BATCH_A_MODES,
  applyBatchABeatEffect,
  applyBatchAModeAnswer,
  initBatchAModeState,
  isBatchAMode,
  prepareBatchAModeRound,
  resolveBatchAModeRound
} from "./live-modes-batch-a.js";
import {
  BATCH_B_MODES,
  applyBatchBBeatEffect,
  applyBatchBModeAction,
  applyBatchBModeAnswer,
  initBatchBModeState,
  isBatchBMode,
  prepareBatchBModeRound,
  resolveBatchBModeRound
} from "./live-modes-batch-b.js";

export const LIVE_BOSS_ROSTER = Object.freeze([
  {
    id: "kbd",
    name: "King Black Dragon",
    title: "Three-Headed Wyrm of the Wilderness",
    sprite: "/live/bosses/kbd.png",
    baseHp: 1200,
    palette: ["#ef4444", "#f97316", "#1e1b4b"],
    attackName: "Tri-Head Dragonfire Breath"
  },
  {
    id: "jad",
    name: "TzTok-Jad",
    title: "Champion of the TzHaar Fight Caves",
    sprite: "/live/bosses/jad.png",
    baseHp: 1500,
    palette: ["#f97316", "#facc15", "#450a0a"],
    attackName: "Magma Slam & Ranged Boulder"
  },
  {
    id: "giant_mole",
    name: "Giant Mole",
    title: "Subterranean Terror of Falador Park",
    sprite: "/live/bosses/giant-mole.png",
    baseHp: 950,
    palette: ["#a16207", "#eab308", "#1c1917"],
    attackName: "Burrowing Quake Tremor"
  },
  {
    id: "vorkath",
    name: "Vorkath",
    title: "Awakened Ungael Undead Dragon",
    sprite: "/live/bosses/vorkath.png",
    baseHp: 1400,
    palette: ["#38bdf8", "#818cf8", "#0f172a"],
    attackName: "Venomous Cryo-Fire Barrage"
  },
  {
    id: "corporeal_beast",
    name: "Corporeal Beast",
    title: "Abyssal Spirit Devourer",
    sprite: "/live/bosses/corporeal-beast.png",
    baseHp: 1650,
    palette: ["#a855f7", "#ec4899", "#090d16"],
    attackName: "Dark Core Arc Eruption"
  }
]);

export const LIVE_GAME_MODES = Object.freeze({
  classic: {
    id: "classic",
    name: "Classic Live Stage",
    category: "classic",
    icon: "broadcast",
    defaultTeams: 0,
    minTeams: 0,
    maxTeams: 0,
    palette: ["#38bdf8", "#facc15", "#0f172a"],
    tagline: "Traditional whole-class quiz, polls, word cloud, brainstorm, and podium."
  },
  // TEAM VS TEAM MODES
  tug_of_war: {
    id: "tug_of_war",
    name: "Tug-of-War Arena",
    category: "team",
    icon: "rope",
    defaultTeams: 2,
    minTeams: 2,
    maxTeams: 2,
    teamNames: ["Crimson Surge", "Cobalt Volt"],
    teamColors: ["#ef4444", "#38bdf8"],
    palette: ["#ef4444", "#38bdf8", "#090d16"],
    tagline: "Two sides pull a plasma-core rope over a hazard pit. 3-streak arms Mega Yank!"
  },
  trebuchet_siege: {
    id: "trebuchet_siege",
    name: "Trebuchet Siege",
    category: "team",
    icon: "catapult",
    defaultTeams: 2,
    minTeams: 2,
    maxTeams: 2,
    teamNames: ["Red Keep", "Blue Keep"],
    teamColors: ["#f43f5e", "#3b82f6"],
    palette: ["#f43f5e", "#f59e0b", "#111827"],
    tagline: "Load flaming boulders and launch synchronized castle-smashing volleys on reveal."
  },
  dragon_boat: {
    id: "dragon_boat",
    name: "Dragon Boat Sprint",
    category: "team",
    icon: "boat",
    defaultTeams: 2,
    minTeams: 2,
    maxTeams: 4,
    teamNames: ["Crimson Dragon", "Jade Dragon", "Golden Dragon", "Azure Dragon"],
    teamColors: ["#ef4444", "#10b981", "#f59e0b", "#38bdf8"],
    palette: ["#06b6d4", "#10b981", "#042f2e"],
    tagline: "2-4 teams row parallel river lanes. 70%+ team accuracy triggers drummer Sync Wave!"
  },
  gravity_pegboard: {
    id: "gravity_pegboard",
    name: "Gravity Pegboard",
    category: "team",
    icon: "pegboard",
    defaultTeams: 2,
    minTeams: 2,
    maxTeams: 2,
    teamNames: ["Ruby Drop", "Sapphire Drop"],
    teamColors: ["#fb7185", "#38bdf8"],
    palette: ["#ec4899", "#facc15", "#170f2e"],
    tagline: "Fast answers drop Golden 2x Orbs down an arcade Plinko board; wrong answers drop Blocker Weights."
  },
  reactor_overload: {
    id: "reactor_overload",
    name: "Reactor Overload",
    category: "team",
    icon: "reactor",
    defaultTeams: 2,
    minTeams: 2,
    maxTeams: 2,
    teamNames: ["Amber Core", "Cyan Core"],
    teamColors: ["#f59e0b", "#06b6d4"],
    palette: ["#f59e0b", "#06b6d4", "#09111e"],
    tagline: "Charge your plasma core to 100% to blast off rival armor plates. Wrong answers leak 5% coolant."
  },
  mecha_hangar: {
    id: "mecha_hangar",
    name: "Mecha Hangar Clash",
    category: "team",
    icon: "mecha",
    defaultTeams: 2,
    minTeams: 2,
    maxTeams: 2,
    teamNames: ["Titan Vanguard", "Aegis Striker"],
    teamColors: ["#f97316", "#38bdf8"],
    palette: ["#f97316", "#38bdf8", "#0f172a"],
    tagline: "Weld 5 giant robot tiers across rounds, culminating in an automated beam-and-missile duel."
  },
  potion_cauldron: {
    id: "potion_cauldron",
    name: "Potion Cauldron",
    category: "team",
    icon: "cauldron",
    defaultTeams: 2,
    minTeams: 2,
    maxTeams: 2,
    teamNames: ["Amethyst Coven", "Emerald Guild"],
    teamColors: ["#c084fc", "#34d399"],
    palette: ["#a855f7", "#10b981", "#140b24"],
    tagline: "Race to brew 5 potions (+10% per correct). Early wrong guesses drop Sour Slime!"
  },
  // CO-OP MODES
  boss_raid: {
    id: "boss_raid",
    name: "Boss Raid: Shield & Strike",
    category: "coop",
    icon: "boss",
    defaultTeams: 0,
    minTeams: 0,
    maxTeams: 0,
    supportsBossSelect: true,
    palette: ["#ef4444", "#facc15", "#18090d"],
    tagline: "Pick Striker, Medic, or Tank to slay OSRS raid bosses and block 5s wipe telegraphs!"
  },
  minecart_switchback: {
    id: "minecart_switchback",
    name: "Minecart Switchback",
    category: "coop",
    icon: "minecart",
    defaultTeams: 0,
    minTeams: 0,
    maxTeams: 0,
    palette: ["#f59e0b", "#38bdf8", "#1c130d"],
    tagline: "Hit 75%+ room accuracy to fill Jump Boost and launch off the Canyon Ramp for Relic Chests!"
  },
  lava_shaft: {
    id: "lava_shaft",
    name: "Lava Shaft Escape",
    category: "coop",
    icon: "lava",
    defaultTeams: 0,
    minTeams: 0,
    maxTeams: 0,
    palette: ["#f97316", "#ef4444", "#1a0a06"],
    tagline: "Reach 65%+ room accuracy to slam blast doors and winch the rescue lift above rising magma."
  },
  ufo_tractor_snap: {
    id: "ufo_tractor_snap",
    name: "UFO Tractor Snap",
    category: "coop",
    icon: "ufo",
    defaultTeams: 0,
    minTeams: 0,
    maxTeams: 0,
    palette: ["#4ade80", "#38bdf8", "#07101f"],
    tagline: "Fire ground turrets to snap the alien tractor beam before crates reach the mothership hull."
  },
  orbital_meteor: {
    id: "orbital_meteor",
    name: "Orbital Meteor Defence",
    category: "coop",
    icon: "meteor",
    defaultTeams: 0,
    minTeams: 0,
    maxTeams: 0,
    palette: ["#38bdf8", "#f43f5e", "#050814"],
    tagline: "Lock orbital railguns onto incoming asteroids. Wrong answers inject radar static!"
  },
  ramen_rush: {
    id: "ramen_rush",
    name: "Ramen Rush",
    category: "coop",
    icon: "ramen",
    defaultTeams: 0,
    minTeams: 0,
    maxTeams: 0,
    palette: ["#fb923c", "#facc15", "#1f100a"],
    tagline: "Every 8 correct answers serves a steaming bowl; 85%+ accuracy wins a +5s Golden Tip!"
  },
  // SOLO MODES
  laser_floor: {
    id: "laser_floor",
    name: "Laser Floor",
    category: "solo",
    icon: "laser",
    defaultTeams: 0,
    minTeams: 0,
    maxTeams: 0,
    palette: ["#ef4444", "#38bdf8", "#090d16"],
    tagline: "Stand on glowing A/B/C/D vault tiles as sweeping security lasers drop wrong trapdoors!"
  },
  crown_island: {
    id: "crown_island",
    name: "Crown Island",
    category: "solo",
    icon: "crown",
    defaultTeams: 0,
    minTeams: 0,
    maxTeams: 0,
    palette: ["#facc15", "#34d399", "#0c1e2c"],
    tagline: "Fire grappling hooks up floating sky ledges to seize and defend the Golden Crown!"
  },
  sky_dock_balloon: {
    id: "sky_dock_balloon",
    name: "Sky-Dock Balloon Race",
    category: "solo",
    icon: "balloon",
    defaultTeams: 0,
    minTeams: 0,
    maxTeams: 0,
    palette: ["#38bdf8", "#f97316", "#0f172a"],
    tagline: "Ignite burner flame bursts to climb through layered clouds above a rising lightning storm."
  },
  ...BATCH_A_MODES,
  ...BATCH_B_MODES
});

export const LIVE_GAME_MODE_IDS = Object.freeze(Object.keys(LIVE_GAME_MODES));
export const TEAM_KEYS = Object.freeze(["A", "B", "C", "D"]);
export const MECHA_PART_TIERS = Object.freeze([
  "Hydraulic Striders",
  "Reactor Chassis",
  "Aegis Shield Arm",
  "Shoulder Plasma Cannon",
  "Overdrive Singularity Core"
]);
export const PEGBOARD_BUCKETS = Object.freeze([10, 25, 50, 100, 50, 25, 10]);
export const BOSS_RAID_CLASSES = Object.freeze(["striker", "medic", "tank"]);

export function normalizeGameModeId(raw) {
  const key = String(raw || "").trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(LIVE_GAME_MODES, key) ? key : "classic";
}

export function normalizeBossId(raw) {
  const key = String(raw || "").trim().toLowerCase();
  const found = LIVE_BOSS_ROSTER.find((b) => b.id === key);
  return found ? found.id : "kbd";
}

export function getBossDefinition(bossId) {
  const norm = normalizeBossId(bossId);
  return LIVE_BOSS_ROSTER.find((b) => b.id === norm) || LIVE_BOSS_ROSTER[0];
}

export function getModeDefinition(modeId) {
  return LIVE_GAME_MODES[normalizeGameModeId(modeId)] || LIVE_GAME_MODES.classic;
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function hashSeed(str) {
  let h = 2166136261 >>> 0;
  const s = String(str || "");
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function nextPrng(seedObj) {
  let x = (seedObj.s || 123456789) >>> 0;
  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  seedObj.s = (x >>> 0) || 1;
  return (seedObj.s >>> 0) / 4294967296;
}

function pushModeEvent(modeState, type, payload = {}, nowMs = Date.now()) {
  if (!modeState || typeof modeState !== "object") return;
  const nextSeq = (Number(modeState.event_seq) || 0) + 1;
  modeState.event_seq = nextSeq;
  const list = Array.isArray(modeState.events) ? modeState.events : [];
  list.push({
    seq: nextSeq,
    type,
    ts: nowMs,
    ...payload
  });
  // Keep latest 36 events so phase_meta_json remains compact
  if (list.length > 36) {
    list.splice(0, list.length - 36);
  }
  modeState.events = list;
}

export function chooseBalancedTeamId(modeState, existingPlayers = [], loginId = "") {
  const def = getModeDefinition(modeState?.mode_id);
  if (def.category !== "team") return "";
  const teamCount = clamp(Number(modeState?.team_count) || def.defaultTeams || 2, def.minTeams || 2, def.maxTeams || 4);
  const activeTeams = TEAM_KEYS.slice(0, teamCount);

  const lowerTarget = String(loginId || "").toLowerCase();
  for (const p of existingPlayers) {
    if (String(p.login_id || "").toLowerCase() === lowerTarget && activeTeams.includes(p.team_id)) {
      return p.team_id;
    }
  }

  const counts = {};
  for (const tk of activeTeams) counts[tk] = 0;
  for (const p of existingPlayers) {
    if (String(p.login_id || "").toLowerCase() === lowerTarget) continue;
    if (activeTeams.includes(p.team_id)) {
      counts[p.team_id] += 1;
    }
  }

  let bestTeam = activeTeams[0];
  let bestCount = Infinity;
  for (const tk of activeTeams) {
    if (counts[tk] < bestCount) {
      bestCount = counts[tk];
      bestTeam = tk;
    }
  }
  return bestTeam;
}

export function initModeState(rawModeId, options = {}, nowMs = Date.now()) {
  const modeId = normalizeGameModeId(rawModeId);
  const def = getModeDefinition(modeId);
  const totalItems = Math.max(1, Number(options.totalItems) || 10);

  if (modeId === "classic") {
    return {
      mode_id: "classic",
      category: "classic",
      event_seq: 0,
      events: []
    };
  }

  const teamCount =
    def.category === "team"
      ? clamp(Number(options.teamCount ?? options.team_count) || def.defaultTeams || 2, def.minTeams || 2, def.maxTeams || 4)
      : 0;
  const activeTeams = TEAM_KEYS.slice(0, teamCount);

  const base = {
    mode_id: modeId,
    category: def.category,
    team_count: teamCount,
    teams_meta: activeTeams.map((key, idx) => ({
      id: key,
      name: def.teamNames?.[idx] || `Team ${key}`,
      color: def.teamColors?.[idx] || "#38bdf8"
    })),
    round_index: 0,
    round_resolved_for: -1,
    climax_winner: null, // "A" | "B" | "C" | "D" | "coop_win" | "coop_loss" | login_id
    climax_reason: "",
    event_seq: 0,
    events: [],
    updated_ms: nowMs
  };

  switch (modeId) {
    case "tug_of_war":
      return {
        ...base,
        rope_pos: 0, // -100 = Team A wins, +100 = Team B wins
        pull_force: { A: 0, B: 0 },
        round_pulls: { A: 0, B: 0 },
        mega_yank_ready: {},
        mega_yanks_used: 0
      };

    case "trebuchet_siege":
      return {
        ...base,
        keeps: {
          A: { wall_hp: 120, wall_max_hp: 120, blocks: 12, crystal_hp: 60, crystal_max_hp: 60 },
          B: { wall_hp: 120, wall_max_hp: 120, blocks: 12, crystal_hp: 60, crystal_max_hp: 60 }
        },
        queued_volley: { A: [], B: [] },
        last_volley: { A: [], B: [] },
        soot_players: {},
        reload_lock_item: {} // loginKey -> itemIndex where first 3s is locked
      };

    case "dragon_boat": {
      const lanes = {};
      for (const tk of activeTeams) {
        lanes[tk] = {
          distance: 0,
          target_distance: 1000,
          round_correct: 0,
          round_wrong: 0,
          sync_waves: 0,
          crab_drag: 0,
          last_sync: false,
          coxswain_idx: -1,
          coxswain_login: "",
          coxswain_wrong: false,
          fastest_correct: null,
          steer_votes: { steer_left: 0, steer_right: 0 },
          steered_dir: "",
          active_steerer: ""
        };
      }
      return {
        ...base,
        lanes
      };
    }

    case "gravity_pegboard":
      return {
        ...base,
        team_scores: { A: 0, B: 0 },
        queued_orbs: { A: [], B: [] },
        queued_blockers: { A: 0, B: 0 },
        last_drop: null
      };

    case "reactor_overload":
      return {
        ...base,
        cores: {
          A: { charge: 0, armor: 3, max_armor: 3, beams_fired: 0, leaks: 0 },
          B: { charge: 0, armor: 3, max_armor: 3, beams_fired: 0, leaks: 0 }
        }
      };

    case "mecha_hangar":
      return {
        ...base,
        mechs: {
          A: { tier: 0, max_tier: 5, part_points: 0, power: 0, misfires: 0, parts: [] },
          B: { tier: 0, max_tier: 5, part_points: 0, power: 0, misfires: 0, parts: [] }
        },
        duel_result: null
      };

    case "potion_cauldron":
      return {
        ...base,
        target_potions: 5,
        cauldrons: {
          A: { brewed: 0, fill: 0, slime_blocks: 0, total_ingredients: 0 },
          B: { brewed: 0, fill: 0, slime_blocks: 0, total_ingredients: 0 }
        },
        recent_drops: []
      };

    case "boss_raid": {
      const boss = getBossDefinition(options.bossId ?? options.boss_id);
      return {
        ...base,
        boss_id: boss.id,
        boss_name: boss.name,
        boss_title: boss.title,
        boss_sprite: boss.sprite,
        boss_attack_name: boss.attackName,
        boss_hp: boss.baseHp,
        boss_max_hp: boss.baseHp,
        boss_phase: 1,
        room_hp: 300,
        room_max_hp: 300,
        player_classes: {}, // loginKey -> "striker" | "medic" | "tank"
        round_damage: 0,
        round_healed: 0,
        telegraph: {
          active: false,
          round_index: -1,
          started_ms: 0,
          ends_ms: 0,
          shield_taps: 0,
          target_taps: 6,
          blocked: false,
          resolved: true
        }
      };
    }

    case "minecart_switchback":
      return {
        ...base,
        gems: 0,
        relics: 0,
        boost_pct: 0,
        target_pct: 75,
        round_correct: 0,
        round_answered: 0,
        last_branch: "pending" // "pending" | "ramp" | "safe"
      };

    case "lava_shaft":
      return {
        ...base,
        deck: 0,
        target_decks: Math.max(4, Math.min(12, totalItems)),
        lift_altitude: 60,
        magma_altitude: 0,
        target_pct: 65,
        round_correct: 0,
        round_wrong: 0,
        overheat_seconds: 0,
        doors_sealed: 0
      };

    case "ufo_tractor_snap":
      return {
        ...base,
        crate_height: 45, // 0 = truck safe, 100 = abducted into saucer
        beam_integrity: 100,
        crates_saved: 0,
        crates_abducted: 0,
        round_hits: 0,
        round_wrong: 0
      };

    case "orbital_meteor":
      return {
        ...base,
        station_hp: 100,
        station_max_hp: 100,
        wave_size: 5,
        locked_turrets: [],
        static_players: [],
        meteors_destroyed: 0,
        meteors_impacted: 0,
        last_volley: null
      };

    case "ramen_rush":
      return {
        ...base,
        tickets_cleared: 0,
        target_tickets: clamp(Number(options.targetTickets) || 8, 8, 10),
        bowl_progress: 0,
        bowl_target: 8,
        kitchen_clock_sec: 180,
        golden_tips: 0,
        burned_batches: 0,
        round_correct: 0,
        round_answered: 0
      };

    case "laser_floor":
      return {
        ...base,
        shields_by_player: {}, // loginKey -> 0..3
        tile_by_player: {}, // loginKey -> 0..3 (A/B/C/D)
        safe_tiles: [],
        dropped_players: []
      };

    case "crown_island":
      return {
        ...base,
        altitude_by_player: {}, // loginKey -> meters
        crown_holder_id: "",
        crown_holder_name: "",
        summit_altitude: 600
      };

    case "sky_dock_balloon":
      return {
        ...base,
        altitude_by_player: {}, // loginKey -> meters (start 200)
        storm_altitude: 80,
        zapped_players: []
      };

    default:
      if (isBatchAMode(modeId)) return initBatchAModeState(modeId, base);
      if (isBatchBMode(modeId)) return initBatchBModeState(modeId, base);
      return base;
  }
}

export function prepareModeRound(modeState, ctx = {}, nowMs = Date.now()) {
  if (!modeState || modeState.mode_id === "classic") return modeState;
  const itemIndex = Number(ctx.itemIndex) || 0;
  const playerCount = Math.max(1, Number(ctx.playerCount) || 1);
  const modeId = modeState.mode_id;

  // If Boss Raid had an unresolved telegraph from previous round, resolve its damage now
  if (modeId === "boss_raid" && modeState.telegraph?.active && !modeState.telegraph.resolved) {
    finalizeBossTelegraphIfNeeded(modeState, nowMs);
  }

  modeState.round_index = itemIndex;
  modeState.updated_ms = nowMs;

  if (modeId === "tug_of_war") {
    modeState.round_pulls = { A: 0, B: 0 };
    modeState.round_braces = { A: 0, B: 0 };
  } else if (modeId === "trebuchet_siege") {
    modeState.queued_volley = { A: [], B: [] };
  } else if (modeId === "dragon_boat") {
    for (const lane of Object.values(modeState.lanes || {})) {
      lane.round_correct = 0;
      lane.round_wrong = 0;
      lane.last_sync = false;
      lane.coxswain_idx = (Number(lane.coxswain_idx ?? -1) + 1) % Math.max(1, playerCount);
      lane.coxswain_login = "";
      lane.coxswain_wrong = false;
      lane.fastest_correct = null;
      lane.steer_votes = { steer_left: 0, steer_right: 0 };
      lane.steered_dir = "";
      lane.active_steerer = "";
    }
  } else if (modeId === "gravity_pegboard") {
    modeState.queued_orbs = { A: [], B: [] };
    modeState.queued_blockers = { A: 0, B: 0 };
  } else if (modeId === "boss_raid") {
    modeState.round_damage = 0;
    modeState.round_healed = 0;
    modeState.telegraph = {
      active: false,
      round_index: itemIndex,
      started_ms: 0,
      ends_ms: 0,
      shield_taps: 0,
      target_taps: 6,
      blocked: false,
      resolved: true
    };
  } else if (modeId === "minecart_switchback") {
    modeState.boost_pct = 0;
    modeState.round_correct = 0;
    modeState.round_answered = 0;
    modeState.last_branch = "pending";
    modeState.junction_votes = { left_safe: 0, right_ramp: 0 };
  } else if (modeId === "lava_shaft") {
    modeState.round_correct = 0;
    modeState.round_wrong = 0;
    modeState.overheat_seconds = 0;
  } else if (modeId === "ufo_tractor_snap") {
    modeState.crate_height = 45;
    modeState.beam_integrity = 100;
    modeState.round_hits = 0;
    modeState.round_wrong = 0;
  } else if (modeId === "orbital_meteor") {
    modeState.wave_size = Math.max(3, Math.ceil(playerCount * 0.7));
    modeState.locked_turrets = [];
    modeState.static_players = [];
    modeState.sector_locks = { sector_a: 0, sector_b: 0, sector_c: 0 };
    modeState.splitter_sector = ["sector_a", "sector_b", "sector_c"][itemIndex % 3];
    modeState.splitter_cracked = false;
  } else if (modeId === "ramen_rush") {
    modeState.round_correct = 0;
    modeState.round_answered = 0;
    modeState.ticket_topping = ["miso", "egg", "spicy", "chashu"][itemIndex % 4];
  } else if (modeId === "laser_floor") {
    modeState.tile_by_player = {};
    modeState.safe_tiles = [];
    modeState.dropped_players = [];
  } else if (modeId === "sky_dock_balloon") {
    modeState.zapped_players = [];
  } else if (isBatchAMode(modeId)) {
    return prepareBatchAModeRound(modeState, ctx, nowMs, pushModeEvent);
  } else if (isBatchBMode(modeId)) {
    return prepareBatchBModeRound(modeState, ctx, nowMs, pushModeEvent);
  }

  pushModeEvent(modeState, "round_start", { round_index: itemIndex }, nowMs);
  return modeState;
}

export function checkModePreAnswerGuard(modeState, ctx = {}) {
  if (!modeState || modeState.mode_id === "classic") return { ok: true };
  const loginKey = String(ctx.loginId || "").toLowerCase();
  const itemIndex = Number(ctx.itemIndex) || 0;
  const elapsedMs = Math.max(0, Number(ctx.elapsedMs) || 0);

  if (modeState.mode_id === "trebuchet_siege") {
    const lockedOnItem = modeState.reload_lock_item?.[loginKey];
    // 3-second catapult soot reload lock on the next question
    if (lockedOnItem === itemIndex && elapsedMs < 3000) {
      const retryAfterMs = Math.max(100, 3000 - elapsedMs);
      return {
        ok: false,
        sootLocked: true,
        retryAfterMs,
        error: `Catapult covered in soot! Reloading (${(retryAfterMs / 1000).toFixed(1)}s left).`
      };
    }
  }
  return { ok: true };
}

export function applyModeAnswer(modeState, ctx = {}, nowMs = Date.now()) {
  if (!modeState || modeState.mode_id === "classic") {
    return { modeFeedback: null };
  }

  const modeId = modeState.mode_id;
  const loginId = String(ctx.loginId || "");
  const loginKey = loginId.toLowerCase();
  const displayName = String(ctx.displayName || loginId || "Player");
  const teamId = TEAM_KEYS.includes(ctx.teamId) ? ctx.teamId : "A";
  const isCorrect = Boolean(ctx.isCorrect);
  const streak = Number(ctx.nextStreak) || 0;
  const itemIndex = Number(ctx.itemIndex) || 0;
  const elapsedMs = Math.max(0, Number(ctx.elapsedMs) || 0);
  const limitMs = Math.max(5000, Number(ctx.limitMs) || 20000);
  const fastTopHalf = elapsedMs <= limitMs * 0.5;
  const speedRatio = clamp(1 - elapsedMs / limitMs, 0, 1);
  const teamPlayerCount = Math.max(1, Number(ctx.teamPlayerCount) || 1);
  const totalPlayerCount = Math.max(1, Number(ctx.totalPlayerCount) || 1);
  const selectedIndex = Number.isInteger(Number(ctx.selectedIndex)) ? clamp(Number(ctx.selectedIndex), 0, 3) : 0;

  let bonusPoints = 0;
  const feedback = { mode_id: modeId };
  modeState.updated_ms = nowMs;

  if (modeId === "tug_of_war") {
    const dir = teamId === "A" ? -1 : 1;
    if (isCorrect) {
      const pullStep = Math.max(4, Math.round(14 / Math.sqrt(teamPlayerCount)));
      modeState.rope_pos = clamp((Number(modeState.rope_pos) || 0) + dir * pullStep, -100, 100);
      modeState.pull_force[teamId] = (Number(modeState.pull_force?.[teamId]) || 0) + pullStep;
      modeState.round_pulls[teamId] = (Number(modeState.round_pulls?.[teamId]) || 0) + 1;
      if (streak > 0 && streak % 3 === 0) {
        modeState.mega_yank_ready[loginKey] = true;
        feedback.megaYankReady = true;
        pushModeEvent(modeState, "mega_yank_armed", { player: displayName, team: teamId }, nowMs);
      }
      pushModeEvent(modeState, "rope_pull", { team: teamId, delta: pullStep, rope_pos: modeState.rope_pos }, nowMs);
      if (modeState.rope_pos <= -100 && !modeState.climax_winner) {
        modeState.climax_winner = "A";
        modeState.climax_reason = "Crimson Surge hauled Cobalt Volt into the plasma pit!";
      } else if (modeState.rope_pos >= 100 && !modeState.climax_winner) {
        modeState.climax_winner = "B";
        modeState.climax_reason = "Cobalt Volt hauled Crimson Surge into the plasma pit!";
      }
    } else {
      modeState.mega_yank_ready[loginKey] = false;
      const slip = 3;
      modeState.rope_pos = clamp((Number(modeState.rope_pos) || 0) - dir * slip, -100, 100);
      pushModeEvent(modeState, "rope_slip", { team: teamId, player: displayName }, nowMs);
    }
  } else if (modeId === "trebuchet_siege") {
    if (modeState.reload_lock_item?.[loginKey] === itemIndex) {
      delete modeState.reload_lock_item[loginKey];
    }
    if (isCorrect) {
      delete modeState.soot_players[loginKey];
      const flaming = fastTopHalf;
      const dmg = flaming ? 24 : 12;
      modeState.queued_volley[teamId] = modeState.queued_volley[teamId] || [];
      modeState.queued_volley[teamId].push({
        player: displayName,
        flaming,
        damage: dmg
      });
      feedback.boulderLoaded = flaming ? "flaming" : "standard";
      pushModeEvent(modeState, "boulder_loaded", { team: teamId, player: displayName, flaming }, nowMs);
    } else {
      modeState.soot_players[loginKey] = true;
      modeState.reload_lock_item[loginKey] = itemIndex + 1;
      feedback.sootMisfire = true;
      pushModeEvent(modeState, "catapult_misfire", { team: teamId, player: displayName }, nowMs);
    }
  } else if (modeId === "dragon_boat") {
    const lane = modeState.lanes?.[teamId];
    if (lane) {
      if (!lane.coxswain_login) {
        lane.coxswain_login = loginKey;
      }
      if (isCorrect) {
        const stroke = Math.max(18, Math.round(45 / Math.sqrt(teamPlayerCount)));
        lane.distance = clamp(lane.distance + stroke, 0, lane.target_distance);
        lane.round_correct += 1;
        if (!lane.fastest_correct || elapsedMs < lane.fastest_correct.elapsed_ms) {
          lane.fastest_correct = { login_id: loginKey, display_name: displayName, elapsed_ms: elapsedMs };
        }
        pushModeEvent(modeState, "oar_stroke", { team: teamId, stroke, distance: lane.distance }, nowMs);
        if (lane.distance >= lane.target_distance && !modeState.climax_winner) {
          modeState.climax_winner = teamId;
          modeState.climax_reason = `Team ${teamId} crossed the river finish line first!`;
        }
      } else {
        lane.round_wrong += 1;
        lane.crab_drag += 1;
        lane.distance = clamp(lane.distance - 16, 0, lane.target_distance);
        if (lane.coxswain_login === loginKey) {
          lane.coxswain_wrong = true;
          feedback.coxswainHandoff = true;
          pushModeEvent(modeState, "coxswain_handoff_ready", { team: teamId, from: displayName }, nowMs);
        }
        feedback.caughtCrab = true;
        pushModeEvent(modeState, "oar_crab", { team: teamId, player: displayName }, nowMs);
      }
    }
  } else if (modeId === "gravity_pegboard") {
    if (isCorrect) {
      const golden = fastTopHalf;
      modeState.queued_orbs[teamId] = modeState.queued_orbs[teamId] || [];
      modeState.queued_orbs[teamId].push({
        player: displayName,
        golden,
        multiplier: golden ? 2 : 1
      });
      feedback.orbQueued = golden ? "golden_2x" : "standard";
      pushModeEvent(modeState, "orb_queued", { team: teamId, golden }, nowMs);
    } else {
      modeState.queued_blockers[teamId] = (Number(modeState.queued_blockers?.[teamId]) || 0) + 1;
      feedback.blockerDropped = true;
      pushModeEvent(modeState, "blocker_queued", { team: teamId, player: displayName }, nowMs);
    }
  } else if (modeId === "reactor_overload") {
    const core = modeState.cores?.[teamId];
    const rivalKey = teamId === "A" ? "B" : "A";
    const rival = modeState.cores?.[rivalKey];
    if (core && rival) {
      if (isCorrect) {
        core.charge += 10;
        pushModeEvent(modeState, "core_charge", { team: teamId, charge: Math.min(100, core.charge) }, nowMs);
        while (core.charge >= 100) {
          core.charge -= 100;
          core.beams_fired += 1;
          rival.armor = Math.max(0, rival.armor - 1);
          pushModeEvent(
            modeState,
            "reactor_beam_fire",
            { from: teamId, to: rivalKey, rival_armor: rival.armor },
            nowMs
          );
          if (rival.armor <= 0 && !modeState.climax_winner) {
            modeState.climax_winner = teamId;
            modeState.climax_reason = `Team ${teamId} stripped all 3 rival reactor armor plates!`;
          }
        }
      } else {
        core.charge = Math.max(0, core.charge - 5);
        core.leaks += 1;
        feedback.coolantLeak = true;
        pushModeEvent(modeState, "coolant_leak", { team: teamId, charge: core.charge }, nowMs);
      }
    }
  } else if (modeId === "mecha_hangar") {
    const mech = modeState.mechs?.[teamId];
    if (mech) {
      if (isCorrect) {
        mech.part_points += 1;
        mech.power += Math.round(10 + speedRatio * 10);
        if (mech.tier < mech.max_tier && mech.part_points >= 5) {
          mech.part_points -= 5;
          const partName = MECHA_PART_TIERS[mech.tier];
          mech.tier += 1;
          mech.parts.push(partName);
          pushModeEvent(modeState, "mecha_part_welded", { team: teamId, tier: mech.tier, part: partName }, nowMs);
        } else {
          pushModeEvent(modeState, "mecha_weld_progress", { team: teamId, points: mech.part_points }, nowMs);
        }
      } else {
        mech.misfires += 1;
        mech.part_points = Math.max(-3, mech.part_points - 1);
        feedback.weldMisfire = true;
        pushModeEvent(modeState, "mecha_weld_misfire", { team: teamId, points: mech.part_points }, nowMs);
      }
    }
  } else if (modeId === "potion_cauldron") {
    const cauldron = modeState.cauldrons?.[teamId];
    if (cauldron) {
      if (isCorrect) {
        cauldron.total_ingredients += 1;
        if (cauldron.slime_blocks > 0) {
          cauldron.slime_blocks -= 1;
          feedback.slimeNeutralized = cauldron.slime_blocks === 0;
          pushModeEvent(
            modeState,
            "slime_neutralize",
            { team: teamId, remaining: cauldron.slime_blocks, player: displayName },
            nowMs
          );
        } else {
          cauldron.fill += 10;
          pushModeEvent(modeState, "ingredient_drop", { team: teamId, player: displayName, fill: cauldron.fill }, nowMs);
          while (cauldron.fill >= 100) {
            cauldron.fill -= 100;
            cauldron.brewed += 1;
            pushModeEvent(
              modeState,
              "potion_brewed",
              { team: teamId, brewed: cauldron.brewed },
              nowMs
            );
            if (cauldron.brewed >= modeState.target_potions && !modeState.climax_winner) {
              modeState.climax_winner = teamId;
              modeState.climax_reason = `Team ${teamId} brewed all ${modeState.target_potions} master potions first!`;
            }
          }
        }
      } else {
        // Early spam check: within first 2s of tappable question window (accounting for 1.2s read guard => <= 3200ms)
        if (elapsedMs <= 3200) {
          cauldron.slime_blocks = 2;
          feedback.sourSlimeDropped = true;
          pushModeEvent(modeState, "sour_slime", { team: teamId, player: displayName }, nowMs);
        } else {
          pushModeEvent(modeState, "potion_fizzle", { team: teamId, player: displayName }, nowMs);
        }
      }
    }
  } else if (modeId === "boss_raid") {
    const roleClass = BOSS_RAID_CLASSES.includes(modeState.player_classes?.[loginKey])
      ? modeState.player_classes[loginKey]
      : "striker";
    if (isCorrect) {
      let dmg = 0;
      let heal = 0;
      if (roleClass === "striker") {
        dmg = Math.round(50 + speedRatio * 45 + Math.min(30, streak * 6));
      } else if (roleClass === "medic") {
        dmg = Math.round(24 + speedRatio * 14);
        heal = 20;
      } else {
        // tank
        dmg = Math.round(30 + speedRatio * 15);
      }
      modeState.boss_hp = Math.max(0, modeState.boss_hp - dmg);
      modeState.round_damage += dmg;
      if (heal > 0) {
        modeState.room_hp = Math.min(modeState.room_max_hp, modeState.room_hp + heal);
        modeState.round_healed += heal;
      }
      const hpRatio = modeState.boss_hp / Math.max(1, modeState.boss_max_hp);
      modeState.boss_phase = hpRatio <= 0.33 ? 3 : hpRatio <= 0.66 ? 2 : 1;
      pushModeEvent(
        modeState,
        "boss_hit",
        { player: displayName, role_class: roleClass, dmg, heal, boss_hp: modeState.boss_hp },
        nowMs
      );
      if (modeState.boss_hp <= 0 && !modeState.climax_winner) {
        modeState.climax_winner = "coop_win";
        modeState.climax_reason = `${modeState.boss_name} has been vanquished by the raid party!`;
      }
    } else {
      modeState.room_hp = Math.max(0, modeState.room_hp - 8);
      addBossKoPlayer(modeState, loginKey, displayName);
      pushModeEvent(modeState, "boss_counter", { player: displayName, room_hp: modeState.room_hp, ko_count: modeState.ko_players.length }, nowMs);
      if (modeState.room_hp <= 0 && !modeState.climax_winner) {
        modeState.climax_winner = "coop_loss";
        modeState.climax_reason = `${modeState.boss_name} overwhelmed the raid party!`;
      }
    }
  } else if (modeId === "minecart_switchback") {
    modeState.round_answered += 1;
    if (isCorrect) {
      modeState.round_correct += 1;
    }
    modeState.boost_pct = Math.round((modeState.round_correct / Math.max(1, modeState.round_answered)) * 100);
    pushModeEvent(
      modeState,
      isCorrect ? "minecart_boost_up" : "minecart_boost_stall",
      { boost_pct: modeState.boost_pct, correct: isCorrect },
      nowMs
    );
  } else if (modeId === "lava_shaft") {
    if (isCorrect) {
      modeState.round_correct += 1;
      pushModeEvent(modeState, "winch_pull", { round_correct: modeState.round_correct }, nowMs);
    } else {
      modeState.round_wrong += 1;
      modeState.overheat_seconds += 2;
      feedback.winchOverheat = true;
      pushModeEvent(modeState, "winch_overheat", { player: displayName, overheat: modeState.overheat_seconds }, nowMs);
    }
  } else if (modeId === "ufo_tractor_snap") {
    if (isCorrect) {
      modeState.round_hits += 1;
      const step = Math.max(12, Math.round(100 / Math.max(1, Math.ceil(totalPlayerCount * 0.6))));
      modeState.beam_integrity = Math.max(0, modeState.beam_integrity - step);
      modeState.crate_height = Math.max(0, modeState.crate_height - Math.round(step * 0.45));
      pushModeEvent(
        modeState,
        "turret_zap",
        { player: displayName, beam_integrity: modeState.beam_integrity, crate_height: modeState.crate_height },
        nowMs
      );
    } else {
      modeState.round_wrong += 1;
      modeState.crate_height = Math.min(100, modeState.crate_height + 5);
      feedback.saucerBoosted = true;
      pushModeEvent(modeState, "tractor_pull_up", { crate_height: modeState.crate_height }, nowMs);
    }
  } else if (modeId === "orbital_meteor") {
    if (isCorrect) {
      if (!modeState.static_players.includes(loginKey)) {
        modeState.locked_turrets.push({ login_id: loginKey, player: displayName });
        pushModeEvent(
          modeState,
          "railgun_lock",
          { player: displayName, locked_count: modeState.locked_turrets.length },
          nowMs
        );
      }
    } else {
      if (!modeState.static_players.includes(loginKey)) {
        modeState.static_players.push(loginKey);
      }
      feedback.radarStatic = true;
      pushModeEvent(modeState, "radar_static", { player: displayName }, nowMs);
    }
  } else if (modeId === "ramen_rush") {
    modeState.round_answered += 1;
    if (isCorrect) {
      modeState.round_correct += 1;
      modeState.bowl_progress += 1;
      pushModeEvent(
        modeState,
        "ramen_ingredient",
        { player: displayName, progress: modeState.bowl_progress, target: modeState.bowl_target },
        nowMs
      );
      if (modeState.bowl_progress >= modeState.bowl_target) {
        modeState.bowl_progress -= modeState.bowl_target;
        modeState.bowl_target = 8;
        modeState.tickets_cleared += 1;
        pushModeEvent(modeState, "ramen_bowl_served", { tickets_cleared: modeState.tickets_cleared }, nowMs);
        if (modeState.tickets_cleared >= modeState.target_tickets && !modeState.climax_winner) {
          modeState.climax_winner = "coop_win";
          modeState.climax_reason = `All ${modeState.target_tickets} Ramen Rush order tickets served hot!`;
        }
      }
    } else {
      modeState.burned_batches += 1;
      modeState.bowl_target += 1;
      feedback.noodlesBurned = true;
      pushModeEvent(modeState, "ramen_burned", { player: displayName, bowl_target: modeState.bowl_target }, nowMs);
    }
  } else if (modeId === "laser_floor") {
    if (modeState.shields_by_player[loginKey] === undefined) {
      modeState.shields_by_player[loginKey] = 3;
    }
    modeState.tile_by_player[loginKey] = selectedIndex;
    pushModeEvent(modeState, "tile_step", { player: displayName, tile: selectedIndex }, nowMs);
  } else if (modeId === "crown_island") {
    const curAlt = Number(modeState.altitude_by_player?.[loginKey]) || 0;
    if (isCorrect) {
      const climb = Math.round(75 + speedRatio * 55);
      const nextAlt = curAlt + climb;
      modeState.altitude_by_player[loginKey] = nextAlt;
      if (modeState.crown_holder_id === loginKey) {
        bonusPoints = 150;
      }
      // Check if new altitude overtakes current crown holder
      let topId = modeState.crown_holder_id;
      let topAlt = topId ? Number(modeState.altitude_by_player?.[topId]) || 0 : 120;
      if (nextAlt > topAlt) {
        modeState.crown_holder_id = loginKey;
        modeState.crown_holder_name = displayName;
        pushModeEvent(modeState, "crown_claimed", { player: displayName, altitude: nextAlt }, nowMs);
      } else {
        pushModeEvent(modeState, "grapple_climb", { player: displayName, altitude: nextAlt }, nowMs);
      }
    } else {
      modeState.altitude_by_player[loginKey] = Math.max(0, curAlt - 25);
      pushModeEvent(modeState, "grapple_slip", { player: displayName }, nowMs);
    }
  } else if (modeId === "sky_dock_balloon") {
    const curAlt = modeState.altitude_by_player[loginKey] !== undefined ? Number(modeState.altitude_by_player[loginKey]) : 200;
    if (isCorrect) {
      const lift = Math.round(85 + speedRatio * 55);
      modeState.altitude_by_player[loginKey] = curAlt + lift;
      pushModeEvent(modeState, "burner_burst", { player: displayName, altitude: curAlt + lift }, nowMs);
    } else {
      modeState.altitude_by_player[loginKey] = Math.max(40, curAlt - 30);
      pushModeEvent(modeState, "balloon_sink", { player: displayName, altitude: Math.max(40, curAlt - 30) }, nowMs);
    }
  } else if (isBatchAMode(modeId)) {
    return applyBatchAModeAnswer(modeState, ctx, nowMs, pushModeEvent);
  } else if (isBatchBMode(modeId)) {
    return applyBatchBModeAnswer(modeState, ctx, nowMs, pushModeEvent);
  }

  return { modeFeedback: feedback, bonusPoints };
}

export function finalizeBossTelegraphIfNeeded(modeState, nowMs = Date.now()) {
  if (!modeState || modeState.mode_id !== "boss_raid") return false;
  const tel = modeState.telegraph;
  if (!tel || !tel.active || tel.resolved) return false;

  const blocked = tel.shield_taps >= tel.target_taps;
  tel.blocked = blocked;
  tel.active = false;
  tel.resolved = true;

  if (blocked) {
    pushModeEvent(modeState, "boss_telegraph_blocked", { shield_taps: tel.shield_taps }, nowMs);
  } else {
    const dmg = modeState.boss_phase === 3 ? 85 : modeState.boss_phase === 2 ? 65 : 45;
    modeState.room_hp = Math.max(0, modeState.room_hp - dmg);
    pushModeEvent(modeState, "boss_wipe_hit", { dmg, room_hp: modeState.room_hp }, nowMs);
    if (modeState.room_hp <= 0 && !modeState.climax_winner) {
      modeState.climax_winner = "coop_loss";
      modeState.climax_reason = `${modeState.boss_name}'s ${modeState.boss_attack_name} wiped the raid!`;
    }
  }
  modeState.updated_ms = nowMs;
  return true;
}

export function applyModeAction(modeState, player, payload = {}, nowMs = Date.now()) {
  if (!modeState || modeState.mode_id === "classic") {
    return { ok: false, status: 400, error: "Current Live room has no special mode actions." };
  }

  const modeId = modeState.mode_id;
  const action = String(payload.action || "").trim().toLowerCase();
  const loginId = String(player?.login_id || "");
  const loginKey = loginId.toLowerCase();
  const displayName = String(player?.display_name || loginId || "Player");
  const teamId = TEAM_KEYS.includes(player?.team_id) ? player.team_id : "A";

  if (modeId === "tug_of_war" && action === "mega_yank") {
    if (!modeState.mega_yank_ready?.[loginKey]) {
      return { ok: false, status: 400, error: "Hit a 3-answer streak to charge Mega Yank!" };
    }
    modeState.mega_yank_ready[loginKey] = false;
    modeState.mega_yanks_used = (Number(modeState.mega_yanks_used) || 0) + 1;
    const dir = teamId === "A" ? -1 : 1;
    const burst = 18;
    modeState.rope_pos = clamp((Number(modeState.rope_pos) || 0) + dir * burst, -100, 100);
    modeState.updated_ms = nowMs;
    pushModeEvent(
      modeState,
      "mega_yank_trigger",
      { team: teamId, player: displayName, rope_pos: modeState.rope_pos },
      nowMs
    );
    if (modeState.rope_pos <= -100 && !modeState.climax_winner) {
      modeState.climax_winner = "A";
      modeState.climax_reason = "Mega Yank pulled Cobalt Volt into the pit!";
    } else if (modeState.rope_pos >= 100 && !modeState.climax_winner) {
      modeState.climax_winner = "B";
      modeState.climax_reason = "Mega Yank pulled Crimson Surge into the pit!";
    }
    return {
      ok: true,
      status: 200,
      body: { ok: true, action: "mega_yank", rope_pos: modeState.rope_pos }
    };
  }

  if (modeId === "boss_raid" && action === "select_class") {
    const roleClass = String(payload.role_class ?? payload.roleClass ?? "").trim().toLowerCase();
    if (!BOSS_RAID_CLASSES.includes(roleClass)) {
      return { ok: false, status: 400, error: "Choose striker, medic, or tank." };
    }
    modeState.player_classes = modeState.player_classes || {};
    modeState.player_classes[loginKey] = roleClass;
    modeState.updated_ms = nowMs;
    pushModeEvent(modeState, "class_selected", { player: displayName, role_class: roleClass }, nowMs);
    return {
      ok: true,
      status: 200,
      body: { ok: true, action: "select_class", role_class: roleClass }
    };
  }

  if (modeId === "boss_raid" && action === "shield_tap") {
    const tel = modeState.telegraph;
    if (!tel || !tel.active) {
      return { ok: false, status: 400, error: "No boss telegraph is currently active." };
    }
    if (nowMs > tel.ends_ms + 1200) {
      finalizeBossTelegraphIfNeeded(modeState, nowMs);
      return { ok: false, status: 400, error: "Boss telegraph window ended." };
    }
    const myClass = modeState.player_classes?.[loginKey] || "striker";
    const rawTaps = clamp(Math.round(Number(payload.taps) || 1), 1, 4);
    const tapPower = (myClass === "tank" ? 1 : 0.5) * rawTaps;
    tel.shield_taps = Number((tel.shield_taps + tapPower).toFixed(1));
    modeState.updated_ms = nowMs;
    if (tel.shield_taps >= tel.target_taps && !tel.blocked) {
      tel.blocked = true;
      tel.active = false;
      tel.resolved = true;
      pushModeEvent(modeState, "boss_telegraph_blocked", { player: displayName, shield_taps: tel.shield_taps }, nowMs);
    } else {
      pushModeEvent(modeState, "shield_tap", { player: displayName, shield_taps: tel.shield_taps, target_taps: tel.target_taps }, nowMs);
    }
    return {
      ok: true,
      status: 200,
      body: {
        ok: true,
        action: "shield_tap",
        shield_taps: tel.shield_taps,
        target_taps: tel.target_taps,
        blocked: tel.blocked
      }
    };
  }

  if (isBatchBMode(modeId)) {
    return applyBatchBModeAction(modeState, player, payload, nowMs, pushModeEvent);
  }

  return { ok: false, status: 400, error: `Unsupported action '${action}' for mode '${modeId}'.` };
}

export function resolveModeRound(modeState, ctx = {}, nowMs = Date.now()) {
  if (!modeState || modeState.mode_id === "classic") return modeState;

  const itemIndex = Number(ctx.itemIndex) || 0;
  if (modeState.round_resolved_for === itemIndex) {
    return modeState;
  }
  modeState.round_resolved_for = itemIndex;
  modeState.updated_ms = nowMs;

  const modeId = modeState.mode_id;
  const players = Array.isArray(ctx.players) ? ctx.players : [];
  const answers = Array.isArray(ctx.answers) ? ctx.answers : [];
  const item = ctx.item || null;
  const isFinalItem = Boolean(ctx.isFinalItem);
  const totalPlayers = Math.max(1, players.length);
  const swingActive = Boolean(modeState.beats?.swing_active);

  if (modeId === "tug_of_war") {
    const bracesA = Number(modeState.round_braces?.A) || 0;
    const bracesB = Number(modeState.round_braces?.B) || 0;
    const pullsA = Number(modeState.round_pulls?.A) || 0;
    const pullsB = Number(modeState.round_pulls?.B) || 0;
    if (bracesA > 0 && pullsB >= 2) {
      const snap = Math.min(18, bracesA * 6) * (swingActive ? 2 : 1);
      modeState.rope_pos = clamp((Number(modeState.rope_pos) || 0) - snap, -100, 100);
      pushModeEvent(modeState, "brace_counter_snap", { team: "A", snap, rope_pos: modeState.rope_pos }, nowMs);
    }
    if (bracesB > 0 && pullsA >= 2) {
      const snap = Math.min(18, bracesB * 6) * (swingActive ? 2 : 1);
      modeState.rope_pos = clamp((Number(modeState.rope_pos) || 0) + snap, -100, 100);
      pushModeEvent(modeState, "brace_counter_snap", { team: "B", snap, rope_pos: modeState.rope_pos }, nowMs);
    }
  } else if (modeId === "trebuchet_siege") {
    const volleyA = [...(modeState.queued_volley?.A || [])];
    const volleyB = [...(modeState.queued_volley?.B || [])];
    const stallsOnB = volleyA.filter((b) => b.target === "catapult").length;
    const stallsOnA = volleyB.filter((b) => b.target === "catapult").length;
    const activeA = stallsOnA > 0 ? volleyA.slice(0, Math.max(0, volleyA.length - stallsOnA)) : volleyA;
    const activeB = stallsOnB > 0 ? volleyB.slice(0, Math.max(0, volleyB.length - stallsOnB)) : volleyB;
    const breachB = swingActive && modeState.keeps.B.wall_hp < modeState.keeps.B.wall_max_hp * 0.5 ? 2 : 1;
    const breachA = swingActive && modeState.keeps.A.wall_hp < modeState.keeps.A.wall_max_hp * 0.5 ? 2 : 1;
    const dmgToB = activeA.reduce((acc, b) => acc + (Number(b.damage) || 12), 0) * breachB;
    const dmgToA = activeB.reduce((acc, b) => acc + (Number(b.damage) || 12), 0) * breachA;

    applyKeepDamage(modeState.keeps.B, dmgToB);
    applyKeepDamage(modeState.keeps.A, dmgToA);

    modeState.last_volley = {
      A: volleyA.slice(0, 24),
      B: volleyB.slice(0, 24),
      dmgToB,
      dmgToA
    };
    modeState.queued_volley = { A: [], B: [] };

    pushModeEvent(
      modeState,
      "trebuchet_volley_launch",
      { countA: volleyA.length, countB: volleyB.length, dmgToB, dmgToA },
      nowMs
    );

    if (modeState.keeps.B.crystal_hp <= 0 && modeState.keeps.A.crystal_hp <= 0) {
      modeState.climax_winner = dmgToB >= dmgToA ? "A" : "B";
      modeState.climax_reason = "Simultaneous crystal shatter decided by heavier siege volley!";
    } else if (modeState.keeps.B.crystal_hp <= 0 && !modeState.climax_winner) {
      modeState.climax_winner = "A";
      modeState.climax_reason = "Red Keep shattered Blue Keep's central crystal!";
    } else if (modeState.keeps.A.crystal_hp <= 0 && !modeState.climax_winner) {
      modeState.climax_winner = "B";
      modeState.climax_reason = "Blue Keep shattered Red Keep's central crystal!";
    }
  } else if (modeId === "dragon_boat") {
    const teamSizes = {};
    for (const tk of Object.keys(modeState.lanes || {})) teamSizes[tk] = 0;
    for (const p of players) {
      if (teamSizes[p.team_id] !== undefined) teamSizes[p.team_id] += 1;
    }
    for (const [tk, lane] of Object.entries(modeState.lanes || {})) {
      const size = Math.max(1, teamSizes[tk] || 1);
      const ratio = lane.round_correct / size;
      if (lane.round_correct > 0 && ratio >= 0.7) {
        lane.sync_waves += 1;
        lane.last_sync = true;
        const surge = swingActive ? 160 : 95;
        lane.distance = clamp(lane.distance + surge, 0, lane.target_distance);
        pushModeEvent(modeState, "dragon_sync_wave", { team: tk, distance: lane.distance }, nowMs);
        if (lane.distance >= lane.target_distance && !modeState.climax_winner) {
          modeState.climax_winner = tk;
          modeState.climax_reason = `Team ${tk} surged across the finish on a Drummer Sync Wave!`;
        }
      }
      // Smart Coxswain safeguard: if designated Coxswain missed or didn't steer, fastest correct teammate or majority vote steers
      const vL = Number(lane.steer_votes?.steer_left) || 0;
      const vR = Number(lane.steer_votes?.steer_right) || 0;
      if (!lane.steered_dir && (vL > 0 || vR > 0 || lane.fastest_correct)) {
        lane.steered_dir = vL >= vR ? "steer_left" : "steer_right";
        lane.active_steerer = lane.fastest_correct?.display_name || `Team ${tk}`;
        lane.distance = clamp(lane.distance + 18, 0, lane.target_distance);
        pushModeEvent(
          modeState,
          "coxswain_steer",
          { team: tk, dir: lane.steered_dir, steerer: lane.active_steerer, handoff: Boolean(lane.coxswain_wrong) },
          nowMs
        );
      }
    }
  } else if (modeId === "gravity_pegboard") {
    const seedState = { s: hashSeed(`${ctx.pin || "000000"}:${itemIndex}:peg`) || 777 };
    const drops = { A: [], B: [] };
    for (const tk of ["A", "B"]) {
      const orbs = modeState.queued_orbs?.[tk] || [];
      const blockers = Number(modeState.queued_blockers?.[tk]) || 0;
      for (let i = 0; i < orbs.length; i += 1) {
        const orb = orbs[i];
        const r = nextPrng(seedState);
        // Blocker weights push orbs toward outer lower-scoring slots
        let slotIdx;
        if (blockers > 0 && nextPrng(seedState) < Math.min(0.75, blockers * 0.25)) {
          slotIdx = r < 0.5 ? (r < 0.25 ? 0 : 1) : r > 0.75 ? 6 : 5;
        } else {
          // Bell-curve distribution toward center 50/100 slots
          const bell = (r + nextPrng(seedState)) * 0.5;
          slotIdx = clamp(Math.floor(bell * PEGBOARD_BUCKETS.length), 0, PEGBOARD_BUCKETS.length - 1);
        }
        const basePts = PEGBOARD_BUCKETS[slotIdx];
        const earned = basePts * (orb.golden ? 2 : 1);
        modeState.team_scores[tk] = (Number(modeState.team_scores?.[tk]) || 0) + earned;
        drops[tk].push({
          golden: Boolean(orb.golden),
          slot: slotIdx,
          points: earned
        });
      }
    }
    modeState.last_drop = {
      round_index: itemIndex,
      blockers: { ...modeState.queued_blockers },
      drops
    };
    modeState.queued_orbs = { A: [], B: [] };
    modeState.queued_blockers = { A: 0, B: 0 };
    pushModeEvent(
      modeState,
      "pegboard_drop",
      {
        scoreA: modeState.team_scores.A,
        scoreB: modeState.team_scores.B,
        countA: drops.A.length,
        countB: drops.B.length
      },
      nowMs
    );
  } else if (modeId === "mecha_hangar") {
    const mA = modeState.mechs.A;
    const mB = modeState.mechs.B;
    const ratingA = computeMechaGearRating(mA, mB);
    const ratingB = computeMechaGearRating(mB, mA);
    if (swingActive && !modeState.halfway_duel_done && !isFinalItem) {
      modeState.halfway_duel_done = true;
      const hwWinner = ratingA === ratingB ? "tie" : ratingA > ratingB ? "A" : "B";
      if (hwWinner === "A") mA.power += 28;
      else if (hwWinner === "B") mB.power += 28;
      modeState.halfway_duel_result = { ratingA, ratingB, winner: hwWinner };
      pushModeEvent(modeState, "mecha_halfway_duel", { ratingA, ratingB, winner: hwWinner }, nowMs);
    }
    if (isFinalItem) {
      const finalA = computeMechaGearRating(mA, mB);
      const finalB = computeMechaGearRating(mB, mA);
      const winner = finalA === finalB ? "tie" : finalA > finalB ? "A" : "B";
      modeState.duel_result = { ratingA: finalA, ratingB: finalB, winner };
      if (winner !== "tie") {
        modeState.climax_winner = winner;
        modeState.climax_reason =
          winner === "A"
            ? "Titan Vanguard overpowered Aegis Striker in the final Mecha Clash!"
            : "Aegis Striker overpowered Titan Vanguard in the final Mecha Clash!";
      }
      pushModeEvent(modeState, "mecha_final_clash", { ratingA: finalA, ratingB: finalB, winner }, nowMs);
    }
  } else if (modeId === "boss_raid") {
    if (modeState.boss_hp > 0 && modeState.room_hp > 0) {
      let tankCount = 0;
      for (const cls of Object.values(modeState.player_classes || {})) {
        if (cls === "tank") tankCount += 1;
      }
      const targetTaps = Math.max(4, tankCount > 0 ? tankCount * 5 : Math.ceil(totalPlayers * 2));
      const banked = Math.max(0, Number(modeState.pre_shield_taps) || 0);
      modeState.pre_shield_taps = 0;
      if (banked >= targetTaps) {
        const overflow = banked - targetTaps;
        const reflectDmg = 35 + overflow * 12;
        modeState.boss_hp = Math.max(0, modeState.boss_hp - reflectDmg);
        modeState.room_hp = Math.min(modeState.room_max_hp || 300, modeState.room_hp + 15);
        modeState.telegraph = {
          active: false,
          round_index: itemIndex,
          started_ms: nowMs,
          ends_ms: nowMs,
          shield_taps: banked,
          target_taps: targetTaps,
          blocked: true,
          resolved: true,
          auto_blocked: true
        };
        pushModeEvent(
          modeState,
          "boss_telegraph_auto_blocked",
          { shield_taps: banked, target_taps: targetTaps, reflect_dmg: reflectDmg, boss_hp: modeState.boss_hp },
          nowMs
        );
        pushModeEvent(modeState, "boss_telegraph_blocked", { shield_taps: banked, auto_blocked: true }, nowMs);
        if (modeState.boss_hp <= 0 && !modeState.climax_winner) {
          modeState.climax_winner = "coop_win";
          modeState.climax_reason = `Banked Dome Shields reflected ${modeState.boss_name}'s strike for the victory!`;
        }
      } else {
        modeState.telegraph = {
          active: true,
          round_index: itemIndex,
          started_ms: nowMs,
          ends_ms: nowMs + 5000,
          shield_taps: banked,
          target_taps: targetTaps,
          blocked: false,
          resolved: false
        };
        pushModeEvent(
          modeState,
          "boss_telegraph_start",
          {
            attack_name: modeState.boss_attack_name,
            shield_taps: banked,
            target_taps: targetTaps,
            ends_ms: nowMs + 5000
          },
          nowMs
        );
      }
    }
  } else if (modeId === "minecart_switchback") {
    const votesR = Number(modeState.junction_votes?.right_ramp) || 0;
    const votesL = Number(modeState.junction_votes?.left_safe) || 0;
    const effectiveTarget = votesR > votesL ? Math.max(55, modeState.target_pct - 10) : modeState.target_pct;
    const hitRamp = modeState.round_correct > 0 && modeState.boost_pct >= effectiveTarget && votesL <= votesR;
    if (hitRamp) {
      modeState.gems += swingActive ? 500 : 300;
      modeState.relics += 1;
      modeState.last_branch = "ramp";
      pushModeEvent(modeState, "minecart_canyon_jump", { gems: modeState.gems, relics: modeState.relics }, nowMs);
    } else {
      modeState.gems += votesL > votesR ? 180 : 100;
      modeState.last_branch = "safe";
      pushModeEvent(modeState, "minecart_safe_tunnel", { gems: modeState.gems }, nowMs);
    }
  } else if (modeId === "lava_shaft") {
    const pct = Math.round((modeState.round_correct / totalPlayers) * 100);
    const magmaRise = 42 + Math.min(24, modeState.overheat_seconds * 3);
    modeState.magma_altitude += magmaRise;
    if (modeState.round_correct > 0 && pct >= modeState.target_pct) {
      modeState.deck += 1;
      modeState.doors_sealed += 1;
      modeState.lift_altitude = Math.max(modeState.lift_altitude + 75, modeState.magma_altitude + 65);
      pushModeEvent(
        modeState,
        "blast_door_slam",
        { deck: modeState.deck, lift_altitude: modeState.lift_altitude, magma_altitude: modeState.magma_altitude },
        nowMs
      );
      if (modeState.deck >= modeState.target_decks && !modeState.climax_winner) {
        modeState.climax_winner = "coop_win";
        modeState.climax_reason = "Rescue lift breached the surface hatch ahead of the magma!";
      }
    } else {
      modeState.lift_altitude += 20;
      pushModeEvent(
        modeState,
        "magma_surge",
        { lift_altitude: modeState.lift_altitude, magma_altitude: modeState.magma_altitude },
        nowMs
      );
      if (modeState.magma_altitude >= modeState.lift_altitude && !modeState.climax_winner) {
        modeState.climax_winner = "coop_loss";
        modeState.climax_reason = "Molten magma caught up to the rescue lift!";
      }
    }
  } else if (modeId === "ufo_tractor_snap") {
    if (modeState.beam_integrity <= 0 || modeState.crate_height <= 15) {
      modeState.crates_saved += 1;
      modeState.crate_height = 0;
      modeState.beam_integrity = 0;
      pushModeEvent(modeState, "tractor_beam_snapped", { crates_saved: modeState.crates_saved }, nowMs);
    } else {
      modeState.crates_abducted += 1;
      modeState.crate_height = 100;
      pushModeEvent(modeState, "crate_abducted", { crates_abducted: modeState.crates_abducted }, nowMs);
    }
  } else if (modeId === "orbital_meteor") {
    const bolts = modeState.locked_turrets.length;
    const destroyed = Math.min(modeState.wave_size, bolts);
    const leaked = Math.max(0, modeState.wave_size - destroyed);
    modeState.meteors_destroyed += destroyed;
    modeState.meteors_impacted += leaked;
    modeState.station_hp = Math.max(0, modeState.station_hp - leaked * 12);
    modeState.last_volley = {
      wave_size: modeState.wave_size,
      bolts,
      destroyed,
      leaked
    };
    pushModeEvent(
      modeState,
      "orbital_laser_volley",
      { bolts, destroyed, leaked, station_hp: modeState.station_hp },
      nowMs
    );
    if (modeState.station_hp <= 0 && !modeState.climax_winner) {
      modeState.climax_winner = "coop_loss";
      modeState.climax_reason = "Asteroid impacts breached the orbital station hull!";
    }
  } else if (modeId === "ramen_rush") {
    const elapsedRoundSec = Math.min(25, Math.max(8, Number(item?.time_limit) || 20));
    modeState.kitchen_clock_sec = Math.max(0, modeState.kitchen_clock_sec - elapsedRoundSec);
    const accPct =
      modeState.round_answered > 0
        ? Math.round((modeState.round_correct / modeState.round_answered) * 100)
        : 0;
    if (modeState.round_correct > 0 && accPct >= 85) {
      modeState.golden_tips += 1;
      modeState.kitchen_clock_sec += 5;
      pushModeEvent(
        modeState,
        "ramen_golden_tip",
        { acc_pct: accPct, kitchen_clock_sec: modeState.kitchen_clock_sec },
        nowMs
      );
    }
    if (modeState.kitchen_clock_sec <= 0 && modeState.tickets_cleared < modeState.target_tickets && !modeState.climax_winner) {
      modeState.climax_winner = "coop_loss";
      modeState.climax_reason = "Kitchen clock expired before all order tickets were cleared!";
    }
  } else if (modeId === "laser_floor") {
    const correctIndices = Array.isArray(item?.correct_indices)
      ? item.correct_indices
      : Number.isInteger(Number(item?.correct_index))
        ? [Number(item.correct_index)]
        : [0];
    modeState.safe_tiles = correctIndices;
    const correctByLogin = new Set(
      answers.filter((a) => Number(a.is_correct) === 1).map((a) => String(a.login_id || "").toLowerCase())
    );
    const dropped = [];
    for (const p of players) {
      const lk = String(p.login_id || "").toLowerCase();
      if (modeState.shields_by_player[lk] === undefined) {
        modeState.shields_by_player[lk] = 3;
      }
      if (!correctByLogin.has(lk)) {
        modeState.shields_by_player[lk] = Math.max(0, modeState.shields_by_player[lk] - 1);
        dropped.push(p.display_name || p.login_id);
      }
    }
    modeState.dropped_players = dropped;
    pushModeEvent(modeState, "laser_floor_sweep", { safe_tiles: correctIndices, dropped_count: dropped.length }, nowMs);
  } else if (modeId === "sky_dock_balloon") {
    modeState.storm_altitude += 75;
    const zapped = [];
    for (const p of players) {
      const lk = String(p.login_id || "").toLowerCase();
      const alt = modeState.altitude_by_player[lk] !== undefined ? Number(modeState.altitude_by_player[lk]) : 200;
      modeState.altitude_by_player[lk] = alt;
      if (alt < modeState.storm_altitude) {
        zapped.push(p.display_name || p.login_id);
      }
    }
    modeState.zapped_players = zapped;
    pushModeEvent(
      modeState,
      "storm_front_rise",
      { storm_altitude: modeState.storm_altitude, zapped_count: zapped.length },
      nowMs
    );
  } else if (isBatchAMode(modeId)) {
    resolveBatchAModeRound(modeState, ctx, nowMs, pushModeEvent);
  } else if (isBatchBMode(modeId)) {
    resolveBatchBModeRound(modeState, ctx, nowMs, pushModeEvent);
  }

  return modeState;
}

function applyKeepDamage(keep, rawDmg) {
  let dmg = Math.max(0, Number(rawDmg) || 0);
  if (dmg <= 0 || !keep) return;
  if (keep.wall_hp > 0) {
    const absorbed = Math.min(keep.wall_hp, dmg);
    keep.wall_hp -= absorbed;
    dmg -= absorbed;
    keep.blocks = Math.ceil((keep.wall_hp / Math.max(1, keep.wall_max_hp)) * 12);
  }
  if (dmg > 0) {
    keep.crystal_hp = Math.max(0, keep.crystal_hp - dmg);
  }
}

export function sanitizeModeStateForClient(modeState, { isHost = false, revealReady = false, myLoginId = "" } = {}) {
  if (!modeState || typeof modeState !== "object") {
    return { mode_id: "classic", category: "classic", events: [] };
  }
  if (isHost) {
    return modeState;
  }

  const clone = { ...modeState };
  // In Double Agent, keep secret mole identities hidden from non-host clients across rounds
  if (clone.mode_id === "double_agent") {
    const myKey = String(myLoginId || "").toLowerCase();
    clone.is_my_mole = Array.isArray(clone.moles) && clone.moles.includes(myKey);
    clone.moles = [];
    return clone;
  }

  if (revealReady) {
    return modeState;
  }

  // For students mid-question, hide tile choices of other students in Laser Floor and safe_tiles
  if (clone.mode_id === "laser_floor") {
    const myKey = String(myLoginId || "").toLowerCase();
    clone.safe_tiles = [];
    clone.tile_by_player = myKey && clone.tile_by_player?.[myKey] !== undefined
      ? { [myKey]: clone.tile_by_player[myKey] }
      : {};
  }
  return clone;
}

// Deduplicated Boss Raid KO roster helper (lowercase login_id, capped for D1 compactness).
export function addBossKoPlayer(modeState, loginKey, displayName = "") {
  if (!modeState || typeof modeState !== "object") return false;
  const lk = String(loginKey || "").trim().toLowerCase();
  if (!lk) return false;
  modeState.ko_players = Array.isArray(modeState.ko_players) ? modeState.ko_players : [];
  if (modeState.ko_players.some((p) => String(p?.login_id || "").toLowerCase() === lk)) {
    return false;
  }
  if (modeState.ko_players.length >= 40) {
    modeState.ko_players.shift();
  }
  modeState.ko_players.push({ login_id: lk, display_name: String(displayName || lk).slice(0, 32) });
  return true;
}

function computeMechaGearRating(mech, rivalMech) {
  if (!mech) return 0;
  const gear = Array.isArray(mech.drafted_gear) ? mech.drafted_gear : [];
  const rivalGear = Array.isArray(rivalMech?.drafted_gear) ? rivalMech.drafted_gear : [];
  const counts = { sword: 0, shield: 0, missile: 0, thruster: 0 };
  const rivalCounts = { sword: 0, shield: 0, missile: 0, thruster: 0 };
  for (const g of gear) if (g in counts) counts[g] += 1;
  for (const g of rivalGear) if (g in rivalCounts) rivalCounts[g] += 1;
  const baseGearScore = counts.sword * 22 + counts.shield * 18 + counts.missile * 24 + counts.thruster * 18;
  // Synergies & counter-play: Thrusters amplify Sword strikes; Shields blunt rival Missiles; Missiles pierce Sword rush.
  const comboBonus = Math.min(counts.sword, counts.thruster) * 16;
  const counterBonus = Math.min(counts.shield, rivalCounts.missile) * 15 + Math.min(counts.missile, rivalCounts.sword) * 12;
  return (Number(mech.tier) || 0) * 100 + (Number(mech.power) || 0) - (Number(mech.misfires) || 0) * 5 + baseGearScore + comboBonus + counterBonus;
}

// Per-player-per-round Beat 2 idempotency guard (auto-prunes previous round map so D1 rows stay small).
export function claimRoundBeat2Slot(modeState, loginKey) {
  if (!modeState || typeof modeState !== "object") return false;
  const lk = String(loginKey || "").trim().toLowerCase();
  if (!lk) return true;
  const roundKey = Number(modeState.beats?.round ?? modeState.round_index ?? 0);
  if (modeState.beat2_applied_round !== roundKey) {
    modeState.beat2_applied_round = roundKey;
    modeState.beat2_applied_players = {};
  }
  modeState.beat2_applied_players = modeState.beat2_applied_players || {};
  if (modeState.beat2_applied_players[lk]) {
    return false;
  }
  if (Object.keys(modeState.beat2_applied_players).length < 80) {
    modeState.beat2_applied_players[lk] = 1;
  }
  return true;
}

// Beat 3 Classic Live Stage: resolves Top-3 Crown Bounty steals on fast/tied correct answers.
// Guarded by bounty_steals_resolved_q idempotency, normalized loginKey matching, and self-steal block.
export function resolveClassicBountySteals(
  modeState,
  { itemIndex = 0, players = [], answers = [], swing = false, nowMs = Date.now() } = {}
) {
  if (!modeState || typeof modeState !== "object") return [];
  const qIdx = Number(itemIndex) || 0;
  if (Number(modeState.bounty_steals_resolved_q) === qIdx) {
    return [];
  }
  modeState.bounty_steals_resolved_q = qIdx;

  const locks = modeState.bounty_locks && typeof modeState.bounty_locks === "object" ? modeState.bounty_locks : {};
  const lockEntries = Object.entries(locks);
  if (!lockEntries.length || !Array.isArray(players) || !players.length) {
    modeState.bounty_locks = {};
    return [];
  }

  const sorted = [...players].sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0));
  const crownHolders = {
    crown_1: sorted[0] || null,
    crown_2: sorted[1] || null,
    crown_3: sorted[2] || null
  };
  const playerByKey = {};
  for (const p of players) {
    const k = String(p?.login_id || "").trim().toLowerCase();
    if (k) playerByKey[k] = p;
  }
  const answerByKey = {};
  for (const a of Array.isArray(answers) ? answers : []) {
    const k = String(a?.login_id || "").trim().toLowerCase();
    if (k) answerByKey[k] = a;
  }

  const bonuses = [];
  const bonusPts = swing ? 200 : 120;
  modeState.bounty_steals = Array.isArray(modeState.bounty_steals) ? modeState.bounty_steals : [];

  for (const [rawChallengerKey, rawTarget] of lockEntries) {
    const challengerKey = String(rawChallengerKey || "").trim().toLowerCase();
    const targetCrown = ["crown_1", "crown_2", "crown_3"].includes(String(rawTarget || "").toLowerCase())
      ? String(rawTarget).toLowerCase()
      : "crown_1";
    const holder = crownHolders[targetCrown];
    if (!challengerKey || !holder) continue;
    const holderKey = String(holder.login_id || "").trim().toLowerCase();
    // Self-steal block: a Top-3 crown holder cannot steal their own crown.
    if (!holderKey || holderKey === challengerKey) continue;

    const cAns = answerByKey[challengerKey];
    const cCorrect = Number(cAns?.is_correct) === 1 || cAns?.is_correct === true;
    if (!cCorrect) continue;

    const hAns = answerByKey[holderKey];
    const hCorrect = Number(hAns?.is_correct) === 1 || hAns?.is_correct === true;
    const cMs = Number(cAns?.answered_ms) || 0;
    const hMs = Number(hAns?.answered_ms) || 0;
    const cPts = Number(cAns?.points_awarded) || 0;
    const hPts = Number(hAns?.points_awarded) || 0;
    // Challenger steals if Crown holder missed, or challenger answered faster / within 250ms speed tie (or higher speed score).
    const wonSpeed = !hCorrect || (cMs > 0 && hMs > 0 ? cMs <= hMs + 250 : cPts >= hPts);
    if (!wonSpeed) continue;

    const cPlayer = playerByKey[challengerKey];
    const challengerOrigId = cPlayer?.login_id || cAns?.login_id || challengerKey;
    const challengerName = String(cPlayer?.display_name || challengerOrigId);
    const holderName = String(holder.display_name || holder.login_id);
    const rec = {
      round_index: qIdx,
      player: challengerName,
      login_id: challengerOrigId,
      target: targetCrown,
      holder: holderName,
      bonus: bonusPts
    };
    bonuses.push(rec);
    modeState.bounty_steals.push(rec);
    if (modeState.bounty_steals.length > 12) {
      modeState.bounty_steals.splice(0, modeState.bounty_steals.length - 12);
    }
    pushModeEvent(modeState, "crown_bounty_stolen", rec, nowMs);
  }

  // Prune per-round lock map so D1 phase_meta_json stays compact.
  modeState.bounty_locks = {};
  return bonuses;
}

export { applyBatchABeatEffect, applyBatchBBeatEffect };

// Applies Core 17 (& Batch A via delegation) Beat 2 Action Toy & Wrong-Answer Recovery Chore mutations directly to modeState
// so every student's iPad interaction drives the live projector stage and Beat 3 climax.
export function applyCoreBeatEffect(
  modeState,
  { player = null, branch = "toy", detail = {}, payload = {}, swing = false, nowMs = Date.now() } = {}
) {
  if (!modeState || typeof modeState !== "object") return;
  const modeId = String(modeState.mode_id || "classic");
  if (isBatchAMode(modeId)) {
    return applyBatchABeatEffect(modeState, { player, branch, detail, payload, swing, nowMs }, pushModeEvent);
  }
  if (isBatchBMode(modeId)) {
    return applyBatchBBeatEffect(modeState, { player, branch, detail, payload, swing, nowMs }, pushModeEvent);
  }
  const loginKey = String(player?.login_id || "").trim().toLowerCase();
  if (!claimRoundBeat2Slot(modeState, loginKey)) return;
  const displayName = String(player?.display_name || player?.login_id || "Player");
  const teamId = TEAM_KEYS.includes(player?.team_id) ? player.team_id : "A";
  const rivalKey = teamId === "A" ? "B" : "A";
  const choice = String(detail.choice || "").toLowerCase();
  const prec = clamp(Number(detail.precision) || 0, 0, 1);
  const mult = swing ? 2 : 1;

  if (modeId === "classic") {
    if (branch === "toy") {
      modeState.bounty_locks = modeState.bounty_locks || {};
      modeState.bounty_locks[loginKey] = choice || "crown_1";
      pushModeEvent(modeState, "crown_bounty_lock", { player: displayName, target: choice || "crown_1" }, nowMs);
    } else {
      modeState.polished_lamps = (Number(modeState.polished_lamps) || 0) + 1;
      pushModeEvent(modeState, "spotlight_polished", { player: displayName }, nowMs);
    }
    return;
  }

  if (modeId === "tug_of_war") {
    const dir = teamId === "A" ? -1 : 1;
    if (branch === "toy") {
      if (choice === "brace") {
        modeState.round_braces = modeState.round_braces || { A: 0, B: 0 };
        modeState.round_braces[teamId] = (Number(modeState.round_braces[teamId]) || 0) + 1;
        pushModeEvent(modeState, "rope_brace", { team: teamId, player: displayName }, nowMs);
      } else {
        const yank = Math.round((4 + prec * 6) * mult);
        modeState.rope_pos = clamp((Number(modeState.rope_pos) || 0) + dir * yank, -100, 100);
        pushModeEvent(modeState, "rope_pull", { team: teamId, delta: yank, rope_pos: modeState.rope_pos }, nowMs);
      }
    } else {
      modeState.rope_pos = clamp((Number(modeState.rope_pos) || 0) + dir * 2, -100, 100);
    }
    return;
  }

  if (modeId === "trebuchet_siege") {
    if (branch === "toy") {
      modeState.queued_volley = modeState.queued_volley || { A: [], B: [] };
      modeState.queued_volley[teamId] = modeState.queued_volley[teamId] || [];
      const list = modeState.queued_volley[teamId];
      const last = list.length ? list[list.length - 1] : null;
      const bonusDmg = Math.round(4 + prec * 8);
      if (last) {
        last.target = choice || "wall";
        last.damage = (Number(last.damage) || 12) + bonusDmg;
      } else {
        list.push({ player: displayName, flaming: prec > 0.65, target: choice || "wall", damage: 12 + bonusDmg });
      }
      pushModeEvent(modeState, "trebuchet_aim_locked", { team: teamId, target: choice || "wall", precision: prec }, nowMs);
    } else {
      if (modeState.soot_players) delete modeState.soot_players[loginKey];
      if (modeState.reload_lock_item) delete modeState.reload_lock_item[loginKey];
      const keep = modeState.keeps?.[teamId];
      if (keep) {
        keep.wall_hp = Math.min(keep.wall_max_hp || 120, (Number(keep.wall_hp) || 0) + 8);
        keep.blocks = Math.ceil((keep.wall_hp / Math.max(1, keep.wall_max_hp || 120)) * 12);
      }
      pushModeEvent(modeState, "masonry_patched", { team: teamId, player: displayName }, nowMs);
    }
    return;
  }

  if (modeId === "dragon_boat") {
    const lane = modeState.lanes?.[teamId];
    if (!lane) return;
    if (branch === "toy") {
      const dir = choice === "steer_right" ? "steer_right" : "steer_left";
      lane.steer_votes = lane.steer_votes || { steer_left: 0, steer_right: 0 };
      lane.steer_votes[dir] = (Number(lane.steer_votes[dir]) || 0) + 1;
      const drumGain = Math.round((12 + prec * 18) * mult);
      lane.distance = clamp(lane.distance + drumGain, 0, lane.target_distance);
      const isCox = lane.coxswain_login === loginKey && !lane.coxswain_wrong;
      const isHandoff = lane.coxswain_wrong && lane.fastest_correct?.login_id === loginKey;
      if (isCox || isHandoff || !lane.steered_dir) {
        lane.steered_dir = dir;
        lane.active_steerer = displayName;
        pushModeEvent(modeState, "coxswain_steer", { team: teamId, dir, steerer: displayName, handoff: Boolean(isHandoff) }, nowMs);
      }
    } else {
      lane.crab_drag = Math.max(0, (Number(lane.crab_drag) || 0) - 1);
      lane.distance = clamp(lane.distance + 10, 0, lane.target_distance);
      pushModeEvent(modeState, "water_bailed", { team: teamId, player: displayName }, nowMs);
    }
    return;
  }

  if (modeId === "gravity_pegboard") {
    modeState.team_scores = modeState.team_scores || { A: 0, B: 0 };
    modeState.queued_blockers = modeState.queued_blockers || { A: 0, B: 0 };
    if (branch === "toy") {
      const slotNum = clamp(parseInt(choice.replace("slot_", ""), 10) || 3, 1, 5);
      const orbs = modeState.queued_orbs?.[teamId] || [];
      const last = orbs.length ? orbs[orbs.length - 1] : null;
      if (last) {
        last.drop_slot = slotNum;
        if (prec > 0.72) last.golden = true;
      }
      const feverPts = Math.round((20 + prec * 35) * (swing ? 3 : 1));
      modeState.team_scores[teamId] = (Number(modeState.team_scores?.[teamId]) || 0) + feverPts;
      pushModeEvent(modeState, "pegboard_slot_drop", { team: teamId, slot: slotNum, points: feverPts }, nowMs);
    } else {
      modeState.queued_blockers[teamId] = Math.max(0, (Number(modeState.queued_blockers?.[teamId]) || 0) - 1);
      modeState.team_scores[teamId] = (Number(modeState.team_scores?.[teamId]) || 0) + 18;
      pushModeEvent(modeState, "bumper_relit", { team: teamId, player: displayName }, nowMs);
    }
    return;
  }

  if (modeId === "reactor_overload") {
    const core = modeState.cores?.[teamId];
    const rival = modeState.cores?.[rivalKey];
    if (!core || !rival) return;
    core.heat = Number(core.heat) || 25;
    rival.heat = Number(rival.heat) || 25;
    if (branch === "toy") {
      if (choice === "vent") {
        core.heat = Math.max(0, core.heat - 28);
        core.charge += 6;
        pushModeEvent(modeState, "reactor_vent", { team: teamId, heat: core.heat }, nowMs);
      } else if (choice === "zap") {
        rival.heat = Math.min(100, rival.heat + 20 * mult);
        rival.charge = Math.max(0, rival.charge - 6);
        pushModeEvent(modeState, "reactor_zap", { from: teamId, to: rivalKey, rival_heat: rival.heat }, nowMs);
      } else {
        core.heat = Math.min(105, core.heat + 18);
        if (core.heat >= 100) {
          core.heat = 55;
          core.charge = Math.max(0, core.charge - 12);
          pushModeEvent(modeState, "reactor_meltdown_stall", { team: teamId }, nowMs);
        } else {
          core.charge += 14 * mult;
          pushModeEvent(modeState, "core_charge", { team: teamId, charge: Math.min(100, core.charge) }, nowMs);
        }
      }
    } else {
      core.heat = Math.max(0, core.heat - 16);
      core.charge += 4;
      pushModeEvent(modeState, "coolant_pumped", { team: teamId, heat: core.heat }, nowMs);
    }
    return;
  }

  if (modeId === "mecha_hangar") {
    const mech = modeState.mechs?.[teamId];
    if (!mech) return;
    if (branch === "toy") {
      mech.drafted_gear = Array.isArray(mech.drafted_gear) ? mech.drafted_gear : [];
      if (mech.drafted_gear.length < 16) mech.drafted_gear.push(choice || "sword");
      mech.power += Math.round((12 + prec * 14) * mult);
      pushModeEvent(modeState, "mecha_gear_drafted", { team: teamId, gear: choice || "sword", power: mech.power }, nowMs);
    } else {
      mech.misfires = Math.max(0, (Number(mech.misfires) || 0) - 1);
      mech.power += 6;
      pushModeEvent(modeState, "mecha_patch_welded", { team: teamId, player: displayName }, nowMs);
    }
    return;
  }

  if (modeId === "potion_cauldron") {
    const cauldron = modeState.cauldrons?.[teamId];
    const rival = modeState.cauldrons?.[rivalKey];
    if (!cauldron) return;
    const recipe = ["moonleaf", "ember_root", "frost_pearl"];
    const targetIngredient = recipe[(Number(modeState.round_index) || 0) % recipe.length];
    if (branch === "toy") {
      if (choice === "sour_slime" && rival) {
        rival.slime_blocks = Math.min(2, (Number(rival.slime_blocks) || 0) + 1);
        pushModeEvent(modeState, "sour_slime", { team: rivalKey, from: teamId, player: displayName }, nowMs);
      } else {
        const matched = choice === targetIngredient;
        cauldron.fill += (matched ? 18 : 9) * (swing ? 2 : 1);
        while (cauldron.fill >= 100) {
          cauldron.fill -= 100;
          cauldron.brewed += 1;
          pushModeEvent(modeState, "potion_brewed", { team: teamId, brewed: cauldron.brewed }, nowMs);
        }
        pushModeEvent(modeState, "elixir_reagent", { team: teamId, ingredient: choice, matched }, nowMs);
      }
    } else {
      cauldron.fill += 6;
      pushModeEvent(modeState, "hearth_fanned", { team: teamId, player: displayName }, nowMs);
    }
    return;
  }

  if (modeId === "boss_raid") {
    modeState.ko_players = Array.isArray(modeState.ko_players) ? modeState.ko_players : [];
    if (branch === "toy") {
      if (choice === "revive") {
        let idx = modeState.ko_players.findIndex((p) => String(p?.login_id || "").toLowerCase() !== loginKey);
        if (idx < 0 && modeState.ko_players.length > 0) idx = 0;
        const revived = idx >= 0 ? modeState.ko_players.splice(idx, 1)[0] : null;
        modeState.room_hp = Math.min(modeState.room_max_hp || 300, (Number(modeState.room_hp) || 0) + 26);
        pushModeEvent(
          modeState,
          "party_revive",
          {
            player: displayName,
            revived_player: revived?.display_name || "",
            ko_remaining: modeState.ko_players.length,
            room_hp: modeState.room_hp
          },
          nowMs
        );
      } else if (choice === "dome_shield") {
        modeState.room_hp = Math.min(modeState.room_max_hp || 300, (Number(modeState.room_hp) || 0) + 12);
        if (modeState.telegraph?.active && !modeState.telegraph.resolved) {
          modeState.telegraph.shield_taps += 2;
          if (modeState.telegraph.shield_taps >= modeState.telegraph.target_taps && !modeState.telegraph.blocked) {
            modeState.telegraph.blocked = true;
            modeState.telegraph.active = false;
            modeState.telegraph.resolved = true;
            pushModeEvent(modeState, "boss_telegraph_blocked", { player: displayName, shield_taps: modeState.telegraph.shield_taps }, nowMs);
          }
        } else {
          modeState.pre_shield_taps = Math.min(40, (Number(modeState.pre_shield_taps) || 0) + 2);
        }
        pushModeEvent(modeState, "dome_shield_up", { player: displayName, banked_taps: Number(modeState.pre_shield_taps) || 0 }, nowMs);
      } else {
        const dmg = Math.round((28 + prec * 26) * mult);
        modeState.boss_hp = Math.max(0, (Number(modeState.boss_hp) || 0) - dmg);
        pushModeEvent(modeState, "weak_spot_break", { player: displayName, dmg, boss_hp: modeState.boss_hp }, nowMs);
      }
    } else {
      const prevLen = modeState.ko_players.length;
      modeState.ko_players = modeState.ko_players.filter((p) => String(p?.login_id || "").toLowerCase() !== loginKey);
      modeState.room_hp = Math.min(modeState.room_max_hp || 300, (Number(modeState.room_hp) || 0) + 10);
      pushModeEvent(
        modeState,
        "mana_spark_gathered",
        { player: displayName, self_rallied: modeState.ko_players.length < prevLen, ko_remaining: modeState.ko_players.length },
        nowMs
      );
    }
    return;
  }

  if (modeId === "minecart_switchback") {
    if (branch === "toy") {
      const side = choice === "right_ramp" ? "right_ramp" : "left_safe";
      modeState.junction_votes = modeState.junction_votes || { left_safe: 0, right_ramp: 0 };
      modeState.junction_votes[side] = (Number(modeState.junction_votes[side]) || 0) + 1;
      modeState.boost_pct = clamp((Number(modeState.boost_pct) || 0) + Math.round(6 + prec * 10), 0, 100);
      pushModeEvent(modeState, "junction_vote", { player: displayName, branch: side, boost_pct: modeState.boost_pct }, nowMs);
    } else {
      modeState.boost_pct = clamp((Number(modeState.boost_pct) || 0) + 5, 0, 100);
      pushModeEvent(modeState, "axles_oiled", { player: displayName }, nowMs);
    }
    return;
  }

  if (modeId === "lava_shaft") {
    if (branch === "toy") {
      if (choice === "rescue_rope") {
        const friend = String(payload?.target_player || "Teammate").slice(0, 36);
        modeState.lift_altitude += Math.round(22 * mult);
        pushModeEvent(modeState, "classmate_rescued", { player: displayName, target: friend, lift_altitude: modeState.lift_altitude }, nowMs);
      } else if (choice === "blast_door") {
        modeState.overheat_seconds = Math.max(0, (Number(modeState.overheat_seconds) || 0) - 2);
        modeState.doors_sealed = (Number(modeState.doors_sealed) || 0) + 1;
        pushModeEvent(modeState, "airlock_locked", { player: displayName }, nowMs);
      } else {
        modeState.lift_altitude += Math.round((16 + prec * 16) * mult);
        pushModeEvent(modeState, "winch_pull", { player: displayName, lift_altitude: modeState.lift_altitude }, nowMs);
      }
    } else {
      modeState.overheat_seconds = Math.max(0, (Number(modeState.overheat_seconds) || 0) - 2);
      modeState.lift_altitude += 8;
      pushModeEvent(modeState, "rung_cooled", { player: displayName }, nowMs);
    }
    return;
  }

  if (modeId === "ufo_tractor_snap") {
    if (branch === "toy") {
      const cut = Math.round((14 + prec * 18) * mult);
      modeState.beam_integrity = Math.max(0, (Number(modeState.beam_integrity) || 0) - cut);
      modeState.crate_height = Math.max(0, (Number(modeState.crate_height) || 0) - Math.round(cut * 0.6));
      pushModeEvent(
        modeState,
        "tether_cable_snipped",
        { player: displayName, cable: Number(payload?.cable_idx) || 0, beam_integrity: modeState.beam_integrity },
        nowMs
      );
    } else {
      modeState.beam_integrity = Math.max(0, (Number(modeState.beam_integrity) || 0) - 8);
      pushModeEvent(modeState, "turret_battery_charged", { player: displayName }, nowMs);
    }
    return;
  }

  if (modeId === "orbital_meteor") {
    if (branch === "toy") {
      const sec = ["sector_a", "sector_b", "sector_c"].includes(choice) ? choice : "sector_a";
      modeState.sector_locks = modeState.sector_locks || { sector_a: 0, sector_b: 0, sector_c: 0 };
      modeState.sector_locks[sec] = (Number(modeState.sector_locks[sec]) || 0) + 1;
      const targetSec = modeState.splitter_sector || "sector_b";
      if (!modeState.splitter_cracked && sec === targetSec && modeState.sector_locks[sec] >= 3) {
        modeState.splitter_cracked = true;
        modeState.meteors_destroyed = (Number(modeState.meteors_destroyed) || 0) + 2;
        modeState.station_hp = Math.min(modeState.station_max_hp || 100, (Number(modeState.station_hp) || 0) + 6);
        pushModeEvent(modeState, "splitter_meteor_shattered", { sector: sec }, nowMs);
      } else {
        pushModeEvent(modeState, "sector_focus_lock", { player: displayName, sector: sec }, nowMs);
      }
    } else {
      if (Array.isArray(modeState.static_players)) {
        modeState.static_players = modeState.static_players.filter((x) => x !== loginKey);
      }
      modeState.station_hp = Math.min(modeState.station_max_hp || 100, (Number(modeState.station_hp) || 0) + 3);
      pushModeEvent(modeState, "radar_static_cleared", { player: displayName }, nowMs);
    }
    return;
  }

  if (modeId === "ramen_rush") {
    const wanted = modeState.ticket_topping || ["miso", "egg", "spicy", "chashu"][(Number(modeState.round_index) || 0) % 4];
    if (branch === "toy") {
      const exact = choice === wanted;
      modeState.bowl_progress = (Number(modeState.bowl_progress) || 0) + (exact ? 2 : 1);
      if (modeState.bowl_progress >= (Number(modeState.bowl_target) || 8)) {
        modeState.bowl_progress -= Number(modeState.bowl_target) || 8;
        modeState.tickets_cleared = (Number(modeState.tickets_cleared) || 0) + 1;
        pushModeEvent(modeState, "ramen_bowl_served", { tickets_cleared: modeState.tickets_cleared }, nowMs);
      } else {
        pushModeEvent(modeState, "topping_flung", { player: displayName, topping: choice, exact }, nowMs);
      }
    } else {
      modeState.kitchen_clock_sec = (Number(modeState.kitchen_clock_sec) || 0) + 4;
      pushModeEvent(modeState, "counter_wiped", { player: displayName }, nowMs);
    }
    return;
  }

  if (modeId === "laser_floor") {
    modeState.shields_by_player = modeState.shields_by_player || {};
    const cur = modeState.shields_by_player[loginKey] !== undefined ? Number(modeState.shields_by_player[loginKey]) : 3;
    if (branch === "toy") {
      if (prec >= 0.45) {
        modeState.shields_by_player[loginKey] = Math.min(4, cur + 1);
      }
      pushModeEvent(modeState, "laser_sweep_dodge", { player: displayName, move: choice || "hop" }, nowMs);
    } else {
      modeState.shields_by_player[loginKey] = Math.min(3, cur + 1);
      pushModeEvent(modeState, "alarm_node_jammed", { player: displayName }, nowMs);
    }
    return;
  }

  if (modeId === "crown_island") {
    modeState.altitude_by_player = modeState.altitude_by_player || {};
    modeState.safe_floor_by_player = modeState.safe_floor_by_player || {};
    const cur = Number(modeState.altitude_by_player[loginKey]) || 0;
    if (branch === "toy") {
      if (choice === "safe_step") {
        const next = cur + 45;
        modeState.altitude_by_player[loginKey] = next;
        modeState.safe_floor_by_player[loginKey] = next;
        pushModeEvent(modeState, "safe_step_locked", { player: displayName, altitude: next }, nowMs);
      } else {
        const gain = prec >= 0.35 ? Math.round((75 + prec * 35) * (swing ? 1.3 : 1)) : -20;
        const floor = Number(modeState.safe_floor_by_player[loginKey]) || 0;
        const next = Math.max(floor, cur + gain);
        modeState.altitude_by_player[loginKey] = next;
        pushModeEvent(modeState, gain > 0 ? "grapple_climb" : "grapple_slip", { player: displayName, altitude: next }, nowMs);
      }
    } else {
      const next = cur + 25;
      modeState.altitude_by_player[loginKey] = next;
      modeState.safe_floor_by_player[loginKey] = Math.max(Number(modeState.safe_floor_by_player[loginKey]) || 0, next);
      pushModeEvent(modeState, "rope_cinched", { player: displayName, altitude: next }, nowMs);
    }
    return;
  }

  if (modeId === "sky_dock_balloon") {
    modeState.altitude_by_player = modeState.altitude_by_player || {};
    modeState.sandbags_by_player = modeState.sandbags_by_player || {};
    const cur = modeState.altitude_by_player[loginKey] !== undefined ? Number(modeState.altitude_by_player[loginKey]) : 200;
    if (branch === "toy") {
      if (choice === "sandbag") {
        if (swing) {
          const used = (Number(modeState.sandbags_by_player[loginKey]) || 0) > 0 ? 140 : 95;
          modeState.sandbags_by_player[loginKey] = 0;
          modeState.altitude_by_player[loginKey] = cur + used;
        } else {
          modeState.sandbags_by_player[loginKey] = (Number(modeState.sandbags_by_player[loginKey]) || 0) + 1;
          modeState.altitude_by_player[loginKey] = cur + 40;
        }
        pushModeEvent(modeState, "sandbag_action", { player: displayName, swing }, nowMs);
      } else {
        const tailwind = prec >= 0.28 ? Math.round(55 + prec * 55) : -15;
        modeState.altitude_by_player[loginKey] = Math.max(50, cur + tailwind);
        pushModeEvent(modeState, tailwind > 0 ? "burner_burst" : "lightning_singe", { player: displayName }, nowMs);
      }
    } else {
      modeState.altitude_by_player[loginKey] = cur + 30;
      pushModeEvent(modeState, "silk_patched", { player: displayName }, nowMs);
    }
  }
}
