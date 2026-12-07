/**
 * WORLD SKYLINES & MONUMENTS DEX — 18 ICONIC REAL-LIFE LANDMARKS
 * Organized across 6 Rarity Tiers with authentic 35mm film stocks and EXIF data.
 */
const RARITY_TIERS = {
  "COMMON":     { weight: 38,  color: "#94a3b8", cssClass: "rarity-common",     fanfareLevel: 1 },
  "UNCOMMON":   { weight: 27,  color: "#34d399", cssClass: "rarity-uncommon",   fanfareLevel: 2 },
  "RARE":       { weight: 17,  color: "#38bdf8", cssClass: "rarity-rare",       fanfareLevel: 3 },
  "SUPER RARE": { weight: 10,  color: "#a855f7", cssClass: "rarity-super-rare", fanfareLevel: 4 },
  "EPIC":       { weight: 5.5, color: "#f59e0b", cssClass: "rarity-epic",       fanfareLevel: 5 },
  "MYTHIC":     { weight: 2.5, color: "#ff2a85", cssClass: "rarity-mythic",     fanfareLevel: 6 }
};

const CITY_PHOTOS = [
  // ================= COMMON (4) =================
  {
    id: "victoria_harbour_hk",
    frameCode: "01C",
    title: "Victoria Harbour & Bank of China",
    location: "Central, Hong Kong • Asia",
    rarity: "COMMON",
    film: "Cinestill 800T",
    exif: "NIKKOR 24mm f/2.0 • 1/30s • ISO 800",
    desc: "The X-braced triangular glass prisms of Bank of China Tower and Two IFC gleam above Victoria Harbour as a Star Ferry glides across the water."
  },
  {
    id: "big_ben_london",
    frameCode: "02C",
    title: "Big Ben & Westminster Bridge",
    location: "London, United Kingdom • Europe",
    rarity: "COMMON",
    film: "Kodak Portra 800",
    exif: "NIKKOR 35mm f/2.0 • 1/60s • ISO 800",
    desc: "Elizabeth Tower's golden clock face glows above the River Thames while a crimson double-decker bus streaks across Westminster Bridge at dusk."
  },
  {
    id: "eiffel_paris",
    frameCode: "03C",
    title: "Eiffel Tower & Champ de Mars",
    location: "Paris, France • Europe",
    rarity: "COMMON",
    film: "Kodak Gold 200",
    exif: "NIKKOR 24mm f/2.8 • 1/125s • ISO 200",
    desc: "Gustave Eiffel's wrought-iron lattice tower sparkles with golden lights while its summit searchlight sweeps across the Parisian twilight."
  },
  {
    id: "statue_liberty_nyc",
    frameCode: "04C",
    title: "Statue of Liberty & Manhattan",
    location: "New York City, USA • North America",
    rarity: "COMMON",
    film: "Kodak Ektar 100",
    exif: "NIKKOR 50mm f/2.0 • 1/250s • ISO 100",
    desc: "Lady Liberty raises her golden torch over New York Harbor with the glass spires of Lower Manhattan and One World Trade Center behind her."
  },

  // ================= UNCOMMON (4) =================
  {
    id: "colosseum_rome",
    frameCode: "05C",
    title: "The Colosseum at Golden Hour",
    location: "Rome, Italy • Europe",
    rarity: "UNCOMMON",
    film: "Kodak Portra 400",
    exif: "NIKKOR 24mm f/2.0 • 1/250s • ISO 400",
    desc: "Warm amber uplights illuminate three tiers of ancient Roman travertine arches and the iconic stepped outer wall at sundown."
  },
  {
    id: "sydney_opera_harbour",
    frameCode: "06C",
    title: "Sydney Opera House & Bridge",
    location: "Sydney, Australia • Oceania",
    rarity: "UNCOMMON",
    film: "Fujifilm Provia 100F",
    exif: "NIKKOR 35mm f/2.0 • 1/125s • ISO 100",
    desc: "Sculpted white sail roofs gleam on Bennelong Point beneath the towering steel arch of Sydney Harbour Bridge."
  },
  {
    id: "golden_gate_sf",
    frameCode: "07C",
    title: "Golden Gate Bridge in Fog",
    location: "San Francisco, USA • North America",
    rarity: "UNCOMMON",
    film: "Cinestill 800T",
    exif: "NIKKOR 50mm f/1.4 • 1/60s • ISO 800",
    desc: "International Orange Art Deco suspension towers rise through drifting Pacific coastal fog as headlight ribbons cross the bay."
  },
  {
    id: "brandenburg_berlin",
    frameCode: "08C",
    title: "Brandenburg Gate Blue Hour",
    location: "Berlin, Germany • Europe",
    rarity: "UNCOMMON",
    film: "Kodak Portra 800",
    exif: "NIKKOR 24mm f/2.0 • 1/60s • ISO 800",
    desc: "Twelve neoclassical Doric columns glow warm gold beneath the bronze Quadriga chariot statue against a deep cobalt Berlin sky."
  },

  // ================= RARE (3) =================
  {
    id: "taj_mahal_agra",
    frameCode: "09C",
    title: "Taj Mahal & Reflecting Pool",
    location: "Agra, India • Asia",
    rarity: "RARE",
    film: "Fujifilm Velvia 50",
    exif: "NIKKOR 24mm f/2.0 • 1/125s • ISO 50",
    desc: "Ivory-white marble minarets and the central onion dome mirror symmetrically in the cypress-lined Charbagh pool at rose dawn."
  },
  {
    id: "tokyo_skytree_sumida",
    frameCode: "10C",
    title: "Tokyo Skytree & Sumida River",
    location: "Sumida-ku, Tokyo • Asia",
    rarity: "RARE",
    film: "Cinestill 800T",
    exif: "NIKKOR 24mm f/2.0 • 1/30s • ISO 800",
    desc: "Rising 634 meters above Tokyo, the lattice steel broadcast tower glows in Edo-purple LED light beside the golden Asahi flame."
  },
  {
    id: "space_needle_seattle",
    frameCode: "11C",
    title: "Space Needle & Mt. Rainier",
    location: "Seattle, USA • North America",
    rarity: "RARE",
    film: "Fujifilm Pro 400H",
    exif: "NIKKOR 50mm f/1.8 • 1/250s • ISO 400",
    desc: "The futuristic flying-saucer observation deck stands crisp against a twilight sky crowned by snow-covered Mount Rainier."
  },

  // ================= SUPER RARE (3) =================
  {
    id: "marina_bay_singapore",
    frameCode: "12C",
    title: "Marina Bay Sands & SkyPark",
    location: "Marina Bay, Singapore • Asia",
    rarity: "SUPER RARE",
    film: "Cinestill 800T",
    exif: "NIKKOR 24mm f/2.0 • 1/30s • ISO 800",
    desc: "Three sloped glass towers support the cantilevered SkyPark boat deck above the lotus-shaped ArtScience Museum and glowing bay."
  },
  {
    id: "st_basils_moscow",
    frameCode: "13C",
    title: "St. Basil's Cathedral at Night",
    location: "Red Square, Moscow • Europe",
    rarity: "SUPER RARE",
    film: "Kodak Ektar 100",
    exif: "NIKKOR 24mm f/2.0 • 1/60s • ISO 100",
    desc: "Swirling candy-striped, emerald-faceted, and golden onion domes blaze with jewel-like color above cobblestone Red Square."
  },
  {
    id: "petronas_kl",
    frameCode: "14C",
    title: "Petronas Twin Towers",
    location: "Kuala Lumpur, Malaysia • Asia",
    rarity: "SUPER RARE",
    film: "Fujifilm Provia 100F",
    exif: "NIKKOR 24mm f/2.0 • 1/30s • ISO 100",
    desc: "Twin 88-story stainless-steel spires linked by their illuminated double-decker Skybridge pierce the tropical night."
  },

  // ================= EPIC (2) =================
  {
    id: "burj_khalifa_dubai",
    frameCode: "15C",
    title: "Burj Khalifa & Dubai Fountain",
    location: "Downtown Dubai, UAE • Middle East",
    rarity: "EPIC",
    film: "Cinestill 800T",
    exif: "NIKKOR 24mm f/2.0 • 1.0s • ISO 800",
    desc: "At 828 meters tall, the stepped Y-shaped megatower shimmers with vertical LED light pulses above soaring fountain jets."
  },
  {
    id: "sagrada_familia_barcelona",
    frameCode: "16C",
    title: "La Sagrada Familia Dusk",
    location: "Barcelona, Spain • Europe",
    rarity: "EPIC",
    film: "Fujifilm Velvia 50",
    exif: "NIKKOR 24mm f/2.0 • 1/60s • ISO 50",
    desc: "Antoni Gaudí's eight organic stone spires and jewel-toned stained-glass windows glow against a warm Catalan sunset."
  },

  // ================= MYTHIC (2) =================
  {
    id: "shibuya_neo_1988",
    frameCode: "17C",
    title: "1988 Tokyo Tower & Comet Night",
    location: "Minato-ku, Tokyo • Asia",
    rarity: "MYTHIC",
    film: "Experimental Prism 1600",
    exif: "NIKKOR 24mm f/2.0 • 2.0s BULB • ISO 1600",
    desc: "Tokyo Tower blazes international orange amid Shinjuku skyscrapers and highway light trails while a rare comet streaks overhead."
  },
  {
    id: "giza_pyramids_milkyway",
    frameCode: "18C",
    title: "Great Pyramids & Milky Way",
    location: "Giza Plateau, Egypt • Africa",
    rarity: "MYTHIC",
    film: "Kodak Aerochrome 400",
    exif: "NIKKOR 24mm f/2.0 • 8.0s BULB • ISO 400",
    desc: "The three monumental limestone pyramids and the Great Sphinx stand timeless beneath the blazing core of the Milky Way."
  }
];