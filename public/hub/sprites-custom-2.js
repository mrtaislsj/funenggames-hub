// Studio-grade, deeply-shaded multi-layer animated SVG illustrations for custom collectibles (Part 2: Sci-Fi, Tier 6 Legends & Memes)

export const CUSTOM_SPRITES_PART2 = {
  martian_jar: () => `
    <svg viewBox="0 0 180 150" class="item-svg">
      <defs>
        <linearGradient id="glassJar" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="rgba(186,230,253,0.42)"/><stop offset="30%" stop-color="rgba(56,189,248,0.12)"/><stop offset="85%" stop-color="rgba(186,230,253,0.32)"/><stop offset="100%" stop-color="rgba(255,255,255,0.55)"/>
        </linearGradient>
        <radialGradient id="martianSkin" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#86efac"/><stop offset="100%" stop-color="#15803d"/></radialGradient>
      </defs>
      <g class="spr-bob">
        <!-- Glass jar body -->
        <rect x="46" y="32" width="88" height="102" rx="20" fill="url(#glassJar)" stroke="#bae6fd" stroke-width="2.8"/>
        <!-- Metal screw lid -->
        <rect x="54" y="16" width="72" height="18" rx="6" fill="#64748b" stroke="#e2e8f0" stroke-width="2"/>
        <line x1="60" y1="25" x2="120" y2="25" stroke="#cbd5e1" stroke-width="2"/>
        <!-- Cute Martian inside -->
        <line x1="78" y1="62" x2="68" y2="44" stroke="#4ade80" stroke-width="3.5" stroke-linecap="round"/>
        <line x1="102" y1="62" x2="112" y2="44" stroke="#4ade80" stroke-width="3.5" stroke-linecap="round"/>
        <circle cx="68" cy="43" r="4.5" fill="#fde047" class="spr-pulse"/><circle cx="112" cy="43" r="4.5" fill="#fde047" class="spr-pulse"/>
        <ellipse cx="90" cy="108" rx="22" ry="18" fill="#1e293b" stroke="#00f0ff" stroke-width="1.5"/>
        <ellipse cx="90" cy="76" rx="26" ry="22" fill="url(#martianSkin)" stroke="#bbf7d0" stroke-width="1.8"/>
        <ellipse cx="79" cy="74" rx="7" ry="9" fill="#020617"/><circle cx="81" cy="71" r="2.5" fill="#fff"/>
        <ellipse cx="101" cy="74" rx="7" ry="9" fill="#020617"/><circle cx="103" cy="71" r="2.5" fill="#fff"/>
        <path d="M84 87 Q90 92 96 87" fill="none" stroke="#14532d" stroke-width="2.2"/>
        <!-- Tiny A+ Grammar Book -->
        <rect x="104" y="96" width="20" height="22" rx="3" fill="#fbbf24" stroke="#fef08a" stroke-width="1.5"/>
        <text x="114" y="110" text-anchor="middle" font-size="8" font-weight="900" fill="#7c2d12">A+</text>
        <!-- Glass vertical specular shine -->
        <rect x="56" y="42" width="7" height="80" rx="3" fill="#fff" opacity="0.28"/>
      </g>
    </svg>`,

  slime_alien: () => `
    <svg viewBox="0 0 180 150" class="item-svg">
      <defs>
        <radialGradient id="slimeGrad" cx="35%" cy="28%" r="72%">
          <stop offset="0%" stop-color="#f0abfc"/><stop offset="50%" stop-color="#a855f7"/><stop offset="100%" stop-color="#581c87"/>
        </radialGradient>
      </defs>
      <ellipse cx="90" cy="134" rx="58" ry="10" fill="#c084fc" opacity="0.32" class="spr-pulse"/>
      <!-- Rainbow burp bubbles! -->
      <g class="spr-rise">
        <circle cx="136" cy="48" r="9" fill="#ff2a85" opacity="0.75" stroke="#fff" stroke-width="1.5"/>
        <circle cx="148" cy="30" r="7" fill="#00f0ff" opacity="0.75" stroke="#fff" stroke-width="1.5"/>
        <circle cx="130" cy="24" r="5" fill="#fde047" opacity="0.85"/>
      </g>
      <g class="spr-bounce">
        <path d="M34 122 Q30 56 90 42 Q150 56 146 122 Q122 136 90 128 Q58 136 34 122 Z"
              fill="url(#slimeGrad)" stroke="#f5d0fe" stroke-width="2.5"/>
        <!-- Translucent jelly highlight -->
        <ellipse cx="64" cy="64" rx="14" ry="7" fill="#fff" opacity="0.35" transform="rotate(-24 64 64)"/>
        <!-- 3 Big Expressive Eyes -->
        <circle cx="64" cy="82" r="10" fill="#fff" stroke="#3b0764" stroke-width="2"/><circle cx="65" cy="82" r="4.5" fill="#0f172a"/>
        <circle cx="90" cy="68" r="11" fill="#fff" stroke="#3b0764" stroke-width="2"/><circle cx="90" cy="68" r="5" fill="#0f172a"/>
        <circle cx="116" cy="82" r="10" fill="#fff" stroke="#3b0764" stroke-width="2"/><circle cx="115" cy="82" r="4.5" fill="#0f172a"/>
        <!-- Munching yellow pencil -->
        <rect x="94" y="102" width="44" height="8" rx="2" fill="#facc15" stroke="#a16207" stroke-width="1.5" transform="rotate(-12 114 106)"/>
        <path d="M74 104 Q90 116 106 104" fill="none" stroke="#fde047" stroke-width="3.5" stroke-linecap="round"/>
      </g>
    </svg>`,

  mini_ufo_drone: () => `
    <svg viewBox="0 0 180 150" class="item-svg">
      <defs>
        <linearGradient id="ufoMetal" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f1f5f9"/><stop offset="50%" stop-color="#64748b"/><stop offset="100%" stop-color="#1e293b"/></linearGradient>
        <linearGradient id="beamCyan" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#00f0ff" stop-opacity="0.65"/><stop offset="100%" stop-color="#00f0ff" stop-opacity="0.05"/></linearGradient>
      </defs>
      <g class="spr-float">
        <polygon points="72,72 108,72 134,142 46,142" fill="url(#beamCyan)" class="spr-pulse"/>
        <!-- Abducted Pink School Eraser! -->
        <g class="spr-wobble" transform="translate(0, 4)">
          <rect x="78" y="108" width="24" height="14" rx="3" fill="#f472b6" stroke="#fff" stroke-width="1.5" transform="rotate(-18 90 115)"/>
          <rect x="78" y="108" width="10" height="14" rx="2" fill="#38bdf8" transform="rotate(-18 90 115)"/>
        </g>
        <ellipse cx="90" cy="60" rx="56" ry="18" fill="url(#ufoMetal)" stroke="#00f0ff" stroke-width="2.5"/>
        <path d="M56 54 Q90 16 124 54 Z" fill="rgba(56,189,248,0.75)" stroke="#e0f2fe" stroke-width="2"/>
        <g class="spr-twinkle">
          <circle cx="48" cy="60" r="4.5" fill="#ff2a85"/><circle cx="70" cy="66" r="4.5" fill="#fde047"/>
          <circle cx="90" cy="68" r="4.5" fill="#00f0ff"/><circle cx="110" cy="66" r="4.5" fill="#fde047"/><circle cx="132" cy="60" r="4.5" fill="#ff2a85"/>
        </g>
      </g>
    </svg>`,

  alien_commander: () => `
    <svg viewBox="0 0 180 150" class="item-svg">
      <defs>
        <linearGradient id="cmdArmor" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#334155"/><stop offset="100%" stop-color="#0f172a"/></linearGradient>
        <radialGradient id="cmdSkin" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#86efac"/><stop offset="100%" stop-color="#15803d"/></radialGradient>
      </defs>
      <g class="spr-float">
        <!-- Flowing crimson cape -->
        <path d="M52 78 L24 136 L124 136 L108 78 Z" fill="#9f1239" stroke="#fb7185" stroke-width="1.8"/>
        <!-- Armored torso + golden pauldrons -->
        <rect x="52" y="76" width="56" height="54" rx="14" fill="url(#cmdArmor)" stroke="#00f0ff" stroke-width="2.2"/>
        <ellipse cx="52" cy="84" rx="14" ry="10" fill="#fbbf24" stroke="#fef08a" stroke-width="2"/>
        <ellipse cx="108" cy="84" rx="14" ry="10" fill="#fbbf24" stroke="#fef08a" stroke-width="2"/>
        <circle cx="80" cy="100" r="9" fill="#00f0ff" class="spr-pulse"/>
        <!-- Commander Head + Holo Visor -->
        <ellipse cx="80" cy="46" rx="26" ry="28" fill="url(#cmdSkin)" stroke="#bbf7d0" stroke-width="2"/>
        <rect x="56" y="38" width="48" height="14" rx="6" fill="rgba(0,240,255,0.65)" stroke="#fff" stroke-width="1.8"/>
        <!-- Laser Blaster firing plasma bolt! -->
        <rect x="112" y="88" width="28" height="13" rx="4" fill="#cbd5e1" stroke="#334155" stroke-width="2"/>
        <line x1="140" y1="94" x2="174" y2="94" stroke="#ff2a85" stroke-width="6" stroke-linecap="round" class="spr-flicker"/>
        <line x1="140" y1="94" x2="174" y2="94" stroke="#fff" stroke-width="2.2" stroke-linecap="round" class="spr-flicker"/>
      </g>
    </svg>`,

  flying_saucer: () => `
    <svg viewBox="0 0 180 150" class="item-svg">
      <defs>
        <linearGradient id="saucerHull" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#e2e8f0"/><stop offset="50%" stop-color="#64748b"/><stop offset="100%" stop-color="#1e293b"/></linearGradient>
        <linearGradient id="tractorBeam" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#34d399" stop-opacity="0.72"/><stop offset="100%" stop-color="#34d399" stop-opacity="0.06"/></linearGradient>
      </defs>
      <g class="spr-float">
        <polygon points="62,64 118,64 152,146 28,146" fill="url(#tractorBeam)" class="spr-pulse"/>
        <!-- Floating Cow being beamed up! -->
        <g class="spr-wobble">
          <rect x="74" y="106" width="30" height="18" rx="6" fill="#fff" stroke="#0f172a" stroke-width="1.5"/>
          <circle cx="84" cy="112" r="4" fill="#0f172a"/><circle cx="96" cy="118" r="3.5" fill="#0f172a"/>
          <circle cx="106" cy="110" r="7" fill="#fff" stroke="#0f172a" stroke-width="1.5"/>
          <ellipse cx="110" cy="113" rx="4" ry="3" fill="#fbcfe8"/>
        </g>
        <!-- Giant Chrome Saucer -->
        <ellipse cx="90" cy="52" rx="74" ry="20" fill="url(#saucerHull)" stroke="#34d399" stroke-width="2.5"/>
        <path d="M48 44 Q90 4 132 44 Z" fill="rgba(110,231,183,0.75)" stroke="#fff" stroke-width="2"/>
        <g class="spr-twinkle">
          <circle cx="32" cy="52" r="4.5" fill="#fde047"/><circle cx="60" cy="59" r="4.5" fill="#00f0ff"/>
          <circle cx="90" cy="62" r="5" fill="#ff2a85"/><circle cx="120" cy="59" r="4.5" fill="#00f0ff"/><circle cx="148" cy="52" r="4.5" fill="#fde047"/>
        </g>
      </g>
    </svg>`,

  alien_mothership: () => `
    <svg viewBox="0 0 180 150" class="item-svg">
      <defs>
        <linearGradient id="motherHull" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#312e81"/><stop offset="50%" stop-color="#0f172a"/><stop offset="100%" stop-color="#581c87"/></linearGradient>
        <linearGradient id="motherBeam" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#c084fc" stop-opacity="0.7"/><stop offset="100%" stop-color="#00f0ff" stop-opacity="0.05"/></linearGradient>
      </defs>
      <g class="spr-float">
        <polygon points="48,76 132,76 168,148 12,148" fill="url(#motherBeam)" class="spr-pulse"/>
        <ellipse cx="90" cy="64" rx="84" ry="24" fill="none" stroke="#00f0ff" stroke-width="2" stroke-dasharray="10 6" class="spr-spin-slow"/>
        <path d="M10 64 L42 36 L138 36 L170 64 L148 84 L32 84 Z" fill="url(#motherHull)" stroke="#c084fc" stroke-width="2.5"/>
        <polygon points="56,36 90,14 124,36" fill="#7c3aed" stroke="#00f0ff" stroke-width="2"/>
        <rect x="34" y="60" width="112" height="8" rx="4" fill="#00f0ff" class="spr-twinkle"/>
        <circle cx="90" cy="84" r="14" fill="#ff2a85" stroke="#fde047" stroke-width="2.5" class="spr-pulse"/>
      </g>
    </svg>`,

  golden_toilet: () => `
    <svg viewBox="0 0 180 150" class="item-svg">
      <defs>
        <linearGradient id="gold24k" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#fef9c3"/><stop offset="35%" stop-color="#fbbf24"/><stop offset="70%" stop-color="#d97706"/><stop offset="100%" stop-color="#fef08a"/>
        </linearGradient>
      </defs>
      <g class="spr-float">
        <!-- Roaring Mach-5 Rocket Exhaust -->
        <path d="M64 108 L90 148 L116 108 Z" fill="#f97316" class="spr-flicker"/>
        <path d="M74 108 L90 138 L106 108 Z" fill="#fef08a" class="spr-flicker"/>
        <path d="M82 108 L90 126 L98 108 Z" fill="#00f0ff" class="spr-flicker"/>
        <!-- Twin Side Rocket Boosters -->
        <rect x="34" y="66" width="18" height="44" rx="8" fill="#dc2626" stroke="#fef08a" stroke-width="2"/>
        <rect x="128" y="66" width="18" height="44" rx="8" fill="#dc2626" stroke="#fef08a" stroke-width="2"/>
        <!-- Solid 24K Gold Toilet Tank & Bowl -->
        <rect x="54" y="18" width="32" height="54" rx="6" fill="url(#gold24k)" stroke="#fef9c3" stroke-width="2.2"/>
        <rect x="44" y="28" width="12" height="6" rx="3" fill="#00f0ff"/>
        <path d="M76 62 L134 62 Q132 100 98 100 L72 100 Z" fill="url(#gold24k)" stroke="#fef9c3" stroke-width="2.2"/>
        <ellipse cx="105" cy="60" rx="28" ry="7" fill="#fef9c3" stroke="#d97706" stroke-width="2"/>
        <rect x="74" y="96" width="36" height="16" rx="4" fill="#b45309" stroke="#fde047" stroke-width="2"/>
        <!-- Diamond sparkle -->
        <text x="128" y="34" font-size="18" fill="#fef08a" class="spr-twinkle">✦</text>
      </g>
    </svg>`,

  volcano_lair: () => `
    <svg viewBox="0 0 180 150" class="item-svg">
      <defs>
        <linearGradient id="volcRock" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#334155"/><stop offset="100%" stop-color="#0f172a"/></linearGradient>
        <linearGradient id="lavaFlow" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fef08a"/><stop offset="50%" stop-color="#f97316"/><stop offset="100%" stop-color="#dc2626"/></linearGradient>
      </defs>
      <!-- Glowing Shark Moat -->
      <ellipse cx="90" cy="128" rx="80" ry="18" fill="#0284c7" stroke="#00f0ff" stroke-width="2"/>
      <!-- Volcano Mountain -->
      <polygon points="22,122 68,26 112,26 158,122" fill="url(#volcRock)" stroke="#64748b" stroke-width="2"/>
      <!-- Erupting Lava -->
      <path d="M68 26 Q90 38 112 26 L104 62 L92 48 L80 68 Z" fill="url(#lavaFlow)" class="spr-flicker"/>
      <circle cx="82" cy="14" r="7" fill="#f97316" class="spr-rise"/>
      <circle cx="100" cy="10" r="5" fill="#fde047" class="spr-rise"/>
      <!-- Secret Villain Steel Bunker + Neon Skull Window -->
      <rect x="64" y="76" width="52" height="34" rx="6" fill="#020617" stroke="#00f0ff" stroke-width="2.5"/>
      <rect x="72" y="84" width="36" height="16" rx="3" fill="#ff2a85" opacity="0.85" class="spr-pulse"/>
      <!-- Shark fins circling the moat -->
      <polygon points="34,128 42,114 48,128" fill="#94a3b8"/>
      <polygon points="134,132 142,118 148,132" fill="#94a3b8"/>
    </svg>`,

  cosmic_kirby: () => `
    <svg viewBox="0 0 180 150" class="item-svg">
      <defs>
        <radialGradient id="kirbyPink" cx="32%" cy="28%" r="72%">
          <stop offset="0%" stop-color="#fbcfe8"/><stop offset="55%" stop-color="#f472b6"/><stop offset="100%" stop-color="#db2777"/>
        </radialGradient>
        <linearGradient id="warpGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#fef08a"/><stop offset="100%" stop-color="#f59e0b"/>
        </linearGradient>
      </defs>
      <g class="spr-float">
        <!-- Golden Warp Star beneath -->
        <polygon points="90,82 104,108 138,112 112,128 120,146 90,136 60,146 68,128 42,112 76,108"
                 fill="url(#warpGold)" stroke="#fef9c3" stroke-width="2"/>
        <!-- Kirby Arms & Ruby Shoes -->
        <ellipse cx="48" cy="70" rx="14" ry="11" fill="url(#kirbyPink)" transform="rotate(-25 48 70)"/>
        <ellipse cx="132" cy="70" rx="14" ry="11" fill="url(#kirbyPink)" transform="rotate(25 132 70)"/>
        <ellipse cx="68" cy="108" rx="16" ry="10" fill="#be123c"/>
        <ellipse cx="112" cy="108" rx="16" ry="10" fill="#be123c"/>
        <!-- Glossy Cosmic Sphere Body -->
        <circle cx="90" cy="66" r="38" fill="url(#kirbyPink)" stroke="#fce7f3" stroke-width="2.2"/>
        <!-- Glossy Sapphire Cosmic Eyes -->
        <ellipse cx="76" cy="56" rx="6" ry="12" fill="#020617"/><ellipse cx="76" cy="61" rx="4.2" ry="6" fill="#00f0ff"/><circle cx="76" cy="51" r="2.8" fill="#fff"/>
        <ellipse cx="104" cy="56" rx="6" ry="12" fill="#020617"/><ellipse cx="104" cy="61" rx="4.2" ry="6" fill="#00f0ff"/><circle cx="104" cy="51" r="2.8" fill="#fff"/>
        <ellipse cx="62" cy="68" rx="7" ry="4" fill="#fb7185" opacity="0.65"/>
        <ellipse cx="118" cy="68" rx="7" ry="4" fill="#fb7185" opacity="0.65"/>
        <!-- Inhaling vortex mouth -->
        <ellipse cx="90" cy="78" rx="10" ry="11" fill="#881337" stroke="#fda4af" stroke-width="1.5" class="spr-pulse"/>
        <text x="142" y="42" font-size="18" fill="#fde047" class="spr-twinkle">✦</text>
        <text x="20" y="38" font-size="15" fill="#00f0ff" class="spr-twinkle">✦</text>
      </g>
    </svg>`,

  time_machine: () => `
    <svg viewBox="0 0 180 150" class="item-svg">
      <defs>
        <radialGradient id="wormhole" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#00f0ff"/><stop offset="50%" stop-color="#7c3aed"/><stop offset="100%" stop-color="#0f172a" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <circle cx="90" cy="75" r="64" fill="url(#wormhole)" class="spr-pulse"/>
      <!-- Rotating Outer Chrono Ring -->
      <g class="spr-spin-slow" style="transform-origin: 90px 75px;">
        <circle cx="90" cy="75" r="52" fill="none" stroke="#fbbf24" stroke-width="5" stroke-dasharray="14 8"/>
        <circle cx="90" cy="75" r="42" fill="none" stroke="#00f0ff" stroke-width="2.5" stroke-dasharray="6 10"/>
      </g>
      <!-- Cracked Clock Face & Electric Sparks -->
      <circle cx="90" cy="75" r="30" fill="#0f172a" stroke="#fde047" stroke-width="3.5"/>
      <line x1="90" y1="75" x2="90" y2="52" stroke="#fde047" stroke-width="3.5" stroke-linecap="round"/>
      <line x1="90" y1="75" x2="108" y2="84" stroke="#ff2a85" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M36 42 L52 54 L44 62 L62 72" stroke="#00f0ff" stroke-width="3" fill="none" class="spr-flicker"/>
      <path d="M144 106 L128 94 L136 86 L118 76" stroke="#fde047" stroke-width="3" fill="none" class="spr-flicker"/>
    </svg>`,

  siumai_factory: () => `
    <svg viewBox="0 0 180 150" class="item-svg">
      <defs>
        <linearGradient id="facWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#b45309"/><stop offset="100%" stop-color="#451a03"/></linearGradient>
      </defs>
      <!-- Rising Dim Sum Steam -->
      <g class="spr-rise" fill="#fff" opacity="0.65">
        <circle cx="48" cy="24" r="9"/><circle cx="76" cy="18" r="10"/><circle cx="104" cy="22" r="8"/>
      </g>
      <!-- Bamboo Steamer Chimneys -->
      <rect x="38" y="34" width="20" height="36" rx="3" fill="#d97706" stroke="#fef08a" stroke-width="2"/>
      <rect x="66" y="28" width="20" height="42" rx="3" fill="#d97706" stroke="#fef08a" stroke-width="2"/>
      <rect x="94" y="34" width="20" height="36" rx="3" fill="#d97706" stroke="#fef08a" stroke-width="2"/>
      <!-- Main Factory Hall -->
      <rect x="20" y="64" width="140" height="68" rx="8" fill="url(#facWall)" stroke="#fde047" stroke-width="2.5"/>
      <!-- Illuminated Conveyor Belt with Siu Mai & Fishballs -->
      <rect x="30" y="80" width="120" height="22" rx="6" fill="#0f172a" stroke="#00f0ff" stroke-width="2"/>
      <g class="spr-drive">
        <circle cx="48" cy="91" r="7" fill="#facc15"/><circle cx="48" cy="86" r="2.5" fill="#f97316"/>
        <circle cx="72" cy="91" r="7" fill="#fb923c"/>
        <circle cx="96" cy="91" r="7" fill="#facc15"/><circle cx="96" cy="86" r="2.5" fill="#f97316"/>
        <circle cx="120" cy="91" r="7" fill="#fb923c"/>
      </g>
      <!-- Neon Sign -->
      <rect x="32" y="108" width="116" height="16" rx="4" fill="#090d1f" stroke="#ff2a85" stroke-width="1.5"/>
      <text x="90" y="119" text-anchor="middle" font-size="8.5" font-weight="900" fill="#fef08a">∞ SIU MAI &amp; FISHBALLS</text>
    </svg>`,

  red_pen: () => `
    <svg viewBox="0 0 180 150" class="item-svg">
      <defs>
        <linearGradient id="penLacquer" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#ff4d6d"/><stop offset="45%" stop-color="#dc2626"/><stop offset="100%" stop-color="#7f1d1d"/>
        </linearGradient>
        <linearGradient id="penGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#fef9c3"/><stop offset="50%" stop-color="#fbbf24"/><stop offset="100%" stop-color="#b45309"/>
        </linearGradient>
        <radialGradient id="penAura" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#fbbf24" stop-opacity="0.45"/><stop offset="100%" stop-color="#dc2626" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <circle cx="90" cy="75" r="64" fill="url(#penAura)" class="spr-pulse"/>
      <g class="spr-float">
        <g transform="rotate(-34 90 78)">
          <!-- Luxury Crimson Barrel -->
          <rect x="26" y="64" width="94" height="22" rx="10" fill="url(#penLacquer)" stroke="#fde047" stroke-width="2.2"/>
          <!-- Gold Ring & Pocket Clip -->
          <rect x="78" y="64" width="10" height="22" fill="url(#penGold)"/>
          <rect x="38" y="58" width="44" height="6" rx="3" fill="url(#penGold)"/>
          <!-- 24K Gold Fountain Nib -->
          <polygon points="120,66 154,75 120,84" fill="url(#penGold)" stroke="#fef9c3" stroke-width="1.8"/>
          <line x1="126" y1="75" x2="152" y2="75" stroke="#78350f" stroke-width="1.5"/>
          <!-- Specular gloss streak -->
          <rect x="34" y="69" width="76" height="4" rx="2" fill="#fff" opacity="0.42"/>
        </g>
        <!-- Glowing 100% A+ Marks -->
        <text x="128" y="40" font-size="18" font-weight="900" fill="#fde047" stroke="#991b1b" stroke-width="0.6" class="spr-pulse">100%</text>
        <text x="26" y="42" font-size="16" font-weight="900" fill="#ff2a85" class="spr-twinkle">A+ ✦</text>
      </g>
    </svg>`,

  emperor_crown: () => `
    <svg viewBox="0 0 180 150" class="item-svg">
      <defs>
        <linearGradient id="empGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#fef9c3"/><stop offset="40%" stop-color="#fbbf24"/><stop offset="75%" stop-color="#d97706"/><stop offset="100%" stop-color="#fde047"/>
        </linearGradient>
        <radialGradient id="empAura" cx="50%" cy="52%" r="52%">
          <stop offset="0%" stop-color="#fde047" stop-opacity="0.55"/><stop offset="60%" stop-color="#ff2a85" stop-opacity="0.2"/><stop offset="100%" stop-color="#fbbf24" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <circle cx="90" cy="78" r="68" fill="url(#empAura)" class="spr-pulse"/>
      <!-- Animated Multi-Color Fireworks -->
      <g class="spr-twinkle">
        <path d="M26 30 L30 20 L34 30 L44 34 L34 38 L30 48 L26 38 L16 34 Z" fill="#00f0ff"/>
        <path d="M148 24 L151 16 L154 24 L162 27 L154 30 L151 38 L148 30 L140 27 Z" fill="#ff2a85"/>
        <circle cx="154" cy="54" r="3.5" fill="#fde047"/><circle cx="24" cy="60" r="3.5" fill="#4ade80"/>
      </g>
      <g class="spr-float">
        <!-- Royal Crimson Velvet Dome -->
        <path d="M44 96 Q90 42 136 96 Z" fill="#9f1239" stroke="#fb7185" stroke-width="2"/>
        <!-- Imperial 24K Gold Crown Body -->
        <path d="M32 104 L42 44 L70 72 L90 26 L110 72 L138 44 L148 104 Z"
              fill="url(#empGold)" stroke="#fef9c3" stroke-width="3" stroke-linejoin="round"/>
        <rect x="32" y="100" width="116" height="18" rx="7" fill="url(#empGold)" stroke="#fef9c3" stroke-width="2.5"/>
        <!-- Faceted Imperial Gemstones -->
        <polygon points="90,58 99,70 90,82 81,70" fill="#ff2a85" stroke="#fff" stroke-width="1.6"/>
        <circle cx="58" cy="109" r="5.5" fill="#00f0ff" stroke="#fff" stroke-width="1.4"/>
        <circle cx="90" cy="109" r="6.5" fill="#22c55e" stroke="#fff" stroke-width="1.4"/>
        <circle cx="122" cy="109" r="5.5" fill="#00f0ff" stroke="#fff" stroke-width="1.4"/>
        <!-- Crown Tip Pearls -->
        <circle cx="42" cy="42" r="5.5" fill="#fff"/><circle cx="90" cy="24" r="7" fill="#fff"/><circle cx="138" cy="42" r="5.5" fill="#fff"/>
      </g>
    </svg>`
};
