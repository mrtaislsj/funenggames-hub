// High-Production Wardrobe Catalog
// Subdivided Clothing (head, torso, legs, shoes, full_outfit) & Accessories (gloves, neck, eyewear, rings, cape)
// + Hairstyles (hair). Up to 20 vibrant, kid-appealing 32-bit items per category!

export const WARDROBE_SLOTS = [
  "hair",
  "head",
  "torso",
  "legs",
  "shoes",
  "full_outfit",
  "gloves",
  "neck",
  "eyewear",
  "rings",
  "cape"
];

export const DEFAULT_WARDROBE = {
  hair: "hair_classic",
  head: "head_none",
  torso: "torso_tee_arcade",
  legs: "legs_uniform_shorts",
  shoes: "shoes_school_classic",
  full_outfit: "outfit_uniform",
  gloves: "gloves_none",
  neck: "neck_none",
  eyewear: "eye_none",
  rings: "ring_none",
  cape: "cape_none",
  background: "bg_slsj_school"
};

// Backwards-compatibility aliases for any legacy item IDs in existing student inventories
export const LEGACY_WARDROBE_ALIASES = {
  acc_none: "cape_none",
  acc_cap: "head_cap_arcade",
  acc_glasses: "eye_shades_cool",
  acc_beret: "head_beret_artist",
  acc_cat_ears: "head_cat_ears",
  acc_headphones: "head_headphones_cat",
  acc_scarf: "neck_scarf_cozy",
  acc_flowers: "head_bunny_ears",
  acc_shades_cyber: "eye_visor_cyber",
  acc_backpack: "cape_backpack_adventurer",
  acc_guitar: "cape_guitar_rock",
  acc_wizard_hat: "head_wizard_star",
  acc_crown_mini: "head_ruby_crown",
  acc_sword_back: "cape_greatsword",
  acc_halo: "head_halo_angel",
  acc_cape_star: "cape_starlight_velvet",
  acc_wings: "cape_wings_fairy",
  acc_jetpack: "cape_jetpack_turbo",
  outfit_hoodie: "torso_hoodie_neon",
  outfit_soccer: "torso_soccer_10",
  outfit_cat_sweater: "torso_kitty_knit",
  outfit_overalls: "legs_overalls_denim",
  outfit_kungfu: "torso_kungfu_gi",
  outfit_detective: "torso_detective_trench",
  outfit_varsity: "torso_varsity_tiger",
  outfit_chef: "torso_chef_coat",
  outfit_pirate: "torso_pirate_coat",
  outfit_streetwear: "torso_techwear_parka",
  outfit_knight: "torso_paladin_plate"
};

export const WARDROBE_ITEMS = [
  // =========================================================
  // HAIRSTYLES (12)
  // =========================================================
  { id: "hair_classic", slot: "hair", group: "hair", name: "Classic School Cut", price: 0, isDefault: true, desc: "Neat classic SLSJ student hairstyle." },
  { id: "hair_spiky", slot: "hair", group: "hair", name: "Spiky RPG Hero Hair", price: 30, desc: "Energetic 16-bit action hero spikes." },
  { id: "hair_pigtails", slot: "hair", group: "hair", name: "Twin Ribbon Pigtails", price: 35, desc: "Bouncy twin pigtails tied with pink ribbons." },
  { id: "hair_ponytail", slot: "hair", group: "hair", name: "Sporty High Ponytail", price: 40, desc: "Active high ponytail with a neon hairband." },
  { id: "hair_bob", slot: "hair", group: "hair", name: "Fluffy Star Bob", price: 45, desc: "Cozy chestnut bob with a golden star clip." },
  { id: "hair_curly", slot: "hair", group: "hair", name: "Bouncy Curly Puffs", price: 55, desc: "Joyful, fluffy 32-bit curls." },
  { id: "hair_popstar", slot: "hair", group: "hair", name: "Neon Popstar Sweep", price: 75, desc: "Cool side-swept hair with glowing cyan tips." },
  { id: "hair_sakura", slot: "hair", group: "hair", name: "Sakura Pink Waves", price: 95, desc: "Dreamy cherry-blossom pink waves." },
  { id: "hair_golden", slot: "hair", group: "hair", name: "Super Power Gold", price: 120, desc: "Shining golden hero spikes crackling with sparks." },
  { id: "hair_bun_duo", slot: "hair", group: "hair", name: "Panda Double Buns", price: 140, desc: "Adorable double buns tied with red silk." },
  { id: "hair_galaxy", slot: "hair", group: "hair", name: "Galaxy Starlight Hair", price: 220, desc: "Cosmic purple hair dusted with twinkling stars." },
  { id: "hair_rainbow", slot: "hair", group: "hair", name: "Prism Rainbow Mane", price: 350, desc: "Legendary shimmering rainbow 32-bit hair!" },

  // =========================================================
  // CLOTHING 1: HEAD (20)
  // =========================================================
  { id: "head_none", slot: "head", group: "clothing", name: "No Hat (Show Hair)", price: 0, isDefault: true, desc: "Clean look showing your full hairstyle." },
  { id: "head_cap_arcade", slot: "head", group: "clothing", name: "Neon Arcade Snapback", price: 25, desc: "Bright crimson & white retro gamer cap." },
  { id: "head_beanie_skate", slot: "head", group: "clothing", name: "Cozy Skater Knit Beanie", price: 35, desc: "Warm cuffed street beanie with woven emblem." },
  { id: "head_beret_artist", slot: "head", group: "clothing", name: "Parisian Velvet Beret", price: 45, desc: "Classy tilted red beret for creative writers." },
  { id: "head_cat_ears", slot: "head", group: "clothing", name: "Kawaii Kitty Ears Band", price: 55, desc: "Cute plush pink-and-white cat ears headband." },
  { id: "head_bunny_ears", slot: "head", group: "clothing", name: "Fluffy Pixel Bunny Ears", price: 65, desc: "Tall bouncy white rabbit ears with pink lining." },
  { id: "head_frog_bucket", slot: "head", group: "clothing", name: "Smiling Frog Bucket Hat", price: 75, desc: "Viral green froggy bucket hat with cute pop eyes!" },
  { id: "head_chef_toque", slot: "head", group: "clothing", name: "Master Pastry Chef Toque", price: 85, desc: "Tall pleated white baker hat!" },
  { id: "head_straw_luffy", slot: "head", group: "clothing", name: "Grand Sea Straw Hat", price: 95, desc: "Sun-woven adventurer straw hat with crimson band." },
  { id: "head_headphones_cat", slot: "head", group: "clothing", name: "RGB Kitty Gaming Headset", price: 115, desc: "Glowing cyan cat-ear headset with floating music notes!" },
  { id: "head_bandana_ninja", slot: "head", group: "clothing", name: "Shinobi Steel Headband", price: 130, desc: "Crimson headband with an engraved steel crest plate." },
  { id: "head_wizard_star", slot: "head", group: "clothing", name: "Starry Archmage Hat", price: 155, desc: "Tall violet pointed wizard hat with a golden star." },
  { id: "head_witch_pumpkin", slot: "head", group: "clothing", name: "Midnight Velvet Witch Hat", price: 175, desc: "Spooky-chic twilight hat with amber buckle." },
  { id: "head_pirate_tricorn", slot: "head", group: "clothing", name: "Sky-Pirate Captain Tricorn", price: 210, desc: "Gold-trimmed captain hat with crisp white plume." },
  { id: "head_astronaut_helmet", slot: "head", group: "clothing", name: "Bubble Space Helmet", price: 250, desc: "Glossy sapphire-visor astronaut helmet!" },
  { id: "head_knight_helm", slot: "head", group: "clothing", name: "Plumed Silver Paladin Helm", price: 290, desc: "Gleaming knight greathelm with tall crimson plume." },
  { id: "head_samurai_kabuto", slot: "head", group: "clothing", name: "Golden-Horned Kabuto", price: 340, desc: "Crimson lacquered samurai helmet with gold crescent!" },
  { id: "head_cyber_helm", slot: "head", group: "clothing", name: "Daft Neon Mecha Helmet", price: 420, desc: "Chrome visor helmet displaying glowing pixel equalizer bars!" },
  { id: "head_halo_angel", slot: "head", group: "clothing", name: "Radiant Seraph Halo", price: 500, desc: "Floating golden ring of pure starlight overhead." },
  { id: "head_ruby_crown", slot: "head", group: "clothing", name: "Emperor's Jeweled Crown", price: 650, desc: "Towering 24K royal crown encrusted with rubies & sapphires!" },

  // =========================================================
  // CLOTHING 2: TORSO (20)
  // =========================================================
  { id: "torso_tee_arcade", slot: "torso", group: "clothing", name: "SLSJ Neon Crest Tee", price: 0, isDefault: true, desc: "Crisp sky-blue arcade T-shirt with golden star emblem." },
  { id: "torso_hoodie_neon", slot: "torso", group: "clothing", name: "Cyberwave Zip Hoodie", price: 40, desc: "Comfy royal-blue gamer hoodie with neon cyan stripes." },
  { id: "torso_varsity_tiger", slot: "torso", group: "clothing", name: "Champion Varsity Jacket", price: 60, desc: "Crimson-and-cream college bomber with golden crest!" },
  { id: "torso_puffer_winter", slot: "torso", group: "clothing", name: "Cloud-Down Puffer Jacket", price: 75, desc: "Cozy quilted winter puffer jacket in sunset coral." },
  { id: "torso_denim_patched", slot: "torso", group: "clothing", name: "Star-Patch Denim Jacket", price: 90, desc: "Cool indigo denim jacket covered in colorful arcade pins." },
  { id: "torso_soccer_10", slot: "torso", group: "clothing", name: "Striker #10 Football Kit", price: 105, desc: "Pro red-and-gold match jersey with #10 badge." },
  { id: "torso_basketball_23", slot: "torso", group: "clothing", name: "Slam-Dunk #23 Jersey", price: 115, desc: "Purple & gold championship basketball tank top." },
  { id: "torso_kitty_knit", slot: "torso", group: "clothing", name: "Cozy Kitty Knit Sweater", price: 130, desc: "Pastel pink sweater with an adorable woven cat face." },
  { id: "torso_sweater_argyle", slot: "torso", group: "clothing", name: "Royal Prep Argyle Vest", price: 145, desc: "Smart emerald diamond-knit vest over white oxford shirt." },
  { id: "torso_hawaiian_shirt", slot: "torso", group: "clothing", name: "Sunset Hibiscus Aloha Shirt", price: 160, desc: "Tropical turquoise vacation shirt with sunny flowers." },
  { id: "torso_tuxedo_blazer", slot: "torso", group: "clothing", name: "Starlight Velvet Tuxedo", price: 185, desc: "Sharp midnight tuxedo jacket with crisp white lapels." },
  { id: "torso_chef_coat", slot: "torso", group: "clothing", name: "Master Pastry Chef Coat", price: 205, desc: "Double-breasted crisp chef coat with red kerchief." },
  { id: "torso_detective_trench", slot: "torso", group: "clothing", name: "Mystery Detective Coat", price: 230, desc: "Classic tan trench coat with flipped collar & brass buttons." },
  { id: "torso_kungfu_gi", slot: "torso", group: "clothing", name: "Dragon Martial Arts Gi", price: 260, desc: "Crimson-trimmed kung fu jacket with golden dragon sash." },
  { id: "torso_ninja_vest", slot: "torso", group: "clothing", name: "Shadow Shinobi Vest", price: 295, desc: "Midnight tactical vest with scroll holsters." },
  { id: "torso_techwear_parka", slot: "torso", group: "clothing", name: "Harajuku 2026 Tech Parka", price: 340, desc: "High-collar neon-strapped street parka with glowing chest strip." },
  { id: "torso_pirate_coat", slot: "torso", group: "clothing", name: "Sky-Pirate Admiral Coat", price: 390, desc: "Crimson coat with gold epaulettes & captain belt." },
  { id: "torso_paladin_plate", slot: "torso", group: "clothing", name: "Silver Paladin Breastplate", price: 460, desc: "Gleaming steel chestplate with gold shoulder pauldrons!" },
  { id: "torso_mecha_chest", slot: "torso", group: "clothing", name: "Titan Core Reactor Armor", price: 560, desc: "Crimson mecha armor with glowing cyan arc-reactor chest!" },
  { id: "torso_royal_tunic", slot: "torso", group: "clothing", name: "Emperor's Crimson Tunic", price: 680, desc: "Royal velvet tunic embroidered with pure 24K gold!" },

  // =========================================================
  // CLOTHING 3: LEGS (18)
  // =========================================================
  { id: "legs_uniform_shorts", slot: "legs", group: "clothing", name: "Classic Tailored Bottoms", price: 0, isDefault: true, desc: "Crisp navy school skirt / tailored shorts." },
  { id: "legs_jeans_blue", slot: "legs", group: "clothing", name: "Stonewash Denim Jeans", price: 35, desc: "Classic blue jeans with cuffed hems." },
  { id: "legs_cargo_street", slot: "legs", group: "clothing", name: "Olive Street Cargo Pants", price: 50, desc: "Baggy utility cargo trousers with side pockets." },
  { id: "legs_joggers_neon", slot: "legs", group: "clothing", name: "Glow-Stripe Tech Joggers", price: 65, desc: "Black athletic joggers with bright cyan side stripes." },
  { id: "legs_pleated_plaid", slot: "legs", group: "clothing", name: "Sakura Tartan Skirt", price: 80, desc: "Bouncy pink-and-navy plaid pleated skirt." },
  { id: "legs_pleated_tennis", slot: "legs", group: "clothing", name: "Pro Champion Tennis Skirt", price: 95, desc: "Crisp white sporty pleated skirt with sky trim." },
  { id: "legs_soccer_shorts", slot: "legs", group: "clothing", name: "Striker #10 Match Shorts", price: 105, desc: "Lightweight red & gold pro football shorts." },
  { id: "legs_basketball_shorts", slot: "legs", group: "clothing", name: "Court Legend Mesh Shorts", price: 115, desc: "Purple & gold championship basketball shorts." },
  { id: "legs_overalls_denim", slot: "legs", group: "clothing", name: "Sunshine Denim Overalls", price: 135, desc: "Playful sky-blue denim bib pants with gold clasps." },
  { id: "legs_ripped_skater", slot: "legs", group: "clothing", name: "Skater Graphic Baggy Jeans", price: 155, desc: "Wide-leg street jeans with neon flame patches." },
  { id: "legs_tutu_starlight", slot: "legs", group: "clothing", name: "Galaxy Starlight Skirt", price: 180, desc: "Layered purple tulle skirt sparkling with tiny stars." },
  { id: "legs_ninja_hakama", slot: "legs", group: "clothing", name: "Shadow Shinobi Trousers", price: 210, desc: "Stealthy wrapped dark trousers for rooftop sprints." },
  { id: "legs_samurai_hakama", slot: "legs", group: "clothing", name: "Crimson Crane Hakama", price: 245, desc: "Traditional wide-pleated crimson warrior hakama." },
  { id: "legs_cyber_leggings", slot: "legs", group: "clothing", name: "Neon Cyber Exo-Leggings", price: 290, desc: "Glowing pink-and-cyan circuit-line cyber pants." },
  { id: "legs_paladin_greaves", slot: "legs", group: "clothing", name: "Silver Knight Greaves", price: 350, desc: "Polished steel leg armor plates with golden trim." },
  { id: "legs_pirate_breeches", slot: "legs", group: "clothing", name: "Buccaneer Striped Pants", price: 390, desc: "Swashbuckling striped breeches with crimson waist sash." },
  { id: "legs_royal_slacks", slot: "legs", group: "clothing", name: "Gold-Braid Royal Trousers", price: 460, desc: "Regal violet trousers trimmed with 24K gold braid." },
  { id: "legs_mecha_legs", slot: "legs", group: "clothing", name: "Titan Booster Exo-Greaves", price: 550, desc: "Armored mecha legs with side thruster vents!" },

  // =========================================================
  // CLOTHING 4: SHOES (18)
  // =========================================================
  { id: "shoes_school_classic", slot: "shoes", group: "clothing", name: "Polished School Shoes", price: 0, isDefault: true, desc: "Clean black & white school shoes with neat socks." },
  { id: "shoes_canvas_hi", slot: "shoes", group: "clothing", name: "Checkerboard High-Tops", price: 35, desc: "Classic black-and-white skate canvas high-tops." },
  { id: "shoes_air_neon", slot: "shoes", group: "clothing", name: "Neon Air-Bubble Sneakers", price: 55, desc: "Chunky cyan & magenta retro basketball sneakers!" },
  { id: "shoes_panda_dunk", slot: "shoes", group: "clothing", name: "Panda Low Street Kicks", price: 70, desc: "Crisp black-and-white iconic street sneakers." },
  { id: "shoes_sakura_runners", slot: "shoes", group: "clothing", name: "Sakura Cloud Runners", price: 85, desc: "Pastel pink & cream cushioned running kicks." },
  { id: "shoes_cleats_gold", slot: "shoes", group: "clothing", name: "Golden Striker Cleats", price: 100, desc: "Shiny gold-and-white pro football boots!" },
  { id: "shoes_skate_suede", slot: "shoes", group: "clothing", name: "Flame-Stripe Skate Kicks", price: 115, desc: "Fiery orange-and-black suede skate shoes." },
  { id: "shoes_rain_frog", slot: "shoes", group: "clothing", name: "Sunny Froggy Rain Boots", price: 130, desc: "Bright emerald splash boots with smiling frog faces!" },
  { id: "shoes_mary_janes", slot: "shoes", group: "clothing", name: "Ruby Bow Party Shoes", price: 145, desc: "Sparkly crimson patent shoes with golden bows." },
  { id: "shoes_bunny_slippers", slot: "shoes", group: "clothing", name: "Fluffy Bunny Slippers", price: 165, desc: "Ultra-soft white rabbit slippers with pink ears!" },
  { id: "shoes_combat_boots", slot: "shoes", group: "clothing", name: "Rocker Lace-Up Boots", price: 190, desc: "Chunky black leather platform boots with silver buckles." },
  { id: "shoes_roller_skates", slot: "shoes", group: "clothing", name: "Retro Disco Roller Skates", price: 220, desc: "Bright teal quad roller skates with neon pink wheels!" },
  { id: "shoes_ninja_tabi", slot: "shoes", group: "clothing", name: "Silent Shinobi Boots", price: 250, desc: "Midnight split-toe stealth boots wrapped in red ribbon." },
  { id: "shoes_pirate_boots", slot: "shoes", group: "clothing", name: "Gold-Buckle Sea Boots", price: 290, desc: "Tall chestnut buccaneer leather boots with gold cuffs." },
  { id: "shoes_paladin_sabatons", slot: "shoes", group: "clothing", name: "Steel Knight Sabatons", price: 340, desc: "Heavy silver armored boots polished to a mirror shine." },
  { id: "shoes_cyber_kicks", slot: "shoes", group: "clothing", name: "LED Light-Up Future Kicks", price: 410, desc: "2026 glowing cyan-sole self-lacing hover sneakers!" },
  { id: "shoes_rocket_boots", slot: "shoes", group: "clothing", name: "Jet-Flame Rocket Boots", price: 520, desc: "Chrome thruster boots shooting bright pixel jet flames!" },
  { id: "shoes_hermes_winged", slot: "shoes", group: "clothing", name: "Winged Golden Sandals", price: 650, desc: "Mythical golden sandals with fluttering angel wings!" },

  // =========================================================
  // CLOTHING 5: FULL-OUTFIT SETS (18)
  // =========================================================
  { id: "outfit_custom", slot: "full_outfit", group: "clothing", name: "Mix & Match Custom Fit", price: 0, isDefault: true, desc: "Shows your custom Head + Torso + Legs + Shoes combo!" },
  { id: "outfit_uniform", slot: "full_outfit", group: "clothing", name: "SLSJ Summer Uniform", price: 0, isDefault: true, desc: "Official SLSJ Summer tartan pinafore / cream shirt & shorts." },
  { id: "outfit_winter", slot: "full_outfit", group: "clothing", name: "SLSJ Winter Uniform", price: 0, isDefault: true, desc: "Official SLSJ Winter navy cardigan, tartan dress / tie & trousers." },
  { id: "outfit_pe_green", slot: "full_outfit", group: "clothing", name: "SLSJ PE (Green House)", price: 0, isDefault: true, desc: "Official Green House polo, double-stripe shorts & sneakers." },
  { id: "outfit_pe_yellow", slot: "full_outfit", group: "clothing", name: "SLSJ PE (Yellow House)", price: 0, isDefault: true, desc: "Official Yellow House polo, double-stripe shorts & sneakers." },
  { id: "outfit_pe_red", slot: "full_outfit", group: "clothing", name: "SLSJ PE (Red House)", price: 0, isDefault: true, desc: "Official Red House polo, double-stripe shorts & sneakers." },
  { id: "outfit_pe_blue", slot: "full_outfit", group: "clothing", name: "SLSJ PE (Blue House)", price: 0, isDefault: true, desc: "Official Blue House polo, double-stripe shorts & sneakers." },
  { id: "outfit_dino", slot: "full_outfit", group: "clothing", name: "Emerald Dino Onesie", price: 110, desc: "Cozy green dinosaur onesie complete with wagging spiked tail!" },
  { id: "outfit_axolotl_onesie", slot: "full_outfit", group: "clothing", name: "Pink Axolotl Cozy Onesie", price: 145, desc: "Adorable pastel pink axolotl jumpsuit with gill fins & tail!" },
  { id: "outfit_shark_onesie", slot: "full_outfit", group: "clothing", name: "Chompy Blue Shark Onesie", price: 175, desc: "Fun ocean-blue shark onesie with dorsal fin & belly!" },
  { id: "outfit_panda_suit", slot: "full_outfit", group: "clothing", name: "Fluffy Bamboo Panda Suit", price: 210, desc: "Ultra-cute black-and-white panda costume holding bamboo!" },
  { id: "outfit_kimono", slot: "full_outfit", group: "clothing", name: "Festival Sakura Yukata", price: 250, desc: "Flowing pink cherry-blossom festival kimono with gold obi." },
  { id: "outfit_idol_pop", slot: "full_outfit", group: "clothing", name: "K-Pop Starlight Stage Set", price: 295, desc: "Dazzling neon lavender stage jacket, plaid skirt/pants & boots!" },
  { id: "outfit_mage_robes", slot: "full_outfit", group: "clothing", name: "Archmage Starlight Robes", price: 340, desc: "Mystic violet wizard cloak embroidered with golden constellations!" },
  { id: "outfit_superhero", slot: "full_outfit", group: "clothing", name: "Starlight Avenger Suit", price: 390, desc: "Full hero bodysuit with golden lightning crest & crimson cape!" },
  { id: "outfit_astronaut", slot: "full_outfit", group: "clothing", name: "Lunar Commander Spacesuit", price: 450, desc: "NASA-style white space explorer suit with mission stripes!" },
  { id: "outfit_cyber", slot: "full_outfit", group: "clothing", name: "Cyberpunk 2099 Pilot Suit", price: 540, desc: "Full futuristic bodysuit glowing with electric neon circuits!" },
  { id: "outfit_royal", slot: "full_outfit", group: "clothing", name: "Grand Sovereign Velvet Set", price: 680, desc: "Royal purple velvet regalia with ermine-trimmed grand cape!" },

  // =========================================================
  // ACCESSORIES 1: GLOVES (18)
  // =========================================================
  { id: "gloves_none", slot: "gloves", group: "accessory", name: "No Gloves", price: 0, isDefault: true, desc: "Bare hands with no gloves." },
  { id: "gloves_fingerless_pro", slot: "gloves", group: "accessory", name: "Pro Gamer Fingerless Mitts", price: 30, desc: "Sleek black-and-cyan fingerless esports gloves." },
  { id: "gloves_boxing_red", slot: "gloves", group: "accessory", name: "Knockout Red Boxing Gloves", price: 45, desc: "Padded crimson champion boxing gloves!" },
  { id: "gloves_paw_kitty", slot: "gloves", group: "accessory", name: "Plush Kitty Paw Mittens", price: 55, desc: "Soft pastel pink mittens with cute cat paw pads!" },
  { id: "gloves_paw_panda", slot: "gloves", group: "accessory", name: "Fluffy Panda Paw Mitts", price: 65, desc: "Adorable black-and-white panda paw gloves." },
  { id: "gloves_winter_knit", slot: "gloves", group: "accessory", name: "Snowflake Knit Mittens", price: 75, desc: "Cozy red & white winter mittens." },
  { id: "gloves_chef_oven", slot: "gloves", group: "accessory", name: "Golden Pastry Oven Mitts", price: 85, desc: "Quilted sky-blue baker oven mitts!" },
  { id: "gloves_keeper_soccer", slot: "gloves", group: "accessory", name: "Pro Goalkeeper Grip Gloves", price: 100, desc: "Neon lime-and-navy goalkeeper gloves." },
  { id: "gloves_white_tux", slot: "gloves", group: "accessory", name: "Magician Crisp White Gloves", price: 115, desc: "Dapper white stage performance gloves." },
  { id: "gloves_leather_biker", slot: "gloves", group: "accessory", name: "Rockstar Studded Gloves", price: 135, desc: "Cool dark leather wrist gloves with silver studs." },
  { id: "gloves_ninja_wraps", slot: "gloves", group: "accessory", name: "Shinobi Crimson Wraps", price: 160, desc: "Martial-arts forearm & hand bandages." },
  { id: "gloves_ice_frost", slot: "gloves", group: "accessory", name: "Frostbite Crystal Gauntlets", price: 210, desc: "Shimmering ice-blue crystalline magic gauntlets!" },
  { id: "gloves_flame_pyro", slot: "gloves", group: "accessory", name: "Blazing Phoenix Gauntlets", price: 260, desc: "Fiery orange-and-gold gauntlets radiating embers!" },
  { id: "gloves_cyber_power", slot: "gloves", group: "accessory", name: "Holo-Circuit Power Gloves", price: 310, desc: "Futuristic neon cyan kinetic exoskeleton gloves!" },
  { id: "gloves_paladin_steel", slot: "gloves", group: "accessory", name: "Silver Paladin Gauntlets", price: 370, desc: "Polished steel knight gauntlets with gold trim." },
  { id: "gloves_dragon_claws", slot: "gloves", group: "accessory", name: "Jade Dragon Claw Bracers", price: 440, desc: "Fierce emerald dragon-scale claw gauntlets!" },
  { id: "gloves_starlight_mage", slot: "gloves", group: "accessory", name: "Celestial Rune Gloves", price: 520, desc: "Enchanted purple caster gloves glowing with gold stars!" },
  { id: "gloves_infinity_gold", slot: "gloves", group: "accessory", name: "Cosmic Gem Infinity Gauntlet", price: 750, desc: "Legendary 24K golden gauntlet studded with 6 cosmic gems!" },

  // =========================================================
  // ACCESSORIES 2: NECK (18)
  // =========================================================
  { id: "neck_none", slot: "neck", group: "accessory", name: "No Neckwear", price: 0, isDefault: true, desc: "Clean neckline with no necklace or scarf." },
  { id: "neck_bowtie_red", slot: "neck", group: "accessory", name: "Crimson Silk Bow Tie", price: 25, desc: "Dapper bright red bow tie for sharp looks." },
  { id: "neck_tie_gold", slot: "neck", group: "accessory", name: "Royal Striped Necktie", price: 35, desc: "Crisp navy & gold diagonal-stripe school tie." },
  { id: "neck_scarf_cozy", slot: "neck", group: "accessory", name: "Cozy Crimson & Gold Scarf", price: 50, desc: "Warm fluttering winter scarf wrapped around your neck!" },
  { id: "neck_scarf_sakura", slot: "neck", group: "accessory", name: "Sakura Blossom Scarf", price: 65, desc: "Soft pastel pink silk scarf with petal trim." },
  { id: "neck_pearl_necklace", slot: "neck", group: "accessory", name: "Ocean Pearl Necklace", price: 85, desc: "Lustrous white pearls gleaming gracefully." },
  { id: "neck_gold_chain", slot: "neck", group: "accessory", name: "24K Champion Gold Chain", price: 110, desc: "Chunky hip-hop gold link chain with star pendant!" },
  { id: "neck_heart_locket", slot: "neck", group: "accessory", name: "Crystal Heart Locket", price: 125, desc: "Sparkling rose-pink heart gem on a silver chain." },
  { id: "neck_bell_collar", slot: "neck", group: "accessory", name: "Lucky Maneki Golden Bell", price: 140, desc: "Cute red ribbon collar with a jingling gold cat bell!" },
  { id: "neck_whistle_coach", slot: "neck", group: "accessory", name: "Chrome Pro Referee Whistle", price: 155, desc: "Team captain whistle on a bright cyan lanyard." },
  { id: "neck_camera_retro", slot: "neck", group: "accessory", name: "Retro Instant Neck Camera", price: 185, desc: "Rainbow-stripe instant camera hanging ready for snaps!" },
  { id: "neck_headphones_rest", slot: "neck", group: "accessory", name: "DJ Neon Neck Headphones", price: 210, desc: "Glowing cyan DJ headphones resting stylishly on your collar." },
  { id: "neck_bandana_cowboy", slot: "neck", group: "accessory", name: "Frontier Crimson Bandana", price: 235, desc: "Western red neckerchief with white star print." },
  { id: "neck_lei_flower", slot: "neck", group: "accessory", name: "Tropical Hibiscus Lei", price: 260, desc: "Colorful island flower garland for sunny days!" },
  { id: "neck_amulet_emerald", slot: "neck", group: "accessory", name: "Amulet of Emerald Glory", price: 340, desc: "RuneScape-inspired dragonstone gold & emerald amulet!" },
  { id: "neck_amulet_fury", slot: "neck", group: "accessory", name: "Volcanic Onyx Fury Amulet", price: 440, desc: "Blazing obsidian & crimson ruby warrior amulet!" },
  { id: "neck_scarf_ninja", slot: "neck", group: "accessory", name: "Long Hero Crimson Scarf", price: 520, desc: "Dramatic long anime hero scarf fluttering in the breeze!" },
  { id: "neck_medal_champion", slot: "neck", group: "accessory", name: "Grand Olympic Gold Medal", price: 650, desc: "Gleaming 1st-place champion medal on a royal ribbon!" },

  // =========================================================
  // ACCESSORIES 3: EYEWEAR (18)
  // =========================================================
  { id: "eye_none", slot: "eyewear", group: "accessory", name: "No Eyewear", price: 0, isDefault: true, desc: "Clear eyes with no glasses or mask." },
  { id: "eye_round_scholar", slot: "eyewear", group: "accessory", name: "Classic Round Wire Specs", price: 25, desc: "Smart golden wire-rim wizard spectacles." },
  { id: "eye_nerd_thick", slot: "eyewear", group: "accessory", name: "Retro Square Study Specs", price: 35, desc: "Bold dark-frame scholar glasses." },
  { id: "eye_shades_cool", slot: "eyewear", group: "accessory", name: "Deal-With-It Pixel Shades", price: 50, desc: "Iconic jet-black cool sunglasses with white shine!" },
  { id: "eye_star_pop", slot: "eyewear", group: "accessory", name: "Popstar Bright Star Shades", price: 65, desc: "Oversized gold & pink star-shaped party sunglasses!" },
  { id: "eye_heart_glasses", slot: "eyewear", group: "accessory", name: "Kawaii Neon Heart Shades", price: 80, desc: "Bright rose-pink heart-framed sunglasses!" },
  { id: "eye_aviator_gold", slot: "eyewear", group: "accessory", name: "Golden Top-Pilot Aviators", price: 95, desc: "Mirrored amber aviator sunglasses with gold bridge." },
  { id: "eye_visor_cyber", slot: "eyewear", group: "accessory", name: "2026 Neon Cyber Visor", price: 120, desc: "Glowing cyan-and-pink futuristic wraparound visor!" },
  { id: "eye_ar_hololens", slot: "eyewear", group: "accessory", name: "HoloLens AR Smart Glasses", price: 150, desc: "Translucent smart glasses projecting tiny cyan HUD icons!" },
  { id: "eye_ski_goggles", slot: "eyewear", group: "accessory", name: "Mirrored Alpine Snow Goggles", price: 175, desc: "Sporty neon orange mirrored adventure goggles." },
  { id: "eye_steampunk", slot: "eyewear", group: "accessory", name: "Brass Inventor Goggles", price: 205, desc: "Copper-and-aqua steampunk clockwork goggles." },
  { id: "eye_monocle_gold", slot: "eyewear", group: "accessory", name: "Aristocrat Golden Monocle", price: 240, desc: "Dignified gold-rimmed monocle with dangling chain." },
  { id: "eye_pirate_patch", slot: "eyewear", group: "accessory", name: "Sky-Captain Eyepatch", price: 265, desc: "Bold crimson & black buccaneer eyepatch." },
  { id: "eye_masquerade", slot: "eyewear", group: "accessory", name: "Royal Ball Masquerade Mask", price: 310, desc: "Ornate golden-trimmed Venetian carnival mask." },
  { id: "eye_kitty_whiskers", slot: "eyewear", group: "accessory", name: "Cute Blush & Kitty Whiskers", price: 340, desc: "Playful pink cheek blush and pixel cat whiskers!" },
  { id: "eye_3d_cinema", slot: "eyewear", group: "accessory", name: "Retro Red & Cyan 3D Specs", price: 380, desc: "Classic arcade movie theater 3D glasses!" },
  { id: "eye_laser_visor", slot: "eyewear", group: "accessory", name: "Cyclops Crimson Laser Visor", price: 480, desc: "Glowing ruby tactical visor emitting laser glints!" },
  { id: "eye_rainbow_prism", slot: "eyewear", group: "accessory", name: "Prism Kaleidoscope Shades", price: 620, desc: "Shifting 6-color rainbow crystal sunglasses!" },

  // =========================================================
  // ACCESSORIES 4: RINGS (18) — Visible Signet & Aura Effects!
  // =========================================================
  { id: "ring_none", slot: "rings", group: "accessory", name: "No Ring", price: 0, isDefault: true, desc: "Bare hand with no ring equipped." },
  { id: "ring_copper_lucky", slot: "rings", group: "accessory", name: "Lucky Clover Copper Ring", price: 30, desc: "Warm bronze band topped with a lucky green gem." },
  { id: "ring_silver_moon", slot: "rings", group: "accessory", name: "Crescent Moon Silver Ring", price: 45, desc: "Gleaming sterling silver ring with a moon pearl." },
  { id: "ring_gold_band", slot: "rings", group: "accessory", name: "24K Gold Signet Ring", price: 65, desc: "Classic solid gold ring shining on your hand!" },
  { id: "ring_emerald_leaf", slot: "rings", group: "accessory", name: "Emerald Nature Signet", price: 85, desc: "Lush green emerald ring surrounded by glowing leaves." },
  { id: "ring_sapphire_wave", slot: "rings", group: "accessory", name: "Sapphire Ocean Tide Ring", price: 105, desc: "Deep blue sapphire emitting sparkling water droplets." },
  { id: "ring_ruby_heart", slot: "rings", group: "accessory", name: "Crimson Ruby Heart Ring", price: 130, desc: "Bright ruby ring floating tiny pixel hearts!" },
  { id: "ring_amethyst_star", slot: "rings", group: "accessory", name: "Amethyst Starlight Ring", price: 155, desc: "Mystic violet gem radiating twinkling stardust." },
  { id: "ring_pixel_cat", slot: "rings", group: "accessory", name: "Golden Kitty-Ear Ring", price: 180, desc: "Cute gold cat-shaped ring with rose quartz nose!" },
  { id: "ring_diamond_halo", slot: "rings", group: "accessory", name: "Dazzling Diamond Ring", price: 230, desc: "Brilliant white diamond flashing bright sparkles!" },
  { id: "ring_flame_inferno", slot: "rings", group: "accessory", name: "Inferno Ember Aura Ring", price: 290, desc: "Surrounds your hand & feet with orbiting fire embers!" },
  { id: "ring_frost_blizzard", slot: "rings", group: "accessory", name: "Glacial Frost Crystal Ring", price: 340, desc: "Swirling snowflakes & cyan ice crystals orbit your avatar!" },
  { id: "ring_lightning_volt", slot: "rings", group: "accessory", name: "Thunderbolt Volt Ring", price: 390, desc: "Crackling golden electric sparks dance around you!" },
  { id: "ring_sakura_petal", slot: "rings", group: "accessory", name: "Sakura Blossom Aura Ring", price: 450, desc: "Drifting pink cherry-blossom petals swirl endlessly!" },
  { id: "ring_cyber_holo", slot: "rings", group: "accessory", name: "Cyber Holo-Matrix Ring", price: 520, desc: "Spinning cyan neon holographic ring around your wrist!" },
  { id: "ring_galaxy_orbit", slot: "rings", group: "accessory", name: "Orbiting Mini-Planet Ring", price: 640, desc: "Tiny glowing ringed planets orbit your hand!" },
  { id: "ring_dragon_eye", slot: "rings", group: "accessory", name: "Ancient Jade Dragon Ring", price: 780, desc: "Coiled emerald dragon ring breathing golden mist!" },
  { id: "ring_prism_eternal", slot: "rings", group: "accessory", name: "Aether Rainbow Prism Ring", price: 950, desc: "Ultimate mythical ring radiating a full-spectrum rainbow aura!" },

  // =========================================================
  // ACCESSORIES 5: CAPE & BACK (18)
  // =========================================================
  { id: "cape_none", slot: "cape", group: "accessory", name: "No Cape / Back", price: 0, isDefault: true, desc: "Clean back with no cape or wings." },
  { id: "cape_backpack_adventurer", slot: "cape", group: "accessory", name: "Explorer Yellow Backpack", price: 45, desc: "Bright sunny expedition pack with blue side pockets." },
  { id: "cape_school_satchel", slot: "cape", group: "accessory", name: "Classic Crimson Randoseru", price: 65, desc: "Glossy heritage crimson school satchel with gold clasp." },
  { id: "cape_plush_shiba", slot: "cape", group: "accessory", name: "Hugging Shiba Plush Pack", price: 90, desc: "Adorable butterscotch Shiba doggy clinging to your back!" },
  { id: "cape_scarf_tails", slot: "cape", group: "accessory", name: "Hero Twin Ribbon Tails", price: 115, desc: "Long fluttering twin crimson ribbons streaming behind you." },
  { id: "cape_hero_crimson", slot: "cape", group: "accessory", name: "Classic Avenger Red Cape", price: 140, desc: "Billowing superhero crimson cape with gold collar clasp." },
  { id: "cape_starlight_velvet", slot: "cape", group: "accessory", name: "Starlight Velvet Navy Cape", price: 175, desc: "Deep midnight cape dusted with shimmering golden stars!" },
  { id: "cape_wizard_arcane", slot: "cape", group: "accessory", name: "Arcane Violet Rune Cloak", price: 210, desc: "Flowing violet archmage cloak trimmed with neon runes." },
  { id: "cape_samurai_banner", slot: "cape", group: "accessory", name: "Samurai Gold Crest Banner", price: 250, desc: "Towering crimson-and-gold warlord back flag!" },
  { id: "cape_guitar_rock", slot: "cape", group: "accessory", name: "Electric Rockstar Guitar", price: 280, desc: "Shiny cherry-red electric guitar strapped across your back!" },
  { id: "cape_greatsword", slot: "cape", group: "accessory", name: "Hero's 16-Bit Greatsword", price: 320, desc: "Massive gleaming RPG greatsword slung behind your shoulder!" },
  { id: "cape_wings_fairy", slot: "cape", group: "accessory", name: "Fairy Starlight Wings", price: 360, desc: "Flapping iridescent pastel fairy wings with sparkles!" },
  { id: "cape_wings_angel", slot: "cape", group: "accessory", name: "Radiant Feathered Wings", price: 420, desc: "Majestic snow-white angel wings with golden feathers!" },
  { id: "cape_wings_bat", slot: "cape", group: "accessory", name: "Midnight Neon Bat Wings", price: 470, desc: "Sculpted purple-and-magenta glowing demon-bat wings!" },
  { id: "cape_wings_dragon", slot: "cape", group: "accessory", name: "Inferno Dragon Wings", price: 540, desc: "Fierce crimson-and-gold winged dragon flight pack!" },
  { id: "cape_wings_cyber", slot: "cape", group: "accessory", name: "Photon Cyber Mech Wings", price: 640, desc: "6 glowing neon cyan holographic jet-blades!" },
  { id: "cape_jetpack_turbo", slot: "cape", group: "accessory", name: "Turbo Rocket Jetpack", price: 750, desc: "Dual-thruster space jetpack blasting bright pixel flames!" },
  { id: "cape_royal_ermine", slot: "cape", group: "accessory", name: "Emperor's Purple Ermine Cape", price: 920, desc: "Regal royal velvet cape trimmed with snow-white ermine fur!" }
];

export const WARDROBE_BY_ID = Object.fromEntries(WARDROBE_ITEMS.map((item) => [item.id, item]));

export function resolveWardrobeItemId(id) {
  if (!id) return null;
  if (WARDROBE_BY_ID[id]) return id;
  return LEGACY_WARDROBE_ALIASES[id] || id;
}
