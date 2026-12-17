// Frontend Catalog & 6-Engine MultiRenderHost Registry for All 50 Dedicated LIVE Room Mode Modules
// 17 Core Modes + 20 Batch A (A/B/C/D) Modes + 13 Batch B (Extended Strategy & Social) Modes.
// Every mode lives in its own dedicated module (`public/live/modes/<mode-id>/index.js`) with
// explicit primary engine, fallback engine, distinct art style, and stationary readability surface.
// Strictly ZERO Unicode emojis, ZERO SVG elements, and ZERO pure #000000/#FFFFFF shading.

import { resolvePipeline } from "../render-kit/pipelines.js?v=1";
import { ENGINE_BADGES } from "../engines/multi-render-host.js?v=1";

// Core 17 Dedicated LIVE Mode Modules
import { createMode as createClassic } from "./classic/index.js?v=1";
import { createMode as createTugOfWar } from "./tug_of_war/index.js?v=1";
import { createMode as createTrebuchetSiege } from "./trebuchet_siege/index.js?v=1";
import { createMode as createDragonBoat } from "./dragon_boat/index.js?v=1";
import { createMode as createGravityPegboard } from "./gravity_pegboard/index.js?v=1";
import { createMode as createReactorOverload } from "./reactor_overload/index.js?v=1";
import { createMode as createMechaHangar } from "./mecha_hangar/index.js?v=1";
import { createMode as createPotionCauldron } from "./potion_cauldron/index.js?v=1";
import { createMode as createBossRaid } from "./boss_raid/index.js?v=1";
import { createMode as createMinecartSwitchback } from "./minecart_switchback/index.js?v=1";
import { createMode as createLavaShaft } from "./lava_shaft/index.js?v=1";
import { createMode as createUfoTractorSnap } from "./ufo_tractor_snap/index.js?v=1";
import { createMode as createOrbitalMeteor } from "./orbital_meteor/index.js?v=1";
import { createMode as createRamenRush } from "./ramen_rush/index.js?v=1";
import { createMode as createLaserFloor } from "./laser_floor/index.js?v=1";
import { createMode as createCrownIsland } from "./crown_island/index.js?v=1";
import { createMode as createSkyDockBalloon } from "./sky_dock_balloon/index.js?v=1";

// Batch A — 20 Dedicated A/B/C/D Live-Quiz Mode Modules
import { createMode as createPrismRelay } from "./prism_relay/index.js?v=1";
import { createMode as createNeonDomino } from "./neon_domino/index.js?v=1";
import { createMode as createCyberSumo } from "./cyber_sumo/index.js?v=1";
import { createMode as createSandcastleTide } from "./sandcastle_tide/index.js?v=1";
import { createMode as createTorchRelay } from "./torch_relay/index.js?v=1";
import { createMode as createOrigamiFold } from "./origami_fold/index.js?v=1";
import { createMode as createShadowboxPuppet } from "./shadowbox_puppet/index.js?v=1";
import { createMode as createScrapMagnet } from "./scrap_magnet/index.js?v=1";
import { createMode as createGrandSeesaw } from "./grand_seesaw/index.js?v=1";
import { createMode as createKiteDuel } from "./kite_duel/index.js?v=1";
import { createMode as createClockworkVault } from "./clockwork_vault/index.js?v=1";
import { createMode as createLighthouseFog } from "./lighthouse_fog/index.js?v=1";
import { createMode as createBlackoutSkyline } from "./blackout_skyline/index.js?v=1";
import { createMode as createAbyssalFlare } from "./abyssal_flare/index.js?v=1";
import { createMode as createMidnightOrchestra } from "./midnight_orchestra/index.js?v=1";
import { createMode as createAntPicnic } from "./ant_picnic/index.js?v=1";
import { createMode as createChameleonStealth } from "./chameleon_stealth/index.js?v=1";
import { createMode as createMegaClaw } from "./mega_claw/index.js?v=1";
import { createMode as createPinballFever } from "./pinball_fever/index.js?v=1";
import { createMode as createSpinTopRoyale } from "./spin_top_royale/index.js?v=1";

// Batch B — 13 Dedicated Extended Strategy & Social Deduction Mode Modules
import { createMode as createNeonTurf } from "./neon_turf/index.js?v=1";
import { createMode as createSignalBreach } from "./signal_breach/index.js?v=1";
import { createMode as createSkylineStack } from "./skyline_stack/index.js?v=1";
import { createMode as createHighStakesVault } from "./high_stakes_vault/index.js?v=1";
import { createMode as createMeteorRush } from "./meteor_rush/index.js?v=1";
import { createMode as createPixelMosaic } from "./pixel_mosaic/index.js?v=1";
import { createMode as createDoubleAgent } from "./double_agent/index.js?v=1";
import { createMode as createHivemindOutlier } from "./hivemind_outlier/index.js?v=1";
import { createMode as createBluffBounty } from "./bluff_bounty/index.js?v=1";
import { createMode as createHotPotato } from "./hot_potato/index.js?v=1";
import { createMode as createBlindAuction } from "./blind_auction/index.js?v=1";
import { createMode as createCrowdStock } from "./crowd_stock/index.js?v=1";
import { createMode as createKitchenRelay } from "./kitchen_relay/index.js?v=1";

export const DEDICATED_MODE_FACTORIES = Object.freeze({
  classic: createClassic,
  tug_of_war: createTugOfWar,
  trebuchet_siege: createTrebuchetSiege,
  dragon_boat: createDragonBoat,
  gravity_pegboard: createGravityPegboard,
  reactor_overload: createReactorOverload,
  mecha_hangar: createMechaHangar,
  potion_cauldron: createPotionCauldron,
  boss_raid: createBossRaid,
  minecart_switchback: createMinecartSwitchback,
  lava_shaft: createLavaShaft,
  ufo_tractor_snap: createUfoTractorSnap,
  orbital_meteor: createOrbitalMeteor,
  ramen_rush: createRamenRush,
  laser_floor: createLaserFloor,
  crown_island: createCrownIsland,
  sky_dock_balloon: createSkyDockBalloon,
  prism_relay: createPrismRelay,
  neon_domino: createNeonDomino,
  cyber_sumo: createCyberSumo,
  sandcastle_tide: createSandcastleTide,
  torch_relay: createTorchRelay,
  origami_fold: createOrigamiFold,
  shadowbox_puppet: createShadowboxPuppet,
  scrap_magnet: createScrapMagnet,
  grand_seesaw: createGrandSeesaw,
  kite_duel: createKiteDuel,
  clockwork_vault: createClockworkVault,
  lighthouse_fog: createLighthouseFog,
  blackout_skyline: createBlackoutSkyline,
  abyssal_flare: createAbyssalFlare,
  midnight_orchestra: createMidnightOrchestra,
  ant_picnic: createAntPicnic,
  chameleon_stealth: createChameleonStealth,
  mega_claw: createMegaClaw,
  pinball_fever: createPinballFever,
  spin_top_royale: createSpinTopRoyale,
  neon_turf: createNeonTurf,
  signal_breach: createSignalBreach,
  skyline_stack: createSkylineStack,
  high_stakes_vault: createHighStakesVault,
  meteor_rush: createMeteorRush,
  pixel_mosaic: createPixelMosaic,
  double_agent: createDoubleAgent,
  hivemind_outlier: createHivemindOutlier,
  bluff_bounty: createBluffBounty,
  hot_potato: createHotPotato,
  blind_auction: createBlindAuction,
  crowd_stock: createCrowdStock,
  kitchen_relay: createKitchenRelay
});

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
  const engine = spec.engine || "ENGINE_E_CANVAS_ART";
  const fallbackEngine = spec.fallbackEngine || (engine === "ENGINE_D_PIXEL_HD2D" ? "ENGINE_D_PIXEL_HD2D" : "ENGINE_E_CANVAS_ART");
  return Object.freeze({
    ...spec,
    engine,
    fallbackEngine,
    engineBadge: ENGINE_BADGES[engine] || "ART 2D",
    readabilitySurface: spec.readabilitySurface || "dark-frosted",
    modulePath: `/live/modes/${spec.id}/index.js`,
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
  defMode({ id: "classic", name: "Classic Live Stage", category: "classic", engine: "ENGINE_A_THREE_3D", readabilitySurface: "dark-frosted", pipeline: "BRUSHED_TACTILE_DIORAMA", icon: "broadcast", primary: "#3c84f5", accent: "#f7c631", desc: "3D pleated velvet studio, marble columns, spring-riser podiums, and confetti bursts." }),
  defMode({ id: "tug_of_war", name: "Tug-of-War Arena", category: "team", engine: "ENGINE_D_PIXEL_HD2D", readabilitySurface: "dark-frosted", pipeline: "PIXEL_HD2D", icon: "rope", primary: "#d9264e", accent: "#3c84f5", desc: "HD-2D volcanic foundry pit, bubbling lava chasm, 8+ leaning pullers, and Mega Yank lightning!" }),
  defMode({ id: "trebuchet_siege", name: "Trebuchet Siege", category: "team", engine: "ENGINE_E_CANVAS_ART", readabilitySurface: "warm-parchment", pipeline: "PAINTERLY_STORYBOOK", icon: "catapult", primary: "#d9264e", accent: "#f78e2c", desc: "Golden-hour gouache castles, cypress hills, counterpoise trebuchets, and flaming volleys." }),
  defMode({ id: "dragon_boat", name: "Dragon Boat Sprint", category: "team", engine: "ENGINE_D_PIXEL_HD2D", readabilitySurface: "dark-frosted", pipeline: "PIXEL_HD2D", icon: "boat", primary: "#1fb879", accent: "#f7c631", supportsTeamCount: true, desc: "HD-2D Victoria Harbour festival course, 6-frame caustic waves, and Drummer Sync Waves!" }),
  defMode({ id: "gravity_pegboard", name: "Gravity Pegboard", category: "team", engine: "ENGINE_B_PIXI_GPU2D", readabilitySurface: "dark-frosted", pipeline: "BRUSHED_TACTILE_DIORAMA", icon: "pegboard", primary: "#e84a5f", accent: "#f7c631", desc: "GPU-batched Tokyo pachinko cabinet, spinning brass wind-wheels, and Golden 2x comet orbs." }),
  defMode({ id: "reactor_overload", name: "Reactor Overload", category: "team", engine: "ENGINE_C_WEBGL2_SHADER", readabilitySurface: "dark-frosted", pipeline: "NEON_HYPER_ARCADE", icon: "reactor", primary: "#f78e2c", accent: "#14c2e8", desc: "Custom GLSL ES 3.00 FBM magnetic plasma cores and full-width Plasma Beam Clash." }),
  defMode({ id: "mecha_hangar", name: "Mecha Hangar Clash", category: "team", engine: "ENGINE_A_THREE_3D", readabilitySurface: "dark-frosted", pipeline: "BRUSHED_TACTILE_DIORAMA", icon: "mecha", primary: "#f78e2c", accent: "#3c84f5", desc: "3D steel gantry bay, overhead welding cranes, and two 5-tier articulated 3D mechs." }),
  defMode({ id: "potion_cauldron", name: "Potion Cauldron", category: "team", engine: "ENGINE_E_CANVAS_ART", readabilitySurface: "warm-parchment", pipeline: "PAINTERLY_STORYBOOK", icon: "cauldron", primary: "#9e4ef2", accent: "#1fb879", desc: "Candlelit gouache greenhouse, bubbling cast-iron cauldrons, and Sour Slime splatters!" }),
  defMode({ id: "boss_raid", name: "Boss Raid: Shield & Strike", category: "coop", engine: "ENGINE_D_PIXEL_HD2D", readabilitySurface: "dark-frosted", pipeline: "PIXEL_HD2D", icon: "boss", primary: "#d9264e", accent: "#f7c631", supportsBossSelect: true, desc: "HD-2D obsidian citadel vs raid bosses with Striker/Medic/Tank 5s wipe telegraphs." }),
  defMode({ id: "minecart_switchback", name: "Minecart Switchback", category: "coop", engine: "ENGINE_D_PIXEL_HD2D", readabilitySurface: "dark-frosted", pipeline: "PIXEL_HD2D", icon: "minecart", primary: "#f78e2c", accent: "#8cf2ff", desc: "HD-2D crystal canyon cavern trestle; 75%+ boost switches onto the blazing Canyon Ramp!" }),
  defMode({ id: "lava_shaft", name: "Lava Shaft Escape", category: "coop", engine: "ENGINE_C_WEBGL2_SHADER", readabilitySurface: "dark-frosted", pipeline: "NEON_HYPER_ARCADE", icon: "lava", primary: "#f78e2c", accent: "#d9264e", desc: "Custom GLSL volcanic lift shaft with heat-shimmer magma, crimson strobes, and winches." }),
  defMode({ id: "ufo_tractor_snap", name: "UFO Tractor Snap", category: "coop", engine: "ENGINE_B_PIXI_GPU2D", readabilitySurface: "dark-frosted", pipeline: "NEON_HYPER_ARCADE", icon: "ufo", primary: "#5be0a6", accent: "#14c2e8", desc: "GPU-accelerated chrome saucer, volumetric emerald tractor beam, and ground laser turrets." }),
  defMode({ id: "orbital_meteor", name: "Orbital Meteor Defense", category: "coop", engine: "ENGINE_A_THREE_3D", readabilitySurface: "dark-frosted", pipeline: "NEON_HYPER_ARCADE", icon: "meteor", primary: "#14c2e8", accent: "#f02e7e", desc: "3D curved Earth horizon, orbital defense railguns, and tumbling 3D asteroid showers." }),
  defMode({ id: "ramen_rush", name: "Ramen Rush", category: "coop", engine: "ENGINE_D_PIXEL_HD2D", readabilitySurface: "dark-frosted", pipeline: "PIXEL_HD2D", icon: "ramen", primary: "#f78e2c", accent: "#f7c631", desc: "HD-2D rainy yatai alley serving steaming chashu/ajitama bowls & +5s Golden Tips!" }),
  defMode({ id: "laser_floor", name: "Laser Floor", category: "solo", engine: "ENGINE_C_WEBGL2_SHADER", readabilitySurface: "dark-frosted", pipeline: "CINEMATIC_NOIR_VOLUMETRIC", icon: "laser", primary: "#d9385a", accent: "#9ef2ff", desc: "Custom GLSL obsidian marble vault with etched A/B/C/D glass pads and crimson laser beams." }),
  defMode({ id: "crown_island", name: "Crown Island", category: "solo", engine: "ENGINE_A_THREE_3D", readabilitySurface: "warm-parchment", pipeline: "PAINTERLY_STORYBOOK", icon: "crown", primary: "#f2c14e", accent: "#4da878", desc: "3D floating sky-archipelago tiers, cumulus cloud sea, waterfalls, and golden crown spire." }),
  defMode({ id: "sky_dock_balloon", name: "Sky-Dock Balloon Race", category: "solo", engine: "ENGINE_E_CANVAS_ART", readabilitySurface: "warm-parchment", pipeline: "PAINTERLY_STORYBOOK", icon: "balloon", primary: "#e05368", accent: "#f5b673", desc: "Gouache sunset cloud sea, clockwork airships, burner-lit silk balloons, and storm front." }),

  // --- BATCH A: 20 NEW STANDARD A/B/C/D MODES ---
  defMode({ id: "prism_relay", name: "Prism Relay", category: "team", batch: "A", engine: "ENGINE_C_WEBGL2_SHADER", readabilitySurface: "dark-frosted", pipeline: "CINEMATIC_NOIR_VOLUMETRIC", icon: "prism", primary: "#ff6b8b", accent: "#5ec8f8", desc: "GLSL spectral dispersion chamber routing rainbow laser beams into the central crystal core." }),
  defMode({ id: "neon_domino", name: "Neon Domino Chain", category: "team", batch: "A", engine: "ENGINE_B_PIXI_GPU2D", readabilitySurface: "dark-frosted", pipeline: "NEON_HYPER_ARCADE", icon: "domino", primary: "#ff4d8d", accent: "#14c2e8", desc: "GPU-batched curving synthwave domino slabs triggering a kinetic pulse into the brass gong." }),
  defMode({ id: "cyber_sumo", name: "Cyber Sumo Ring", category: "team", batch: "A", engine: "ENGINE_B_PIXI_GPU2D", readabilitySurface: "dark-frosted", pipeline: "NEON_HYPER_ARCADE", icon: "sumo", primary: "#f97316", accent: "#14c2e8", desc: "Build hover-puck mass & GPU spark charge to slam your rival toward the plasma outer rim." }),
  defMode({ id: "sandcastle_tide", name: "Sandcastle Tide Duel", category: "team", batch: "A", engine: "ENGINE_E_CANVAS_ART", readabilitySurface: "warm-parchment", pipeline: "PAINTERLY_STORYBOOK", icon: "sandcastle", primary: "#e05368", accent: "#3f8fc9", desc: "Pack gouache wet-sand walls against rolling surf waves while dodging leaky beach crabs." }),
  defMode({ id: "torch_relay", name: "Torch Relay Track", category: "team", batch: "A", engine: "ENGINE_B_PIXI_GPU2D", readabilitySurface: "dark-frosted", pipeline: "NEON_HYPER_ARCADE", icon: "torch", primary: "#f97316", accent: "#14c2e8", desc: "Feed GPU wind-trail sparks into your active Torchbearer around a floodlit stadium oval." }),
  defMode({ id: "origami_fold", name: "Origami Fold-Off", category: "team", batch: "A", engine: "ENGINE_F_CSS3D_HYBRID", readabilitySurface: "warm-parchment", pipeline: "PAPERCRAFT_SHADOWTHEATER", icon: "origami", primary: "#c94a38", accent: "#2d7a78", desc: "CSS 3D hinged washi facets fold across 12 stages into soaring articulated paper dragons." }),
  defMode({ id: "shadowbox_puppet", name: "Shadowbox Puppet Duel", category: "team", batch: "A", engine: "ENGINE_F_CSS3D_HYBRID", readabilitySurface: "warm-parchment", pipeline: "PAPERCRAFT_SHADOWTHEATER", icon: "puppet", primary: "#c94a38", accent: "#7fd1be", desc: "Multi-plane CSS 3D backlit parchment shadow warriors spar over the glowing Jade Pearl." }),
  defMode({ id: "scrap_magnet", name: "Scrap-Magnet Roll-Up", category: "team", batch: "A", engine: "ENGINE_A_THREE_3D", readabilitySurface: "warm-parchment", pipeline: "BRUSHED_TACTILE_DIORAMA", icon: "magnet", primary: "#e84a5f", accent: "#2b7de0", desc: "3D sunlit oak workshop: roll spherical electromagnets accreting 3D gears/ducks into pins." }),
  defMode({ id: "grand_seesaw", name: "Grand Balance Seesaw", category: "team", batch: "A", engine: "ENGINE_A_THREE_3D", readabilitySurface: "warm-parchment", pipeline: "BRUSHED_TACTILE_DIORAMA", icon: "seesaw", primary: "#e84a5f", accent: "#2b7de0", desc: "3D circus big-top plank tilting sculpted 3D pianos, anvils & melons over a 3D ball pit." }),
  defMode({ id: "kite_duel", name: "Kite-String Sky Duel", category: "team", batch: "A", engine: "ENGINE_E_CANVAS_ART", readabilitySurface: "warm-parchment", pipeline: "PAINTERLY_STORYBOOK", icon: "kite", primary: "#d96b43", accent: "#3f8f7b", desc: "Gouache diamond kites climb windy coastal ridges and slice sparks in Crosswind Squalls." }),
  defMode({ id: "clockwork_vault", name: "Clockwork Vault Heist", category: "coop", batch: "A", engine: "ENGINE_A_THREE_3D", readabilitySurface: "dark-frosted", pipeline: "BRUSHED_TACTILE_DIORAMA", icon: "vault", primary: "#f2c45a", accent: "#5ec8f8", desc: "3D steampunk vault door with 5 concentric extruded brass toothed gears & chrome deadbolts." }),
  defMode({ id: "lighthouse_fog", name: "Lighthouse Fogbreak", category: "coop", batch: "A", engine: "ENGINE_C_WEBGL2_SHADER", readabilitySurface: "dark-frosted", pipeline: "CINEMATIC_NOIR_VOLUMETRIC", icon: "lighthouse", primary: "#fae69e", accent: "#5ec8f8", desc: "Custom GLSL rolling harbor fog, storm rain & rotating Fresnel beam guiding the cargo ship." }),
  defMode({ id: "blackout_skyline", name: "Blackout Skyline", category: "coop", batch: "A", engine: "ENGINE_C_WEBGL2_SHADER", readabilitySurface: "dark-frosted", pipeline: "CINEMATIC_NOIR_VOLUMETRIC", icon: "skyline", primary: "#fae69e", accent: "#5ec8f8", desc: "GLSL rain-soaked metropolis awakening 6 skyscraper districts with wet river reflections." }),
  defMode({ id: "abyssal_flare", name: "Abyssal Flare Dive", category: "coop", batch: "A", engine: "ENGINE_C_WEBGL2_SHADER", readabilitySurface: "dark-frosted", pipeline: "CINEMATIC_NOIR_VOLUMETRIC", icon: "abyss", primary: "#5ec8f8", accent: "#fae69e", desc: "GLSL deep-ocean trench caustics and sonar flare shockwaves around a riveted diving bell." }),
  defMode({ id: "midnight_orchestra", name: "Midnight Orchestra Rescue", category: "coop", batch: "A", engine: "ENGINE_C_WEBGL2_SHADER", readabilitySurface: "dark-frosted", pipeline: "CINEMATIC_NOIR_VOLUMETRIC", icon: "orchestra", primary: "#fae69e", accent: "#cfa8f8", desc: "GLSL 6-spotlight concert hall unmuting 6 live quantized symphony stems in real time!" }),
  defMode({ id: "ant_picnic", name: "Ant Colony Picnic Heist", category: "coop", batch: "A", engine: "ENGINE_D_PIXEL_HD2D", readabilitySurface: "warm-parchment", pipeline: "PIXEL_HD2D", icon: "ant", primary: "#d9264e", accent: "#8cf0b6", desc: "HD-2D macro grass-blade heist: worker ants haul giant strawberry shortcake slices home." }),
  defMode({ id: "chameleon_stealth", name: "Chameleon Camouflage Stealth", category: "coop", batch: "A", engine: "ENGINE_C_WEBGL2_SHADER", readabilitySurface: "dark-frosted", pipeline: "CINEMATIC_NOIR_VOLUMETRIC", icon: "chameleon", primary: "#5be0a6", accent: "#ff5c7c", desc: "GLSL procedural gallery wallpaper shader & sweeping Mechanical Owl searchlight cone." }),
  defMode({ id: "mega_claw", name: "Mega Arcade Claw Drop", category: "coop", batch: "A", engine: "ENGINE_A_THREE_3D", readabilitySurface: "dark-frosted", pipeline: "BRUSHED_TACTILE_DIORAMA", icon: "claw", primary: "#f73d7a", accent: "#fad02c", desc: "3D clearcoat glass claw cabinet, pendulum 3-prong chrome claw, capsules & Crown Relic." }),
  defMode({ id: "pinball_fever", name: "Pinball Fever Cabinet", category: "coop", batch: "A", engine: "ENGINE_B_PIXI_GPU2D", readabilitySurface: "dark-frosted", pipeline: "BRUSHED_TACTILE_DIORAMA", icon: "pinball", primary: "#e84a5f", accent: "#fad02c", desc: "GPU-accelerated chrome spheres smashing pop-bumpers into 10+ ball Multiball Fever!" }),
  defMode({ id: "spin_top_royale", name: "Spin-Top Arena Royale", category: "solo", batch: "A", engine: "ENGINE_B_PIXI_GPU2D", readabilitySurface: "dark-frosted", pipeline: "NEON_HYPER_ARCADE", icon: "spintop", primary: "#14c2e8", accent: "#fad02c", desc: "GPU spark gyro tops clashing on a shrinking sky-ring with Ghost Orbit slingshot returns." }),

  // --- BATCH B: 13 EXTENDED KAHOOT-STYLE, SOCIAL DEDUCTION & STRATEGY MODES ---
  defMode({ id: "neon_turf", name: "Neon Turf", category: "team", batch: "B", engine: "ENGINE_D_PIXEL_HD2D", readabilitySurface: "dark-frosted", pipeline: "PIXEL_HD2D", icon: "turf", primary: "#d9264e", accent: "#3c84f5", supportsTeamCount: true, desc: "HD-2D city-grid territory war: spend Energy Cells to claim & surround rival hex clusters." }),
  defMode({ id: "signal_breach", name: "Signal Breach", category: "coop", batch: "B", engine: "ENGINE_C_WEBGL2_SHADER", readabilitySurface: "dark-frosted", pipeline: "CINEMATIC_NOIR_VOLUMETRIC", icon: "signal", primary: "#20a4c9", accent: "#ff6b8b", desc: "GLSL submarine sonar firewall dome holding back crimson glitch tendrils via voice ciphers." }),
  defMode({ id: "skyline_stack", name: "Skyline Stack", category: "team", batch: "B", engine: "ENGINE_A_THREE_3D", readabilitySurface: "dark-frosted", pipeline: "BRUSHED_TACTILE_DIORAMA", icon: "crane", primary: "#e84a5f", accent: "#2b7de0", desc: "3D lattice tower cranes lowering glass/steel 3D skyscraper floors for 2x centered drops." }),
  defMode({ id: "high_stakes_vault", name: "High-Stakes Vault", category: "solo", batch: "B", engine: "ENGINE_F_CSS3D_HYBRID", readabilitySurface: "warm-parchment", pipeline: "PAPERCRAFT_SHADOWTHEATER", icon: "wager", primary: "#c94a38", accent: "#e8b44c", desc: "CSS 3D stepped cut-paper pyramid vault: wager 1x, 2x, or 3x confidence to climb tiers." }),
  defMode({ id: "meteor_rush", name: "Meteor Rush", category: "solo", batch: "B", engine: "ENGINE_B_PIXI_GPU2D", readabilitySurface: "dark-frosted", pipeline: "NEON_HYPER_ARCADE", icon: "meteor", primary: "#14c2e8", accent: "#5be0a6", desc: "GPU-accelerated starship fleet & 5s crystal-gem reflex bursts." }),
  defMode({ id: "pixel_mosaic", name: "Pixel Mosaic", category: "coop", batch: "B", engine: "ENGINE_D_PIXEL_HD2D", readabilitySurface: "warm-parchment", pipeline: "PIXEL_HD2D", icon: "mosaic", primary: "#3c84f5", accent: "#f7c631", desc: "HD-2D wooden studio easel: zero-timer answers pop tiles to unveil mystery pixel art." }),
  defMode({ id: "double_agent", name: "Double Agent", category: "extended", batch: "B", engine: "ENGINE_C_WEBGL2_SHADER", readabilitySurface: "dark-frosted", pipeline: "CINEMATIC_NOIR_VOLUMETRIC", icon: "agent", primary: "#ff6b8b", accent: "#5ec8f8", desc: "GLSL noir reactor chamber with secret Moles and emergency spotlight accusation votes." }),
  defMode({ id: "hivemind_outlier", name: "Hivemind vs. Outlier", category: "extended", batch: "B", engine: "ENGINE_E_CANVAS_ART", readabilitySurface: "dark-frosted", pipeline: "NEON_HYPER_ARCADE", icon: "hivemind", primary: "#14c2e8", accent: "#fad02c", desc: "High-DPI kinetic holo-bar polls with Conform (+100 top) vs Outlier (<10% +300) threshold." }),
  defMode({ id: "bluff_bounty", name: "Bluff & Bounty", category: "extended", batch: "B", engine: "ENGINE_F_CSS3D_HYBRID", readabilitySurface: "warm-parchment", pipeline: "PAPERCRAFT_SHADOWTHEATER", icon: "bluff", primary: "#c94a38", accent: "#e8b44c", desc: "CSS 3D flipping parchment dossier cards with crimson wax seals and bluffer bounty steals." }),
  defMode({ id: "hot_potato", name: "Hot Potato Circuit", category: "extended", batch: "B", engine: "ENGINE_B_PIXI_GPU2D", readabilitySurface: "dark-frosted", pipeline: "NEON_HYPER_ARCADE", icon: "potato", primary: "#f02e7e", accent: "#fad02c", desc: "GPU spark digital fuse bomb passed rapidly around a glowing neon circuit ring." }),
  defMode({ id: "blind_auction", name: "Blind Auction House", category: "extended", batch: "B", engine: "ENGINE_F_CSS3D_HYBRID", readabilitySurface: "dark-frosted", pipeline: "BRUSHED_TACTILE_DIORAMA", icon: "auction", primary: "#f7d47c", accent: "#c98a32", desc: "CSS 3D hinged oak-and-brass mystery crate auction hall under twin swinging spotlights." }),
  defMode({ id: "crowd_stock", name: "Crowd Stock Exchange", category: "extended", batch: "B", engine: "ENGINE_E_CANVAS_ART", readabilitySurface: "dark-frosted", pipeline: "CINEMATIC_NOIR_VOLUMETRIC", icon: "stock", primary: "#5ec8f8", accent: "#5be0a6", desc: "High-DPI panoramic candlestick trading floor for Alpha, Beta, Gamma & Delta tickers." }),
  defMode({ id: "kitchen_relay", name: "Kitchen Relay", category: "team", batch: "B", engine: "ENGINE_D_PIXEL_HD2D", readabilitySurface: "warm-parchment", pipeline: "PIXEL_HD2D", icon: "kitchen", primary: "#d9264e", accent: "#f7c631", supportsTeamCount: true, desc: "HD-2D conveyor-belt diner where squadmates unlock pantries and plate recipes in order." })
]);

export function getClientModeMeta(modeId) {
  return CLIENT_GAME_MODE_LIST.find((m) => m.id === modeId) || CLIENT_GAME_MODE_LIST[0];
}

export function registerAllLiveModeRenderers(hostOrStage) {
  if (!hostOrStage || typeof hostOrStage.registerModes !== "function") return;
  const instances = {};
  for (const [id, factory] of Object.entries(DEDICATED_MODE_FACTORIES)) {
    instances[id] = factory();
  }
  hostOrStage.registerModes(instances);
}
