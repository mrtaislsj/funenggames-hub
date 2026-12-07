// High-craft animated Hong Kong Primary School Student Models (Boy & Girl) + Emperor Crown overlay

function emperorCrownOverlay(yOffset = 0) {
  return `
    <g class="spr-float" transform="translate(0,${yOffset})">
      <ellipse cx="110" cy="40" rx="44" ry="12" fill="rgba(251,191,36,0.28)" class="spr-pulse"/>
      <path d="M78 44 L84 18 L99 32 L110 10 L121 32 L136 18 L142 44 Z"
            fill="url(#crownGold)" stroke="#fef08a" stroke-width="2.2" stroke-linejoin="round"/>
      <rect x="78" y="42" width="64" height="9" rx="4" fill="url(#crownGold)" stroke="#fef08a" stroke-width="1.8"/>
      <circle cx="110" cy="27" r="4.2" fill="#ff2a85"/>
      <circle cx="93" cy="36" r="3" fill="#00f0ff"/>
      <circle cx="127" cy="36" r="3" fill="#00f0ff"/>
      <circle cx="84" cy="17" r="3.2" fill="#fff"/>
      <circle cx="110" cy="9" r="4" fill="#fff"/>
      <circle cx="136" cy="17" r="3.2" fill="#fff"/>
      <g class="spr-twinkle">
        <path d="M62 24 L65 18 L68 24 L74 27 L68 30 L65 36 L62 30 L56 27 Z" fill="#fde047"/>
        <path d="M155 18 L157 13 L159 18 L164 20 L159 22 L157 27 L155 22 L150 20 Z" fill="#00f0ff"/>
      </g>
    </g>`;
}

export function renderStudentModel(gender = "girl", hasCrown = false) {
  const isBoy = gender === "boy";
  const accent = isBoy ? "#00f0ff" : "#ff2a85";
  const accentSoft = isBoy ? "rgba(0,240,255,0.22)" : "rgba(255,42,133,0.22)";

  const backHair = isBoy
    ? `<path d="M68 88 Q62 56 110 50 Q158 56 152 88 Q154 106 146 116 L74 116 Q66 106 68 88 Z" fill="#171b2d"/>`
    : `<path d="M58 96 Q54 52 110 48 Q166 52 162 96 Q166 142 154 166 Q138 158 140 132 L80 132 Q82 158 66 166 Q54 142 58 96 Z" fill="#1b182e"/>
       <path d="M148 76 Q174 86 168 124 Q158 112 148 98 Z" fill="#231f3b"/>
       <path d="M72 76 Q46 86 52 124 Q62 112 72 98 Z" fill="#231f3b"/>`;

  const frontHair = isBoy
    ? `<path d="M68 84 Q74 48 110 46 Q146 48 152 84 Q142 68 132 76 Q122 58 108 75 Q98 60 88 76 Q78 68 68 84 Z" fill="#1e243d"/>
       <path d="M84 54 Q102 46 122 55" stroke="#38bdf8" stroke-width="2.5" stroke-linecap="round" fill="none" opacity="0.65"/>`
    : `<path d="M66 86 Q72 48 110 46 Q148 48 154 86 Q142 70 132 82 Q122 68 110 80 Q98 68 88 82 Q78 70 66 86 Z" fill="#231f3b"/>
       <path d="M72 62 Q110 44 148 62" stroke="#ff2a85" stroke-width="5" stroke-linecap="round" fill="none"/>
       <path d="M138 56 L154 46 L150 64 Z" fill="#ff2a85"/>
       <circle cx="144" cy="58" r="4" fill="#fde047"/>`;

  const uniformLower = isBoy
    ? `<!-- Boy Navy Shorts & Legs -->
       <path d="M82 192 L138 192 L142 232 L114 232 L110 212 L106 232 L78 232 Z" fill="#172554" stroke="#3b82f6" stroke-width="1.5"/>
       <rect x="86" y="232" width="14" height="32" rx="6" fill="#ffd9bc"/>
       <rect x="120" y="232" width="14" height="32" rx="6" fill="#ffd9bc"/>
       <rect x="85" y="250" width="16" height="14" rx="4" fill="#f8fafc"/>
       <rect x="119" y="250" width="16" height="14" rx="4" fill="#f8fafc"/>
       <path d="M78 262 Q93 256 105 264 L105 272 Q90 276 76 271 Z" fill="#0f172a" stroke="#00f0ff" stroke-width="1.8"/>
       <path d="M115 264 Q127 256 142 262 L144 271 Q130 276 115 272 Z" fill="#0f172a" stroke="#00f0ff" stroke-width="1.8"/>`
    : `<!-- Girl Pleated Navy Skirt & Legs -->
       <path d="M84 188 L136 188 L149 230 Q110 238 71 230 Z" fill="#172554" stroke="#60a5fa" stroke-width="1.5"/>
       <line x1="94" y1="190" x2="88" y2="231" stroke="#0f172a" stroke-width="1.5" opacity="0.6"/>
       <line x1="110" y1="190" x2="110" y2="233" stroke="#0f172a" stroke-width="1.5" opacity="0.6"/>
       <line x1="126" y1="190" x2="132" y2="231" stroke="#0f172a" stroke-width="1.5" opacity="0.6"/>
       <rect x="88" y="231" width="13" height="33" rx="6" fill="#ffd9bc"/>
       <rect x="119" y="231" width="13" height="33" rx="6" fill="#ffd9bc"/>
       <rect x="87" y="248" width="15" height="16" rx="4" fill="#f8fafc"/>
       <rect x="118" y="248" width="15" height="16" rx="4" fill="#f8fafc"/>
       <path d="M80 262 Q93 256 104 264 L104 272 Q90 275 78 270 Z" fill="#1e1b4b" stroke="#ff2a85" stroke-width="1.8"/>
       <path d="M116 264 Q127 256 140 262 L142 270 Q130 275 116 272 Z" fill="#1e1b4b" stroke="#ff2a85" stroke-width="1.8"/>`;

  const tieOrBow = isBoy
    ? `<polygon points="110,144 103,152 110,176 117,152" fill="#0284c7" stroke="#38bdf8" stroke-width="1"/>`
    : `<path d="M110 148 L96 141 L98 156 Z M110 148 L124 141 L122 156 Z" fill="#ff2a85" stroke="#fbcfe8" stroke-width="1"/>
       <circle cx="110" cy="148" r="4" fill="#fde047"/>`;

  return `
    <svg viewBox="0 0 220 290" class="student-svg" role="img" aria-label="${isBoy ? "Boy" : "Girl"} Student Model">
      <defs>
        <linearGradient id="crownGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#fef08a"/>
          <stop offset="50%" stop-color="#f59e0b"/>
          <stop offset="100%" stop-color="#fde047"/>
        </linearGradient>
        <radialGradient id="pedestalGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="${accent}" stop-opacity="0.55"/>
          <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="shirtGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="100%" stop-color="#dbeafe"/>
        </linearGradient>
      </defs>

      <!-- Neon Floor Pedestal -->
      <ellipse cx="110" cy="272" rx="68" ry="13" fill="url(#pedestalGlow)"/>
      <ellipse cx="110" cy="272" rx="54" ry="8" fill="rgba(4,6,17,0.75)" stroke="${accent}" stroke-width="1.8"/>
      ${hasCrown ? `<circle cx="110" cy="140" r="88" fill="none" stroke="rgba(251,191,36,0.45)" stroke-width="2" stroke-dasharray="8 8" class="spr-spin-slow"/>` : ""}

      <g class="spr-breathe">
        <!-- Back Hair -->
        ${backHair}

        <!-- Arms -->
        <path d="M78 144 Q58 164 64 192" stroke="url(#shirtGrad)" stroke-width="15" stroke-linecap="round" fill="none"/>
        <path d="M142 144 Q162 164 156 192" stroke="url(#shirtGrad)" stroke-width="15" stroke-linecap="round" fill="none"/>
        <circle cx="64" cy="196" r="7.5" fill="#ffd9bc"/>
        <circle cx="156" cy="196" r="7.5" fill="#ffd9bc"/>

        <!-- Lower Body -->
        ${uniformLower}

        <!-- Crisp SLSJ School Shirt -->
        <path d="M80 138 Q110 132 140 138 L144 194 L76 194 Z" fill="url(#shirtGrad)" stroke="#93c5fd" stroke-width="1.5"/>
        <!-- Collar -->
        <path d="M92 135 L110 150 L128 135" fill="none" stroke="#1e3a8a" stroke-width="3.2" stroke-linejoin="round"/>
        ${tieOrBow}
        <!-- SLSJ Gold Crest Pocket -->
        <rect x="120" y="156" width="14" height="15" rx="3" fill="#1e3a8a" stroke="#fbbf24" stroke-width="1.4"/>
        <circle cx="127" cy="163.5" r="3" fill="#fde047"/>

        <!-- Neck & Head -->
        <rect x="102" y="122" width="16" height="18" rx="6" fill="#f7c8a4"/>
        <ellipse cx="73" cy="98" rx="6" ry="9" fill="#ffd9bc"/>
        <ellipse cx="147" cy="98" rx="6" ry="9" fill="#ffd9bc"/>
        <ellipse cx="110" cy="95" rx="38" ry="40" fill="#ffe1c7" stroke="${accentSoft}" stroke-width="2"/>

        <!-- Blushing Cheeks -->
        <ellipse cx="86" cy="107" rx="6.5" ry="3.5" fill="#fb7185" opacity="0.38"/>
        <ellipse cx="134" cy="107" rx="6.5" ry="3.5" fill="#fb7185" opacity="0.38"/>

        <!-- Animated Blinking Eyes -->
        <g class="spr-blink" style="transform-origin: 110px 97px;">
          <ellipse cx="94" cy="97" rx="6.5" ry="8" fill="#0f172a"/>
          <ellipse cx="126" cy="97" rx="6.5" ry="8" fill="#0f172a"/>
          <circle cx="96" cy="94" r="2.6" fill="#fff"/>
          <circle cx="128" cy="94" r="2.6" fill="#fff"/>
          <circle cx="92" cy="101" r="1.4" fill="${accent}"/>
          <circle cx="124" cy="101" r="1.4" fill="${accent}"/>
        </g>

        <!-- Smile -->
        <path d="M101 113 Q110 122 119 113" fill="none" stroke="#9a3412" stroke-width="2.6" stroke-linecap="round"/>

        <!-- Front Hair -->
        ${frontHair}

        ${hasCrown ? emperorCrownOverlay(2) : ""}
      </g>
    </svg>`;
}

export function renderMiniAvatar(gender = "girl", hasCrown = false) {
  const isBoy = gender === "boy";
  const bg = isBoy ? "#082f49" : "#4a044e";
  const ring = hasCrown ? "#fbbf24" : isBoy ? "#00f0ff" : "#ff2a85";
  return `
    <svg viewBox="0 0 80 80" class="mini-avatar-svg" role="img" aria-label="${isBoy ? "Boy" : "Girl"} Avatar">
      <circle cx="40" cy="40" r="38" fill="${bg}" stroke="${ring}" stroke-width="3"/>
      ${isBoy
        ? `<path d="M19 36 Q20 14 40 13 Q60 14 61 36 Z" fill="#171b2d"/>`
        : `<path d="M15 44 Q14 14 40 13 Q66 14 65 44 Q66 64 56 68 L24 68 Q14 64 15 44 Z" fill="#1b182e"/>`}
      <path d="M22 69 Q40 58 58 69 L58 76 L22 76 Z" fill="#ffffff"/>
      <ellipse cx="40" cy="42" rx="18" ry="19" fill="#ffe1c7"/>
      <circle cx="33" cy="42" r="3.1" fill="#0f172a"/>
      <circle cx="47" cy="42" r="3.1" fill="#0f172a"/>
      <circle cx="34" cy="40.8" r="1.1" fill="#fff"/>
      <circle cx="48" cy="40.8" r="1.1" fill="#fff"/>
      <path d="M35 50 Q40 54 45 50" fill="none" stroke="#9a3412" stroke-width="2" stroke-linecap="round"/>
      ${isBoy
        ? `<path d="M21 36 Q28 20 40 24 Q52 19 59 36 Q52 27 45 31 Q39 24 33 31 Q26 27 21 36 Z" fill="#1e243d"/>`
        : `<path d="M21 37 Q28 21 40 25 Q52 21 59 37 Q51 28 40 31 Q29 28 21 37 Z" fill="#231f3b"/>
           <path d="M24 25 Q40 16 56 25" stroke="#ff2a85" stroke-width="3" fill="none"/>`}
      ${hasCrown ? `<path d="M27 20 L30 9 L36 16 L40 6 L44 16 L50 9 L53 20 Z" fill="#fbbf24" stroke="#fef08a" stroke-width="1.2"/>` : ""}
    </svg>`;
}
