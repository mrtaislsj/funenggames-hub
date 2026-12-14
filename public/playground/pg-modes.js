// Class Playground - Shared Mode, Arena, Rule & Nameplate Catalog
// Imported by Cloudflare Worker (lib/playground.js) AND the browser client.
// Pure data + pure functions only (no DOM, no THREE). Strictly ZERO emojis and ZERO SVG.

export const PLAYGROUND_PUBLIC_CLASSES = ["3A", "3B", "3C", "3D", "4A", "4B", "4C"];
export const PLAYGROUND_ALL_CLASSES = [...PLAYGROUND_PUBLIC_CLASSES, "4D", "staff"];

export const PG_COIN_REWARDS = {
  first: 3,
  podium: 2,
  complete: 1
};
export const PG_DAILY_REWARD_CAP = 3;
export const PG_SEED_DROP_CHANCE = 0.3;

export const PG_MIN_PLAYERS = 2;
export const PG_MAX_PLAYERS = 8;

export const PG_BASE_SPEED = 5.4;
export const PG_SPRINT_SPEED = 7.4;
export const PG_IT_SPEED_MULT = 1.12;
export const PG_CROWN_SPEED_MULT = 0.92;
export const PG_CROUCH_SPEED_MULT = 0.52;

export const PG_TAG_RADIUS = 1.6;
export const PG_TAG_NETWORK_RADIUS = 2.4;
export const PG_TAG_IMMUNITY_MS = 2000;

export const PG_HIDE_PHASE_MS = 15000;
export const PG_PULSE_COOLDOWN_MS = 6000;
export const PG_PULSE_RADIUS = 16;
export const PG_PULSE_REVEAL_MS = 3200;

export const PG_THAW_RADIUS = 1.8;
export const PG_THAW_DURATION_MS = 1200;

export const PG_CROWN_PICKUP_RADIUS = 1.5;
export const PG_CROWN_DROP_IMMUNITY_MS = 1500;

export const PG_ARENA_HALF = 24;

export const PLAYGROUND_MODES = [
  {
    id: "tag",
    name: "Classic Tag",
    durationSec: 60,
    shortRule: "Stay away from the amber beacon! One touch passes It after a 2s shield.",
    winRule: "Longest safe survival time wins.",
    accentHex: "#f59e0b"
  },
  {
    id: "hide_seek",
    name: "Hide-and-Seek",
    durationSec: 90,
    shortRule: "15s Hide Phase, then 75s Seek! Hold Crouch near cover to hide your nameplate.",
    winRule: "Surviving Hiders win; Seekers earn points for pulsing & tagging.",
    accentHex: "#38bdf8"
  },
  {
    id: "zombie_run",
    name: "Zombie Run",
    durationSec: 90,
    shortRule: "Shadow Runners convert Survivors on touch. Hold out until 0:00!",
    winRule: "Survivors score every 10s + bonus at 0:00; Shadows score per tag.",
    accentHex: "#a855f7"
  },
  {
    id: "freeze_tag",
    name: "Lantern Freeze Tag",
    durationSec: 75,
    shortRule: "Taggers encase Runners in crystal ice. Stand beside frozen teammates 1.2s to thaw!",
    winRule: "Unfrozen Runners & rescuers earn top score; Taggers win if all freeze.",
    accentHex: "#22d3ee"
  },
  {
    id: "crown_keep",
    name: "Crown Keep-Away",
    durationSec: 75,
    shortRule: "Grab the center Golden Crown! Carrying slows you 8%; a tag pops it loose.",
    winRule: "Most crown points held when the clock expires wins.",
    accentHex: "#facc15"
  }
];

export const PLAYGROUND_MODE_BY_ID = Object.fromEntries(PLAYGROUND_MODES.map((m) => [m.id, m]));

function makeRingSpawns(radius = 13.5, count = 8) {
  const pts = [];
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2 + Math.PI / 8;
    pts.push({
      x: Math.round(Math.cos(a) * radius * 100) / 100,
      y: 0,
      z: Math.round(Math.sin(a) * radius * 100) / 100,
      yaw: Math.atan2(-Math.cos(a), -Math.sin(a))
    });
  }
  return pts;
}

export const PLAYGROUND_ARENAS = [
  {
    id: "cobblestone_square",
    name: "Grand Cobblestone Square",
    subtitle: "Walled market plaza with portcullis gates and tiered fountain",
    surface: "cobblestone",
    accentHex: "#f59e0b",
    fogHex: "#cfdceb",
    boundsHalf: PG_ARENA_HALF,
    spawns: makeRingSpawns(13.5),
    crownSpawn: { x: 0, y: 1.05, z: 0 }
  },
  {
    id: "riverbank_pasture",
    name: "Riverbank Pasture",
    subtitle: "Sunlit clover meadow, dry-stone walls, and arched timber bridge",
    surface: "grass",
    accentHex: "#4ade80",
    fogHex: "#d8ecd6",
    boundsHalf: PG_ARENA_HALF,
    spawns: [
      { x: -12, y: 0, z: -10, yaw: 0.7 },
      { x: 12, y: 0, z: -10, yaw: -0.7 },
      { x: -12, y: 0, z: 10, yaw: 2.4 },
      { x: 12, y: 0, z: 10, yaw: -2.4 },
      { x: -15, y: 0, z: 0, yaw: 1.57 },
      { x: 15, y: 0, z: 0, yaw: -1.57 },
      { x: -6, y: 0, z: -14, yaw: 0.3 },
      { x: 6, y: 0, z: 14, yaw: -2.8 }
    ],
    crownSpawn: { x: 0, y: 1.85, z: 0 }
  },
  {
    id: "twilight_abbey",
    name: "Twilight Bog & Abbey",
    subtitle: "Misty marsh boardwalks, gothic arches, and drifting fireflies",
    surface: "timber",
    accentHex: "#7dd3fc",
    fogHex: "#1c263b",
    boundsHalf: PG_ARENA_HALF,
    spawns: makeRingSpawns(12.5),
    crownSpawn: { x: 0, y: 0.95, z: 0 }
  },
  {
    id: "frontier_monastery",
    name: "Frontier Ruined Monastery",
    subtitle: "Charred ashlar colonnades, dry ditch, and glowing ember braziers",
    surface: "cobblestone",
    accentHex: "#fb923c",
    fogHex: "#4a332b",
    boundsHalf: PG_ARENA_HALF,
    spawns: makeRingSpawns(14),
    crownSpawn: { x: 0, y: 0.95, z: 0 }
  },
  {
    id: "volcanic_jungle",
    name: "Volcanic Jungle Rim",
    subtitle: "Tropical palm trails, basalt cliffs, and glowing magma vents",
    surface: "sand",
    accentHex: "#f97316",
    fogHex: "#2d1d1c",
    boundsHalf: PG_ARENA_HALF,
    spawns: makeRingSpawns(13.5),
    crownSpawn: { x: 0, y: 0.95, z: 0 }
  },
  {
    id: "canopy_village",
    name: "Canopy Treetop Village",
    subtitle: "Colossal buttressed trunks, elevated timber decks, and rope bridges",
    surface: "timber",
    accentHex: "#86efac",
    fogHex: "#bfd9c4",
    boundsHalf: PG_ARENA_HALF,
    spawns: makeRingSpawns(13.5),
    crownSpawn: { x: 0, y: 3.3, z: 0 }
  },
  {
    id: "whitestone_citadel",
    name: "White-Stone Hedge Citadel",
    subtitle: "Limestone castle ramparts, trimmed topiary mazes, and marble fountain",
    surface: "cobblestone",
    accentHex: "#e2e8f0",
    fogHex: "#dbe9f6",
    boundsHalf: PG_ARENA_HALF,
    spawns: makeRingSpawns(14.5),
    crownSpawn: { x: 0, y: 1.0, z: 0 }
  },
  {
    id: "sunstone_oasis",
    name: "Sunstone Oasis Bazaar",
    subtitle: "Sandstone arches, wind-rippled dunes, and turquoise oasis pool",
    surface: "sand",
    accentHex: "#fbbf24",
    fogHex: "#f3dec1",
    boundsHalf: PG_ARENA_HALF,
    spawns: makeRingSpawns(14),
    crownSpawn: { x: 0, y: 0.95, z: 0 }
  },
  {
    id: "willow_manor",
    name: "Whispering Willow Manor",
    subtitle: "Swaying willow curtains, iron garden gates, and warm manor windows",
    surface: "grass",
    accentHex: "#a7f3d0",
    fogHex: "#253342",
    boundsHalf: PG_ARENA_HALF,
    spawns: makeRingSpawns(13.5),
    crownSpawn: { x: 0, y: 0.95, z: 0 }
  },
  {
    id: "starlight_glade",
    name: "Starlight Mushroom Glade",
    subtitle: "Bioluminescent giant toadstools, crystal footbridges, and spore motes",
    surface: "grass",
    accentHex: "#22d3ee",
    fogHex: "#171738",
    boundsHalf: PG_ARENA_HALF,
    spawns: makeRingSpawns(13.5),
    crownSpawn: { x: 0, y: 0.95, z: 0 }
  },
  {
    id: "frostfjord_harbor",
    name: "Frostfjord Timber Harbor",
    subtitle: "Snow-draped pines, frosted piers, moored longships, and shoreline fires",
    surface: "snow",
    accentHex: "#bae6fd",
    fogHex: "#cad8e8",
    boundsHalf: PG_ARENA_HALF,
    spawns: [
      { x: -14, y: 0, z: -10, yaw: 0.5 },
      { x: 14, y: 0, z: -10, yaw: -0.5 },
      { x: -12, y: 0, z: -2, yaw: 1.2 },
      { x: 12, y: 0, z: -2, yaw: -1.2 },
      { x: -15, y: 0, z: 4, yaw: 1.5 },
      { x: 15, y: 0, z: 4, yaw: -1.5 },
      { x: -7, y: 0, z: -14, yaw: 0.2 },
      { x: 7, y: 0, z: -14, yaw: -0.2 }
    ],
    crownSpawn: { x: 0, y: 1.5, z: 4 }
  },
  {
    id: "clockwork_courtyard",
    name: "Clockwork Castle Courtyard",
    subtitle: "Animated brass clocktower, twin stone bridges, and riverside hedges",
    surface: "cobblestone",
    accentHex: "#facc15",
    fogHex: "#d6e2ee",
    boundsHalf: PG_ARENA_HALF,
    spawns: makeRingSpawns(14),
    crownSpawn: { x: 0, y: 0.95, z: 0 }
  }
];

export const PLAYGROUND_ARENA_BY_ID = Object.fromEntries(PLAYGROUND_ARENAS.map((a) => [a.id, a]));

/** Strict "[display name] · [class number]" (never "No."), or "[display name] · Staff". */
export function formatPlaygroundLabel(displayName, classNumber, role = "", className = "") {
  const name = String(displayName || "").trim() || "Student";
  const r = String(role || "").trim().toLowerCase();
  const cls = String(className || "").trim().toLowerCase();
  const n = Number(classNumber);
  const isStaff = r === "admin" || r === "teacher" || cls === "staff";
  if (isStaff && (!Number.isFinite(n) || n <= 0)) return `${name} \u00b7 Staff`;
  if (Number.isFinite(n) && n > 0 && !isStaff) return `${name} \u00b7 ${Math.round(n)}`;
  if (isStaff) return `${name} \u00b7 Staff`;
  return `${name} \u00b7 Staff`;
}

export function pickResolvedMode(modeId, rng = Math.random) {
  if (modeId && modeId !== "random" && PLAYGROUND_MODE_BY_ID[modeId]) return modeId;
  const idx = Math.floor(rng() * PLAYGROUND_MODES.length) % PLAYGROUND_MODES.length;
  return PLAYGROUND_MODES[idx].id;
}

export function pickResolvedArena(arenaId, rng = Math.random) {
  if (arenaId && arenaId !== "random" && PLAYGROUND_ARENA_BY_ID[arenaId]) return arenaId;
  const idx = Math.floor(rng() * PLAYGROUND_ARENAS.length) % PLAYGROUND_ARENAS.length;
  return PLAYGROUND_ARENAS[idx].id;
}
