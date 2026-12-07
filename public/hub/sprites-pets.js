// High-craft animated SVG sprites for all 43 Pets, Fish, Pokémon & Aliens

function fishSvg({ body, fin, stripe = null, spikes = false, glow = "#00f0ff", electric = false }) {
  return `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-swim">
        <polygon points="34,60 12,40 16,60 12,80" fill="${fin}"/>
        <ellipse cx="76" cy="60" rx="40" ry="${spikes ? 34 : 24}" fill="${body}" stroke="${glow}" stroke-width="2"/>
        ${stripe ? `<path d="M62 38 Q68 60 62 82" stroke="${stripe}" stroke-width="7" fill="none"/><path d="M84 37 Q90 60 84 83" stroke="${stripe}" stroke-width="7" fill="none"/>` : ""}
        ${spikes ? `<g fill="#fef08a"><polygon points="76,20 72,30 80,30"/><polygon points="76,100 72,90 80,90"/><polygon points="122,60 112,56 112,64"/><polygon points="48,32 54,40 44,40"/><polygon points="104,32 98,40 108,40"/></g>` : ""}
        <polygon points="66,38 78,22 92,38" fill="${fin}"/>
        <circle cx="98" cy="54" r="5" fill="#fff"/>
        <circle cx="100" cy="54" r="2.6" fill="#0f172a"/>
        ${electric ? `<path d="M26 30 L42 42 L34 46 L52 56" stroke="#00f0ff" stroke-width="3" fill="none" class="spr-flicker"/><path d="M96 22 L106 34 L100 38 L114 48" stroke="#fde047" stroke-width="3" fill="none" class="spr-flicker"/>` : ""}
      </g>
      <circle cx="118" cy="32" r="3" fill="#bae6fd" class="spr-rise"/>
      <circle cx="124" cy="22" r="2" fill="#bae6fd" class="spr-rise"/>
    </svg>`;
}

function sharkSvg({ body, belly = "#e2e8f0", hammer = false, mega = false }) {
  return `
    <svg viewBox="0 0 150 120" class="item-svg">
      <g class="spr-swim">
        <polygon points="34,62 10,36 20,62 10,88" fill="${body}"/>
        <polygon points="74,42 90,14 102,42" fill="${body}" stroke="#94a3b8" stroke-width="1.5"/>
        <path d="M26 62 Q76 32 134 58 Q126 84 74 84 Q42 84 26 62 Z" fill="${body}"/>
        <path d="M46 72 Q84 82 124 68 Q106 84 68 82 Z" fill="${belly}"/>
        ${hammer ? `<rect x="116" y="38" width="16" height="40" rx="5" fill="${body}" stroke="#cbd5e1" stroke-width="1.5"/>` : ""}
        <path d="M104 68 L110 76 L116 68 L122 76 L128 67" fill="#fff"/>
        <circle cx="116" cy="54" r="${mega ? 4.5 : 3.5}" fill="#0f172a"/>
        <circle cx="117" cy="53" r="1.4" fill="${mega ? "#ef4444" : "#fff"}"/>
        ${mega ? `<text x="75" y="108" text-anchor="middle" font-size="9" font-weight="900" fill="#fb7185">APEX MEGA</text>` : ""}
      </g>
    </svg>`;
}

function dragonSvg({ body, belly, accent, shiny = false, sky = false }) {
  return `
    <svg viewBox="0 0 150 120" class="item-svg">
      <g class="spr-float">
        <path d="M24 88 Q42 40 76 62 Q104 82 126 38" fill="none" stroke="${body}" stroke-width="18" stroke-linecap="round"/>
        <path d="M24 88 Q42 40 76 62 Q104 82 126 38" fill="none" stroke="${belly}" stroke-width="7" stroke-linecap="round" stroke-dasharray="10 8"/>
        <circle cx="126" cy="36" r="13" fill="${body}" stroke="${accent}" stroke-width="2"/>
        <polygon points="118,26 112,14 126,24" fill="${accent}"/>
        <polygon points="130,24 142,16 136,30" fill="${accent}"/>
        <circle cx="131" cy="34" r="3" fill="${shiny ? "#fde047" : "#ef4444"}"/>
        ${sky ? `<ellipse cx="75" cy="60" rx="58" ry="44" fill="none" stroke="${accent}" stroke-width="2" stroke-dasharray="6 6" class="spr-spin-slow"/>` : ""}
      </g>
    </svg>`;
}

export const PET_SPRITES = {
  bag_goldfish: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-bob">
        <path d="M56 16 L84 16 L76 30 L108 56 Q114 98 70 104 Q26 98 32 56 L64 30 Z" fill="rgba(56,189,248,0.22)" stroke="#bae6fd" stroke-width="2.2"/>
        <path d="M34 64 Q70 56 106 64 Q108 98 70 102 Q32 98 34 64 Z" fill="rgba(56,189,248,0.38)"/>
        <rect x="60" y="24" width="20" height="5" rx="2" fill="#ef4444"/>
        <g class="spr-swim">
          <polygon points="56,78 44,70 44,86" fill="#fb923c"/>
          <ellipse cx="72" cy="78" rx="16" ry="11" fill="#f97316"/>
          <circle cx="80" cy="75" r="2.6" fill="#0f172a"/>
        </g>
      </g>
    </svg>`,

  sardine_tin: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-bob">
        <rect x="26" y="48" width="88" height="44" rx="14" fill="#94a3b8" stroke="#f8fafc" stroke-width="2.5"/>
        <ellipse cx="70" cy="66" rx="34" ry="12" fill="#38bdf8"/>
        <ellipse cx="64" cy="66" rx="18" ry="6" fill="#e2e8f0"/>
        <circle cx="76" cy="65" r="2" fill="#0f172a"/>
        <path d="M98 46 Q116 28 124 44" fill="none" stroke="#cbd5e1" stroke-width="4" stroke-linecap="round"/>
      </g>
    </svg>`,

  magikarp: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-bounce">
        <polygon points="32,64 14,48 18,64 14,80" fill="#fde047"/>
        <ellipse cx="74" cy="64" rx="34" ry="22" fill="#ef4444" stroke="#fca5a5" stroke-width="2"/>
        <polygon points="64,42 74,26 84,42" fill="#fde047"/>
        <circle cx="92" cy="58" r="6" fill="#fff"/>
        <circle cx="93" cy="58" r="2.5" fill="#0f172a"/>
        <path d="M104 68 Q112 64 110 74" fill="none" stroke="#fef08a" stroke-width="3"/>
        <path d="M88 76 Q102 88 114 82" fill="none" stroke="#fde047" stroke-width="3"/>
      </g>
      <circle cx="24" cy="36" r="3.5" fill="#38bdf8" class="spr-rise"/>
      <circle cx="114" cy="36" r="3.5" fill="#38bdf8" class="spr-rise"/>
    </svg>`,

  caterpie: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-wobble">
        <circle cx="34" cy="80" r="10" fill="#22c55e"/>
        <circle cx="52" cy="76" r="12" fill="#22c55e"/>
        <circle cx="72" cy="70" r="14" fill="#22c55e"/>
        <circle cx="94" cy="56" r="18" fill="#4ade80" stroke="#15803d" stroke-width="2"/>
        <path d="M94 38 L86 22 M94 38 L104 22" stroke="#ef4444" stroke-width="4" stroke-linecap="round"/>
        <circle cx="101" cy="53" r="4" fill="#0f172a"/>
        <circle cx="102" cy="52" r="1.5" fill="#fff"/>
        <circle cx="72" cy="70" r="4" fill="#fde047"/>
      </g>
    </svg>`,

  bidoof: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-bob">
        <ellipse cx="66" cy="72" rx="34" ry="24" fill="#92400e"/>
        <circle cx="96" cy="60" r="20" fill="#b45309"/>
        <circle cx="86" cy="44" r="7" fill="#78350f"/>
        <circle cx="106" cy="44" r="7" fill="#78350f"/>
        <rect x="94" y="68" width="6" height="8" rx="1" fill="#fff"/>
        <rect x="101" y="68" width="6" height="8" rx="1" fill="#fff"/>
        <circle cx="93" cy="56" r="3.2" fill="#0f172a"/>
        <circle cx="107" cy="56" r="3.2" fill="#0f172a"/>
        <circle cx="100" cy="63" r="4" fill="#ef4444"/>
      </g>
    </svg>`,

  metapod: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-pulse">
        <path d="M62 20 Q96 34 92 94 Q60 102 46 84 Q56 56 62 20 Z" fill="#22c55e" stroke="#86efac" stroke-width="2.5"/>
        <path d="M68 48 L84 52 L72 58 Z" fill="#fff"/>
        <circle cx="74" cy="52" r="2.2" fill="#0f172a"/>
      </g>
    </svg>`,

  pet_rock: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-bob">
        <path d="M28 84 Q24 52 54 42 Q88 34 110 56 Q120 84 94 94 Q56 100 28 84 Z" fill="#64748b" stroke="#cbd5e1" stroke-width="2"/>
        <circle cx="58" cy="64" r="10" fill="#fff" stroke="#0f172a" stroke-width="1.5"/>
        <circle cx="84" cy="64" r="10" fill="#fff" stroke="#0f172a" stroke-width="1.5"/>
        <circle cx="61" cy="66" r="4.5" fill="#0f172a" class="spr-wobble"/>
        <circle cx="81" cy="62" r="4.5" fill="#0f172a" class="spr-wobble"/>
      </g>
    </svg>`,

  clownfish: () => fishSvg({ body: "#f97316", fin: "#ea580c", stripe: "#ffffff", glow: "#fb923c" }),

  rainbow_guppy: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-swim">
        <ellipse cx="52" cy="40" rx="16" ry="8" fill="#00f0ff"/><polygon points="36,40 22,30 22,50" fill="#ff2a85"/>
        <ellipse cx="92" cy="62" rx="16" ry="8" fill="#fbbf24"/><polygon points="76,62 62,52 62,72" fill="#34d399"/>
        <ellipse cx="56" cy="86" rx="16" ry="8" fill="#c084fc"/><polygon points="40,86 26,76 26,96" fill="#38bdf8"/>
      </g>
    </svg>`,

  jigglypuff: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-bounce">
        <polygon points="44,44 36,22 58,34" fill="#f9a8d4"/>
        <polygon points="96,44 104,22 82,34" fill="#f9a8d4"/>
        <circle cx="70" cy="66" r="34" fill="#fbcfe8" stroke="#f472b6" stroke-width="2"/>
        <circle cx="58" cy="62" r="8" fill="#0ea5e9"/><circle cx="60" cy="60" r="3" fill="#fff"/>
        <circle cx="82" cy="62" r="8" fill="#0ea5e9"/><circle cx="84" cy="60" r="3" fill="#fff"/>
        <path d="M64 76 Q70 82 76 76" fill="none" stroke="#be185d" stroke-width="2.5"/>
        <text x="108" y="34" font-size="18" fill="#00f0ff" class="spr-rise">♪</text>
      </g>
    </svg>`,

  psyduck: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-wobble">
        <ellipse cx="70" cy="74" rx="28" ry="30" fill="#facc15" stroke="#eab308" stroke-width="2"/>
        <circle cx="70" cy="44" r="22" fill="#fde047"/>
        <ellipse cx="70" cy="56" rx="16" ry="8" fill="#fef3c7"/>
        <circle cx="60" cy="42" r="5" fill="#fff"/><circle cx="60" cy="42" r="1.8" fill="#0f172a"/>
        <circle cx="80" cy="42" r="5" fill="#fff"/><circle cx="80" cy="42" r="1.8" fill="#0f172a"/>
        <path d="M64 22 L66 12 M70 22 L70 10 M76 22 L74 12" stroke="#0f172a" stroke-width="2.5"/>
      </g>
    </svg>`,

  meowth: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-bob">
        <polygon points="44,44 36,20 60,34" fill="#fef3c7" stroke="#92400e" stroke-width="2"/>
        <polygon points="96,44 104,20 80,34" fill="#fef3c7" stroke="#92400e" stroke-width="2"/>
        <circle cx="70" cy="64" r="30" fill="#fef3c7" stroke="#d97706" stroke-width="2"/>
        <ellipse cx="70" cy="44" rx="7" ry="10" fill="#fbbf24" stroke="#fef08a" stroke-width="1.8" class="spr-pulse"/>
        <circle cx="58" cy="64" r="4" fill="#0f172a"/><circle cx="82" cy="64" r="4" fill="#0f172a"/>
        <path d="M62 76 Q70 84 78 76" fill="none" stroke="#92400e" stroke-width="2.5"/>
      </g>
    </svg>`,

  pufferfish: () => fishSvg({ body: "#fde047", fin: "#f59e0b", spikes: true, glow: "#fbbf24" }),

  squirtle: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-bob">
        <ellipse cx="70" cy="76" rx="28" ry="26" fill="#92400e" stroke="#fde68a" stroke-width="3"/>
        <circle cx="70" cy="46" r="24" fill="#38bdf8" stroke="#0284c7" stroke-width="2"/>
        <!-- Cool Black Sunglasses -->
        <polygon points="46,42 68,42 64,54 50,52" fill="#020617" stroke="#e2e8f0" stroke-width="1.5"/>
        <polygon points="72,42 94,42 90,52 76,54" fill="#020617" stroke="#e2e8f0" stroke-width="1.5"/>
        <line x1="68" y1="45" x2="72" y2="45" stroke="#e2e8f0" stroke-width="2"/>
        <path d="M62 58 Q70 64 78 58" fill="none" stroke="#0c4a6e" stroke-width="2.5"/>
      </g>
    </svg>`,

  bulbasaur: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-bob">
        <path d="M46 56 Q70 16 94 56 Z" fill="#16a34a" stroke="#4ade80" stroke-width="2"/>
        <circle cx="70" cy="24" r="8" fill="#ff2a85" class="spr-pulse"/>
        <ellipse cx="70" cy="76" rx="34" ry="24" fill="#2dd4bf" stroke="#0f766e" stroke-width="2"/>
        <circle cx="58" cy="72" r="4.5" fill="#dc2626"/><circle cx="82" cy="72" r="4.5" fill="#dc2626"/>
        <path d="M60 84 Q70 90 80 84" fill="none" stroke="#115e59" stroke-width="2.5"/>
      </g>
    </svg>`,

  charmander: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-bob">
        <path d="M92 82 Q114 82 114 58" fill="none" stroke="#f97316" stroke-width="8" stroke-linecap="round"/>
        <path d="M114 58 Q106 42 116 30 Q126 42 114 58 Z" fill="#fbbf24" stroke="#ef4444" stroke-width="2" class="spr-flicker"/>
        <ellipse cx="64" cy="78" rx="24" ry="26" fill="#f97316"/>
        <ellipse cx="64" cy="82" rx="14" ry="18" fill="#fef08a"/>
        <circle cx="64" cy="44" r="22" fill="#f97316"/>
        <circle cx="56" cy="42" r="4" fill="#0f172a"/><circle cx="72" cy="42" r="4" fill="#0f172a"/>
      </g>
    </svg>`,

  eevee: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-bounce">
        <polygon points="48,46 30,14 60,34" fill="#b45309" stroke="#fde68a" stroke-width="2"/>
        <polygon points="92,46 110,14 80,34" fill="#b45309" stroke="#fde68a" stroke-width="2"/>
        <ellipse cx="70" cy="82" rx="28" ry="18" fill="#fef3c7"/>
        <circle cx="70" cy="54" r="24" fill="#d97706"/>
        <circle cx="60" cy="52" r="4.5" fill="#0f172a"/><circle cx="61" cy="50" r="1.5" fill="#fff"/>
        <circle cx="80" cy="52" r="4.5" fill="#0f172a"/><circle cx="81" cy="50" r="1.5" fill="#fff"/>
      </g>
    </svg>`,

  pikachu: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-bounce">
        <polygon points="48,46 34,12 60,36" fill="#facc15"/><polygon points="34,12 42,24 47,20" fill="#0f172a"/>
        <polygon points="92,46 106,12 80,36" fill="#facc15"/><polygon points="106,12 98,24 93,20" fill="#0f172a"/>
        <path d="M98 76 L116 62 L108 58 L124 40" fill="none" stroke="#eab308" stroke-width="7" stroke-linejoin="round"/>
        <ellipse cx="70" cy="70" rx="30" ry="32" fill="#facc15" stroke="#fef08a" stroke-width="2"/>
        <circle cx="52" cy="68" r="6" fill="#ef4444" class="spr-pulse"/>
        <circle cx="88" cy="68" r="6" fill="#ef4444" class="spr-pulse"/>
        <circle cx="58" cy="56" r="4.5" fill="#0f172a"/><circle cx="59" cy="54" r="1.6" fill="#fff"/>
        <circle cx="82" cy="56" r="4.5" fill="#0f172a"/><circle cx="83" cy="54" r="1.6" fill="#fff"/>
        <path d="M26 56 L38 62 L32 68 L44 74" stroke="#00f0ff" stroke-width="2.5" fill="none" class="spr-flicker"/>
      </g>
    </svg>`,

  snorlax: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-breathe">
        <ellipse cx="70" cy="74" rx="44" ry="34" fill="#1e3a5f" stroke="#38bdf8" stroke-width="2"/>
        <ellipse cx="70" cy="80" rx="30" ry="22" fill="#fef3c7"/>
        <circle cx="70" cy="40" r="22" fill="#1e3a5f"/>
        <circle cx="70" cy="44" r="16" fill="#fef3c7"/>
        <line x1="60" y1="42" x2="66" y2="42" stroke="#0f172a" stroke-width="2.5"/>
        <line x1="74" y1="42" x2="80" y2="42" stroke="#0f172a" stroke-width="2.5"/>
        <text x="102" y="28" font-size="14" font-weight="900" fill="#38bdf8" class="spr-rise">Zzz</text>
      </g>
    </svg>`,

  electric_eel: () => fishSvg({ body: "#0ea5e9", fin: "#38bdf8", glow: "#00f0ff", electric: true }),

  seahorse_squad: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-float">
        <path d="M52 28 Q72 22 68 48 Q64 76 80 86 Q66 98 54 88" fill="none" stroke="#fbbf24" stroke-width="10" stroke-linecap="round"/>
        <path d="M88 34 Q108 28 104 54 Q100 82 114 92 Q100 102 90 92" fill="none" stroke="#c084fc" stroke-width="9" stroke-linecap="round"/>
        <circle cx="62" cy="34" r="2.5" fill="#0f172a"/><circle cx="98" cy="40" r="2.5" fill="#0f172a"/>
        <polygon points="56,22 62,12 68,22" fill="#fde047"/>
      </g>
    </svg>`,

  capybara: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-breathe">
        <rect x="34" y="48" width="74" height="46" rx="22" fill="#92400e" stroke="#d97706" stroke-width="2"/>
        <circle cx="96" cy="54" r="18" fill="#b45309"/>
        <!-- Tangerine on head! -->
        <circle cx="94" cy="30" r="10" fill="#f97316" stroke="#fde047" stroke-width="1.5"/>
        <ellipse cx="98" cy="20" rx="5" ry="2.5" fill="#22c55e"/>
        <line x1="90" y1="52" x2="98" y2="52" stroke="#0f172a" stroke-width="2.5"/>
        <ellipse cx="108" cy="58" rx="4" ry="3" fill="#451a03"/>
      </g>
    </svg>`,

  mountain_goat: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-wobble">
        <ellipse cx="64" cy="76" rx="30" ry="22" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2"/>
        <circle cx="96" cy="54" r="18" fill="#f8fafc"/>
        <path d="M88 38 Q84 20 74 22 M100 38 Q106 20 116 22" fill="none" stroke="#475569" stroke-width="4" stroke-linecap="round"/>
        <circle cx="102" cy="52" r="3" fill="#0f172a"/>
        <ellipse cx="108" cy="64" rx="6" ry="7" fill="#ef4444" class="spr-pulse"/>
        <text x="116" y="34" font-size="11" font-weight="900" fill="#ff2a85">AAAH!</text>
      </g>
    </svg>`,

  gengar: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-float">
        <polygon points="36,48 26,18 56,34" fill="#7c3aed"/>
        <polygon points="104,48 114,18 84,34" fill="#7c3aed"/>
        <circle cx="70" cy="66" r="36" fill="#6d28d9" stroke="#c084fc" stroke-width="2"/>
        <polygon points="48,54 64,62 52,66" fill="#ef4444"/>
        <polygon points="92,54 76,62 88,66" fill="#ef4444"/>
        <path d="M48 76 Q70 92 92 76 Q70 82 48 76 Z" fill="#fff"/>
      </g>
    </svg>`,

  lucario: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-float">
        <circle cx="70" cy="62" r="46" fill="rgba(0,240,255,0.18)" stroke="#00f0ff" stroke-width="2" class="spr-pulse"/>
        <polygon points="56,36 48,12 66,30" fill="#1d4ed8"/>
        <polygon points="84,36 92,12 74,30" fill="#1d4ed8"/>
        <circle cx="70" cy="48" r="20" fill="#2563eb"/>
        <rect x="52" y="42" width="36" height="10" rx="4" fill="#0f172a"/>
        <circle cx="62" cy="47" r="2.8" fill="#ef4444"/><circle cx="78" cy="47" r="2.8" fill="#ef4444"/>
        <rect x="54" y="68" width="32" height="30" rx="8" fill="#fde047"/>
        <circle cx="106" cy="70" r="10" fill="#00f0ff" class="spr-pulse"/>
      </g>
    </svg>`,

  hammerhead: () => sharkSvg({ body: "#64748b", hammer: true }),
  manta_ray: () => `
    <svg viewBox="0 0 150 120" class="item-svg">
      <g class="spr-float">
        <path d="M75 24 L138 62 L84 82 L75 112 L66 82 L12 62 Z" fill="#1e293b" stroke="#00f0ff" stroke-width="2"/>
        <path d="M75 38 L108 62 L75 74 L42 62 Z" fill="#334155"/>
        <circle cx="62" cy="42" r="3" fill="#00f0ff"/><circle cx="88" cy="42" r="3" fill="#00f0ff"/>
      </g>
    </svg>`,
  great_white: () => sharkSvg({ body: "#475569" }),

  dragonite: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-float">
        <path d="M40 58 Q14 34 26 24 Q48 34 52 54 Z" fill="#0d9488"/>
        <path d="M100 58 Q126 34 114 24 Q92 34 88 54 Z" fill="#0d9488"/>
        <ellipse cx="70" cy="76" rx="30" ry="28" fill="#f59e0b"/>
        <ellipse cx="70" cy="80" rx="18" ry="20" fill="#fef3c7"/>
        <circle cx="70" cy="42" r="20" fill="#f59e0b"/>
        <circle cx="62" cy="40" r="3.5" fill="#0f172a"/><circle cx="78" cy="40" r="3.5" fill="#0f172a"/>
      </g>
    </svg>`,

  charizard: () => `
    <svg viewBox="0 0 150 120" class="item-svg">
      <g class="spr-float">
        <path d="M52 56 L16 20 L28 68 Z" fill="#0284c7" stroke="#f97316" stroke-width="3"/>
        <path d="M98 56 L134 20 L122 68 Z" fill="#0284c7" stroke="#f97316" stroke-width="3"/>
        <ellipse cx="75" cy="76" rx="26" ry="28" fill="#ea580c"/>
        <circle cx="75" cy="42" r="18" fill="#f97316"/>
        <path d="M92 42 Q116 32 138 44 Q118 54 92 48 Z" fill="#00f0ff" class="spr-flicker"/>
        <circle cx="80" cy="38" r="3" fill="#fff"/>
      </g>
    </svg>`,

  gyarados: () => dragonSvg({ body: "#0284c7", belly: "#fde047", accent: "#38bdf8" }),

  martian_jar: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-bob">
        <rect x="42" y="24" width="56" height="78" rx="14" fill="rgba(56,189,248,0.2)" stroke="#bae6fd" stroke-width="2.5"/>
        <rect x="48" y="16" width="44" height="12" rx="4" fill="#94a3b8"/>
        <circle cx="70" cy="64" r="18" fill="#4ade80"/>
        <line x1="62" y1="48" x2="56" y2="36" stroke="#4ade80" stroke-width="3"/>
        <line x1="78" y1="48" x2="84" y2="36" stroke="#4ade80" stroke-width="3"/>
        <circle cx="56" cy="35" r="3" fill="#fde047"/><circle cx="84" cy="35" r="3" fill="#fde047"/>
        <circle cx="64" cy="62" r="3.5" fill="#0f172a"/><circle cx="76" cy="62" r="3.5" fill="#0f172a"/>
      </g>
    </svg>`,

  slime_alien: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-bounce">
        <path d="M30 92 Q32 36 70 34 Q108 36 110 92 Q90 100 70 94 Q50 100 30 92 Z" fill="#a855f7" stroke="#f0abfc" stroke-width="2.5"/>
        <circle cx="52" cy="60" r="6" fill="#fff"/><circle cx="52" cy="60" r="2.5" fill="#0f172a"/>
        <circle cx="70" cy="52" r="6" fill="#fff"/><circle cx="70" cy="52" r="2.5" fill="#0f172a"/>
        <circle cx="88" cy="60" r="6" fill="#fff"/><circle cx="88" cy="60" r="2.5" fill="#0f172a"/>
        <path d="M58 76 Q70 84 82 76" fill="none" stroke="#fde047" stroke-width="3"/>
      </g>
    </svg>`,

  baby_trex: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-bounce">
        <path d="M30 82 Q52 82 64 70 L94 42 Q112 34 114 52 L92 60 L90 96 L72 96 L72 80 L56 96 L42 96 Z" fill="#16a34a" stroke="#4ade80" stroke-width="2"/>
        <circle cx="96" cy="46" r="3.2" fill="#fde047"/>
        <path d="M84 64 L126 86" stroke="#ef4444" stroke-width="3" stroke-dasharray="4 3"/>
      </g>
    </svg>`,

  oarfish: () => dragonSvg({ body: "#e2e8f0", belly: "#38bdf8", accent: "#ff2a85" }),
  shiny_gyarados: () => dragonSvg({ body: "#dc2626", belly: "#fde047", accent: "#ff2a85", shiny: true }),

  mewtwo: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-float">
        <ellipse cx="70" cy="60" rx="50" ry="18" fill="none" stroke="#c084fc" stroke-width="2.5" class="spr-pulse" transform="rotate(-18 70 60)"/>
        <ellipse cx="70" cy="78" rx="22" ry="26" fill="#a855f7"/>
        <circle cx="70" cy="40" r="18" fill="#e9d5ff" stroke="#c084fc" stroke-width="2"/>
        <circle cx="63" cy="40" r="3" fill="#7c3aed"/><circle cx="77" cy="40" r="3" fill="#7c3aed"/>
      </g>
    </svg>`,

  coelacanth: () => fishSvg({ body: "#1d4ed8", fin: "#60a5fa", glow: "#93c5fd" }),
  rayquaza: () => dragonSvg({ body: "#16a34a", belly: "#fde047", accent: "#4ade80", sky: true }),

  alien_commander: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-float">
        <rect x="46" y="64" width="48" height="36" rx="10" fill="#1e293b" stroke="#00f0ff" stroke-width="2"/>
        <ellipse cx="70" cy="42" rx="22" ry="24" fill="#4ade80" stroke="#86efac" stroke-width="2"/>
        <ellipse cx="61" cy="42" rx="6" ry="9" fill="#0f172a"/><ellipse cx="79" cy="42" rx="6" ry="9" fill="#0f172a"/>
        <rect x="96" y="66" width="24" height="9" rx="3" fill="#94a3b8"/>
        <line x1="120" y1="70" x2="138" y2="70" stroke="#ff2a85" stroke-width="4" class="spr-flicker"/>
      </g>
    </svg>`,

  megalodon: () => sharkSvg({ body: "#334155", mega: true }),

  arceus: () => `
    <svg viewBox="0 0 150 120" class="item-svg">
      <g class="spr-float">
        <circle cx="75" cy="60" r="42" fill="none" stroke="#fbbf24" stroke-width="5" stroke-dasharray="14 8" class="spr-spin-slow"/>
        <ellipse cx="75" cy="66" rx="26" ry="22" fill="#f8fafc" stroke="#fde047" stroke-width="2.5"/>
        <circle cx="75" cy="36" r="14" fill="#f8fafc"/>
        <circle cx="75" cy="36" r="4" fill="#22c55e" class="spr-pulse"/>
        <circle cx="75" cy="18" r="4" fill="#22c55e"/><circle cx="117" cy="60" r="4" fill="#00f0ff"/>
        <circle cx="75" cy="102" r="4" fill="#ff2a85"/><circle cx="33" cy="60" r="4" fill="#fde047"/>
      </g>
    </svg>`,

  shiny_rayquaza: () => dragonSvg({ body: "#0f172a", belly: "#fbbf24", accent: "#fbbf24", shiny: true, sky: true }),

  cosmic_kirby: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-float">
        <circle cx="70" cy="64" r="36" fill="#f472b6" stroke="#fbcfe8" stroke-width="2.5"/>
        <ellipse cx="48" cy="96" rx="14" ry="8" fill="#e11d48"/>
        <ellipse cx="92" cy="96" rx="14" ry="8" fill="#e11d48"/>
        <ellipse cx="58" cy="56" rx="4.5" ry="9" fill="#0f172a"/><circle cx="58" cy="52" r="2" fill="#fff"/>
        <ellipse cx="82" cy="56" rx="4.5" ry="9" fill="#0f172a"/><circle cx="82" cy="52" r="2" fill="#fff"/>
        <circle cx="70" cy="72" r="7" fill="#9f1239" class="spr-pulse"/>
        <text x="108" y="34" font-size="18" fill="#fde047" class="spr-twinkle">✦</text>
        <text x="20" y="38" font-size="14" fill="#00f0ff" class="spr-twinkle">✦</text>
      </g>
    </svg>`
};
