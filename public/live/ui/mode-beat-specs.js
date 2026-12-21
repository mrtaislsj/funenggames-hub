// Zero-Duplicate LIVE Mechanic Registry — single source of truth shared by the Worker (lib/live-beats.js)
// and the browser (host selector cards, iPad Beat 2 toys). One entry per LIVE mode id; verbs are unique.
// Strictly ZERO Unicode emojis and ZERO SVG elements. British English copy.

export const PRECHOICE_IDS = Object.freeze(["safe", "bold", "shield"]);

function c(id, label) {
  return Object.freeze({ id, label });
}

function spec(def) {
  return Object.freeze({
    prechoice: null,
    rescue: false,
    ...def,
    toy: Object.freeze({ ...def.toy, choices: Object.freeze(def.toy.choices || []) }),
    chore: Object.freeze({ taps: 3, gesture: "tap", ...def.chore }),
    swing: Object.freeze({ at: "final3", ...def.swing })
  });
}

// Zero-Duplicate Mechanic Registry (one entry per LIVE mode id; verbs and recovery gestures diversified across all 50).
export const MODE_BEAT_SPECS = Object.freeze({
  // --- CORE 17 ---
  classic: spec({
    verb: "Confidence Bet & Crown Snatch",
    hook: "Press-Your-Luck & Bounty",
    prechoice: PRECHOICE_IDS,
    toy: { kind: "choice", label: "Crown Bounty", prompt: "Aim the stage spotlight onto a Top-3 crown holder to snatch a streak bounty!", choices: [c("crown_1", "Crown #1"), c("crown_2", "Crown #2"), c("crown_3", "Crown #3")] },
    chore: { id: "spotlight_polish", gesture: "tap", label: "Spotlight Polish", prompt: "Tap the 3 dimmed stage lamps to relight the marquee and bank a shield spark.", taps: 3 },
    swing: { at: "final3", label: "Final 3: Double-Gold Crown Bounty" }
  }),
  tug_of_war: spec({
    verb: "Pull vs. Brace Counter-Snap",
    hook: "Counter-Play / Mind Game",
    toy: { kind: "timing", label: "Pull or Brace", prompt: "Hit TIMED PULL on the sweet spot, or lock BRACE to snap reckless pullers backwards!", choices: [c("pull", "Timed Pull"), c("brace", "Brace Stance")] },
    chore: { id: "chalk_hands", gesture: "scrub", label: "Chalk Hands", prompt: "Scrub across the chalk block to dust your palms and steady your grip.", taps: 4 },
    swing: { at: "final3", label: "Final 3: Pit Crumble" }
  }),
  trebuchet_siege: spec({
    verb: "Ballistic Arc & Target Call",
    hook: "Spatial Aiming & Disruption",
    toy: { kind: "timing", label: "Power Arc", prompt: "Drag your sling elevation arc, then call Wall, Tower, or Catapult!", choices: [c("wall", "Wall"), c("tower", "Tower"), c("catapult", "Catapult")] },
    chore: { id: "stack_masonry", gesture: "tap", label: "Stack Masonry", prompt: "Tap the 3 fallen ashlar stones to patch your keep wall.", taps: 3 },
    swing: { at: "midgame", label: "Mid-Game: Flaming Pitch Wind" }
  }),
  dragon_boat: spec({
    verb: "Rhythm Drum Sync & Coxswain Steer",
    hook: "Timing Sync & Role Synergy",
    toy: { kind: "timing", label: "Drum & Steer", prompt: "Beat the festival drum on the ring, then steer clear of harbour logs!", choices: [c("steer_left", "Steer Port (Left)"), c("steer_right", "Steer Starboard (Right)")] },
    chore: { id: "bail_water", gesture: "rhythm", label: "Bail Water", prompt: "Tap the wooden bailer on the two wave pulses to splash bilge water out.", taps: 2 },
    swing: { at: "final3", label: "Final 3: Harbour Tidal Surge" }
  }),
  gravity_pegboard: spec({
    verb: "Live Slot Drop & Bumper Knock",
    hook: "Tactile Physics Toy",
    toy: { kind: "aim", label: "Slot Drop", prompt: "Slide your comet orb across Slots 1-5 and drop it into the moving Fever Cup!", choices: [c("slot_1", "Slot 1"), c("slot_2", "Slot 2"), c("slot_3", "Slot 3"), c("slot_4", "Slot 4"), c("slot_5", "Slot 5")] },
    chore: { id: "relight_bumper", gesture: "slider", label: "Re-Light Bumper", prompt: "Slide the brass voltage fader into the glowing band to re-energise your pegs.", taps: 3 },
    swing: { at: "final3", label: "Final 3: Golden x3 Fever Cups" }
  }),
  reactor_overload: spec({
    verb: "Thermal Surge / Vent / Zap Dilemma",
    hook: "Resource & Risk Balance",
    toy: { kind: "choice", label: "Spend Energy Cell", prompt: "SURGE for charge, VENT before 100 degrees meltdown, or ZAP rival reactor heat!", choices: [c("surge", "Surge"), c("vent", "Vent"), c("zap", "Zap")] },
    chore: { id: "pump_coolant", gesture: "hold", label: "Pump Coolant", prompt: "Press and hold the cryo-coolant valve to chill the reactor core.", taps: 4 },
    swing: { at: "midgame", label: "Mid-Game: Containment Overdrive" }
  }),
  mecha_hangar: spec({
    verb: "Part Drafting & Live Duel Parry",
    hook: "Loadout Building & Reflex",
    toy: { kind: "choice", label: "Draft Gear", prompt: "Draft a module onto your mech frame and time your duel parry!", choices: [c("sword", "Sword"), c("shield", "Shield"), c("missile", "Missile Pod"), c("thruster", "Thruster")] },
    chore: { id: "weld_patch", gesture: "tap", label: "Weld Patch", prompt: "Tap the 3 cracked seam rivets with the welding torch to seal the armour.", taps: 3 },
    swing: { at: "midgame", label: "Halfway Duel: Custom Mechs Clash" }
  }),
  potion_cauldron: spec({
    verb: "Recipe Sequence & Slime Hex",
    hook: "Pattern Match & Sabotage",
    toy: { kind: "choice", label: "Ingredient Shelf", prompt: "Drop the matching Golden Elixir reagent into the cauldron, or hurl Sour Slime!", choices: [c("moonleaf", "Moonleaf"), c("ember_root", "Ember Root"), c("frost_pearl", "Frost Pearl"), c("sour_slime", "Sour Slime")] },
    chore: { id: "fan_hearth", gesture: "rhythm", label: "Fan Hearth Fire", prompt: "Puff the hearth bellows on the glowing ember beat to keep the brew simmering.", taps: 2 },
    swing: { at: "final3", label: "Final 3: Grand Philosopher's Elixir" }
  }),
  boss_raid: spec({
    verb: "Telegraphed Limb Break & Role Call",
    hook: "Role Synergy & Rescue",
    rescue: true,
    toy: { kind: "choice", label: "Raid Move", prompt: "Shatter the moving Weak-Spot Rune, raise Dome Shield, or Revive a classmate!", choices: [c("weak_spot", "Weak-Spot Rune"), c("dome_shield", "Dome Shield"), c("revive", "Revive Classmate")] },
    chore: { id: "gather_mana", gesture: "tap", label: "Gather Mana Spark", prompt: "Tap the 3 drifting arcane sparks to recharge the party barrier.", taps: 3 },
    swing: { at: "midgame", label: "Boss Enrage: Phase 2" }
  }),
  minecart_switchback: spec({
    verb: "Majority Junction Vote & Nitro",
    hook: "Shared Board Voting",
    toy: { kind: "timing", label: "Junction & Nitro", prompt: "Throw the Y-junction switch lever, then fire Nitro right on the jump lip!", choices: [c("left_safe", "Left: Safe Gems"), c("right_ramp", "Right: Hazard Ramp")] },
    chore: { id: "oil_axles", gesture: "crank", label: "Oil Wheel Axles", prompt: "Spin the brass grease wheel in a circle to oil the cart axles.", taps: 4 },
    swing: { at: "midgame", label: "Mid-Game: Crystal Collapse Shortcut" }
  }),
  lava_shaft: spec({
    verb: "Airlock Winch Burst & Rescue Rope",
    hook: "Classmate Rescue & Co-op",
    rescue: true,
    toy: { kind: "timing", label: "Winch & Rescue", prompt: "Crank-hold the lift winch upward, or toss a Rescue Rope to a lagging classmate!", choices: [c("winch", "Winch Crank"), c("blast_door", "Blast Door Lock"), c("rescue_rope", "Rescue Rope")] },
    chore: { id: "cool_rung", gesture: "hold", label: "Frost Vent Hold", prompt: "Press and hold the frost vent to cool the red-hot lift cables.", taps: 4 },
    swing: { at: "final3", label: "Final 3: Magma Geyser Surge" }
  }),
  ufo_tractor_snap: spec({
    verb: "Crosshair Tether Cable Snip",
    hook: "Precision Aim & Rescue",
    rescue: true,
    toy: { kind: "aim", label: "Crosshair Snip", prompt: "Track the swaying tractor-beam tethers with your live crosshair and snip them free!", choices: [] },
    chore: { id: "charge_battery", gesture: "hold", label: "Charge Turret Battery", prompt: "Press and hold the capacitor pad to recharge the rooftop laser.", taps: 3 },
    swing: { at: "final3", label: "Final 3: Mothership Overdrive" }
  }),
  orbital_meteor: spec({
    verb: "Sector Focus-Fire Lock",
    hook: "Coordinated Targeting",
    toy: { kind: "choice", label: "Railgun Sector", prompt: "Lock your railgun onto Sector A, B, or C — 3 locks shatter a Splitter Meteor!", choices: [c("sector_a", "Sector A"), c("sector_b", "Sector B"), c("sector_c", "Sector C")] },
    chore: { id: "clear_static", gesture: "scrub", label: "Clear Radar Static", prompt: "Scrub across the jammed radar scope to wipe away static interference.", taps: 3 },
    swing: { at: "final3", label: "Final 3: Planet-Killer Splitter Wave" }
  }),
  ramen_rush: spec({
    verb: "Conveyor Ticket Ingredient Fling",
    hook: "Fast Order Assembly",
    toy: { kind: "choice", label: "Fling Topping", prompt: "Flick the exact missing ticket topping straight into the sliding ramen bowl!", choices: [c("miso", "Miso"), c("egg", "Egg"), c("spicy", "Spicy Oil"), c("chashu", "Chashu")] },
    chore: { id: "wipe_counter", gesture: "scrub", label: "Wipe Steamy Counter", prompt: "Scrub the cloth across the steamy yatai counter until it shines.", taps: 4 },
    swing: { at: "final3", label: "Final 3: VIP Food Critic Rush" }
  }),
  laser_floor: spec({
    verb: "Diagonal Dash Shield & Beam Hop",
    hook: "Spatial Survival & Reflex",
    toy: { kind: "timing", label: "Beam Sweep", prompt: "Time your Hop or Duck over the sweeping laser, or Dash diagonally off cracking glass!", choices: [c("hop", "Hop"), c("duck", "Duck"), c("dash", "Diagonal Dash")] },
    chore: { id: "jam_alarm", gesture: "slider", label: "Jam Alarm Node", prompt: "Slide the frequency jammer into the sensor band to slow the laser sweep.", taps: 3 },
    swing: { at: "midgame", label: "Mid-Game: Cross-Grid Double Lasers" }
  }),
  crown_island: spec({
    verb: "Safe Step vs. Risky Zip-Hook",
    hook: "Risk-Reward Climb",
    toy: { kind: "choice", label: "Climb Route", prompt: "Climb a locked Safe Stone Step (+1) or fire a high Zip-Hook Ledge (+2)!", choices: [c("safe_step", "Safe Step +1"), c("zip_hook", "Zip-Hook +2")] },
    chore: { id: "tie_rope", gesture: "slider", label: "Cinch Climbing Rope", prompt: "Pull the rope cinch slider tight into the carabiner lock to hold your altitude.", taps: 3 },
    swing: { at: "midgame", label: "Golden Tornado Reshuffle" }
  }),
  sky_dock_balloon: spec({
    verb: "Wind Band Altitude & Sandbag Drop",
    hook: "Altitude Strategy",
    toy: { kind: "timing", label: "Burner & Wind Band", prompt: "Hold the burner to float into the Golden Tailwind band, or drop a Sandbag surge!", choices: [c("burner", "Burner Climb"), c("sandbag", "Drop Sandbag")] },
    chore: { id: "patch_silk", gesture: "slider", label: "Patch Silk Tear", prompt: "Slide the canvas stitch patch across the silk tear to seal hot air.", taps: 3 },
    swing: { at: "final3", label: "Final 3: Jetstream Squall" }
  }),

  // --- BATCH A (20 — Phase 3A specs recorded with diversified gestures & toys) ---
  prism_relay: spec({
    verb: "Mirror-Angle Beam Routing",
    hook: "Spatial Puzzle / Routing",
    toy: { kind: "choice", label: "Rotate Mirror", prompt: "Rotate your crystal mirror to bounce the chromatic beam into a target gem.", choices: [c("tilt_left", "Tilt -45"), c("flat", "Flat 0"), c("tilt_right", "Tilt +45")] },
    chore: { id: "clean_lens", gesture: "scrub", label: "Clean Lens Dust", prompt: "Scrub the foggy smudges off the prism glass.", taps: 3 },
    swing: { at: "final3", label: "Final 3: Chromatic Splitter Core" }
  }),
  neon_domino: spec({
    verb: "Branch Track Domino Placement",
    hook: "Chain-Reaction Routing",
    toy: { kind: "choice", label: "Place Domino", prompt: "Slot your glowing domino onto a track branch towards the brass gong.", choices: [c("fast_loop", "Fast Loop"), c("shortcut", "Shortcut Bridge"), c("bumper", "Sabotage Bumper")] },
    chore: { id: "steady_slab", gesture: "tap", label: "Steady Tilted Slabs", prompt: "Tap the 3 tilted neon slabs before they topple early.", taps: 3 },
    swing: { at: "final3", label: "Final 3: Hyper-Pulse Cascade" }
  }),
  cyber_sumo: spec({
    verb: "Directional Vector Swipe Slam",
    hook: "Counter-Play / Physics",
    toy: { kind: "choice", label: "Vector Swipe", prompt: "Swipe your hover-puck launch vector to slam or sidestep your rival!", choices: [c("bull_rush", "Bull Rush"), c("feint_left", "Angle Left"), c("feint_right", "Angle Right")] },
    chore: { id: "remagnetise", gesture: "hold", label: "Re-Magnetise Boots", prompt: "Hold the magnetic floor coil to restore traction.", taps: 3 },
    swing: { at: "final3", label: "Final 3: Shrinking Plasma Ring" }
  }),
  sandcastle_tide: spec({
    verb: "Fortify Wall vs. Dig Trench",
    hook: "Territory Defence & Tide",
    toy: { kind: "choice", label: "Beach Work", prompt: "Pack a battlement, dig a moat towards rivals, or shoo a crab.", choices: [c("battlement", "Pack Battlement"), c("moat", "Dig Moat"), c("shoo_crab", "Shoo Crab")] },
    chore: { id: "scoop_sand", gesture: "scrub", label: "Scoop Wet Sand", prompt: "Scrub across the wet sand mounds to mend the castle base.", taps: 3 },
    swing: { at: "midgame", label: "Mid-Game: King Tide Wave" }
  }),
  torch_relay: spec({
    verb: "Baton Handoff Zone Timing",
    hook: "Precision Timing Relay",
    toy: { kind: "timing", label: "Pass Torch", prompt: "Tap PASS inside the glowing green handoff zone!", choices: [] },
    chore: { id: "wave_pennant", gesture: "rhythm", label: "Wave Pennant Cheer", prompt: "Hit the stadium cheer beat to boost your runner's stamina.", taps: 2 },
    swing: { at: "final3", label: "Bell Lap: Flame Overdrive" }
  }),
  origami_fold: spec({
    verb: "On-Sheet Directional Crease Swipe",
    hook: "Tactile Craft Puzzle",
    toy: { kind: "sequence", label: "Crease Swipe", prompt: "Swipe across the dashed washi crease arrows in order.", choices: [c("valley", "Valley Crease"), c("mountain", "Mountain Crease"), c("petal", "Petal Fold")] },
    chore: { id: "smooth_wrinkle", gesture: "scrub", label: "Smooth Paper Wrinkle", prompt: "Rub across the wrinkled washi sheet to press it flat.", taps: 3 },
    swing: { at: "final3", label: "Final 3: Golden Foil Crease" }
  }),
  shadowbox_puppet: spec({
    verb: "High/Mid/Low Stance Bluff",
    hook: "Rock-Paper-Scissors Mind Game",
    toy: { kind: "choice", label: "Puppet Stance", prompt: "Secretly lock your rod stance before the lantern reveals the Jade Pearl clash!", choices: [c("crane_high", "Crane High"), c("tiger_mid", "Tiger Mid"), c("serpent_low", "Serpent Low")] },
    chore: { id: "trim_wick", gesture: "hold", label: "Trim Lantern Wick", prompt: "Hold the oil lamp wick to brighten the parchment screen.", taps: 3 },
    swing: { at: "final3", label: "Final 3: Lantern Flare Showdown" }
  }),
  scrap_magnet: spec({
    verb: "Polarity Switch & Scrap Sweep",
    hook: "Physics Magnetism Toy",
    toy: { kind: "choice", label: "Polarity", prompt: "ATTRACT heavy gears and ducks, or REPEL the rival magnet off course.", choices: [c("attract", "Attract"), c("repel", "Repel")] },
    chore: { id: "wind_coil", gesture: "crank", label: "Wind Copper Coil", prompt: "Crank the copper coil wheel in a circle to restore gauss power.", taps: 4 },
    swing: { at: "final3", label: "Final 3: Giant Brass Anvil Drop" }
  }),
  grand_seesaw: spec({
    verb: "Weight-Class & Fulcrum Placement",
    hook: "Leverage Physics",
    toy: { kind: "choice", label: "Drop Weight", prompt: "Pick a weight class and drop it onto a near or far plank slot.", choices: [c("melon_far", "Melon Far"), c("piano_near", "Piano Near"), c("balloon_lift", "Balloon Lift")] },
    chore: { id: "tighten_bolt", gesture: "slider", label: "Tension Fulcrum Bolt", prompt: "Slide the fulcrum wrench tensioner into the golden alignment band.", taps: 3 },
    swing: { at: "midgame", label: "Mid-Game: Juggler Mystery Crate" }
  }),
  kite_duel: spec({
    verb: "Thermal Dive & String Cross-Slice",
    hook: "Aerial Timing & Counter",
    toy: { kind: "choice", label: "Kite Move", prompt: "Climb a thermal, dive-slice rival strings, or slack your line.", choices: [c("climb", "Climb Thermal"), c("dive_slice", "Dive Slice"), c("slack", "Slack Line")] },
    chore: { id: "untangle_spool", gesture: "crank", label: "Reel Kite Spool", prompt: "Reel the wooden kite spool in a circle to recover line tension.", taps: 4 },
    swing: { at: "final3", label: "Final 3: Coastal Crosswind Squall" }
  }),
  clockwork_vault: spec({
    verb: "Drag-to-Rotate Tumbler Dial",
    hook: "Co-op Precision Lockpick",
    toy: { kind: "timing", label: "Tumbler Dial", prompt: "Rotate the brass tumbler dial until the notch clicks into the emerald mark!", choices: [] },
    chore: { id: "oil_pinion", gesture: "crank", label: "Oil Brass Pinion", prompt: "Turn the oil gear crank to quiet the vault alarm.", taps: 3 },
    swing: { at: "final3", label: "Final 3: Laser Tumbler Speed-Up" }
  }),
  lighthouse_fog: spec({
    verb: "Fresnel Beam Sector Sweep",
    hook: "Co-op Navigation",
    toy: { kind: "choice", label: "Aim Beam", prompt: "Sweep the Fresnel beam to guide the cargo ship past reefs.", choices: [c("left_reef", "Left Reef"), c("channel", "Channel"), c("right_shoal", "Right Shoal")] },
    chore: { id: "polish_lens", gesture: "scrub", label: "Wipe Sea Spray", prompt: "Scrub the sea-spray droplets off the Fresnel lens.", taps: 3 },
    swing: { at: "midgame", label: "Mid-Game: Hurricane Blackout" }
  }),
  blackout_skyline: spec({
    verb: "Power-Grid Circuit Routing",
    hook: "Co-op Grid Restoration",
    toy: { kind: "choice", label: "Bridge Power", prompt: "Route grid power into a darkened city district.", choices: [c("hospital", "Hospital"), c("rail", "Rail"), c("tower", "Tower"), c("harbour", "Harbour"), c("park", "Park"), c("spire", "Spire")] },
    chore: { id: "reset_breaker", gesture: "hold", label: "Reset Tripped Fuse", prompt: "Press and hold the substation fuse button to clear the fault.", taps: 3 },
    swing: { at: "final3", label: "Final 3: Citywide Surge Bonus" }
  }),
  abyssal_flare: spec({
    verb: "Blind Sonar Ping & Oxygen Valve",
    hook: "Exploration & Survival",
    toy: { kind: "choice", label: "Dive Control", prompt: "Ping sonar for the whole room, weld the hull, or dive deeper for 2x pearls.", choices: [c("sonar_ping", "Sonar Ping"), c("hull_weld", "Hull Weld"), c("dive_deeper", "Dive Deeper")] },
    chore: { id: "seal_leak", gesture: "tap", label: "Seal Hull Rivets", prompt: "Tap the 3 leaking rivets to conserve shared oxygen.", taps: 3 },
    swing: { at: "midgame", label: "Mid-Game: Leviathan Trench" }
  }),
  midnight_orchestra: spec({
    verb: "Live 6-Stem Section Cue",
    hook: "Collaborative Music",
    toy: { kind: "timing", label: "Section Cue", prompt: "Wake a sleeping orchestra section right on the conductor's downbeat!", choices: [c("percussion", "Percussion"), c("bass", "Bass"), c("woodwinds", "Winds"), c("strings", "Strings"), c("brass", "Brass"), c("lead", "Lead")] },
    chore: { id: "tune_metronome", gesture: "rhythm", label: "Metronome Downbeat", prompt: "Tap right on the golden metronome downbeat to steady harmony.", taps: 2 },
    swing: { at: "final3", label: "Final 3: Grand Crescendo" }
  }),
  ant_picnic: spec({
    verb: "Pheromone Trail & Heavy Lift",
    hook: "Co-op Swarm Coordination",
    toy: { kind: "timing", label: "Trail & Heave", prompt: "Mark a trail, then HEAVE together on the beat.", choices: [c("shortcut_log", "Shortcut Log"), c("grass_cover", "Grass Cover")], toyMs: Object.freeze({ fast_arcade: 5600, calm_guided: 9500 }) },
    chore: { id: "brush_dew", gesture: "scrub", label: "Brush Dewdrops", prompt: "Swipe the dewdrops off the leaf bridge.", taps: 3 },
    swing: { at: "final3", label: "Final 3: Picnic Blanket Gust" }
  }),
  chameleon_stealth: spec({
    verb: "Wallpaper Pattern Camouflage",
    hook: "Visual Pattern Match",
    toy: { kind: "choice", label: "Camouflage", prompt: "Match the gallery wallpaper pattern before the Owl searchlight sweeps.", choices: [c("stripe", "Stripes"), c("dots", "Dots"), c("damask", "Damask"), c("check", "Checks")] },
    chore: { id: "hold_breath", gesture: "hold", label: "Hold Breath Still", prompt: "Press and hold steady to shrink your alert ripple.", taps: 3 },
    swing: { at: "midgame", label: "Mid-Game: Twin Owl Searchlights" }
  }),
  mega_claw: spec({
    verb: "Two-Axis Gantry Aim & Drop",
    hook: "Tactile Arcade Crane",
    toy: { kind: "aim", label: "2-Axis Claw", prompt: "Lock X-axis, then lock Y-depth over a Capsule or the Crown Relic!", choices: [c("capsule_left", "Left Capsule"), c("crown_relic", "Crown Relic"), c("capsule_right", "Right Capsule")], toyMs: Object.freeze({ fast_arcade: 5800, calm_guided: 9800 }) },
    chore: { id: "pump_psi", gesture: "hold", label: "Charge Hydraulic PSI", prompt: "Press and hold the pressure pump to raise claw grip.", taps: 4 },
    swing: { at: "final3", label: "Final 3: Golden Crown Relic" }
  }),
  pinball_fever: spec({
    verb: "Live Flipper Bumper Timing",
    hook: "Tactile Reflex Arcade",
    toy: { kind: "timing", label: "Flippers", prompt: "Snap Left or Right Flipper right as the glowing orb enters the lane!", choices: [c("left_flipper", "Left Flipper"), c("right_flipper", "Right Flipper")] },
    chore: { id: "charge_coil", gesture: "tap", label: "Re-Light Bumper Coils", prompt: "Tap the 3 dimmed bumper coils to restore jackpot power.", taps: 3 },
    swing: { at: "final3", label: "Final 3: Class Multiball Frenzy" }
  }),
  spin_top_royale: spec({
    verb: "Pull-Charge RPM & Slingshot Angle",
    hook: "Arena Physics Royale",
    toy: { kind: "timing", label: "Ripcord & Angle", prompt: "Pull-charge your ripcord and launch at a sharp slingshot angle!", choices: [c("ripcord", "Ripcord Pull"), c("slingshot", "Orbit Slingshot")], toyMs: Object.freeze({ fast_arcade: 5600, calm_guided: 9500 }) },
    chore: { id: "polish_bearing", gesture: "crank", label: "Spin Bearing Tip", prompt: "Spin the gyro tip in a circle to recover RPM.", taps: 3 },
    swing: { at: "final3", label: "Final 3: Collapsing Sky-Ring" }
  }),

  // --- BATCH B (13 — Phase 3B specs recorded with P.3/P.4 kid-friendly copy & diversified gestures) ---
  neon_turf: spec({
    verb: "Adjacency Hex Paint & Surround Flip",
    hook: "Area Control",
    toy: { kind: "aim", label: "Paint Hex", prompt: "Paint an adjacent hex; surrounding rival hexes flips the whole cluster!", choices: [c("hex_1", "Hex 1"), c("hex_6", "Hex 6"), c("hex_7", "Hex 7"), c("hex_10", "Hex 10"), c("hex_11", "Hex 11"), c("hex_16", "Hex 16")] },
    chore: { id: "fortify_border", gesture: "hold", label: "Fortify Border", prompt: "Press and hold the border shield pylon to fortify a friendly hex.", taps: 3 },
    swing: { at: "final3", label: "Final 3: Core Nexus Hexes" }
  }),
  signal_breach: spec({
    verb: "Symbol Keypad Cipher Entry",
    hook: "Co-op Communication",
    toy: { kind: "sequence", label: "Symbol Keypad", prompt: "Punch the 3 geometric symbols called out on the projector keypad, in order.", choices: [c("delta", "Delta"), c("ring", "Ring"), c("diamond", "Diamond"), c("cross", "Cross"), c("hex", "Hex")], toyMs: Object.freeze({ fast_arcade: 5600, calm_guided: 9500 }) },
    chore: { id: "patch_port", gesture: "scrub", label: "Scrub Glitch Static", prompt: "Scrub the glitch static off the firewall port.", taps: 3 },
    swing: { at: "final3", label: "Final 3: Encrypted Boss Breach" }
  }),
  skyline_stack: spec({
    verb: "Swinging Crane Balanced Drop",
    hook: "Tactile Physics Tension",
    toy: { kind: "timing", label: "Release Floor", prompt: "Release the floor right as the crane crosses the centre line!", choices: [] },
    chore: { id: "cross_brace", gesture: "slider", label: "Tension Cross-Brace", prompt: "Slide the steel brace tensioner to steady tower sway.", taps: 3 },
    swing: { at: "final3", label: "Final 3: High-Altitude Gusts" }
  }),
  high_stakes_vault: spec({
    verb: "Press-Your-Luck Chest Gamble",
    hook: "Press-Your-Luck",
    toy: { kind: "choice", label: "Bank or Crack", prompt: "Bank safe gold now, or crack another treasure chest (watch out for Mimics!).", choices: [c("bank", "Bank Safe Gold"), c("crack", "Crack Next Chest")] },
    chore: { id: "polish_key", gesture: "crank", label: "Polish Compass Key", prompt: "Turn the brass compass key in a circle until it gleams.", taps: 3 },
    swing: { at: "final3", label: "Final 3: Pharaoh's Diamond Chest" }
  }),
  meteor_rush: spec({
    verb: "Starship Lane Boost & Gem Snatch",
    hook: "Reflex Speed Burst",
    toy: { kind: "rapid", label: "Gem Snatch", prompt: "Tap the streaking crystal gems across space!", choices: [] },
    chore: { id: "warp_fuel", gesture: "hold", label: "Hold Warp Fuel Valve", prompt: "Hold the warp fuel injector to refill thrusters.", taps: 4 },
    swing: { at: "final3", label: "Final 3: Hyper-Drive Shower" }
  }),
  pixel_mosaic: spec({
    verb: "Collaborative Brush Stamp Reveal",
    hook: "Collaborative Art",
    toy: { kind: "choice", label: "Paint Swatch", prompt: "Pick a colour swatch and stamp squares on the shared class mural.", choices: [c("coral", "Coral"), c("saffron", "Saffron"), c("jade", "Jade"), c("cobalt", "Cobalt"), c("plum", "Plum")] },
    chore: { id: "sketch_outline", gesture: "scrub", label: "Sketch Pencil Outline", prompt: "Swipe your pencil lightly to outline the next mural square.", taps: 3 },
    swing: { at: "midgame", label: "Golden Frame Shimmer" }
  }),
  double_agent: spec({
    verb: "Secret Mole Sabotage & Spotlight Vote",
    hook: "Social Deduction",
    toy: { kind: "choice", label: "Agent Move", prompt: "Fix the core, scan for a mole, or shine a spotlight report.", choices: [c("fix_core", "Fix Core"), c("scan", "Scan Room"), c("report", "File Report")] },
    chore: { id: "verify_badge", gesture: "tap", label: "Stamp Security Badges", prompt: "Tap the 3 security badges to stamp them and clear suspicion.", taps: 3 },
    swing: { at: "midgame", label: "Mid-Game: Emergency Tribunal" }
  }),
  hivemind_outlier: spec({
    verb: "Follow the Crowd vs. Brave Solo Pick",
    hook: "Crowd Psychology",
    toy: { kind: "choice", label: "Pick Your Style", prompt: "Choose Follow the Crowd (+100 top pick) or Brave Solo Pick (+300 rare pick)!", choices: [c("conform", "Follow the Crowd"), c("outlier", "Brave Solo Pick")] },
    chore: { id: "scan_pulse", gesture: "slider", label: "Tune Crowd Scanner", prompt: "Slide the scanner bar to peek at the class trend.", taps: 3 },
    swing: { at: "final3", label: "Final 3: Solo Pick Jackpot" }
  }),
  bluff_bounty: spec({
    verb: "Hidden Cloche Bluff & Seat Swap",
    hook: "Bluff & Sabotage",
    toy: { kind: "choice", label: "Silver Cloche", prompt: "Hide a Golden Feast or a Pepper Trap under your cloche, or swap seats!", choices: [c("golden_feast", "Golden Feast"), c("pepper_trap", "Pepper Trap"), c("swap_seat", "Swap Seat")] },
    chore: { id: "refill_kettle", gesture: "hold", label: "Pour Hot Tea", prompt: "Hold the brass kettle to pour steaming tea and bank a bounty.", taps: 3 },
    swing: { at: "final3", label: "Final 3: Royal Double Cloche" }
  }),
  hot_potato: spec({
    verb: "Live Fuse Pass & Shield Deflect",
    hook: "Hot-Potato Panic",
    toy: { kind: "choice", label: "Fuse Move", prompt: "Pass the glowing fuse to an active classmate node, or arm a deflector!", choices: [c("pass_left", "Pass Left"), c("pass_right", "Pass Right"), c("deflect", "Arm Deflect")] },
    chore: { id: "cool_fuse", gesture: "scrub", label: "Rub Coolant Wire", prompt: "Rub the frosty coolant sponge along the fuse wire to add extra time.", taps: 3 },
    swing: { at: "final3", label: "Final 3: Double-Fuse Overload" }
  }),
  blind_auction: spec({
    verb: "Sealed Crate Bid & Gavel Snipe",
    hook: "Blind Bidding Strategy",
    toy: { kind: "choice", label: "Sealed Bid", prompt: "Slide a sealed bid onto the mystery crate before the gavel drops.", choices: [c("bid_10", "+10"), c("bid_50", "+50"), c("bid_100", "+100"), c("all_in", "All-In")] },
    chore: { id: "appraise_crate", gesture: "slider", label: "Seal Peek Slider", prompt: "Slide the magnifying loupe across the wax seal to peek at the crate tier.", taps: 3 },
    swing: { at: "final3", label: "Final 3: Imperial Relic Crate" }
  }),
  crowd_stock: spec({
    verb: "Live Four-Ticker Bet UP / Bet DOWN",
    hook: "Market Timing",
    toy: { kind: "choice", label: "Market Ticket", prompt: "Pick a colourful team crystal and Bet UP or Bet DOWN!", choices: [c("buy_alpha", "Alpha: Bet UP"), c("short_beta", "Beta: Bet DOWN"), c("buy_gamma", "Gamma: Bet UP"), c("short_delta", "Delta: Bet DOWN")] },
    chore: { id: "ticker_tape", gesture: "rhythm", label: "Flash Market Bell", prompt: "Ring the market bell right on the flashing pulse to bank a bonus coin.", taps: 2 },
    swing: { at: "midgame", label: "Mid-Game: Flash Market Bell" }
  }),
  kitchen_relay: spec({
    verb: "Daytime Diner Two-Step Belt Queue",
    hook: "Command Queue Co-op",
    toy: { kind: "sequence", label: "Diner Belt Queue", prompt: "Queue two sunny diner steps down the sushi-style belt in order.", choices: [c("chop", "Chop"), c("sear", "Sear"), c("plate", "Plate"), c("pass", "Ring Service Bell")], toyMs: Object.freeze({ fast_arcade: 5600, calm_guided: 9500 }) },
    chore: { id: "wash_tray", gesture: "scrub", label: "Scrub Prep Tray", prompt: "Scrub the soapy sponge across the prep tray to speed the belt.", taps: 3 },
    swing: { at: "final3", label: "Final 3: Lunch Rush Express" }
  })
});
