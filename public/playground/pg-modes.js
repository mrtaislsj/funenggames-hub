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

export const PG_BASE_SPEED = 6.2;
export const PG_SPRINT_SPEED = 8.6;
export const PG_IT_SPEED_MULT = 1.12;
export const PG_CROWN_SPEED_MULT = 0.92;
export const PG_CROUCH_SPEED_MULT = 0.52;

export const PG_TAG_RADIUS = 1.6;
export const PG_TAG_NETWORK_RADIUS = 2.4;
export const PG_TAG_IMMUNITY_MS = 2000;
export const PG_VERTICAL_TAG_LIMIT = 2.4;

export const PG_HIDE_PHASE_MS = 15000;
export const PG_PULSE_COOLDOWN_MS = 6000;
export const PG_PULSE_RADIUS = 24;
export const PG_PULSE_REVEAL_MS = 3200;

export const PG_THAW_RADIUS = 1.8;
export const PG_THAW_DURATION_MS = 1200;

export const PG_CROWN_PICKUP_RADIUS = 1.5;
export const PG_CROWN_DROP_IMMUNITY_MS = 1500;

export const PG_ARENA_HALF = 65;

export const PLAYGROUND_RENDER_STYLES = [
  { id: "auto", name: "Auto (Biome Default)", shortName: "Auto" },
  { id: "pbr_ultra", name: "Physical PBR Ultra", shortName: "Physical PBR Ultra" },
  { id: "aaa_cel_toon", name: "AAA Anime Cel-Toon", shortName: "AAA Anime Cel-Toon" },
  { id: "cinematic_bokeh", name: "Cinematic Bokeh HDR", shortName: "Cinematic Bokeh HDR" },
  { id: "volcanic_hdr", name: "Volcanic Atmospheric HDR", shortName: "Volcanic Atmospheric HDR" },
  { id: "gothic_chiaroscuro", name: "Gothic Chiaroscuro", shortName: "Gothic Chiaroscuro" },
  { id: "sunlit_arch_gi", name: "Sunlit Daylight GI", shortName: "Sunlit Daylight GI" }
];

export const PLAYGROUND_RENDER_STYLE_BY_ID = Object.fromEntries(PLAYGROUND_RENDER_STYLES.map((s) => [s.id, s]));

export const PLAYGROUND_QUALITY_PRESETS = [
  { id: "auto", name: "Quality: Auto" },
  { id: "ultra", name: "Quality: Ultra" },
  { id: "balanced_ipad", name: "Quality: Balanced iPad" }
];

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
    subtitle: "Walled market square, palace courtyard, bank vault basement, and stained-glass chapel",
    surface: "cobblestone",
    accentHex: "#f59e0b",
    fogHex: "#cfdceb",
    boundsHalf: 65,
    floorCount: 4,
    floors: ["B1", "1F", "2F", "3F"],
    defaultRenderer: "pbr_ultra",
    spawns: makeRingSpawns(22),
    crownSpawn: { x: 0, y: 1.05, z: 0 }
  },
  {
    id: "riverbank_pasture",
    name: "Riverbank Pasture",
    subtitle: "Four-level riverside castle, rotating three-floor windmill, arched bridge, and pastures",
    surface: "grass",
    accentHex: "#4ade80",
    fogHex: "#d8ecd6",
    boundsHalf: 65,
    floorCount: 4,
    floors: ["B1", "1F", "2F", "3F"],
    defaultRenderer: "aaa_cel_toon",
    spawns: [
      { x: -18, y: 0, z: -14, yaw: 0.7 },
      { x: 18, y: 0, z: -14, yaw: -0.7 },
      { x: -18, y: 0, z: 14, yaw: 2.4 },
      { x: 18, y: 0, z: 14, yaw: -2.4 },
      { x: -24, y: 0, z: 0, yaw: 1.57 },
      { x: 24, y: 0, z: 0, yaw: -1.57 },
      { x: -10, y: 0, z: -22, yaw: 0.3 },
      { x: 10, y: 0, z: 22, yaw: -2.8 }
    ],
    crownSpawn: { x: 0, y: 2.15, z: 0 }
  },
  {
    id: "twilight_abbey",
    name: "Twilight Bog & Abbey",
    subtitle: "Foggy marsh boardwalks, burial mound crypt vaults, swamp inn tunnel, and gothic abbey tower",
    surface: "timber",
    accentHex: "#7dd3fc",
    fogHex: "#1c263b",
    boundsHalf: 65,
    floorCount: 4,
    floors: ["B1", "1F", "2F", "3F"],
    defaultRenderer: "gothic_chiaroscuro",
    spawns: makeRingSpawns(21),
    crownSpawn: { x: 0, y: 0.95, z: 0 }
  },
  {
    id: "frontier_monastery",
    name: "Frontier Ruined Monastery",
    subtitle: "Two-floor cloister monastery, wide frontier ditch, charred ruins, and underground lever cellar",
    surface: "cobblestone",
    accentHex: "#fb923c",
    fogHex: "#c9d9eb",
    boundsHalf: 60,
    floorCount: 3,
    floors: ["B1", "1F", "2F"],
    defaultRenderer: "sunlit_arch_gi",
    spawns: makeRingSpawns(20),
    crownSpawn: { x: 0, y: 0.95, z: 4 }
  },
  {
    id: "volcanic_jungle",
    name: "Volcanic Jungle Rim",
    subtitle: "Tropical plantation beach, smoking basalt crater rope descent, and subterranean lava dungeon",
    surface: "sand",
    accentHex: "#f97316",
    fogHex: "#2d1d1c",
    boundsHalf: 65,
    floorCount: 2,
    floors: ["B1", "1F"],
    defaultRenderer: "volcanic_hdr",
    spawns: makeRingSpawns(22),
    crownSpawn: { x: 0, y: 1.8, z: 0 }
  },
  {
    id: "canopy_village",
    name: "Canopy Treetop Village",
    subtitle: "Colossal three-floor Grand Tree loft, bouncy giant mushrooms, ball pitch, and rope-bridge treehouses",
    surface: "timber",
    accentHex: "#86efac",
    fogHex: "#bfd9c4",
    boundsHalf: 62.5,
    floorCount: 3,
    floors: ["1F", "2F", "3F"],
    defaultRenderer: "aaa_cel_toon",
    spawns: makeRingSpawns(21),
    crownSpawn: { x: 0, y: 4.95, z: 0 }
  },
  {
    id: "whitestone_citadel",
    name: "White-Stone Hedge Citadel",
    subtitle: "Four-level white limestone castle, topiary hedge park, two-floor party hall, and mine cavern",
    surface: "cobblestone",
    accentHex: "#e2e8f0",
    fogHex: "#dbe9f6",
    boundsHalf: 70,
    floorCount: 5,
    floors: ["B1", "1F", "2F", "3F", "4F"],
    defaultRenderer: "aaa_cel_toon",
    spawns: makeRingSpawns(24),
    crownSpawn: { x: 0, y: 1.05, z: 0 }
  },
  {
    id: "sunstone_oasis",
    name: "Sunstone Oasis Bazaar",
    subtitle: "Domed desert palace, silk-awning bazaar rows, turquoise oasis pool, and quicksand cave tunnel",
    surface: "sand",
    accentHex: "#fbbf24",
    fogHex: "#f3dec1",
    boundsHalf: 65,
    floorCount: 3,
    floors: ["B1", "1F", "2F"],
    defaultRenderer: "pbr_ultra",
    spawns: makeRingSpawns(22),
    crownSpawn: { x: 0, y: 0.95, z: 0 }
  },
  {
    id: "willow_manor",
    name: "Whispering Willow Manor",
    subtitle: "Weeping willow estate, three-floor haunted gothic manor, attic coil lab, and twin crypt cellars",
    surface: "grass",
    accentHex: "#a7f3d0",
    fogHex: "#212d3d",
    boundsHalf: 60,
    floorCount: 4,
    floors: ["B1", "1F", "2F", "3F"],
    defaultRenderer: "gothic_chiaroscuro",
    spawns: makeRingSpawns(21),
    crownSpawn: { x: 0, y: 0.95, z: 12 }
  },
  {
    id: "frostfjord_harbor",
    name: "Frostfjord Timber Harbor",
    subtitle: "Grand Nordic longhall, three frosted piers, boardable Viking longships, and portal maze cellar",
    surface: "snow",
    accentHex: "#7dd3fc",
    fogHex: "#b8cadc",
    boundsHalf: 65,
    floorCount: 3,
    floors: ["B1", "1F", "2F"],
    defaultRenderer: "pbr_ultra",
    spawns: [
      { x: -20, y: 0, z: -12, yaw: 0.5 },
      { x: 20, y: 0, z: -12, yaw: -0.5 },
      { x: -18, y: 0, z: -2, yaw: 1.2 },
      { x: 18, y: 0, z: -2, yaw: -1.2 },
      { x: -22, y: 0, z: 6, yaw: 1.5 },
      { x: 22, y: 0, z: 6, yaw: -1.5 },
      { x: -10, y: 0, z: -18, yaw: 0.2 },
      { x: 10, y: 0, z: -18, yaw: -0.2 }
    ],
    crownSpawn: { x: 0, y: 1.05, z: -4 }
  },
  {
    id: "clockwork_courtyard",
    name: "Clockwork Castle Courtyard",
    subtitle: "Three-floor brass gear clock tower, twin canal bridges, animated zoo enclosures, and castle hall",
    surface: "cobblestone",
    accentHex: "#facc15",
    fogHex: "#cbd9e6",
    boundsHalf: 67.5,
    floorCount: 4,
    floors: ["B1", "1F", "2F", "3F"],
    defaultRenderer: "cinematic_bokeh",
    spawns: makeRingSpawns(22),
    crownSpawn: { x: 0, y: 0.95, z: 9 }
  },
  {
    id: "starlight_glade",
    name: "Starlight Mushroom Glade",
    subtitle: "Glowing fairy ring clearing, crystal stream bridges, bouncy giant toadstools, and geode grotto",
    surface: "grass",
    accentHex: "#38bdf8",
    fogHex: "#18223d",
    boundsHalf: 57.5,
    floorCount: 3,
    floors: ["B1", "1F", "2F"],
    defaultRenderer: "cinematic_bokeh",
    spawns: makeRingSpawns(19),
    crownSpawn: { x: 0, y: 1.1, z: 0 }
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
