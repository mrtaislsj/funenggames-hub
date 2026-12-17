// Frontend Catalog & Pixel32Engine Registry for All 17 LIVE Room Game Modes
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this module.

import { createClassicModeRenderer } from "./classic-mode.js?v=4";
import { createTeamModeRenderers } from "./team-modes.js?v=4";
import { createCoopModeRenderers } from "./coop-modes.js?v=4";
import { createSoloModeRenderers } from "./solo-modes.js?v=4";

export const CLIENT_BOSS_ROSTER = Object.freeze([
  { id: "kbd", name: "King Black Dragon", hp: 1200, sprite: "/live/bosses/kbd.png" },
  { id: "jad", name: "TzTok-Jad", hp: 1500, sprite: "/live/bosses/jad.png" },
  { id: "giant_mole", name: "Giant Mole", hp: 950, sprite: "/live/bosses/giant-mole.png" },
  { id: "vorkath", name: "Vorkath", hp: 1400, sprite: "/live/bosses/vorkath.png" },
  { id: "corporeal_beast", name: "Corporeal Beast", hp: 1650, sprite: "/live/bosses/corporeal-beast.png" }
]);

export const CLIENT_GAME_MODE_LIST = Object.freeze([
  {
    id: "classic",
    name: "Classic Live Stage",
    category: "classic",
    categoryLabel: "Classic",
    artStyle: "pixel32",
    artBadge: "HD-2D 32-BIT",
    icon: "broadcast",
    primary: "#3c84f5",
    accent: "#f7c631",
    desc: "Grand pixel colosseum theater, velvet curtains, crowd waves, marble risers, and confetti."
  },
  // TEAM VS TEAM
  {
    id: "tug_of_war",
    name: "Tug-of-War Arena",
    category: "team",
    categoryLabel: "Team vs. Team",
    artStyle: "pixel32",
    artBadge: "HD-2D 32-BIT",
    icon: "rope",
    primary: "#d9264e",
    accent: "#3c84f5",
    desc: "Molten foundry ledges, bubbling lava chasm, plasma rope sparks, and Mega Yank lightning!"
  },
  {
    id: "trebuchet_siege",
    name: "Trebuchet Siege",
    category: "team",
    categoryLabel: "Team vs. Team",
    artStyle: "pixel32",
    artBadge: "HD-2D 32-BIT",
    icon: "catapult",
    primary: "#d9264e",
    accent: "#f78e2c",
    desc: "Golden-hour mossy stone keeps, counterpoise trebuchets, and flaming meteor-boulder volleys."
  },
  {
    id: "dragon_boat",
    name: "Dragon Boat Sprint",
    category: "team",
    categoryLabel: "Team vs. Team",
    artStyle: "pixel32",
    artBadge: "HD-2D 32-BIT",
    icon: "boat",
    primary: "#1fb879",
    accent: "#f7c631",
    supportsTeamCount: true,
    desc: "Sunlit Victoria Harbour course, caustic river reflections, and Drummer Sync Waves!"
  },
  {
    id: "gravity_pegboard",
    name: "Gravity Pegboard",
    category: "team",
    categoryLabel: "Team vs. Team",
    artStyle: "pixel32",
    artBadge: "HD-2D 32-BIT",
    icon: "pegboard",
    primary: "#d9264e",
    accent: "#f7c631",
    desc: "Neon-brass Tokyo pachinko cabinet, spinning wind-wheels, and Golden 2x comet orbs."
  },
  {
    id: "reactor_overload",
    name: "Reactor Overload",
    category: "team",
    categoryLabel: "Team vs. Team",
    artStyle: "pixel32",
    artBadge: "HD-2D 32-BIT",
    icon: "reactor",
    primary: "#f78e2c",
    accent: "#12a8c9",
    desc: "Twin rotating magnetic plasma cores, steam vents, and a full-width Plasma Beam Clash."
  },
  {
    id: "mecha_hangar",
    name: "Mecha Hangar Clash",
    category: "team",
    categoryLabel: "Team vs. Team",
    artStyle: "pixel32",
    artBadge: "HD-2D 32-BIT",
    icon: "mecha",
    primary: "#f78e2c",
    accent: "#3c84f5",
    desc: "Rain-lit industrial gantry, cascading welding sparks, and 5-tier colossal mech duels."
  },
  {
    id: "potion_cauldron",
    name: "Potion Cauldron",
    category: "team",
    categoryLabel: "Team vs. Team",
    artStyle: "pixel32",
    artBadge: "HD-2D 32-BIT",
    icon: "cauldron",
    primary: "#9e4ef2",
    accent: "#1fb879",
    desc: "Candlelit alchemist greenhouse, bubbling hearth cauldrons, and splattering Sour Slime!"
  },
  // CO-OP
  {
    id: "boss_raid",
    name: "Boss Raid: Shield & Strike",
    category: "coop",
    categoryLabel: "Co-Op Raid",
    artStyle: "pixel32",
    artBadge: "HD-2D 32-BIT",
    icon: "boss",
    primary: "#d9264e",
    accent: "#f7c631",
    supportsBossSelect: true,
    desc: "Obsidian Demon Citadel vs OSRS raid bosses with Striker/Medic/Tank 5s shield telegraphs."
  },
  {
    id: "minecart_switchback",
    name: "Minecart Switchback",
    category: "coop",
    categoryLabel: "Co-Op",
    artStyle: "pixel32",
    artBadge: "HD-2D 32-BIT",
    icon: "minecart",
    primary: "#f78e2c",
    accent: "#8cf2ff",
    desc: "Bioluminescent crystal cavern trestle; 75%+ boost jumps the Canyon Ramp for Relic Chests."
  },
  {
    id: "lava_shaft",
    name: "Lava Shaft Escape",
    category: "coop",
    categoryLabel: "Co-Op",
    artStyle: "pixel32",
    artBadge: "HD-2D 32-BIT",
    icon: "lava",
    primary: "#f78e2c",
    accent: "#d9264e",
    desc: "Riveted magma elevator shaft; 65%+ accuracy slams steel blast doors above rising lava."
  },
  {
    id: "ufo_tractor_snap",
    name: "UFO Tractor Snap",
    category: "coop",
    categoryLabel: "Co-Op",
    artStyle: "pixel32",
    artBadge: "HD-2D 32-BIT",
    icon: "ufo",
    primary: "#1fb879",
    accent: "#8cf2ff",
    desc: "Midnight desert outpost; ground laser turrets snap the dithered alien tractor beam."
  },
  {
    id: "orbital_meteor",
    name: "Orbital Meteor Defense",
    category: "coop",
    categoryLabel: "Co-Op",
    artStyle: "pixel32",
    artBadge: "HD-2D 32-BIT",
    icon: "meteor",
    primary: "#12a8c9",
    accent: "#d9264e",
    desc: "Low-orbit command bastion locking railguns onto fiery tumbling pixel asteroids."
  },
  {
    id: "ramen_rush",
    name: "Ramen Rush",
    category: "coop",
    categoryLabel: "Co-Op",
    artStyle: "pixel32",
    artBadge: "HD-2D 32-BIT",
    icon: "ramen",
    primary: "#f78e2c",
    accent: "#f7c631",
    desc: "Lantern-lit Tokyo izakaya counter serving steaming bowls and +5s Golden Tips!"
  },
  // SOLO
  {
    id: "laser_floor",
    name: "Laser Floor",
    category: "solo",
    categoryLabel: "Solo Arena",
    artStyle: "pixel32",
    artBadge: "HD-2D 32-BIT",
    icon: "laser",
    primary: "#d9264e",
    accent: "#8cf2ff",
    desc: "Reflective cyber-vault A/B/C/D tiles sliced by sweeping red security laser grids."
  },
  {
    id: "crown_island",
    name: "Crown Island",
    category: "solo",
    categoryLabel: "Solo Arena",
    artStyle: "pixel32",
    artBadge: "HD-2D 32-BIT",
    icon: "crown",
    primary: "#f7c631",
    accent: "#1fb879",
    desc: "Sunlit floating sky sanctuary with waterfalls, grapple zips, and the Golden Crown."
  },
  {
    id: "sky_dock_balloon",
    name: "Sky-Dock Balloon Race",
    category: "solo",
    categoryLabel: "Solo Arena",
    artStyle: "pixel32",
    artBadge: "HD-2D 32-BIT",
    icon: "balloon",
    primary: "#3c84f5",
    accent: "#f78e2c",
    desc: "Stratosphere balloon ascent above a rising purple lightning storm front."
  }
]);

export function getClientModeMeta(modeId) {
  return CLIENT_GAME_MODE_LIST.find((m) => m.id === modeId) || CLIENT_GAME_MODE_LIST[0];
}

export function registerAllLiveModeRenderers(stageRenderer) {
  if (!stageRenderer) return;
  stageRenderer.registerModes({
    classic: createClassicModeRenderer(),
    ...createTeamModeRenderers(),
    ...createCoopModeRenderers(),
    ...createSoloModeRenderers()
  });
}
