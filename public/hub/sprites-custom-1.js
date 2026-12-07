// Studio-grade, deeply-shaded multi-layer animated SVG illustrations for custom collectibles (Part 1: Plushies, Silly Items & Creatures)

export const CUSTOM_SPRITES_PART1 = {
  gym_sock: () => `
    <svg viewBox="0 0 180 150" class="item-svg">
      <defs>
        <linearGradient id="sockFabric" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#f8fafc"/><stop offset="60%" stop-color="#cbd5e1"/><stop offset="100%" stop-color="#94a3b8"/>
        </linearGradient>
        <radialGradient id="stinkGlow" cx="50%" cy="45%" r="50%">
          <stop offset="0%" stop-color="#a3e635" stop-opacity="0.55"/><stop offset="100%" stop-color="#22c55e" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <circle cx="92" cy="72" r="64" fill="url(#stinkGlow)" class="spr-pulse"/>
      <!-- Rising green stink fumes & dizzy flies -->
      <g class="spr-rise" stroke-linecap="round" fill="none">
        <path d="M58 46 Q46 30 62 18 Q72 10 64 4" stroke="#84cc16" stroke-width="4" opacity="0.85"/>
        <path d="M90 36 Q104 22 90 10" stroke="#4ade80" stroke-width="3.5" opacity="0.85"/>
        <path d="M126 54 Q138 38 124 24" stroke="#a3e635" stroke-width="3" opacity="0.75"/>
        <circle cx="44" cy="30" r="2.6" fill="#0f172a"/><circle cx="136" cy="40" r="2.6" fill="#0f172a"/>
      </g>
      <g class="spr-wobble">
        <!-- Ribbed cuff -->
        <path d="M62 34 L102 34 L104 86 L138 106 Q148 118 134 130 Q116 138 90 124 L66 112 Q56 106 60 92 Z"
              fill="url(#sockFabric)" stroke="#475569" stroke-width="2.5" stroke-linejoin="round"/>
        <!-- Athletic stripes -->
        <rect x="63" y="44" width="39" height="7" rx="1" fill="#dc2626"/>
        <rect x="63" y="55" width="39" height="5" rx="1" fill="#1d4ed8"/>
        <rect x="63" y="64" width="39" height="5" rx="1" fill="#dc2626"/>
        <!-- Heel & toe patch + grime blotches -->
        <path d="M60 92 Q78 96 80 116 L64 110 Z" fill="#94a3b8" opacity="0.75"/>
        <path d="M124 98 Q146 110 134 130 Q122 134 114 128 Q126 116 124 98 Z" fill="#64748b" opacity="0.85"/>
        <ellipse cx="92" cy="98" rx="11" ry="6" fill="#65a30d" opacity="0.55"/>
        <ellipse cx="114" cy="116" rx="8" ry="4.5" fill="#84cc16" opacity="0.5"/>
        <!-- Cuff ribbing -->
        <line x1="72" y1="35" x2="72" y2="43" stroke="#94a3b8" stroke-width="2"/>
        <line x1="82" y1="35" x2="82" y2="43" stroke="#94a3b8" stroke-width="2"/>
        <line x1="92" y1="35" x2="92" y2="43" stroke="#94a3b8" stroke-width="2"/>
      </g>
    </svg>`,

  rubber_chicken: () => `
    <svg viewBox="0 0 180 150" class="item-svg">
      <defs>
        <radialGradient id="chickBody" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stop-color="#fef08a"/><stop offset="55%" stop-color="#facc15"/><stop offset="100%" stop-color="#ca8a04"/>
        </radialGradient>
        <linearGradient id="chickBeak" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#fb7185"/><stop offset="100%" stop-color="#be123c"/>
        </linearGradient>
      </defs>
      <ellipse cx="78" cy="136" rx="34" ry="8" fill="#000" opacity="0.4"/>
      <g class="spr-wobble">
        <!-- Sonic shockwaves -->
        <path d="M126 36 Q138 46 128 58" fill="none" stroke="#ff2a85" stroke-width="3" stroke-linecap="round" class="spr-pulse"/>
        <path d="M138 28 Q154 46 140 66" fill="none" stroke="#fde047" stroke-width="2.5" stroke-linecap="round" class="spr-pulse"/>
        <!-- Feet -->
        <path d="M68 122 L62 134 M68 122 L74 134 M88 122 L84 134 M88 122 L96 134" stroke="#d97706" stroke-width="4" stroke-linecap="round"/>
        <!-- Plump rubber torso + wing -->
        <ellipse cx="78" cy="100" rx="28" ry="30" fill="url(#chickBody)" stroke="#a16207" stroke-width="2.2"/>
        <path d="M54 92 Q42 104 54 114 Q64 106 60 94 Z" fill="#eab308" stroke="#a16207" stroke-width="1.8"/>
        <!-- Glossy highlight on belly -->
        <ellipse cx="68" cy="90" rx="7" ry="12" fill="#fff" opacity="0.35" transform="rotate(-18 68 90)"/>
        <!-- Long rubber neck -->
        <path d="M68 74 Q66 52 74 42 L88 44 Q86 58 88 74 Z" fill="url(#chickBody)" stroke="#a16207" stroke-width="2"/>
        <!-- Red comb -->
        <path d="M68 24 Q72 10 80 18 Q86 8 92 20 Q96 14 96 26 Z" fill="#ef4444" stroke="#991b1b" stroke-width="1.5"/>
        <!-- Head -->
        <circle cx="84" cy="38" r="18" fill="url(#chickBody)" stroke="#a16207" stroke-width="2"/>
        <!-- Wide screaming beak -->
        <path d="M98 30 L124 22 L106 40 Z" fill="#f97316" stroke="#9a3412" stroke-width="1.5"/>
        <path d="M96 42 L122 52 L104 40 Z" fill="#ea580c" stroke="#9a3412" stroke-width="1.5"/>
        <path d="M100 34 L118 37 L101 44 Z" fill="url(#chickBeak)"/>
        <!-- Panicked googly eye -->
        <circle cx="88" cy="33" r="7.5" fill="#fff" stroke="#0f172a" stroke-width="1.8"/>
        <circle cx="90" cy="33" r="3" fill="#0f172a"/>
        <circle cx="91" cy="31.5" r="1.1" fill="#fff"/>
      </g>
    </svg>`,

  cardboard_fort: () => `
    <svg viewBox="0 0 180 150" class="item-svg">
      <defs>
        <linearGradient id="boxFront" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#d97706"/><stop offset="100%" stop-color="#92400e"/>
        </linearGradient>
        <linearGradient id="boxSide" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#b45309"/><stop offset="100%" stop-color="#78350f"/>
        </linearGradient>
        <radialGradient id="fortGlow" cx="50%" cy="65%" r="45%">
          <stop offset="0%" stop-color="#fef08a"/><stop offset="100%" stop-color="#f59e0b" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <ellipse cx="90" cy="134" rx="68" ry="10" fill="#000" opacity="0.45"/>
      <g class="spr-bob">
        <!-- Flagpole -->
        <line x1="132" y1="16" x2="132" y2="54" stroke="#cbd5e1" stroke-width="3"/>
        <path d="M132 18 L160 26 L132 36 Z" fill="#ff2a85" stroke="#fbcfe8" stroke-width="1.5" class="spr-wobble"/>
        <!-- Side 3D wall -->
        <polygon points="134,54 156,42 156,120 134,132" fill="url(#boxSide)" stroke="#451a03" stroke-width="2"/>
        <!-- Main crenellated cardboard battlements -->
        <path d="M26 52 L26 38 L44 38 L44 50 L62 50 L62 38 L82 38 L82 50 L100 50 L100 38 L118 38 L118 50 L134 50 L134 132 L26 132 Z"
              fill="url(#boxFront)" stroke="#fde68a" stroke-width="2" stroke-linejoin="round"/>
        <!-- Packing tape strips -->
        <rect x="26" y="72" width="108" height="8" fill="#fef3c7" opacity="0.35"/>
        <rect x="108" y="50" width="10" height="36" fill="#fef3c7" opacity="0.32" transform="rotate(-12 112 68)"/>
        <!-- Cozy doorway with warm lantern glow -->
        <path d="M60 132 L60 88 Q80 74 100 88 L100 132 Z" fill="#291507" stroke="#fbbf24" stroke-width="2"/>
        <ellipse cx="80" cy="112" rx="18" ry="18" fill="url(#fortGlow)" class="spr-pulse"/>
        <!-- Cutout windows -->
        <rect x="36" y="64" width="16" height="16" rx="2" fill="#fef08a" stroke="#451a03" stroke-width="2"/>
        <rect x="108" y="64" width="16" height="16" rx="2" fill="#fef08a" stroke="#451a03" stroke-width="2"/>
        <!-- Hand-drawn sign -->
        <rect x="52" y="54" width="56" height="15" rx="3" fill="#fef9c3" stroke="#78350f" stroke-width="1.5"/>
        <text x="80" y="65" text-anchor="middle" font-size="8.5" font-weight="900" fill="#7c2d12">VIP FORT</text>
      </g>
    </svg>`,

  tsum_tsum: () => `
    <svg viewBox="0 0 180 150" class="item-svg">
      <defs>
        <radialGradient id="tsumBlue" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#60a5fa"/><stop offset="100%" stop-color="#1d4ed8"/></radialGradient>
        <radialGradient id="tsumGold" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#fef08a"/><stop offset="100%" stop-color="#eab308"/></radialGradient>
        <radialGradient id="tsumBlack" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#475569"/><stop offset="100%" stop-color="#0f172a"/></radialGradient>
      </defs>
      <g class="spr-bob">
        <!-- Gold keychain ring & chain -->
        <circle cx="90" cy="18" r="11" fill="none" stroke="#fbbf24" stroke-width="4"/>
        <line x1="90" y1="29" x2="90" y2="42" stroke="#fde047" stroke-width="3.5"/>
        <!-- Bottom Plush Bean: Stitch Blue -->
        <ellipse cx="90" cy="112" rx="50" ry="22" fill="url(#tsumBlue)" stroke="#93c5fd" stroke-width="2"/>
        <ellipse cx="44" cy="108" rx="14" ry="7" fill="#3b82f6" transform="rotate(-18 44 108)"/>
        <ellipse cx="136" cy="108" rx="14" ry="7" fill="#3b82f6" transform="rotate(18 136 108)"/>
        <ellipse cx="76" cy="112" rx="7" ry="5" fill="#bfdbfe"/><ellipse cx="104" cy="112" rx="7" ry="5" fill="#bfdbfe"/>
        <circle cx="76" cy="112" r="3" fill="#0f172a"/><circle cx="104" cy="112" r="3" fill="#0f172a"/>
        <ellipse cx="90" cy="116" rx="5.5" ry="3.8" fill="#1e3a8a"/>
        <!-- Middle Plush Bean: Pooh Yellow -->
        <ellipse cx="90" cy="82" rx="40" ry="18" fill="url(#tsumGold)" stroke="#fef08a" stroke-width="2"/>
        <circle cx="64" cy="66" r="7" fill="#eab308"/><circle cx="116" cy="66" r="7" fill="#eab308"/>
        <circle cx="79" cy="82" r="3" fill="#0f172a"/><circle cx="101" cy="82" r="3" fill="#0f172a"/>
        <ellipse cx="90" cy="86" rx="4.5" ry="3" fill="#451a03"/>
        <ellipse cx="70" cy="86" rx="4.5" ry="2.5" fill="#fb7185" opacity="0.5"/>
        <ellipse cx="110" cy="86" rx="4.5" ry="2.5" fill="#fb7185" opacity="0.5"/>
        <!-- Top Plush Bean: Classic Mouse -->
        <circle cx="64" cy="40" r="10" fill="url(#tsumBlack)"/><circle cx="116" cy="40" r="10" fill="url(#tsumBlack)"/>
        <ellipse cx="90" cy="54" rx="31" ry="15" fill="url(#tsumBlack)" stroke="#94a3b8" stroke-width="1.5"/>
        <ellipse cx="90" cy="57" rx="19" ry="10" fill="#ffe4c4"/>
        <circle cx="83" cy="54" r="2.8" fill="#0f172a"/><circle cx="97" cy="54" r="2.8" fill="#0f172a"/>
        <ellipse cx="90" cy="59" rx="4" ry="2.5" fill="#0f172a"/>
      </g>
    </svg>`,

  pet_rock: () => `
    <svg viewBox="0 0 180 150" class="item-svg">
      <defs>
        <radialGradient id="rockGrad" cx="35%" cy="30%" r="72%">
          <stop offset="0%" stop-color="#cbd5e1"/><stop offset="48%" stop-color="#64748b"/><stop offset="100%" stop-color="#1e293b"/>
        </radialGradient>
        <radialGradient id="googlyDome" cx="35%" cy="30%" r="65%">
          <stop offset="0%" stop-color="#ffffff"/><stop offset="80%" stop-color="#e2e8f0"/><stop offset="100%" stop-color="#94a3b8"/>
        </radialGradient>
      </defs>
      <ellipse cx="90" cy="128" rx="58" ry="11" fill="#000" opacity="0.48"/>
      <g class="spr-bob">
        <!-- Sculpted granite boulder -->
        <path d="M32 104 Q24 66 56 44 Q92 26 130 48 Q154 70 144 108 Q126 128 88 128 Q46 128 32 104 Z"
              fill="url(#rockGrad)" stroke="#94a3b8" stroke-width="2"/>
        <!-- Mineral speckles -->
        <circle cx="52" cy="96" r="3" fill="#334155"/><circle cx="126" cy="98" r="3.5" fill="#334155"/>
        <circle cx="64" cy="48" r="2.5" fill="#e2e8f0" opacity="0.5"/><circle cx="118" cy="56" r="2" fill="#e2e8f0" opacity="0.5"/>
        <!-- Cute red pet collar + gold tag -->
        <path d="M40 112 Q90 128 140 112" fill="none" stroke="#ef4444" stroke-width="7" stroke-linecap="round"/>
        <circle cx="90" cy="126" r="7" fill="#fbbf24" stroke="#fef08a" stroke-width="1.8"/>
        <!-- Giant glossy 3D googly eyes -->
        <circle cx="72" cy="76" r="17" fill="url(#googlyDome)" stroke="#0f172a" stroke-width="2.2"/>
        <circle cx="110" cy="74" r="16" fill="url(#googlyDome)" stroke="#0f172a" stroke-width="2.2"/>
        <g class="spr-wobble">
          <circle cx="76" cy="80" r="7.5" fill="#020617"/><circle cx="78" cy="77" r="2.5" fill="#fff"/>
          <circle cx="105" cy="70" r="7" fill="#020617"/><circle cx="107" cy="67" r="2.5" fill="#fff"/>
        </g>
        <path d="M82 98 Q91 106 100 98" fill="none" stroke="#0f172a" stroke-width="3" stroke-linecap="round"/>
      </g>
    </svg>`,

  plastic_tricycle: () => `
    <svg viewBox="0 0 180 150" class="item-svg">
      <defs>
        <linearGradient id="trikeRed" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ff4d6d"/><stop offset="100%" stop-color="#b91c1c"/></linearGradient>
        <linearGradient id="trikeYel" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fef08a"/><stop offset="100%" stop-color="#d97706"/></linearGradient>
      </defs>
      <ellipse cx="90" cy="132" rx="64" ry="9" fill="#000" opacity="0.4"/>
      <g class="spr-drive">
        <!-- Rear wheels -->
        <circle cx="46" cy="110" r="20" fill="#0f172a" stroke="#64748b" stroke-width="3"/>
        <circle cx="46" cy="110" r="10" fill="url(#trikeYel)"/>
        <!-- Frame -->
        <path d="M46 110 L76 82 L120 68 L136 102" fill="none" stroke="url(#trikeRed)" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
        <!-- Molded plastic seat -->
        <path d="M52 70 Q66 64 88 76 L80 86 Q60 88 50 78 Z" fill="url(#trikeYel)" stroke="#92400e" stroke-width="2"/>
        <!-- Handlebars + streamers -->
        <line x1="120" y1="68" x2="114" y2="38" stroke="#e2e8f0" stroke-width="6" stroke-linecap="round"/>
        <line x1="98" y1="36" x2="132" y2="36" stroke="#38bdf8" stroke-width="7" stroke-linecap="round"/>
        <path d="M96 36 Q78 44 72 56 M96 38 Q82 52 80 62" stroke="#ff2a85" stroke-width="3" fill="none" class="spr-wobble"/>
        <!-- Big front wheel + pedals -->
        <circle cx="136" cy="102" r="27" fill="#0f172a" stroke="#94a3b8" stroke-width="3.5"/>
        <circle cx="136" cy="102" r="15" fill="#22c55e" stroke="#86efac" stroke-width="2"/>
        <circle cx="136" cy="102" r="5" fill="#fef08a"/>
        <rect x="122" y="114" width="12" height="5" rx="2" fill="#fde047"/>
      </g>
    </svg>`,

  pooh_plush: () => `
    <svg viewBox="0 0 180 150" class="item-svg">
      <defs>
        <radialGradient id="poohFur" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#fde047"/><stop offset="65%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#b45309"/></radialGradient>
        <linearGradient id="poohShirt" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ef4444"/><stop offset="100%" stop-color="#991b1b"/></linearGradient>
      </defs>
      <ellipse cx="90" cy="136" rx="52" ry="9" fill="#000" opacity="0.4"/>
      <g class="spr-bounce">
        <!-- Ears -->
        <circle cx="62" cy="30" r="14" fill="url(#poohFur)" stroke="#92400e" stroke-width="2"/>
        <circle cx="118" cy="30" r="14" fill="url(#poohFur)" stroke="#92400e" stroke-width="2"/>
        <!-- Chubby body + feet -->
        <ellipse cx="90" cy="100" rx="36" ry="34" fill="url(#poohFur)" stroke="#92400e" stroke-width="2"/>
        <ellipse cx="66" cy="128" rx="14" ry="10" fill="url(#poohFur)" stroke="#92400e" stroke-width="2"/>
        <ellipse cx="114" cy="128" rx="14" ry="10" fill="url(#poohFur)" stroke="#92400e" stroke-width="2"/>
        <!-- Iconic Red Cropped Shirt -->
        <path d="M56 80 Q90 72 124 80 L128 104 Q90 112 52 104 Z" fill="url(#poohShirt)" stroke="#fca5a5" stroke-width="1.5"/>
        <!-- Head -->
        <ellipse cx="90" cy="54" rx="31" ry="27" fill="url(#poohFur)" stroke="#92400e" stroke-width="2"/>
        <ellipse cx="90" cy="63" rx="16" ry="11" fill="#fef08a"/>
        <circle cx="77" cy="51" r="4" fill="#0f172a"/><circle cx="78" cy="49.5" r="1.4" fill="#fff"/>
        <circle cx="103" cy="51" r="4" fill="#0f172a"/><circle cx="104" cy="49.5" r="1.4" fill="#fff"/>
        <ellipse cx="90" cy="59" rx="6" ry="4" fill="#291507"/>
        <path d="M82 67 Q90 73 98 67" fill="none" stroke="#451a03" stroke-width="2.2" stroke-linecap="round"/>
        <!-- Glowing Hunny Pot -->
        <ellipse cx="132" cy="108" rx="19" ry="18" fill="#d97706" stroke="#fde68a" stroke-width="2"/>
        <ellipse cx="132" cy="92" rx="14" ry="5" fill="#facc15"/>
        <path d="M122 95 Q124 108 128 96 Q134 112 138 96" fill="#fde047"/>
        <text x="132" y="116" text-anchor="middle" font-size="8" font-weight="900" fill="#451a03">HUNNY</text>
      </g>
    </svg>`,

  stitch_plush: () => `
    <svg viewBox="0 0 180 150" class="item-svg">
      <defs>
        <radialGradient id="stitchBlue" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#3b82f6"/><stop offset="65%" stop-color="#1d4ed8"/><stop offset="100%" stop-color="#1e3a8a"/></radialGradient>
        <linearGradient id="stitchEar" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f472b6"/><stop offset="100%" stop-color="#db2777"/></linearGradient>
      </defs>
      <ellipse cx="90" cy="136" rx="48" ry="8" fill="#000" opacity="0.4"/>
      <g class="spr-bounce">
        <!-- Giant Notched Alien Koala Ears -->
        <path d="M58 50 Q16 24 22 52 Q30 74 62 66 Z" fill="url(#stitchBlue)" stroke="#93c5fd" stroke-width="2"/>
        <path d="M54 52 Q28 36 30 52 Q36 64 56 62 Z" fill="url(#stitchEar)"/>
        <path d="M122 50 Q164 24 158 52 Q150 74 118 66 Z" fill="url(#stitchBlue)" stroke="#93c5fd" stroke-width="2"/>
        <path d="M126 52 Q152 36 150 52 Q144 64 124 62 Z" fill="url(#stitchEar)"/>
        <!-- Body + Turquoise Belly -->
        <ellipse cx="90" cy="102" rx="34" ry="30" fill="url(#stitchBlue)" stroke="#60a5fa" stroke-width="2"/>
        <ellipse cx="90" cy="105" rx="22" ry="20" fill="#7dd3fc"/>
        <!-- Head -->
        <ellipse cx="90" cy="58" rx="34" ry="28" fill="url(#stitchBlue)" stroke="#60a5fa" stroke-width="2"/>
        <ellipse cx="73" cy="56" rx="12" ry="13" fill="#bae6fd"/><ellipse cx="107" cy="56" rx="12" ry="13" fill="#bae6fd"/>
        <ellipse cx="75" cy="57" rx="7.5" ry="9" fill="#020617"/><circle cx="77" cy="53" r="2.8" fill="#fff"/>
        <ellipse cx="105" cy="57" rx="7.5" ry="9" fill="#020617"/><circle cx="107" cy="53" r="2.8" fill="#fff"/>
        <ellipse cx="90" cy="64" rx="9" ry="6.5" fill="#172554"/>
        <!-- Eating homework sheet! -->
        <rect x="108" y="84" width="34" height="28" rx="3" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.5" transform="rotate(12 124 98)"/>
        <text x="124" y="99" text-anchor="middle" font-size="7" font-weight="900" fill="#dc2626" transform="rotate(12 124 98)">ENG HW</text>
      </g>
    </svg>`,

  alien_plush: () => `
    <svg viewBox="0 0 180 150" class="item-svg">
      <defs>
        <radialGradient id="lgmGreen" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#bef264"/><stop offset="60%" stop-color="#65a30d"/><stop offset="100%" stop-color="#3f6212"/></radialGradient>
        <linearGradient id="lgmSuit" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#1d4ed8"/></linearGradient>
      </defs>
      <!-- Descending Metallic Arcade Claw -->
      <g class="spr-bob">
        <line x1="90" y1="0" x2="90" y2="18" stroke="#cbd5e1" stroke-width="4"/>
        <path d="M72 28 Q90 12 108 28" fill="none" stroke="#94a3b8" stroke-width="4" stroke-linecap="round"/>
      </g>
      <g class="spr-bounce">
        <!-- Antenna & pointy ears -->
        <line x1="90" y1="42" x2="90" y2="28" stroke="#84cc16" stroke-width="4"/>
        <circle cx="90" cy="26" r="5" fill="#bef264"/>
        <polygon points="52,58 34,48 54,70" fill="url(#lgmGreen)"/>
        <polygon points="128,58 146,48 126,70" fill="url(#lgmGreen)"/>
        <!-- Spacesuit -->
        <path d="M56 90 L124 90 L128 134 L52 134 Z" rx="14" fill="url(#lgmSuit)" stroke="#7dd3fc" stroke-width="2"/>
        <rect x="58" y="84" width="64" height="11" rx="5" fill="#7c3aed"/>
        <circle cx="90" cy="112" r="9" fill="#ef4444" stroke="#fde047" stroke-width="2"/>
        <!-- Head & 3 Expressive Eyes -->
        <ellipse cx="90" cy="64" rx="38" ry="26" fill="url(#lgmGreen)" stroke="#d9f99d" stroke-width="2"/>
        <circle cx="71" cy="60" r="8" fill="#fff" stroke="#1e293b" stroke-width="1.5"/><circle cx="71" cy="60" r="3.5" fill="#0f172a"/>
        <circle cx="90" cy="54" r="8" fill="#fff" stroke="#1e293b" stroke-width="1.5"/><circle cx="90" cy="54" r="3.5" fill="#0f172a"/>
        <circle cx="109" cy="60" r="8" fill="#fff" stroke="#1e293b" stroke-width="1.5"/><circle cx="109" cy="60" r="3.5" fill="#0f172a"/>
        <ellipse cx="90" cy="76" rx="9" ry="5" fill="#14532d"/>
      </g>
    </svg>`,

  banana_kart: () => `
    <svg viewBox="0 0 180 150" class="item-svg">
      <defs>
        <linearGradient id="banaBody" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fef08a"/><stop offset="55%" stop-color="#facc15"/><stop offset="100%" stop-color="#ca8a04"/></linearGradient>
      </defs>
      <ellipse cx="92" cy="132" rx="68" ry="10" fill="#fbbf24" opacity="0.28" class="spr-pulse"/>
      <g class="spr-drive">
        <!-- Nitro flame -->
        <path d="M22 96 L4 102 L22 108 Z" fill="#00f0ff" class="spr-flicker"/>
        <!-- Rear peeled banana spoiler -->
        <path d="M30 84 Q14 54 38 42 Q44 64 46 82 Z" fill="url(#banaBody)" stroke="#854d0e" stroke-width="2"/>
        <!-- Sleek Banana Chassis -->
        <path d="M22 94 Q88 122 162 78 Q144 118 86 120 Q42 120 22 94 Z" fill="url(#banaBody)" stroke="#fef08a" stroke-width="2.2"/>
        <!-- Racing Bucket Seat & Steering Wheel -->
        <path d="M68 68 L96 68 L100 100 L64 100 Z" fill="#dc2626" stroke="#fca5a5" stroke-width="2"/>
        <line x1="112" y1="92" x2="128" y2="66" stroke="#cbd5e1" stroke-width="4.5"/>
        <ellipse cx="130" cy="64" rx="10" ry="7" fill="none" stroke="#0f172a" stroke-width="4"/>
        <!-- Racing Slick Wheels -->
        <g class="spr-spin-wheel" style="transform-origin: 50px 116px;">
          <circle cx="50" cy="116" r="18" fill="#0f172a" stroke="#64748b" stroke-width="3"/>
          <circle cx="50" cy="116" r="8" fill="#facc15"/>
        </g>
        <g class="spr-spin-wheel" style="transform-origin: 136px 116px;">
          <circle cx="136" cy="116" r="18" fill="#0f172a" stroke="#64748b" stroke-width="3"/>
          <circle cx="136" cy="116" r="8" fill="#facc15"/>
        </g>
      </g>
    </svg>`,

  duffy_duo: () => `
    <svg viewBox="0 0 180 150" class="item-svg">
      <defs>
        <radialGradient id="duffyFur" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#fde68a"/><stop offset="65%" stop-color="#d97706"/><stop offset="100%" stop-color="#92400e"/></radialGradient>
        <radialGradient id="shellieFur" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#fbcfe8"/><stop offset="65%" stop-color="#f472b6"/><stop offset="100%" stop-color="#be185d"/></radialGradient>
      </defs>
      <g class="spr-bounce">
        <!-- Duffy (Left) with Sailor Cap -->
        <circle cx="38" cy="48" r="13" fill="url(#duffyFur)"/><circle cx="80" cy="48" r="13" fill="url(#duffyFur)"/>
        <ellipse cx="59" cy="108" rx="28" ry="26" fill="url(#duffyFur)" stroke="#92400e" stroke-width="1.8"/>
        <circle cx="59" cy="68" r="26" fill="url(#duffyFur)" stroke="#92400e" stroke-width="1.8"/>
        <ellipse cx="59" cy="74" rx="18" ry="13" fill="#fef3c7"/>
        <circle cx="50" cy="66" r="3.4" fill="#0f172a"/><circle cx="68" cy="66" r="3.4" fill="#0f172a"/>
        <ellipse cx="59" cy="73" rx="4.5" ry="3.2" fill="#451a03"/>
        <path d="M40 44 Q59 26 78 44 Z" fill="#f8fafc" stroke="#1d4ed8" stroke-width="2.5"/>
        <path d="M42 92 L59 106 L76 92 Z" fill="#1d4ed8"/>
        <!-- ShellieMay (Right) with Big Pink Bow -->
        <circle cx="100" cy="48" r="13" fill="url(#shellieFur)"/><circle cx="142" cy="48" r="13" fill="url(#shellieFur)"/>
        <ellipse cx="121" cy="108" rx="28" ry="26" fill="url(#shellieFur)" stroke="#9d174d" stroke-width="1.8"/>
        <circle cx="121" cy="68" r="26" fill="url(#shellieFur)" stroke="#9d174d" stroke-width="1.8"/>
        <ellipse cx="121" cy="74" rx="18" ry="13" fill="#fff1f2"/>
        <circle cx="112" cy="66" r="3.4" fill="#0f172a"/><circle cx="130" cy="66" r="3.4" fill="#0f172a"/>
        <ellipse cx="121" cy="73" rx="4.5" ry="3.2" fill="#831843"/>
        <path d="M121 40 L102 28 L106 48 Z M121 40 L140 28 L136 48 Z" fill="#ff2a85" stroke="#fbcfe8" stroke-width="1.5"/>
        <circle cx="121" cy="40" r="5" fill="#fde047"/>
      </g>
    </svg>`,

  lotso_bear: () => `
    <svg viewBox="0 0 180 150" class="item-svg">
      <defs>
        <radialGradient id="lotsoFur" cx="35%" cy="30%" r="72%"><stop offset="0%" stop-color="#f472b6"/><stop offset="55%" stop-color="#be185d"/><stop offset="100%" stop-color="#831843"/></radialGradient>
      </defs>
      <ellipse cx="90" cy="136" rx="54" ry="9" fill="#000" opacity="0.45"/>
      <g class="spr-breathe">
        <circle cx="58" cy="30" r="15" fill="url(#lotsoFur)" stroke="#fbcfe8" stroke-width="1.8"/>
        <circle cx="122" cy="30" r="15" fill="url(#lotsoFur)" stroke="#fbcfe8" stroke-width="1.8"/>
        <ellipse cx="90" cy="102" rx="44" ry="36" fill="url(#lotsoFur)" stroke="#f472b6" stroke-width="2"/>
        <ellipse cx="90" cy="106" rx="28" ry="22" fill="#fce7f3"/>
        <circle cx="90" cy="56" r="33" fill="url(#lotsoFur)" stroke="#f472b6" stroke-width="2"/>
        <ellipse cx="90" cy="68" rx="22" ry="15" fill="#fce7f3"/>
        <!-- Bushy purple eyebrows & big magenta nose -->
        <rect x="66" y="42" width="16" height="6" rx="3" fill="#581c87" transform="rotate(-8 74 45)"/>
        <rect x="98" y="42" width="16" height="6" rx="3" fill="#581c87" transform="rotate(8 106 45)"/>
        <circle cx="75" cy="54" r="4" fill="#0f172a"/><circle cx="105" cy="54" r="4" fill="#0f172a"/>
        <ellipse cx="90" cy="64" rx="10" ry="7" fill="#9d174d"/>
        <!-- Floating Strawberry Sparkles -->
        <g class="spr-twinkle"><circle cx="32" cy="48" r="7" fill="#ef4444"/><polygon points="28,42 32,37 36,42" fill="#22c55e"/><circle cx="148" cy="52" r="6" fill="#ef4444"/><polygon points="145,46 148,42 151,46" fill="#22c55e"/></g>
      </g>
    </svg>`,

  baby_trex: () => `
    <svg viewBox="0 0 180 150" class="item-svg">
      <defs>
        <radialGradient id="trexSkin" cx="35%" cy="30%" r="72%"><stop offset="0%" stop-color="#4ade80"/><stop offset="60%" stop-color="#16a34a"/><stop offset="100%" stop-color="#14532d"/></radialGradient>
      </defs>
      <ellipse cx="86" cy="136" rx="54" ry="8" fill="#000" opacity="0.4"/>
      <g class="spr-bounce">
        <!-- Tail & muscular body -->
        <path d="M22 104 Q48 110 68 92 L96 54 Q118 28 138 44 Q146 60 124 68 L108 74 L106 128 L88 128 L88 106 L70 128 L52 128 L58 102 Q34 114 22 104 Z"
              fill="url(#trexSkin)" stroke="#86efac" stroke-width="2" stroke-linejoin="round"/>
        <!-- Cream belly & tiny waving arms -->
        <path d="M88 78 Q106 86 102 110 Q86 108 82 92 Z" fill="#fef08a"/>
        <path d="M104 78 L116 84 L112 90" fill="none" stroke="#15803d" stroke-width="4.5" stroke-linecap="round"/>
        <!-- Ferocious cute teeth & eye -->
        <polygon points="116,66 120,73 124,66 128,72 132,64" fill="#fff"/>
        <circle cx="118" cy="48" r="6" fill="#fde047" stroke="#0f172a" stroke-width="1.5"/>
        <circle cx="120" cy="48" r="2.8" fill="#0f172a"/>
        <!-- Red Dog Collar & Leash -->
        <path d="M88 68 L108 78" stroke="#ef4444" stroke-width="6" stroke-linecap="round"/>
        <circle cx="108" cy="78" r="4" fill="#fbbf24"/>
        <path d="M110 78 Q138 92 162 118" fill="none" stroke="#ef4444" stroke-width="3.5" stroke-dasharray="6 3"/>
      </g>
    </svg>`
};
