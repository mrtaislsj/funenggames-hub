// Frontend Catalog & StageRenderKit Registry for All 50 LIVE Room Game Modes
// 17 Core Modes + 20 Batch A (A/B/C/D) Modes + 13 Batch B (Extended Strategy & Social) Modes.
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this module.

import { createClassicModeRenderer } from "./classic-mode.js?v=5";
import { createTeamModeRenderers } from "./team-modes.js?v=5";
import { createCoopModeRenderers } from "./coop-modes.js?v=5";
import { createSoloModeRenderers } from "./solo-modes.js?v=5";
import { createBatchATeamRenderers } from "./batch-a-team.js?v=5";
import { createBatchACoopRenderers } from "./batch-a-coop.js?v=5";
import { createBatchASoloRenderers } from "./batch-a-solo.js?v=5";
import { createBatchBStrategyRenderers } from "./batch-b-strategy.js?v=5";
import { createBatchBSocialRenderers } from "./batch-b-social.js?v=5";
import { resolvePipeline } from "../render-kit/pipelines.js?v=1";

export const CLIENT_BOSS_ROSTER = Object.freeze([
  { id: "kbd", name: "King Black Dragon", hp: 1200, sprite: "/live/bosses/kbd.png" },
  { id: "jad", name: "TzTok-Jad", hp: 1500, sprite: "/live/bosses/jad.png" },
  { id: "giant_mole", name: "Giant Mole", hp: 950, sprite: "/live/bosses/giant-mole.png" },
  { id: "vorkath", name: "Vorkath", hp: 1400, sprite: "/live/bosses/vorkath.png" },
  { id: "corporeal_beast", name: "Corporeal Beast", hp: 1650, sprite: "/live/bosses/corporeal-beast.png" }
]);

function defMode(spec) {
  const pipe = resolvePipeline(spec.pipeline);
  const roleMap = {
    classic: "SOLO",
    solo: "SOLO",
    team: "TEAM VS. TEAM",
    coop: "CO-OP",
    extended: "EXTENDED"
  };
  return Object.freeze({
    ...spec,
    pipeline: pipe.id,
    artStyle: pipe.id,
    stylePill: pipe.pill,
    artBadge: pipe.pill,
    rolePill: spec.batch === "B" ? "EXTENDED" : roleMap[spec.category] || "SOLO",
    categoryLabel: spec.batch === "B" ? "Party & Strategy" : roleMap[spec.category] || "Solo"
  });
}

export const CLIENT_GAME_MODE_LIST = Object.freeze([
  // --- CORE 17 LIVE ROOM MODES ---
  defMode({ id: "classic", name: "Classic Live Stage", category: "classic", pipeline: "BRUSHED_TACTILE_DIORAMA", icon: "broadcast", primary: "#3c84f5", accent: "#f7c631", desc: "Pleated velvet curtains, brass marquee bulbs, marble/oak risers, and confetti cannons." }),
  defMode({ id: "tug_of_war", name: "Tug-of-War Arena", category: "team", pipeline: "PIXEL_HD2D", icon: "rope", primary: "#d9264e", accent: "#3c84f5", desc: "Volcanic foundry pit, bubbling lava chasm, 8+ leaning pullers, and Mega Yank lightning!" }),
  defMode({ id: "trebuchet_siege", name: "Trebuchet Siege", category: "team", pipeline: "PAINTERLY_STORYBOOK", icon: "catapult", primary: "#d9264e", accent: "#f78e2c", desc: "Golden-hour gouache castles, cypress hills, counterpoise trebuchets, and flaming volleys." }),
  defMode({ id: "dragon_boat", name: "Dragon Boat Sprint", category: "team", pipeline: "PIXEL_HD2D", icon: "boat", primary: "#1fb879", accent: "#f7c631", supportsTeamCount: true, desc: "Sunlit Victoria Harbour course, 6-frame caustic waves, and golden Drummer Sync Waves!" }),
  defMode({ id: "gravity_pegboard", name: "Gravity Pegboard", category: "team", pipeline: "BRUSHED_TACTILE_DIORAMA", icon: "pegboard", primary: "#e84a5f", accent: "#f7c631", desc: "Neon-brass Tokyo pachinko cabinet, spinning wind-wheels, and Golden 2x comet orbs." }),
  defMode({ id: "reactor_overload", name: "Reactor Overload", category: "team", pipeline: "NEON_HYPER_ARCADE", icon: "reactor", primary: "#f78e2c", accent: "#14c2e8", desc: "Twin rotating magnetic plasma cores, hazard stripes, and a full-width Plasma Beam Clash." }),
  defMode({ id: "mecha_hangar", name: "Mecha Hangar Clash", category: "team", pipeline: "BRUSHED_TACTILE_DIORAMA", icon: "mecha", primary: "#f78e2c", accent: "#3c84f5", desc: "Rain-lit steel truss bay, overhead welding cranes, and two 5-tier assembling mechs." }),
  defMode({ id: "potion_cauldron", name: "Potion Cauldron", category: "team", pipeline: "PAINTERLY_STORYBOOK", icon: "cauldron", primary: "#9e4ef2", accent: "#1fb879", desc: "Candlelit glass greenhouse, bubbling cast-iron cauldrons, and splattering Sour Slime!" }),
  defMode({ id: "boss_raid", name: "Boss Raid: Shield & Strike", category: "coop", pipeline: "PIXEL_HD2D", icon: "boss", primary: "#d9264e", accent: "#f7c631", supportsBossSelect: true, desc: "Obsidian demon citadel vs OSRS raid bosses with Striker/Medic/Tank 5s wipe telegraphs." }),
  defMode({ id: "minecart_switchback", name: "Minecart Switchback", category: "coop", pipeline: "PIXEL_HD2D", icon: "minecart", primary: "#f78e2c", accent: "#8cf2ff", desc: "Crystal canyon cavern trestle; 75%+ boost switches the lever onto the blazing Canyon Ramp!" }),
  defMode({ id: "lava_shaft", name: "Lava Shaft Escape", category: "coop", pipeline: "NEON_HYPER_ARCADE", icon: "lava", primary: "#f78e2c", accent: "#d9264e", desc: "Vertical volcanic lift shaft with crimson strobes, spinning winches, and hydraulic blast doors." }),
  defMode({ id: "ufo_tractor_snap", name: "UFO Tractor Snap", category: "coop", pipeline: "NEON_HYPER_ARCADE", icon: "ufo", primary: "#5be0a6", accent: "#14c2e8", desc: "Chrome saucer with spinning rim lights, volumetric emerald tractor beam, and laser turrets." }),
  defMode({ id: "orbital_meteor", name: "Orbital Meteor Defense", category: "coop", pipeline: "NEON_HYPER_ARCADE", icon: "meteor", primary: "#14c2e8", accent: "#f02e7e", desc: "Blue Earth horizon, sweeping CRT emerald radar, hexagonal reticles, and twin railguns." }),
  defMode({ id: "ramen_rush", name: "Ramen Rush", category: "coop", pipeline: "PIXEL_HD2D", icon: "ramen", primary: "#f78e2c", accent: "#f7c631", desc: "Rainy Kowloon-Tokyo yatai alley serving steaming chashu/ajitama bowls & +5s Golden Tips!" }),
  defMode({ id: "laser_floor", name: "Laser Floor", category: "solo", pipeline: "CINEMATIC_NOIR_VOLUMETRIC", icon: "laser", primary: "#d9385a", accent: "#9ef2ff", desc: "Obsidian marble vault with etched A/B/C/D glass pads, crimson lasers, and snapping trapdoors." }),
  defMode({ id: "crown_island", name: "Crown Island", category: "solo", pipeline: "PAINTERLY_STORYBOOK", icon: "crown", primary: "#f2c14e", accent: "#4da878", desc: "Floating sky-archipelago summit, sunlit cumulus sea, grapple chains, and crown sun-pillar." }),
  defMode({ id: "sky_dock_balloon", name: "Sky-Dock Balloon Race", category: "solo", pipeline: "PAINTERLY_STORYBOOK", icon: "balloon", primary: "#e05368", accent: "#f5b673", desc: "Sunset cloud sea, clockwork airships, burner-lit silk balloons, and purple lightning storm." }),

  // --- BATCH A: 20 NEW STANDARD A/B/C/D MODES ---
  defMode({ id: "prism_relay", name: "Prism Relay", category: "team", batch: "A", pipeline: "CINEMATIC_NOIR_VOLUMETRIC", icon: "prism", primary: "#20a4c9", accent: "#ff859d", desc: "Rotate glass mirrors to route refractive rainbow laser beams into the central crystal core." }),
  defMode({ id: "neon_domino", name: "Neon Domino Chain", category: "team", batch: "A", pipeline: "NEON_HYPER_ARCADE", icon: "domino", primary: "#f02e7e", accent: "#14c2e8", desc: "Stand up 12 curving neon domino slabs to trigger a kinetic pulse into the brass gong." }),
  defMode({ id: "cyber_sumo", name: "Cyber Sumo Ring", category: "team", batch: "A", pipeline: "NEON_HYPER_ARCADE", icon: "sumo", primary: "#f97316", accent: "#14c2e8", desc: "Build hover-puck mass & charge to slam your rival toward the plasma-bumper outer rim." }),
  defMode({ id: "sandcastle_tide", name: "Sandcastle Tide Duel", category: "team", batch: "A", pipeline: "PAINTERLY_STORYBOOK", icon: "sandcastle", primary: "#f2c14e", accent: "#3f8fc9", desc: "Pack wet-sand walls while gouache ocean waves surge; fast misses spawn leaky crabs!" }),
  defMode({ id: "torch_relay", name: "Torch Relay Track", category: "team", batch: "A", pipeline: "NEON_HYPER_ARCADE", icon: "torch", primary: "#f97316", accent: "#fad02c", desc: "Feed drafting wind-trail speed into your active Torchbearer around a floodlit stadium oval." }),
  defMode({ id: "origami_fold", name: "Origami Fold-Off", category: "team", batch: "A", pipeline: "PAPERCRAFT_SHADOWTHEATER", icon: "origami", primary: "#c94a38", accent: "#e8b44c", desc: "Execute 12 creased 2.5D washi folds from flat square into a soaring paper dragon." }),
  defMode({ id: "shadowbox_puppet", name: "Shadowbox Puppet Duel", category: "team", batch: "A", pipeline: "PAPERCRAFT_SHADOWTHEATER", icon: "puppet", primary: "#e8b44c", accent: "#7fd1be", desc: "Backlit parchment shadow warriors spar with Lantern Flare parries over the Jade Pearl." }),
  defMode({ id: "scrap_magnet", name: "Scrap-Magnet Roll-Up", category: "team", batch: "A", pipeline: "BRUSHED_TACTILE_DIORAMA", icon: "magnet", primary: "#e84a5f", accent: "#2b7de0", desc: "Roll giant electromagnets across a sunlit toy workshop to accrete gears and bowl pins." }),
  defMode({ id: "grand_seesaw", name: "Grand Balance Seesaw", category: "team", batch: "A", pipeline: "BRUSHED_TACTILE_DIORAMA", icon: "seesaw", primary: "#e84a5f", accent: "#fad02c", desc: "Drop watermelons, upright pianos, and iron anvils onto the rival plank over a foam pit." }),
  defMode({ id: "kite_duel", name: "Kite-String Sky Duel", category: "team", batch: "A", pipeline: "PAINTERLY_STORYBOOK", icon: "kite", primary: "#d96b43", accent: "#3f8f7b", desc: "Braided diamond kites climb windy coastal ridges and slice sparks in Crosswind Squalls." }),
  defMode({ id: "clockwork_vault", name: "Clockwork Vault Heist", category: "coop", batch: "A", pipeline: "BRUSHED_TACTILE_DIORAMA", icon: "vault", primary: "#c98a32", accent: "#f7d47c", desc: "Lock 5 concentric brass steampunk tumbler rings before the security alarm bar fills." }),
  defMode({ id: "lighthouse_fog", name: "Lighthouse Fogbreak", category: "coop", batch: "A", pipeline: "CINEMATIC_NOIR_VOLUMETRIC", icon: "lighthouse", primary: "#f2b644", accent: "#9ef2ff", desc: "Raise Fresnel lens wattage to sweep dense harbor fog and guide the ship past cliffs." }),
  defMode({ id: "blackout_skyline", name: "Blackout Skyline", category: "coop", batch: "A", pipeline: "CINEMATIC_NOIR_VOLUMETRIC", icon: "skyline", primary: "#f2b644", accent: "#20a4c9", desc: "Energize rain-soaked overhead relays to illuminate all 6 darkened metropolis districts." }),
  defMode({ id: "abyssal_flare", name: "Abyssal Flare Dive", category: "coop", batch: "A", pipeline: "CINEMATIC_NOIR_VOLUMETRIC", icon: "abyss", primary: "#20a4c9", accent: "#fae69e", desc: "Lower a riveted diving bell to 1,000m while launching sonar flares at trench tentacles." }),
  defMode({ id: "midnight_orchestra", name: "Midnight Orchestra Rescue", category: "coop", batch: "A", pipeline: "CINEMATIC_NOIR_VOLUMETRIC", icon: "orchestra", primary: "#f2b644", accent: "#d9385a", desc: "Awaken 6 live quantized musical stems in real time from lone pulse to booming symphony!" }),
  defMode({ id: "ant_picnic", name: "Ant Colony Picnic Heist", category: "coop", batch: "A", pipeline: "PIXEL_HD2D", icon: "ant", primary: "#d9264e", accent: "#8cf0b6", desc: "Macro grass-blade heist: worker ants haul giant strawberry shortcake slices underground." }),
  defMode({ id: "chameleon_stealth", name: "Chameleon Camouflage Stealth", category: "coop", batch: "A", pipeline: "CINEMATIC_NOIR_VOLUMETRIC", icon: "chameleon", primary: "#20a4c9", accent: "#9de0be", desc: "Crossfade chameleon skin patterns to match gallery walls before the Mechanical Owl scan." }),
  defMode({ id: "mega_claw", name: "Mega Arcade Claw Drop", category: "coop", batch: "A", pipeline: "BRUSHED_TACTILE_DIORAMA", icon: "claw", primary: "#e84a5f", accent: "#f7d47c", desc: "Build hydraulic Grip PSI to drop a swinging chrome pendulum claw onto the Crown Relic." }),
  defMode({ id: "pinball_fever", name: "Pinball Fever Cabinet", category: "coop", batch: "A", pipeline: "BRUSHED_TACTILE_DIORAMA", icon: "pinball", primary: "#2b7de0", accent: "#fad02c", desc: "Plunge gleaming chrome spheres into pop-bumpers to ignite 10+ ball Multiball Fever!" }),
  defMode({ id: "spin_top_royale", name: "Spin-Top Arena Royale", category: "solo", batch: "A", pipeline: "NEON_HYPER_ARCADE", icon: "spintop", primary: "#14c2e8", accent: "#fad02c", desc: "Charge gyro RPM on a shrinking sky-ring; 2 Ghost Orbit hits slingshot you right back in!" }),

  // --- BATCH B: 13 EXTENDED KAHOOT-STYLE, SOCIAL DEDUCTION & STRATEGY MODES ---
  defMode({ id: "neon_turf", name: "Neon Turf", category: "team", batch: "B", pipeline: "PIXEL_HD2D", icon: "turf", primary: "#3c84f5", accent: "#d9264e", supportsTeamCount: true, desc: "Spend earned Energy Cells to tap & surround city-grid hexes in cascading pixel shockwaves." }),
  defMode({ id: "signal_breach", name: "Signal Breach", category: "coop", batch: "B", pipeline: "CINEMATIC_NOIR_VOLUMETRIC", icon: "signal", primary: "#20a4c9", accent: "#ff6b8b", desc: "Call out secret geometric cipher glyphs so teammates hold the Firewall Shield against breach." }),
  defMode({ id: "skyline_stack", name: "Skyline Stack", category: "team", batch: "B", pipeline: "BRUSHED_TACTILE_DIORAMA", icon: "crane", primary: "#c98a32", accent: "#2b7de0", desc: "Tap-to-drop swaying crane skyscraper floors for 2x centered height multipliers." }),
  defMode({ id: "high_stakes_vault", name: "High-Stakes Vault", category: "solo", batch: "B", pipeline: "PAPERCRAFT_SHADOWTHEATER", icon: "wager", primary: "#e8b44c", accent: "#c94a38", desc: "Wager Safe 1x, Bold 2x, or All-In 3x confidence to climb a cut-paper pyramid vault." }),
  defMode({ id: "meteor_rush", name: "Meteor Rush", category: "solo", batch: "B", pipeline: "NEON_HYPER_ARCADE", icon: "meteor", primary: "#14c2e8", accent: "#5be0a6", desc: "Fuel starships with answers and tap crystal gems during 5s bonus reflex bursts." }),
  defMode({ id: "pixel_mosaic", name: "Pixel Mosaic", category: "coop", batch: "B", pipeline: "PIXEL_HD2D", icon: "mosaic", primary: "#f7c631", accent: "#3c84f5", desc: "Zero-timer lobby warm-up: every answer pops mystery tiles to unveil hidden pixel art." }),
  defMode({ id: "double_agent", name: "Double Agent", category: "extended", batch: "B", pipeline: "CINEMATIC_NOIR_VOLUMETRIC", icon: "agent", primary: "#d9385a", accent: "#9ef2ff", desc: "Noir reactor room with secret Moles and 15s emergency spotlight accusation votes." }),
  defMode({ id: "hivemind_outlier", name: "Hivemind vs. Outlier", category: "extended", batch: "B", pipeline: "NEON_HYPER_ARCADE", icon: "hivemind", primary: "#14c2e8", accent: "#fad02c", desc: "Toggle Conform (+100 top pick) or Outlier (+300 under-10% pick) on live holo-bar polls." }),
  defMode({ id: "bluff_bounty", name: "Bluff & Bounty", category: "extended", batch: "B", pipeline: "PAPERCRAFT_SHADOWTHEATER", icon: "bluff", primary: "#c94a38", accent: "#e8b44c", desc: "Parchment dossier table where bluffers craft fake decoys and wager on wax-seal flips." }),
  defMode({ id: "hot_potato", name: "Hot Potato Circuit", category: "extended", batch: "B", pipeline: "NEON_HYPER_ARCADE", icon: "potato", primary: "#f02e7e", accent: "#fad02c", desc: "Answer rapid prompts to pass a tethered digital fuse bomb across a neon circuit board." }),
  defMode({ id: "blind_auction", name: "Blind Auction House", category: "extended", batch: "B", pipeline: "BRUSHED_TACTILE_DIORAMA", icon: "auction", primary: "#c98a32", accent: "#e84a5f", desc: "Bid +10, +50, or All-In blind on mystery velvet auction crates under the wooden gavel." }),
  defMode({ id: "crowd_stock", name: "Crowd Stock Exchange", category: "extended", batch: "B", pipeline: "CINEMATIC_NOIR_VOLUMETRIC", icon: "stock", primary: "#20a4c9", accent: "#5be0a6", desc: "Buy, Sell, or Hold Alpha/Beta/Gamma/Delta candlestick tickers surging off squad accuracy." }),
  defMode({ id: "kitchen_relay", name: "Kitchen Relay", category: "team", batch: "B", pipeline: "PIXEL_HD2D", icon: "kitchen", primary: "#f7c631", accent: "#d9264e", supportsTeamCount: true, desc: "Isometric conveyor diner where answers unlock your pantry to tap recipe steps in order." })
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
    ...createSoloModeRenderers(),
    ...createBatchATeamRenderers(),
    ...createBatchACoopRenderers(),
    ...createBatchASoloRenderers(),
    ...createBatchBStrategyRenderers(),
    ...createBatchBSocialRenderers()
  });
}
