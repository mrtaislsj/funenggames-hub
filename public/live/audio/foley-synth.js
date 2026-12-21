// Material-Matched Procedural Foley & Frame-Accurate Climax Trigger Helper
// Maps every physical material & engine impact to synthesized cues inside LiveAudioEngine
// with zero external audio files, zero SVGs, and zero Unicode emojis.

import { LIVE_AUDIO_CUE_IDS, getSharedLiveAudio } from "../live-audio.js?v=8";

export const MATERIAL_FOLEY_MAP = Object.freeze({
  brass_ratchet: "vault_ratchet",
  glass_prism: "glass_harp",
  crystal_prism: "prism_chime",
  domino_tile: "domino_clack",
  neon_slab: "domino_click",
  domino_gong: "domino_gong",
  hover_puck: "sumo_bump",
  paper_crease: "paper_fold",
  bamboo_crease: "bamboo_clack",
  shadow_puppet: "puppet_clack",
  bamboo_pluck: "pentatonic_pluck",
  lantern_wick: "lantern_whoosh",
  magnet_accrete: "magnet_clink",
  copper_coil: "coil_hum",
  seesaw_drop: "whistle_drop",
  piano_weight: "piano_plonk",
  duck_weight: "rubber_squeak",
  plank_groan: "wood_creak",
  kite_string: "kite_twang",
  kite_slice: "spark_snap",
  abyss_sonar: "sonar_ping",
  diving_hull: "hull_groan",
  diving_weld: "weld_spark",
  harbor_foghorn: "foghorn_drone",
  harbour_bell: "bell_buoy",
  grid_breaker: "breaker_snap",
  substation_fuse: "power_hum",
  orchestra_miss: "sour_trombone",
  conductor_baton: "wood_clack",
  ant_carry: "ant_marimba",
  colony_heave: "march_thump",
  sneaker_shadow: "sneaker_thump",
  camo_stealth: "stealth_pluck",
  owl_scan: "owl_hoot",
  claw_motor: "claw_servo",
  gantry_lock: "gantry_click",
  claw_chute: "prize_chute",
  pinball_solenoid: "pinball_flipper",
  pinball_bumper: "bumper_bell",
  idol_bumper: "idol_chime",
  spintop_clash: "gyro_clank",
  ripcord_pull: "ripcord_zip",
  beach_crab: "crab_snap",
  relay_baton: "baton_whoosh",
  vault_deadbolt: "vault_click",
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
  hardwood_block: "wood_clack",
  // Phase 3B Batch B materials
  neon_hex: "hex_claim_thud",
  cipher_keypad: "cipher_beep",
  crane_cable: "cable_creak",
  steel_floor: "steel_thud",
  treasure_chest: "chest_creak",
  mimic_jaw: "mimic_snap",
  brass_key: "key_click",
  starship_thruster: "thruster_whoosh",
  paint_brush: "brush_dab",
  security_badge: "badge_stamp",
  holo_poll: "holo_hum",
  silver_cloche: "cloche_ring",
  fuse_wire: "fuse_crackle",
  wax_seal: "wax_seal_crack",
  ticker_tape: "ticker_click",
  diner_knife: "chop_thud",
  diner_wok: "pan_sear",
  diner_bell: "service_bell"
});

export function resolveFoleyCueId(materialOrCue) {
  const key = String(materialOrCue || "");
  return MATERIAL_FOLEY_MAP[key] || key;
}

export function hasMaterialFoley(materialOrCue) {
  return LIVE_AUDIO_CUE_IDS.has(resolveFoleyCueId(materialOrCue));
}

export function triggerMaterialFoley(materialOrCue, opts = {}) {
  const audio = getSharedLiveAudio();
  if (!audio || typeof audio.play !== "function") return;
  const resolved = MATERIAL_FOLEY_MAP[materialOrCue] || materialOrCue;
  audio.play(resolved, opts);
}
