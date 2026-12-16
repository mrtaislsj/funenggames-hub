// Frontend Catalog & StageRenderer Registry for All LIVE Room Game Modes
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this module.

import { createClassicModeRenderer } from "./classic-mode.js";
import { createTeamModeRenderers } from "./team-modes.js";
import { createCoopModeRenderers } from "./coop-modes.js";
import { createSoloModeRenderers } from "./solo-modes.js";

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
    artStyle: "painted_epic",
    artBadge: "PAINTED EPIC",
    icon: "broadcast",
    primary: "#38bdf8",
    accent: "#facc15",
    desc: "Grand spotlight theater stage, live contender risers, polls, word cloud, and confetti reveal."
  },
  // TEAM VS TEAM
  {
    id: "tug_of_war",
    name: "Tug-of-War Arena",
    category: "team",
    categoryLabel: "Team vs. Team",
    artStyle: "tactile_studio",
    artBadge: "TACTILE FX",
    icon: "rope",
    primary: "#ef4444",
    accent: "#38bdf8",
    desc: "Pull the plasma rope over a molten pit. 3-streak charges Mega Yank!"
  },
  {
    id: "trebuchet_siege",
    name: "Trebuchet Siege",
    category: "team",
    categoryLabel: "Team vs. Team",
    artStyle: "painted_epic",
    artBadge: "PAINTED EPIC",
    icon: "catapult",
    primary: "#f43f5e",
    accent: "#f59e0b",
    desc: "Load flaming boulders; launch synchronized castle-smashing volleys."
  },
  {
    id: "dragon_boat",
    name: "Dragon Boat Sprint",
    category: "team",
    categoryLabel: "Team vs. Team",
    artStyle: "painted_epic",
    artBadge: "PAINTED EPIC",
    icon: "boat",
    primary: "#10b981",
    accent: "#facc15",
    supportsTeamCount: true,
    desc: "2-4 river lanes; 70%+ team accuracy triggers Drummer Sync Wave!"
  },
  {
    id: "gravity_pegboard",
    name: "Gravity Pegboard",
    category: "team",
    categoryLabel: "Team vs. Team",
    artStyle: "neon_volumetric",
    artBadge: "NEON BLOOM",
    icon: "pegboard",
    primary: "#ec4899",
    accent: "#facc15",
    desc: "Fast answers drop Golden 2x Orbs down an arcade Plinko cabinet."
  },
  {
    id: "reactor_overload",
    name: "Reactor Overload",
    category: "team",
    categoryLabel: "Team vs. Team",
    artStyle: "neon_volumetric",
    artBadge: "NEON BLOOM",
    icon: "reactor",
    primary: "#f59e0b",
    accent: "#06b6d4",
    desc: "Charge core to 100% to blast rival armor plates. Wrong leaks 5%."
  },
  {
    id: "mecha_hangar",
    name: "Mecha Hangar Clash",
    category: "team",
    categoryLabel: "Team vs. Team",
    artStyle: "neon_volumetric",
    artBadge: "NEON BLOOM",
    icon: "mecha",
    primary: "#f97316",
    accent: "#38bdf8",
    desc: "Weld 5 giant mech tiers, then clash in a final beam-and-missile duel."
  },
  {
    id: "potion_cauldron",
    name: "Potion Cauldron",
    category: "team",
    categoryLabel: "Team vs. Team",
    artStyle: "tactile_studio",
    artBadge: "TACTILE FX",
    icon: "cauldron",
    primary: "#c084fc",
    accent: "#34d399",
    desc: "Race to brew 5 potions (+10% each). Fast wrong answers drop Sour Slime!"
  },
  // CO-OP
  {
    id: "boss_raid",
    name: "Boss Raid: Shield & Strike",
    category: "coop",
    categoryLabel: "Co-Op Raid",
    artStyle: "pixel32",
    artBadge: "32-BIT PIXEL",
    icon: "boss",
    primary: "#ef4444",
    accent: "#facc15",
    supportsBossSelect: true,
    desc: "Pick Striker, Medic, or Tank vs OSRS bosses with 5s shield telegraphs."
  },
  {
    id: "minecart_switchback",
    name: "Minecart Switchback",
    category: "coop",
    categoryLabel: "Co-Op",
    artStyle: "pixel32",
    artBadge: "32-BIT PIXEL",
    icon: "minecart",
    primary: "#f59e0b",
    accent: "#38bdf8",
    desc: "75%+ room accuracy launches off the Canyon Ramp for +300 Gems & Relics."
  },
  {
    id: "lava_shaft",
    name: "Lava Shaft Escape",
    category: "coop",
    categoryLabel: "Co-Op",
    artStyle: "pixel32",
    artBadge: "32-BIT PIXEL",
    icon: "lava",
    primary: "#f97316",
    accent: "#ef4444",
    desc: "65%+ accuracy slams steel blast doors and winches above rising magma."
  },
  {
    id: "ufo_tractor_snap",
    name: "UFO Tractor Snap",
    category: "coop",
    categoryLabel: "Co-Op",
    artStyle: "neon_volumetric",
    artBadge: "NEON BLOOM",
    icon: "ufo",
    primary: "#4ade80",
    accent: "#38bdf8",
    desc: "Ground turrets zap the alien tractor beam until it snaps in sparks."
  },
  {
    id: "orbital_meteor",
    name: "Orbital Meteor Defense",
    category: "coop",
    categoryLabel: "Co-Op",
    artStyle: "neon_volumetric",
    artBadge: "NEON BLOOM",
    icon: "meteor",
    primary: "#38bdf8",
    accent: "#f43f5e",
    desc: "Lock orbital railguns onto incoming asteroids; wrong answers cause static."
  },
  {
    id: "ramen_rush",
    name: "Ramen Rush",
    category: "coop",
    categoryLabel: "Co-Op",
    artStyle: "pixel32",
    artBadge: "32-BIT PIXEL",
    icon: "ramen",
    primary: "#fb923c",
    accent: "#facc15",
    desc: "Every 8 correct serves a steaming bowl; 85%+ wins +5s Golden Tips!"
  },
  // SOLO
  {
    id: "laser_floor",
    name: "Laser Floor",
    category: "solo",
    categoryLabel: "Solo Arena",
    artStyle: "neon_volumetric",
    artBadge: "NEON BLOOM",
    icon: "laser",
    primary: "#ef4444",
    accent: "#38bdf8",
    desc: "Stand on glowing A/B/C/D vault tiles while security lasers drop trapdoors."
  },
  {
    id: "crown_island",
    name: "Crown Island",
    category: "solo",
    categoryLabel: "Solo Arena",
    artStyle: "pixel32",
    artBadge: "32-BIT PIXEL",
    icon: "crown",
    primary: "#facc15",
    accent: "#34d399",
    desc: "Grapple up floating sky ledges to claim and defend the Golden Crown."
  },
  {
    id: "sky_dock_balloon",
    name: "Sky-Dock Balloon Race",
    category: "solo",
    categoryLabel: "Solo Arena",
    artStyle: "painted_epic",
    artBadge: "PAINTED EPIC",
    icon: "balloon",
    primary: "#38bdf8",
    accent: "#f97316",
    desc: "Ignite burner bursts to climb above a rising crackling lightning storm."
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
