// High-craft animated SVG sprites for all 32 Gadgets, Plushies, Apple Gear & Legendary Trophies

function appleDeviceSvg({ w, h, label, cameras = 2, pencil = false, laptop = false, glow = "#00f0ff" }) {
  if (laptop) {
    return `
      <svg viewBox="0 0 140 120" class="item-svg">
        <g class="spr-bob">
          <rect x="26" y="24" width="88" height="58" rx="6" fill="#0f172a" stroke="#cbd5e1" stroke-width="2.5"/>
          <rect x="31" y="29" width="78" height="48" rx="3" fill="url(#screenGrad)"/>
          <polygon points="14,84 126,84 134,94 6,94" fill="#cbd5e1"/>
          <text x="70" y="56" text-anchor="middle" font-size="10" font-weight="900" fill="#fff">${label}</text>
        </g>
        <defs><linearGradient id="screenGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0284c7"/><stop offset="100%" stop-color="${glow}"/></linearGradient></defs>
      </svg>`;
  }
  const x = (140 - w) / 2;
  const y = (120 - h) / 2;
  return `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-bob">
        <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="#0f172a" stroke="${glow}" stroke-width="2.5"/>
        <rect x="${x + 5}" y="${y + 6}" width="${w - 10}" height="${h - 12}" rx="6" fill="#1e293b"/>
        <circle cx="${x + 14}" cy="${y + 16}" r="3.5" fill="#00f0ff"/>
        ${cameras >= 2 ? `<circle cx="${x + 14}" cy="${y + 26}" r="3.5" fill="#38bdf8"/>` : ""}
        ${cameras >= 3 ? `<circle cx="${x + 24}" cy="${y + 21}" r="3.5" fill="#fbbf24"/>` : ""}
        <text x="70" y="${y + h / 2 + 6}" text-anchor="middle" font-size="9" font-weight="900" fill="#f8fafc">${label}</text>
        ${pencil ? `<line x1="${x + w + 8}" y1="${y + 6}" x2="${x + w + 8}" y2="${y + h - 6}" stroke="#f8fafc" stroke-width="4" stroke-linecap="round"/>` : ""}
      </g>
    </svg>`;
}

function plushSvg({ color, earColor, belly = "#fef3c7", glow = "#ff2a85", extra = "" }) {
  return `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-bounce">
        <circle cx="48" cy="30" r="14" fill="${earColor || color}"/>
        <circle cx="92" cy="30" r="14" fill="${earColor || color}"/>
        <ellipse cx="70" cy="80" rx="28" ry="24" fill="${color}" stroke="${glow}" stroke-width="1.8"/>
        <ellipse cx="70" cy="82" rx="16" ry="14" fill="${belly}"/>
        <circle cx="70" cy="48" r="24" fill="${color}"/>
        <circle cx="61" cy="46" r="3.8" fill="#0f172a"/><circle cx="79" cy="46" r="3.8" fill="#0f172a"/>
        <ellipse cx="70" cy="54" rx="5" ry="3.5" fill="#0f172a"/>
        ${extra}
      </g>
    </svg>`;
}

export const GADGET_SPRITES = {
  siumai: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-rise">
        <path d="M58 26 Q54 16 60 10" stroke="#e2e8f0" stroke-width="2.5" fill="none"/>
        <path d="M80 24 Q86 14 80 8" stroke="#e2e8f0" stroke-width="2.5" fill="none"/>
      </g>
      <g class="spr-bob">
        <line x1="70" y1="22" x2="70" y2="108" stroke="#fde68a" stroke-width="4" stroke-linecap="round"/>
        <path d="M44 48 L96 48 L88 86 L52 86 Z" fill="#facc15" stroke="#ca8a04" stroke-width="2"/>
        <circle cx="70" cy="48" r="12" fill="#f97316"/>
        <!-- Half-eaten bite mark -->
        <circle cx="92" cy="60" r="12" fill="#0a0f22"/>
      </g>
    </svg>`,

  gym_sock: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-rise">
        <path d="M48 26 Q42 14 52 8" stroke="#4ade80" stroke-width="3" fill="none"/>
        <path d="M74 22 Q82 12 72 6" stroke="#a3e635" stroke-width="3" fill="none"/>
      </g>
      <g class="spr-wobble">
        <path d="M56 30 L82 30 L82 72 L106 86 Q112 98 96 102 L58 88 L56 30 Z" fill="#e2e8f0" stroke="#84cc16" stroke-width="2.5"/>
        <rect x="56" y="38" width="26" height="6" fill="#ef4444"/>
        <rect x="56" y="48" width="26" height="6" fill="#3b82f6"/>
      </g>
    </svg>`,

  rubber_chicken: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-wobble">
        <ellipse cx="64" cy="82" rx="22" ry="26" fill="#facc15" stroke="#ca8a04" stroke-width="2"/>
        <rect x="58" y="36" width="14" height="32" rx="6" fill="#facc15"/>
        <circle cx="66" cy="34" r="14" fill="#fde047"/>
        <polygon points="78,30 100,24 84,40" fill="#ef4444"/>
        <circle cx="69" cy="30" r="4" fill="#fff"/><circle cx="70" cy="30" r="2" fill="#0f172a"/>
        <text x="102" y="24" font-size="11" font-weight="900" fill="#fb7185" class="spr-pulse">SQUAWK!</text>
      </g>
    </svg>`,

  whoopee_cushion: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-pulse">
        <ellipse cx="70" cy="64" rx="40" ry="34" fill="#ff2a85" stroke="#fbcfe8" stroke-width="2.5"/>
        <rect x="104" y="58" width="20" height="12" rx="4" fill="#be185d"/>
        <text x="70" y="68" text-anchor="middle" font-size="12" font-weight="900" fill="#fef08a">PFFFT!</text>
      </g>
    </svg>`,

  tsum_tsum: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-bounce">
        <ellipse cx="70" cy="84" rx="34" ry="18" fill="#38bdf8" stroke="#bae6fd" stroke-width="2"/>
        <ellipse cx="70" cy="60" rx="28" ry="16" fill="#fbbf24" stroke="#fef08a" stroke-width="2"/>
        <ellipse cx="70" cy="38" rx="22" ry="13" fill="#ff2a85" stroke="#fbcfe8" stroke-width="2"/>
        <circle cx="64" cy="38" r="2.5" fill="#0f172a"/><circle cx="76" cy="38" r="2.5" fill="#0f172a"/>
        <circle cx="62" cy="60" r="2.5" fill="#0f172a"/><circle cx="78" cy="60" r="2.5" fill="#0f172a"/>
      </g>
    </svg>`,

  fidget_spinner: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-spin-slow" style="transform-origin: 70px 60px;">
        <circle cx="70" cy="28" r="14" fill="#00f0ff" stroke="#fff" stroke-width="2"/>
        <circle cx="42" cy="78" r="14" fill="#ff2a85" stroke="#fff" stroke-width="2"/>
        <circle cx="98" cy="78" r="14" fill="#fbbf24" stroke="#fff" stroke-width="2"/>
        <circle cx="70" cy="60" r="16" fill="#1e293b" stroke="#cbd5e1" stroke-width="3"/>
      </g>
    </svg>`,

  pooh_plush: () => plushSvg({ color: "#facc15", earColor: "#eab308", belly: "#ef4444", glow: "#fbbf24" }),
  stitch_plush: () => plushSvg({ color: "#2563eb", earColor: "#60a5fa", belly: "#93c5fd", glow: "#00f0ff" }),
  alien_plush: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-bounce">
        <line x1="70" y1="24" x2="70" y2="12" stroke="#4ade80" stroke-width="4"/>
        <circle cx="70" cy="11" r="4" fill="#4ade80"/>
        <rect x="44" y="64" width="52" height="36" rx="10" fill="#2563eb"/>
        <ellipse cx="70" cy="46" rx="28" ry="22" fill="#4ade80"/>
        <circle cx="56" cy="44" r="5" fill="#fff"/><circle cx="56" cy="44" r="2.2" fill="#0f172a"/>
        <circle cx="70" cy="40" r="5" fill="#fff"/><circle cx="70" cy="40" r="2.2" fill="#0f172a"/>
        <circle cx="84" cy="44" r="5" fill="#fff"/><circle cx="84" cy="44" r="2.2" fill="#0f172a"/>
      </g>
    </svg>`,

  nokia_3310: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-bob">
        <rect x="44" y="14" width="52" height="92" rx="14" fill="#1e3a8a" stroke="#93c5fd" stroke-width="3"/>
        <rect x="52" y="26" width="36" height="24" rx="4" fill="#84cc16"/>
        <rect x="54" y="58" width="32" height="36" rx="6" fill="#cbd5e1"/>
        <text x="70" y="42" text-anchor="middle" font-size="9" font-weight="900" fill="#0f172a">3310</text>
      </g>
    </svg>`,

  tamagotchi: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-bounce">
        <ellipse cx="70" cy="64" rx="34" ry="42" fill="#ff2a85" stroke="#fbcfe8" stroke-width="3"/>
        <rect x="48" y="40" width="44" height="34" rx="6" fill="#a3e635" stroke="#0f172a" stroke-width="2"/>
        <rect x="64" y="52" width="12" height="10" fill="#0f172a" class="spr-pulse"/>
        <circle cx="54" cy="86" r="4" fill="#fde047"/><circle cx="70" cy="90" r="4" fill="#fde047"/><circle cx="86" cy="86" r="4" fill="#fde047"/>
      </g>
    </svg>`,

  linabell_plush: () => plushSvg({ color: "#f9a8d4", earColor: "#f472b6", belly: "#fff1f2", glow: "#ff2a85", extra: `<circle cx="104" cy="78" r="10" fill="rgba(0,240,255,0.3)" stroke="#fde047" stroke-width="3"/>` }),
  duffy_duo: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-bounce">
        <circle cx="48" cy="60" r="24" fill="#d97706"/><circle cx="34" cy="40" r="8" fill="#d97706"/><circle cx="62" cy="40" r="8" fill="#d97706"/>
        <circle cx="92" cy="60" r="24" fill="#f472b6"/><circle cx="78" cy="40" r="8" fill="#f472b6"/><circle cx="106" cy="40" r="8" fill="#f472b6"/>
        <circle cx="44" cy="58" r="2.6" fill="#0f172a"/><circle cx="54" cy="58" r="2.6" fill="#0f172a"/>
        <circle cx="88" cy="58" r="2.6" fill="#0f172a"/><circle cx="98" cy="58" r="2.6" fill="#0f172a"/>
      </g>
    </svg>`,
  lotso_bear: () => plushSvg({ color: "#be185d", earColor: "#9d174d", belly: "#fbcfe8", glow: "#ff2a85" }),

  airpods: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-float">
        <rect x="38" y="34" width="64" height="58" rx="18" fill="#f8fafc" stroke="#38bdf8" stroke-width="2.5"/>
        <line x1="38" y1="54" x2="102" y2="54" stroke="#cbd5e1" stroke-width="2"/>
        <circle cx="70" cy="66" r="3.5" fill="#22c55e" class="spr-pulse"/>
      </g>
    </svg>`,

  switch_lite: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-bob">
        <rect x="14" y="36" width="112" height="48" rx="14" fill="#22d3ee" stroke="#e0f2fe" stroke-width="2.5"/>
        <rect x="38" y="42" width="64" height="36" rx="4" fill="#0f172a"/>
        <circle cx="26" cy="54" r="5" fill="#f8fafc"/><circle cx="114" cy="64" r="5" fill="#f8fafc"/>
        <text x="70" y="64" text-anchor="middle" font-size="10" font-weight="900" fill="#00f0ff">GAME ON</text>
      </g>
    </svg>`,

  ipad_mini: () => appleDeviceSvg({ w: 58, h: 78, label: "iPad mini", cameras: 1, glow: "#38bdf8" }),
  ipad_air: () => appleDeviceSvg({ w: 68, h: 86, label: "iPad Air", cameras: 1, pencil: true, glow: "#c084fc" }),
  baymax_plush: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-breathe">
        <ellipse cx="70" cy="76" rx="36" ry="32" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2"/>
        <ellipse cx="70" cy="36" rx="22" ry="15" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2"/>
        <circle cx="60" cy="36" r="3.5" fill="#0f172a"/><circle cx="80" cy="36" r="3.5" fill="#0f172a"/>
        <line x1="60" y1="36" x2="80" y2="36" stroke="#0f172a" stroke-width="2"/>
      </g>
    </svg>`,
  iphone_16: () => appleDeviceSvg({ w: 48, h: 88, label: "16", cameras: 2, glow: "#38bdf8" }),
  iphone_16_pro_max: () => appleDeviceSvg({ w: 54, h: 92, label: "16 PRO", cameras: 3, glow: "#fbbf24" }),
  ipad_pro_13: () => appleDeviceSvg({ w: 80, h: 92, label: "PRO 13\"", cameras: 3, pencil: true, glow: "#00f0ff" }),
  macbook_air: () => appleDeviceSvg({ w: 0, h: 0, label: "MAC AIR", laptop: true, glow: "#38bdf8" }),
  macbook_pro_m4: () => appleDeviceSvg({ w: 0, h: 0, label: "M4 MAX", laptop: true, glow: "#ff2a85" }),

  vision_pro: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-float">
        <path d="M22 46 Q70 30 118 46 Q124 72 98 80 Q80 84 70 72 Q60 84 42 80 Q16 72 22 46 Z" fill="#0f172a" stroke="#e2e8f0" stroke-width="3"/>
        <path d="M30 50 Q70 38 110 50" stroke="#00f0ff" stroke-width="3" fill="none" class="spr-pulse"/>
      </g>
    </svg>`,

  time_machine: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-float">
        <circle cx="70" cy="60" r="38" fill="#0f172a" stroke="#00f0ff" stroke-width="3" stroke-dasharray="10 6" class="spr-spin-slow"/>
        <circle cx="70" cy="60" r="24" fill="#312e81" stroke="#fbbf24" stroke-width="3"/>
        <line x1="70" y1="60" x2="70" y2="42" stroke="#fde047" stroke-width="3" stroke-linecap="round"/>
        <line x1="70" y1="60" x2="84" y2="66" stroke="#ff2a85" stroke-width="3" stroke-linecap="round"/>
      </g>
    </svg>`,

  red_pen: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-float">
        <g transform="rotate(-32 70 60)">
          <rect x="28" y="50" width="76" height="18" rx="6" fill="#dc2626" stroke="#fde047" stroke-width="2.5"/>
          <polygon points="104,50 124,59 104,68" fill="#fef08a"/>
          <rect x="44" y="46" width="28" height="4" fill="#fbbf24"/>
        </g>
        <text x="98" y="34" font-size="14" font-weight="900" fill="#fde047" class="spr-pulse">100%</text>
      </g>
    </svg>`,

  emperor_crown: () => `
    <svg viewBox="0 0 140 120" class="item-svg">
      <g class="spr-float">
        <circle cx="70" cy="60" r="46" fill="rgba(251,191,36,0.2)" class="spr-pulse"/>
        <path d="M26 84 L34 36 L56 58 L70 22 L84 58 L106 36 L114 84 Z" fill="#fbbf24" stroke="#fef08a" stroke-width="3" stroke-linejoin="round"/>
        <rect x="26" y="82" width="88" height="14" rx="5" fill="#f59e0b" stroke="#fef08a" stroke-width="2"/>
        <circle cx="70" cy="54" r="6" fill="#ff2a85"/>
        <circle cx="48" cy="68" r="4.5" fill="#00f0ff"/>
        <circle cx="92" cy="68" r="4.5" fill="#00f0ff"/>
        <text x="18" y="28" font-size="16" fill="#fde047" class="spr-twinkle">✦</text>
        <text x="110" y="28" font-size="16" fill="#00f0ff" class="spr-twinkle">✦</text>
      </g>
    </svg>`
};
