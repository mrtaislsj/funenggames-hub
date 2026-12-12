// Shared POH Catalog & Room Definitions (used by both Cloudflare Worker D1 validation & Canvas Client)
// Note: Strictly ZERO SVG!

export const POH_GUESTBOOK_PRESETS = [
  "Awesome aquarium!",
  "Cool garage!",
  "Legendary piano skills!",
  "Billionaire mansion!",
  "Love your pets & trophies!",
  "10/10 interior design!"
];

export const POH_ROOM_TYPES = {
  parlour: {
    id: "parlour",
    name: "Entrance Parlour",
    unlockCost: 0,
    defaultWall: "wall_mahogany",
    defaultFloor: "floor_oak_parquet",
    desc: "Welcoming parlour with sunlit Hong Kong bay windows, Grand Concert Piano & red velvet rug.",
    hotspots: [
      { id: "centerpiece", label: "Centerpiece", gx: 2.5, gy: 2.5, defaultRot: 0, accepts: ["furniture", "trophies", "tech"] },
      { id: "window_bay", label: "Window Bay", gx: 1.0, gy: 0.7, defaultRot: 1, accepts: ["furniture", "aquarium", "plushies"] },
      { id: "left_alcove", label: "Left Alcove", gx: 0.6, gy: 2.6, defaultRot: 1, accepts: ["furniture", "piano", "plushies"] },
      { id: "right_alcove", label: "Right Alcove", gx: 4.3, gy: 1.4, defaultRot: 2, accepts: ["furniture", "tech", "trophies"] },
      { id: "floor_rug", label: "Floor Rug", gx: 2.5, gy: 3.9, defaultRot: 0, accepts: ["rug", "furniture"] },
      { id: "wall_mount", label: "Wall Mount", gx: 3.4, gy: 0.5, defaultRot: 0, accepts: ["wall", "furniture", "trophies"] },
      { id: "corner_pet", label: "Cozy Pet Nook", gx: 4.2, gy: 3.6, defaultRot: 3, accepts: ["pets", "plushies", "furniture"] }
    ]
  },
  aquarium_zen: {
    id: "aquarium_zen",
    name: "Aquarium & Zen Gallery",
    unlockCost: 120,
    defaultWall: "wall_bamboo_zen",
    defaultFloor: "floor_tatami",
    desc: "Tranquil gallery featuring Moon Jellyfish Tubes, Indoor Zen Koi Stream & glowing lanterns.",
    hotspots: [
      { id: "centerpiece", label: "Koi Stream Center", gx: 2.5, gy: 2.4, defaultRot: 0, accepts: ["furniture", "aquarium"] },
      { id: "window_bay", label: "Moonlight Bay", gx: 1.1, gy: 0.7, defaultRot: 1, accepts: ["furniture", "aquarium"] },
      { id: "left_alcove", label: "Jellyfish Alcove", gx: 0.7, gy: 2.7, defaultRot: 1, accepts: ["furniture", "aquarium", "pets"] },
      { id: "right_alcove", label: "Tea Lounge", gx: 4.2, gy: 1.5, defaultRot: 2, accepts: ["furniture", "plushies"] },
      { id: "floor_rug", label: "Zen Tatami Mat", gx: 2.6, gy: 3.8, defaultRot: 0, accepts: ["rug", "furniture"] },
      { id: "wall_mount", label: "Scroll & Lantern", gx: 3.4, gy: 0.5, defaultRot: 0, accepts: ["wall", "furniture"] }
    ]
  },
  garage_hangar: {
    id: "garage_hangar",
    name: "Garage & UFO Hangar",
    unlockCost: 180,
    defaultWall: "wall_steel_hangar",
    defaultFloor: "floor_garage_checker",
    desc: "High-ceiling checkered hangar displaying unlocked supercars, Flying Saucer UFOs & Hoverboards!",
    hotspots: [
      { id: "bay_primary", label: "Main Vehicle Bay", gx: 2.4, gy: 2.6, defaultRot: 0, accepts: ["vehicles", "furniture"] },
      { id: "bay_secondary", label: "UFO Landing Pad", gx: 4.0, gy: 2.2, defaultRot: 3, accepts: ["vehicles", "furniture"] },
      { id: "left_alcove", label: "Tech Workbench", gx: 0.7, gy: 2.4, defaultRot: 1, accepts: ["furniture", "tech"] },
      { id: "window_bay", label: "Neon Pit Wall", gx: 1.2, gy: 0.6, defaultRot: 1, accepts: ["furniture", "tech"] },
      { id: "wall_mount", label: "Hangar Signboard", gx: 3.3, gy: 0.5, defaultRot: 0, accepts: ["wall", "trophies", "furniture"] },
      { id: "floor_rug", label: "Pit Stop Pad", gx: 2.5, gy: 4.0, defaultRot: 0, accepts: ["rug", "vehicles", "furniture"] }
    ]
  },
  galactic_arcade: {
    id: "galactic_arcade",
    name: "Galactic Arcade & Observatory",
    unlockCost: 220,
    defaultWall: "wall_cyber_neon",
    defaultFloor: "floor_starlight_deck",
    desc: "Neon observatory hosting Galactic Holoprojectors, Retro Arcade Cabinets & Quantum PC Rigs.",
    hotspots: [
      { id: "centerpiece", label: "Holo-Deck Core", gx: 2.5, gy: 2.5, defaultRot: 0, accepts: ["furniture", "tech"] },
      { id: "window_bay", label: "Telescope Window", gx: 1.1, gy: 0.7, defaultRot: 1, accepts: ["furniture", "tech"] },
      { id: "left_alcove", label: "Arcade Corner", gx: 0.7, gy: 2.7, defaultRot: 1, accepts: ["furniture", "tech"] },
      { id: "right_alcove", label: "VR Lounge Pod", gx: 4.2, gy: 1.5, defaultRot: 2, accepts: ["furniture", "tech"] },
      { id: "floor_rug", label: "Holo Grid Rug", gx: 2.5, gy: 3.9, defaultRot: 0, accepts: ["rug", "furniture"] },
      { id: "wall_mount", label: "Neon Star Wall", gx: 3.4, gy: 0.5, defaultRot: 0, accepts: ["wall", "tech", "furniture"] },
      { id: "corner_pet", label: "Bot Companion", gx: 4.1, gy: 3.7, defaultRot: 3, accepts: ["pets", "plushies", "tech"] }
    ]
  },
  menagerie_courtyard: {
    id: "menagerie_courtyard",
    name: "Menagerie Courtyard",
    unlockCost: 260,
    defaultWall: "wall_garden_stone",
    defaultFloor: "floor_marble_white",
    desc: "Sunlit sanctuary where your Cosmic Kirby, Jade Dragon, Phoenix & beloved pets roam freely!",
    hotspots: [
      { id: "centerpiece", label: "Sanctuary Perch", gx: 2.5, gy: 2.4, defaultRot: 0, accepts: ["pets", "furniture"] },
      { id: "left_alcove", label: "Plushie Den", gx: 0.7, gy: 2.6, defaultRot: 1, accepts: ["pets", "plushies", "furniture"] },
      { id: "right_alcove", label: "Treat Station", gx: 4.2, gy: 1.5, defaultRot: 2, accepts: ["furniture", "pets"] },
      { id: "window_bay", label: "Sunbeam Spot", gx: 1.1, gy: 0.7, defaultRot: 1, accepts: ["pets", "furniture"] },
      { id: "floor_rug", label: "Meadow Play Rug", gx: 2.5, gy: 3.8, defaultRot: 0, accepts: ["rug", "pets", "furniture"] },
      { id: "corner_pet", label: "Guardian Roost", gx: 4.1, gy: 3.6, defaultRot: 3, accepts: ["pets", "plushies"] }
    ]
  },
  trophy_vault: {
    id: "trophy_vault",
    name: "Trophy & Medal Vault",
    unlockCost: 300,
    defaultWall: "wall_royal_gold",
    defaultFloor: "floor_marble_white",
    desc: "Royal marble vault showcasing Emperor Crowns, Mythical Relics & rare student collectibles.",
    hotspots: [
      { id: "centerpiece", label: "Grand Pedestal", gx: 2.5, gy: 2.4, defaultRot: 0, accepts: ["trophies", "furniture", "tech"] },
      { id: "window_bay", label: "Sapphire Case", gx: 1.1, gy: 0.7, defaultRot: 1, accepts: ["trophies", "furniture"] },
      { id: "left_alcove", label: "Crown Showcase", gx: 0.7, gy: 2.6, defaultRot: 1, accepts: ["trophies", "plushies", "furniture"] },
      { id: "right_alcove", label: "Relic Pillar", gx: 4.2, gy: 1.5, defaultRot: 2, accepts: ["trophies", "furniture"] },
      { id: "floor_rug", label: "Velvet Carpet", gx: 2.5, gy: 3.8, defaultRot: 0, accepts: ["rug", "furniture"] },
      { id: "wall_mount", label: "Chandelier Crest", gx: 3.4, gy: 0.5, defaultRot: 0, accepts: ["wall", "trophies", "furniture"] }
    ]
  }
};

export const POH_WALLPAPERS = [
  { id: "wall_mahogany", name: "Warm Mahogany Wainscot", top: "#f4e4c1", bot: "#854d27", trim: "#fbbf24" },
  { id: "wall_bamboo_zen", name: "Kyoto Bamboo & Shoji", top: "#f3ead8", bot: "#6b4423", trim: "#4ade80" },
  { id: "wall_steel_hangar", name: "Brushed Steel Hangar", top: "#475569", bot: "#1e293b", trim: "#38bdf8" },
  { id: "wall_cyber_neon", name: "Cyberpunk Neon Panel", top: "#1e1b4b", bot: "#0f172a", trim: "#22d3ee" },
  { id: "wall_garden_stone", name: "Ivy Garden Limestone", top: "#e2e8f0", bot: "#64748b", trim: "#34d399" },
  { id: "wall_royal_gold", name: "Royal Velvet & Gold", top: "#581c87", bot: "#3b0764", trim: "#fde047" }
];

export const POH_FLOORS = [
  { id: "floor_oak_parquet", name: "Oak Parquet", c1: "#b97e48", c2: "#9d6636", rug: "#991b1b", rugTrim: "#fbbf24" },
  { id: "floor_velvet_rug", name: "Red Velvet Hall", c1: "#991b1b", c2: "#7f1d1d", rug: "#b45309", rugTrim: "#fef08a" },
  { id: "floor_marble_white", name: "White Royal Marble", c1: "#f1f5f9", c2: "#cbd5e1", rug: "#6b21a8", rugTrim: "#fde047" },
  { id: "floor_tatami", name: "Kyoto Tatami Mats", c1: "#cbb77d", c2: "#b49f64", rug: "#166534", rugTrim: "#bef264" },
  { id: "floor_garage_checker", name: "Checkered Garage Tiles", c1: "#f8fafc", c2: "#1e293b", rug: "#0284c7", rugTrim: "#38bdf8" },
  { id: "floor_starlight_deck", name: "Starlight Space Deck", c1: "#1e293b", c2: "#0f172a", rug: "#4c1d95", rugTrim: "#22d3ee" }
];

export const POH_LUXURY_RANKS = [
  { min: 0, title: "Starter Flat", badge: "🏠" },
  { min: 450, title: "Harbour Villa", badge: "🏡" },
  { min: 1100, title: "Emerald Garden Manor", badge: "🏰" },
  { min: 2200, title: "Royal Estate", badge: "👑" }
];

export function getEstateRankForLuxury(score = 0) {
  let rank = POH_LUXURY_RANKS[0];
  for (const r of POH_LUXURY_RANKS) {
    if (score >= r.min) rank = r;
  }
  return rank;
}

export function createDefaultPohLayout() {
  // Starter 3x3 OSRS Estate: Center cell (1,1) is Entrance Parlour with Grand Concert Piano & Red Velvet Rug
  const grid = Array(9).fill(null);
  grid[4] = {
    type: "parlour",
    wallpaper: "wall_mahogany",
    floor: "floor_oak_parquet",
    sky: "auto",
    items: {
      left_alcove: { id: "furn_piano", rot: 1 },
      floor_rug: { id: "furn_rug", rot: 0 },
      window_bay: { id: "furn_plant", rot: 0 }
    }
  };
  return {
    version: 1,
    activeCell: 4,
    grid
  };
}

export function computeLuxuryScore(layout, ownedIds = [], catalogLookup = {}) {
  if (!layout || !Array.isArray(layout.grid)) return 150;
  let score = 0;
  let roomCount = 0;
  for (const cell of layout.grid) {
    if (!cell || !POH_ROOM_TYPES[cell.type]) continue;
    roomCount += 1;
    score += 120 + (POH_ROOM_TYPES[cell.type].unlockCost || 0) * 0.5;
    if (cell.floor === "floor_marble_white" || cell.floor === "floor_starlight_deck") score += 60;
    if (cell.wallpaper === "wall_royal_gold" || cell.wallpaper === "wall_cyber_neon") score += 60;
    const entries = Object.values(cell.items || {});
    for (const placed of entries) {
      if (!placed || !placed.id) continue;
      const item = catalogLookup[placed.id];
      const price = item?.price || 50;
      score += Math.min(800, Math.max(40, Math.round(price * 0.45)));
    }
  }
  return Math.max(150, Math.round(score + roomCount * 30));
}
