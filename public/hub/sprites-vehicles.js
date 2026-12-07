// High-craft animated SVG sprites for all 29 Vehicles, Hypercars, UFOs & Mega-Bases

function carSvg({
  body,
  body2,
  trim = "#e2e8f0",
  windowColor = "#38bdf8",
  glow = "#00f0ff",
  style = "sedan",
  smoke = false,
  starlight = false,
  doorsUp = false,
  label = ""
}) {
  const wheelY = 92;
  const wheels = `
    <g class="spr-spin-wheel" style="transform-origin: 48px ${wheelY}px;">
      <circle cx="48" cy="${wheelY}" r="14" fill="#0f172a" stroke="#94a3b8" stroke-width="3"/>
      <circle cx="48" cy="${wheelY}" r="6" fill="${trim}"/>
      <line x1="48" y1="${wheelY - 10}" x2="48" y2="${wheelY + 10}" stroke="#334155" stroke-width="2"/>
      <line x1="38" y1="${wheelY}" x2="58" y2="${wheelY}" stroke="#334155" stroke-width="2"/>
    </g>
    <g class="spr-spin-wheel" style="transform-origin: 132px ${wheelY}px;">
      <circle cx="132" cy="${wheelY}" r="14" fill="#0f172a" stroke="#94a3b8" stroke-width="3"/>
      <circle cx="132" cy="${wheelY}" r="6" fill="${trim}"/>
      <line x1="132" y1="${wheelY - 10}" x2="132" y2="${wheelY + 10}" stroke="#334155" stroke-width="2"/>
      <line x1="122" y1="${wheelY}" x2="142" y2="${wheelY}" stroke="#334155" stroke-width="2"/>
    </g>`;

  let silhouette = "";
  if (style === "hyper") {
    silhouette = `
      <path d="M16 86 L24 68 L62 56 L108 54 L148 68 L166 78 L164 90 L18 90 Z" fill="${body}" stroke="${trim}" stroke-width="2"/>
      <path d="M58 58 L104 56 L124 69 L54 69 Z" fill="${windowColor}" opacity="0.88"/>
      <path d="M14 70 L28 66 L26 74 L14 74 Z" fill="${body2}"/>
      <path d="M150 72 L166 78 L158 82 L146 77 Z" fill="#fef08a"/>`;
  } else if (style === "luxury") {
    silhouette = `
      <path d="M16 88 L20 64 L54 48 L126 48 L156 64 L164 88 Z" fill="${body}" stroke="${trim}" stroke-width="2.2"/>
      <rect x="52" y="53" width="34" height="17" rx="3" fill="${windowColor}" opacity="0.85"/>
      <rect x="92" y="53" width="36" height="17" rx="3" fill="${windowColor}" opacity="0.85"/>
      <rect x="152" y="66" width="12" height="18" rx="2" fill="#e2e8f0"/>
      <line x1="156" y1="67" x2="156" y2="83" stroke="#64748b" stroke-width="1.5"/>
      <line x1="160" y1="67" x2="160" y2="83" stroke="#64748b" stroke-width="1.5"/>
      <circle cx="158" cy="60" r="3" fill="#fde047"/>`;
  } else if (style === "cybertruck") {
    silhouette = `
      <polygon points="16,88 22,64 92,42 162,68 164,88" fill="url(#metalGrad)" stroke="#e2e8f0" stroke-width="2"/>
      <polygon points="62,56 92,47 132,63 58,64" fill="#0f172a" stroke="#38bdf8" stroke-width="1.5"/>
      <rect x="148" y="66" width="16" height="4" rx="2" fill="#00f0ff"/>`;
  } else if (style === "mini") {
    silhouette = `
      <path d="M28 88 L32 64 L54 46 L124 46 L146 64 L152 88 Z" fill="${body}" stroke="${trim}" stroke-width="2"/>
      <rect x="52" y="42" width="74" height="7" rx="3" fill="#ffffff"/>
      <rect x="54" y="52" width="30" height="16" rx="4" fill="${windowColor}"/>
      <rect x="92" y="52" width="32" height="16" rx="4" fill="${windowColor}"/>
      <circle cx="148" cy="72" r="5" fill="#fef08a"/>`;
  } else {
    silhouette = `
      <path d="M18 88 L26 66 L58 50 L118 50 L150 66 L162 76 L160 88 Z" fill="${body}" stroke="${trim}" stroke-width="2"/>
      <path d="M58 54 L114 54 L132 67 L46 67 Z" fill="${windowColor}" opacity="0.88"/>
      <rect x="148" y="72" width="12" height="6" rx="3" fill="#fef08a"/>`;
  }

  return `
    <svg viewBox="0 0 180 120" class="item-svg">
      <defs>
        <linearGradient id="metalGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#f1f5f9"/>
          <stop offset="50%" stop-color="#94a3b8"/>
          <stop offset="100%" stop-color="#e2e8f0"/>
        </linearGradient>
      </defs>
      <ellipse cx="90" cy="105" rx="68" ry="8" fill="${glow}" opacity="0.28" class="spr-pulse"/>
      ${smoke ? `<g class="spr-rise"><circle cx="12" cy="78" r="7" fill="#64748b" opacity="0.7"/><circle cx="6" cy="64" r="9" fill="#475569" opacity="0.5"/></g>` : ""}
      ${doorsUp ? `<path d="M72 56 L104 22 L126 30 L96 62 Z" fill="${body2}" stroke="${glow}" stroke-width="2" class="spr-wobble"/>` : ""}
      <g class="spr-drive">
        ${silhouette}
        ${starlight ? `<g class="spr-twinkle"><circle cx="66" cy="54" r="1.6" fill="#fde047"/><circle cx="80" cy="52" r="1.5" fill="#fff"/><circle cx="96" cy="54" r="1.8" fill="#00f0ff"/><circle cx="112" cy="52" r="1.5" fill="#fde047"/></g>` : ""}
        <rect x="20" y="76" width="10" height="5" rx="2" fill="#fb7185"/>
        ${label ? `<text x="90" y="83" text-anchor="middle" font-size="8.5" font-weight="900" fill="#fff" opacity="0.9">${label}</text>` : ""}
        ${wheels}
      </g>
    </svg>`;
}

export const VEHICLE_SPRITES = {
  cardboard_fort: () => `
    <svg viewBox="0 0 180 120" class="item-svg">
      <ellipse cx="90" cy="106" rx="60" ry="7" fill="#000" opacity="0.35"/>
      <g class="spr-bob">
        <rect x="34" y="42" width="112" height="62" rx="4" fill="#b45309" stroke="#fcd347" stroke-width="2"/>
        <polygon points="34,42 52,22 86,34 90,42" fill="#d97706" stroke="#fde68a" stroke-width="1.5"/>
        <polygon points="146,42 128,22 94,34 90,42" fill="#d97706" stroke="#fde68a" stroke-width="1.5"/>
        <path d="M72 104 L72 68 Q90 56 108 68 L108 104 Z" fill="#451a03"/>
        <rect x="44" y="54" width="18" height="16" fill="#fef08a" stroke="#78350f" stroke-width="2"/>
        <text x="90" y="54" text-anchor="middle" font-size="9" font-weight="900" fill="#fef3c7">FORT #1</text>
      </g>
    </svg>`,

  rusty_trolley: () => `
    <svg viewBox="0 0 180 120" class="item-svg">
      <g class="spr-wobble">
        <path d="M36 32 L54 32 L68 78 L140 78 L152 40 L58 40" fill="none" stroke="#cbd5e1" stroke-width="4" stroke-linejoin="round"/>
        <line x1="76" y1="40" x2="82" y2="78" stroke="#94a3b8" stroke-width="2"/>
        <line x1="100" y1="40" x2="104" y2="78" stroke="#94a3b8" stroke-width="2"/>
        <line x1="124" y1="40" x2="122" y2="78" stroke="#94a3b8" stroke-width="2"/>
        <line x1="62" y1="58" x2="146" y2="58" stroke="#b45309" stroke-width="2.5"/>
        <path d="M68 78 L58 92 L138 92" fill="none" stroke="#94a3b8" stroke-width="4"/>
        <circle cx="64" cy="98" r="9" fill="#334155" stroke="#f97316" stroke-width="2.5"/>
        <circle cx="132" cy="98" r="9" fill="#334155" stroke="#94a3b8" stroke-width="2.5"/>
        <rect x="28" y="28" width="14" height="8" rx="3" fill="#ef4444"/>
      </g>
    </svg>`,

  plastic_tricycle: () => `
    <svg viewBox="0 0 180 120" class="item-svg">
      <g class="spr-drive">
        <line x1="56" y1="88" x2="104" y2="68" stroke="#ef4444" stroke-width="6" stroke-linecap="round"/>
        <line x1="104" y1="68" x2="122" y2="40" stroke="#38bdf8" stroke-width="6" stroke-linecap="round"/>
        <line x1="112" y1="38" x2="134" y2="38" stroke="#fbbf24" stroke-width="6" stroke-linecap="round"/>
        <rect x="66" y="60" width="24" height="10" rx="5" fill="#fbbf24"/>
        <circle cx="52" cy="92" r="14" fill="#0f172a" stroke="#fbbf24" stroke-width="4"/>
        <circle cx="128" cy="86" r="20" fill="#0f172a" stroke="#22c55e" stroke-width="4"/>
        <circle cx="128" cy="86" r="6" fill="#fde047"/>
      </g>
    </svg>`,

  peugeot_206: () => carSvg({ body: "#64748b", body2: "#475569", glow: "#94a3b8", smoke: true, label: "206" }),
  peugeot_308: () => carSvg({ body: "#2563eb", body2: "#1d4ed8", glow: "#38bdf8", label: "308" }),

  hk_minibus: () => `
    <svg viewBox="0 0 180 120" class="item-svg">
      <ellipse cx="90" cy="106" rx="68" ry="8" fill="#ef4444" opacity="0.3" class="spr-pulse"/>
      <g class="spr-drive">
        <!-- Classic Cream Body & Red Roof -->
        <rect x="20" y="34" width="140" height="58" rx="12" fill="#fef3c7" stroke="#f59e0b" stroke-width="2"/>
        <path d="M20 46 Q20 34 32 34 L148 34 Q160 34 160 46 L160 52 L20 52 Z" fill="#dc2626"/>
        <rect x="20" y="72" width="140" height="12" fill="#dc2626"/>
        <!-- Windows -->
        <rect x="30" y="54" width="26" height="15" rx="3" fill="#0ea5e9"/>
        <rect x="62" y="54" width="26" height="15" rx="3" fill="#0ea5e9"/>
        <rect x="94" y="54" width="26" height="15" rx="3" fill="#0ea5e9"/>
        <rect x="126" y="54" width="26" height="16" rx="3" fill="#38bdf8"/>
        <!-- 5 Dashboard Phones glowing -->
        <g class="spr-twinkle">
          <rect x="128" y="65" width="3" height="5" fill="#00f0ff"/>
          <rect x="133" y="65" width="3" height="5" fill="#4ade80"/>
          <rect x="138" y="65" width="3" height="5" fill="#fbbf24"/>
          <rect x="143" y="65" width="3" height="5" fill="#ff2a85"/>
          <rect x="148" y="65" width="3" height="5" fill="#fff"/>
        </g>
        <!-- Destination Sign -->
        <rect x="64" y="24" width="52" height="12" rx="3" fill="#16a34a" stroke="#fef08a" stroke-width="1.5"/>
        <text x="90" y="33" text-anchor="middle" font-size="8" font-weight="900" fill="#fff">旺角 · 80KM</text>
        <circle cx="48" cy="93" r="13" fill="#0f172a" stroke="#cbd5e1" stroke-width="3"/>
        <circle cx="134" cy="93" r="13" fill="#0f172a" stroke="#cbd5e1" stroke-width="3"/>
      </g>
    </svg>`,

  banana_kart: () => `
    <svg viewBox="0 0 180 120" class="item-svg">
      <ellipse cx="90" cy="105" rx="58" ry="7" fill="#fbbf24" opacity="0.32"/>
      <g class="spr-drive">
        <path d="M26 78 Q90 96 156 68 Q138 96 90 98 Q46 98 26 78 Z" fill="#facc15" stroke="#ca8a04" stroke-width="2.5"/>
        <rect x="76" y="56" width="28" height="22" rx="6" fill="#ef4444"/>
        <line x1="116" y1="74" x2="128" y2="54" stroke="#cbd5e1" stroke-width="4"/>
        <circle cx="130" cy="52" r="7" fill="none" stroke="#0f172a" stroke-width="3"/>
        <circle cx="52" cy="94" r="13" fill="#0f172a" stroke="#fde047" stroke-width="3"/>
        <circle cx="130" cy="94" r="13" fill="#0f172a" stroke="#fde047" stroke-width="3"/>
      </g>
    </svg>`,

  mini_cooper: () => carSvg({ body: "#dc2626", body2: "#991b1b", style: "mini", glow: "#fb7185", label: "MINI" }),
  tesla_model_3: () => carSvg({ body: "#f8fafc", body2: "#cbd5e1", trim: "#00f0ff", glow: "#00f0ff", label: "MODEL 3" }),
  tesla_model_y: () => carSvg({ body: "#1e3a8a", body2: "#1d4ed8", trim: "#38bdf8", glow: "#38bdf8", label: "MODEL Y" }),
  bmw_m3: () => carSvg({ body: "#16a34a", body2: "#15803d", trim: "#4ade80", glow: "#22c55e", style: "hyper", label: "M3" }),
  bmw_i8: () => carSvg({ body: "#0f172a", body2: "#00f0ff", trim: "#00f0ff", glow: "#00f0ff", style: "hyper", doorsUp: true, label: "i8" }),

  mini_ufo_drone: () => `
    <svg viewBox="0 0 180 120" class="item-svg">
      <g class="spr-float">
        <polygon points="74,74 106,74 126,112 54,112" fill="rgba(0,240,255,0.22)" class="spr-pulse"/>
        <ellipse cx="90" cy="58" rx="46" ry="15" fill="#334155" stroke="#00f0ff" stroke-width="2.5"/>
        <path d="M62 54 Q90 24 118 54 Z" fill="#38bdf8" opacity="0.85" stroke="#e0f2fe" stroke-width="2"/>
        <circle cx="62" cy="60" r="3.5" fill="#ff2a85" class="spr-twinkle"/>
        <circle cx="90" cy="63" r="3.5" fill="#fde047" class="spr-twinkle"/>
        <circle cx="118" cy="60" r="3.5" fill="#4ade80" class="spr-twinkle"/>
      </g>
    </svg>`,

  cybertruck: () => carSvg({ body: "#cbd5e1", body2: "#94a3b8", style: "cybertruck", glow: "#00f0ff", label: "CYBER" }),
  lotus_elise: () => carSvg({ body: "#eab308", body2: "#ca8a04", trim: "#fef08a", glow: "#fbbf24", style: "hyper", label: "ELISE" }),
  lotus_evija: () => carSvg({ body: "#10b981", body2: "#047857", trim: "#6ee7b7", glow: "#34d399", style: "hyper", label: "EVIJA" }),
  aston_vantage: () => carSvg({ body: "#065f46", body2: "#047857", trim: "#a7f3d0", glow: "#34d399", style: "hyper", label: "VANTAGE" }),
  aston_valkyrie: () => carSvg({ body: "#0ea5e9", body2: "#0284c7", trim: "#bae6fd", glow: "#00f0ff", style: "hyper", label: "VALKYRIE" }),
  rr_ghost: () => carSvg({ body: "#1e293b", body2: "#0f172a", trim: "#e2e8f0", glow: "#c084fc", style: "luxury", starlight: true, label: "GHOST" }),
  rr_phantom: () => carSvg({ body: "#312e81", body2: "#1e1b4b", trim: "#fde047", glow: "#fbbf24", style: "luxury", starlight: true, label: "PHANTOM" }),

  flying_saucer: () => `
    <svg viewBox="0 0 180 120" class="item-svg">
      <g class="spr-float">
        <polygon points="64,66 116,66 146,116 34,116" fill="rgba(52,211,153,0.28)" class="spr-pulse"/>
        <ellipse cx="90" cy="54" rx="66" ry="18" fill="#475569" stroke="#34d399" stroke-width="2.5"/>
        <path d="M52 48 Q90 12 128 48 Z" fill="#6ee7b7" opacity="0.82" stroke="#fff" stroke-width="2"/>
        <g class="spr-twinkle">
          <circle cx="44" cy="55" r="4" fill="#fde047"/>
          <circle cx="70" cy="60" r="4" fill="#00f0ff"/>
          <circle cx="90" cy="61" r="4" fill="#ff2a85"/>
          <circle cx="110" cy="60" r="4" fill="#00f0ff"/>
          <circle cx="136" cy="55" r="4" fill="#fde047"/>
        </g>
      </g>
    </svg>`,

  bugatti_veyron: () => carSvg({ body: "#1d4ed8", body2: "#0f172a", trim: "#60a5fa", glow: "#38bdf8", style: "hyper", label: "VEYRON" }),
  bugatti_chiron: () => carSvg({ body: "#0284c7", body2: "#0f172a", trim: "#00f0ff", glow: "#00f0ff", style: "hyper", label: "CHIRON" }),
  pagani_huayra: () => carSvg({ body: "#9333ea", body2: "#581c87", trim: "#f0abfc", glow: "#c084fc", style: "hyper", label: "HUAYRA" }),
  pagani_zonda_r: () => carSvg({ body: "#18181b", body2: "#fbbf24", trim: "#fde047", glow: "#fbbf24", style: "hyper", label: "ZONDA R" }),

  alien_mothership: () => `
    <svg viewBox="0 0 180 120" class="item-svg">
      <g class="spr-float">
        <polygon points="50,64 130,64 162,118 18,118" fill="rgba(192,132,252,0.28)" class="spr-pulse"/>
        <path d="M12 52 Q90 16 168 52 L152 68 Q90 78 28 68 Z" fill="#1e1b4b" stroke="#c084fc" stroke-width="2.5"/>
        <ellipse cx="90" cy="42" rx="44" ry="14" fill="#7c3aed" stroke="#00f0ff" stroke-width="2"/>
        <rect x="40" y="54" width="100" height="6" rx="3" fill="#00f0ff" class="spr-twinkle"/>
      </g>
    </svg>`,

  golden_toilet: () => `
    <svg viewBox="0 0 180 120" class="item-svg">
      <g class="spr-float">
        <path d="M74 92 L90 118 L106 92 Z" fill="#f97316" class="spr-flicker"/>
        <path d="M80 92 L90 112 L100 92 Z" fill="#fef08a" class="spr-flicker"/>
        <rect x="54" y="24" width="24" height="44" rx="5" fill="#fbbf24" stroke="#fef08a" stroke-width="2"/>
        <path d="M74 58 L126 58 Q126 86 96 86 L74 86 Z" fill="#f59e0b" stroke="#fef08a" stroke-width="2"/>
        <rect x="74" y="84" width="32" height="12" rx="4" fill="#d97706"/>
        <ellipse cx="100" cy="57" rx="24" ry="6" fill="#fef08a"/>
        <path d="M46 74 L58 62 L58 84 Z" fill="#ef4444"/>
        <path d="M134 74 L122 62 L122 84 Z" fill="#ef4444"/>
      </g>
    </svg>`,

  tropical_island: () => `
    <svg viewBox="0 0 180 120" class="item-svg">
      <ellipse cx="90" cy="96" rx="74" ry="14" fill="#0284c7" opacity="0.7"/>
      <path d="M36 92 Q90 66 144 92 Z" fill="#fde047" stroke="#f59e0b" stroke-width="2"/>
      <g class="spr-wobble" style="transform-origin: 96px 76px;">
        <path d="M96 78 Q102 52 90 32" stroke="#92400e" stroke-width="7" stroke-linecap="round" fill="none"/>
        <path d="M90 32 Q64 24 52 40 Q74 36 90 36" fill="#22c55e"/>
        <path d="M90 32 Q116 20 130 38 Q108 35 90 36" fill="#16a34a"/>
        <path d="M90 32 Q84 12 68 18 Q82 24 90 34" fill="#4ade80"/>
        <circle cx="88" cy="38" r="4" fill="#78350f"/>
        <circle cx="95" cy="39" r="4" fill="#78350f"/>
      </g>
      <circle cx="144" cy="24" r="11" fill="#fde047" class="spr-pulse"/>
    </svg>`,

  volcano_lair: () => `
    <svg viewBox="0 0 180 120" class="item-svg">
      <ellipse cx="90" cy="102" rx="72" ry="12" fill="#0369a1"/>
      <polygon points="32,98 72,26 108,26 148,98" fill="#1e293b" stroke="#475569" stroke-width="2"/>
      <path d="M72 26 Q90 36 108 26 L102 48 L92 38 L82 54 Z" fill="#f97316" class="spr-flicker"/>
      <circle cx="84" cy="16" r="6" fill="#fb7185" class="spr-rise"/>
      <circle cx="98" cy="14" r="4" fill="#fde047" class="spr-rise"/>
      <rect x="74" y="68" width="32" height="22" rx="4" fill="#0f172a" stroke="#00f0ff" stroke-width="2"/>
      <polygon points="40,100 48,88 54,100" fill="#94a3b8"/>
    </svg>`,

  hk_disneyland: () => `
    <svg viewBox="0 0 180 120" class="item-svg">
      <g class="spr-twinkle">
        <circle cx="38" cy="26" r="3" fill="#ff2a85"/>
        <circle cx="142" cy="24" r="3.5" fill="#00f0ff"/>
        <circle cx="132" cy="36" r="2.5" fill="#fde047"/>
      </g>
      <rect x="46" y="64" width="88" height="40" fill="#f8fafc" stroke="#93c5fd" stroke-width="2"/>
      <rect x="52" y="42" width="16" height="30" fill="#e0f2fe"/>
      <polygon points="50,42 60,18 70,42" fill="#3b82f6"/>
      <rect x="80" y="30" width="20" height="44" fill="#e0f2fe"/>
      <polygon points="78,30 90,6 102,30" fill="#ff2a85"/>
      <rect x="112" y="42" width="16" height="30" fill="#e0f2fe"/>
      <polygon points="110,42 120,18 130,42" fill="#3b82f6"/>
      <path d="M78 104 L78 82 Q90 72 102 82 L102 104 Z" fill="#1e3a8a"/>
    </svg>`,

  siumai_factory: () => `
    <svg viewBox="0 0 180 120" class="item-svg">
      <g class="spr-rise">
        <circle cx="54" cy="24" r="6" fill="#fff" opacity="0.6"/>
        <circle cx="82" cy="20" r="7" fill="#fff" opacity="0.5"/>
      </g>
      <rect x="46" y="30" width="16" height="28" fill="#64748b"/>
      <rect x="74" y="26" width="16" height="32" fill="#64748b"/>
      <rect x="28" y="54" width="124" height="48" rx="6" fill="#b45309" stroke="#fde047" stroke-width="2.2"/>
      <rect x="40" y="66" width="100" height="14" rx="4" fill="#0f172a"/>
      <circle cx="58" cy="73" r="5" fill="#facc15"/>
      <circle cx="78" cy="73" r="5" fill="#fb923c"/>
      <circle cx="98" cy="73" r="5" fill="#facc15"/>
      <circle cx="118" cy="73" r="5" fill="#fb923c"/>
      <text x="90" y="95" text-anchor="middle" font-size="9" font-weight="900" fill="#fef08a">∞ SIU MAI CO.</text>
    </svg>`,

  planet_mars: () => `
    <svg viewBox="0 0 180 120" class="item-svg">
      <g class="spr-float">
        <ellipse cx="90" cy="60" rx="68" ry="18" fill="none" stroke="#fde047" stroke-width="3" opacity="0.65" transform="rotate(-14 90 60)"/>
        <circle cx="90" cy="60" r="38" fill="#ea580c" stroke="#fb923c" stroke-width="2.5"/>
        <circle cx="76" cy="50" r="8" fill="#c2410c"/>
        <circle cx="106" cy="66" r="10" fill="#9a3412"/>
        <circle cx="88" cy="78" r="5" fill="#c2410c"/>
        <circle cx="144" cy="30" r="6" fill="#cbd5e1" class="spr-twinkle"/>
      </g>
    </svg>`
};
