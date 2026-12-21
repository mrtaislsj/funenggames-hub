// Material-Matched Procedural Foley & Frame-Accurate Climax Trigger Helper
// Maps every physical material & engine impact to synthesized cues inside LiveAudioEngine
// with zero external audio files, zero SVGs, and zero Unicode emojis.

import { getSharedLiveAudio } from "../live-audio.js?v=6";

export const MATERIAL_FOLEY_MAP = Object.freeze({
  brass_ratchet: "vault_ratchet",
  glass_prism: "glass_harp",
  domino_tile: "domino_clack",
  domino_gong: "domino_gong",
  paper_crease: "paper_fold",
  shadow_puppet: "puppet_clack",
  bamboo_pluck: "pentatonic_pluck",
  magnet_accrete: "magnet_clink",
  seesaw_drop: "whistle_drop",
  piano_weight: "piano_plonk",
  duck_weight: "rubber_squeak",
  plank_groan: "wood_creak",
  kite_string: "kite_twang",
  abyss_sonar: "sonar_ping",
  diving_hull: "hull_groan",
  harbor_foghorn: "foghorn_drone",
  grid_breaker: "breaker_snap",
  orchestra_miss: "sour_trombone",
  ant_carry: "ant_marimba",
  sneaker_shadow: "sneaker_thump",
  camo_stealth: "stealth_pluck",
  claw_motor: "claw_servo",
  claw_chute: "prize_chute",
  pinball_solenoid: "pinball_flipper",
  pinball_bumper: "bumper_bell",
  spintop_clash: "gyro_clank",
  auction_gavel: "gavel_slam",
  stock_bell: "ticker_bell",
  stone_shatter: "boulder_smash",
  plasma_arc: "reactor_surge",
  mecha_weld: "mecha_dock",
  cauldron_pop: "potion_bubble",
  dragon_drum: "drum_sync",
  mega_yank: "mega_yank_snap",
  crowd_swell: "crowd_cheer",
  optical_crystal: "glass_chime",
  brass_gong: "gong_strike",
  steel_door: "metal_slam",
  geared_servo: "servo_whir",
  flipper_coil: "solenoid_flipper",
  taut_string: "string_twang",
  ocean_surf: "surf_wash",
  damp_sand: "wet_sand",
  hardwood_block: "wood_clack"
});

export function triggerMaterialFoley(materialOrCue, opts = {}) {
  const audio = getSharedLiveAudio();
  if (!audio || typeof audio.play !== "function") return;
  const resolved = MATERIAL_FOLEY_MAP[materialOrCue] || materialOrCue;
  audio.play(resolved, opts);
}
