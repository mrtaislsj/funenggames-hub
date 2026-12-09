// High-Production 32-Bit Modular Paper-Doll Layers & Zoomed Showcase Renderer (ZERO SVG)
// Covers all 10 subdivided clothing & accessory slots + full-palette colour & pattern overrides!

export const WARDROBE_PALETTES = {
  crimson: { hi: "#f87171", base: "#dc2626", shd: "#991b1b", accent: "#fde047" },
  cobalt: { hi: "#60a5fa", base: "#2563eb", shd: "#1e3a8a", accent: "#38bdf8" },
  emerald: { hi: "#4ade80", base: "#16a34a", shd: "#14532d", accent: "#fef08a" },
  gold: { hi: "#fde047", base: "#eab308", shd: "#a16207", accent: "#ffffff" },
  sakura: { hi: "#f9a8d4", base: "#ec4899", shd: "#9d174d", accent: "#fef08a" },
  violet: { hi: "#c084fc", base: "#9333ea", shd: "#581c87", accent: "#38bdf8" },
  obsidian: { hi: "#64748b", base: "#1e293b", shd: "#0f172a", accent: "#22d3ee" }
};

export function palFor(styleObj, fallback) {
  const custom = styleObj && styleObj.color && styleObj.color !== "default" ? WARDROBE_PALETTES[styleObj.color] : null;
  return custom || fallback;
}

export function drawPatternRect(ctx, x, y, w, h, pattern, accent = "#ffffff") {
  if (!pattern || pattern === "solid") return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.45;
  if (pattern === "stripes") {
    for (let py = y + 2; py < y + h; py += 5) ctx.fillRect(x, py, w, 2);
  } else if (pattern === "checker") {
    for (let py = y; py < y + h; py += 4) {
      for (let px = x; px < x + w; px += 4) {
        if ((Math.floor(px / 4) + Math.floor(py / 4)) % 2 === 0) ctx.fillRect(px, py, 4, 4);
      }
    }
  } else if (pattern === "stars") {
    for (let py = y + 3; py < y + h; py += 8) {
      for (let px = x + 3; px < x + w; px += 8) {
        ctx.fillRect(px - 1, py, 3, 1);
        ctx.fillRect(px, py - 1, 1, 3);
      }
    }
  } else if (pattern === "polka") {
    for (let py = y + 3; py < y + h; py += 6) {
      for (let px = x + 3; px < x + w; px += 6) ctx.fillRect(px, py, 2, 2);
    }
  }
  ctx.restore();
}

// =========================================================================
// 1. CAPE & BACK LAYER (18 items)
// =========================================================================
export function drawCapeBackLayer(ctx, { cape, fullOutfit, bodyY, tick, style }) {
  const wave = Math.sin(tick * 0.28) * 3.5;
  const p = palFor(style, null);

  // Full-outfit automatic tails/capes
  if (fullOutfit === "outfit_dino") {
    const tw = Math.sin(tick * 0.35) * 3;
    ctx.fillStyle = "#16a34a";
    ctx.beginPath();
    ctx.moveTo(58, bodyY + 86);
    ctx.quadraticCurveTo(76, bodyY + 90 + tw, 85, bodyY + 79 + tw * 1.4);
    ctx.quadraticCurveTo(75, bodyY + 99 + tw, 57, bodyY + 96);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#fde047";
    ctx.fillRect(68, bodyY + 80 + tw * 0.5, 4, 5);
    ctx.fillRect(76, bodyY + 78 + tw, 4, 5);
  } else if (fullOutfit === "outfit_axolotl_onesie") {
    const tw = Math.sin(tick * 0.35) * 3;
    ctx.fillStyle = "#f472b6";
    ctx.beginPath();
    ctx.moveTo(58, bodyY + 86);
    ctx.quadraticCurveTo(78, bodyY + 89 + tw, 86, bodyY + 78 + tw);
    ctx.quadraticCurveTo(77, bodyY + 98 + tw, 58, bodyY + 95);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#fbcfe8";
    ctx.fillRect(68, bodyY + 84 + tw, 12, 4);
  } else if (fullOutfit === "outfit_shark_onesie") {
    ctx.fillStyle = "#0284c7";
    ctx.beginPath();
    ctx.moveTo(58, bodyY + 84);
    ctx.lineTo(84, bodyY + 74);
    ctx.lineTo(78, bodyY + 88);
    ctx.lineTo(85, bodyY + 98);
    ctx.lineTo(58, bodyY + 95);
    ctx.closePath();
    ctx.fill();
  }

  if (!cape || cape === "cape_none" || cape === "acc_none") return;

  if (cape === "cape_backpack_adventurer" || cape === "cape_school_satchel") {
    const base = p ? p.base : cape === "cape_school_satchel" ? "#dc2626" : "#d97706";
    const hi = p ? p.hi : cape === "cape_school_satchel" ? "#f87171" : "#fbbf24";
    const trim = p ? p.accent : cape === "cape_school_satchel" ? "#fde047" : "#2563eb";
    ctx.fillStyle = base;
    ctx.beginPath();
    ctx.roundRect(24, bodyY + 58, 48, 34, 9);
    ctx.fill();
    ctx.fillStyle = hi;
    ctx.beginPath();
    ctx.roundRect(27, bodyY + 60, 42, 14, 6);
    ctx.fill();
    ctx.fillStyle = trim;
    ctx.fillRect(20, bodyY + 72, 7, 16);
    ctx.fillRect(69, bodyY + 72, 7, 16);
    drawPatternRect(ctx, 27, bodyY + 60, 42, 28, style?.pattern, trim);
    return;
  }

  if (cape === "cape_plush_shiba") {
    ctx.fillStyle = p ? p.base : "#eab308";
    ctx.beginPath();
    ctx.roundRect(23, bodyY + 59, 50, 32, 12);
    ctx.fill();
    ctx.fillStyle = "#fef3c7";
    ctx.fillRect(28, bodyY + 70, 40, 14);
    // Shiba ears peeking beside shoulders
    ctx.fillStyle = p ? p.base : "#d97706";
    ctx.beginPath();
    ctx.moveTo(22, bodyY + 62); ctx.lineTo(27, bodyY + 50); ctx.lineTo(34, bodyY + 60);
    ctx.moveTo(74, bodyY + 62); ctx.lineTo(69, bodyY + 50); ctx.lineTo(62, bodyY + 60);
    ctx.fill();
    return;
  }

  if (cape === "cape_scarf_tails") {
    const col = p ? p.base : "#ef4444";
    const acc = p ? p.accent : "#fde047";
    for (const dx of [-1, 1]) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(48 + dx * 8, bodyY + 58);
      ctx.quadraticCurveTo(48 + dx * 24 + wave, bodyY + 78, 48 + dx * 30 + wave * 1.4, bodyY + 106);
      ctx.lineTo(48 + dx * 20 + wave * 1.4, bodyY + 108);
      ctx.quadraticCurveTo(48 + dx * 15 + wave, bodyY + 78, 48 + dx * 4, bodyY + 60);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = acc;
      ctx.fillRect(48 + dx * 22 + Math.round(wave * 1.3), bodyY + 100, 8, 4);
    }
    return;
  }

  if (
    cape === "cape_hero_crimson" ||
    cape === "cape_starlight_velvet" ||
    cape === "cape_wizard_arcane" ||
    cape === "cape_royal_ermine"
  ) {
    const defaults = {
      cape_hero_crimson: { hi: "#ef4444", base: "#dc2626", shd: "#991b1b", accent: "#fde047" },
      cape_starlight_velvet: { hi: "#38bdf8", base: "#1d4ed8", shd: "#1e1b4b", accent: "#fde047" },
      cape_wizard_arcane: { hi: "#a855f7", base: "#6b21a8", shd: "#3b0764", accent: "#22d3ee" },
      cape_royal_ermine: { hi: "#9333ea", base: "#6b21a8", shd: "#3b0764", accent: "#f8fafc" }
    };
    const pal = p || defaults[cape];
    const g = ctx.createLinearGradient(48, bodyY + 56, 48, bodyY + 112);
    g.addColorStop(0, pal.hi);
    g.addColorStop(0.6, pal.base);
    g.addColorStop(1, pal.shd);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(28, bodyY + 58);
    ctx.lineTo(68, bodyY + 58);
    ctx.quadraticCurveTo(80 + wave, bodyY + 86, 75 + wave * 1.3, bodyY + 110);
    ctx.lineTo(21 + wave * 1.3, bodyY + 110);
    ctx.quadraticCurveTo(16 + wave, bodyY + 86, 28, bodyY + 58);
    ctx.closePath();
    ctx.fill();

    const pat = style?.pattern && style.pattern !== "solid"
      ? style.pattern
      : cape === "cape_starlight_velvet" || cape === "cape_wizard_arcane"
        ? "stars"
        : "solid";
    drawPatternRect(ctx, 22, bodyY + 62, 52, 46, pat, pal.accent);

    if (cape === "cape_royal_ermine") {
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(22 + Math.round(wave * 1.2), bodyY + 103, 52, 7);
      ctx.fillStyle = "#1e1b4b";
      for (let sx = 27; sx <= 69; sx += 8) ctx.fillRect(sx + Math.round(wave * 1.2), bodyY + 105, 3, 2);
    }
    return;
  }

  if (cape === "cape_samurai_banner") {
    ctx.fillStyle = "#78350f";
    ctx.fillRect(67, bodyY + 14, 3, 72);
    ctx.fillStyle = p ? p.base : "#dc2626";
    ctx.fillRect(69, bodyY + 16, 20, 46);
    ctx.fillStyle = p ? p.accent : "#fde047";
    ctx.fillRect(74, bodyY + 26, 10, 10);
    ctx.fillRect(69, bodyY + 16, 20, 4);
    ctx.fillRect(69, bodyY + 58, 20, 4);
    drawPatternRect(ctx, 69, bodyY + 20, 20, 38, style?.pattern, "#fde047");
    return;
  }

  if (cape === "cape_guitar_rock") {
    ctx.save();
    ctx.translate(48, bodyY + 72);
    ctx.rotate(0.58);
    ctx.fillStyle = "#451a03";
    ctx.fillRect(-2, -38, 4, 32);
    ctx.fillStyle = p ? p.base : "#ef4444";
    ctx.beginPath();
    ctx.ellipse(0, 7, 12, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(-5, 0, 10, 11);
    ctx.fillStyle = "#fde047";
    ctx.fillRect(-4, -40, 8, 5);
    ctx.restore();
    return;
  }

  if (cape === "cape_greatsword") {
    ctx.save();
    ctx.translate(48, bodyY + 70);
    ctx.rotate(-0.62);
    ctx.fillStyle = p ? p.hi : "#e2e8f0";
    ctx.fillRect(-5, -42, 10, 56);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-2, -40, 3, 52);
    ctx.fillStyle = p ? p.accent : "#f59e0b";
    ctx.fillRect(-12, 14, 24, 5);
    ctx.fillStyle = "#7c2d12";
    ctx.fillRect(-2, 19, 4, 13);
    ctx.fillStyle = "#fde047";
    ctx.fillRect(-4, 31, 8, 5);
    ctx.restore();
    return;
  }

  if (cape.startsWith("cape_wings_")) {
    const flap = Math.sin(tick * 0.55) * 6;
    const wy = bodyY + 62 - flap * 0.45;
    const wingThemes = {
      cape_wings_fairy: { c1: "#67e8f9", c2: "#f472b6", alpha: 0.85 },
      cape_wings_angel: { c1: "#ffffff", c2: "#fde047", alpha: 0.96 },
      cape_wings_bat: { c1: "#7e22ce", c2: "#ec4899", alpha: 0.95 },
      cape_wings_dragon: { c1: "#dc2626", c2: "#f59e0b", alpha: 0.96 },
      cape_wings_cyber: { c1: "#22d3ee", c2: "#3b82f6", alpha: 0.9 }
    };
    const wt = p ? { c1: p.hi, c2: p.accent, alpha: 0.92 } : wingThemes[cape];

    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.translate(48, wy);
      ctx.scale(dir, 1);
      ctx.globalAlpha = wt.alpha;
      if (cape === "cape_wings_cyber") {
        // 3 sharp photon mech blades per side
        for (let b = 0; b < 3; b++) {
          ctx.fillStyle = b % 2 === 0 ? wt.c1 : wt.c2;
          ctx.beginPath();
          ctx.moveTo(10, -4 + b * 8);
          ctx.lineTo(42 - b * 4, -22 + b * 12 - flap * 0.4);
          ctx.lineTo(34 - b * 4, -10 + b * 12);
          ctx.closePath();
          ctx.fill();
        }
      } else {
        const wg = ctx.createLinearGradient(8, -14, 44, 16);
        wg.addColorStop(0, wt.c1);
        wg.addColorStop(1, wt.c2);
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.moveTo(10, 0);
        ctx.bezierCurveTo(22, -26 - flap, 44, -22 - flap, 41, 2);
        ctx.bezierCurveTo(43, 18, 26, 22, 10, 12);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.globalAlpha = 0.35;
        ctx.beginPath();
        ctx.ellipse(24, -4 - flap * 0.3, 8, 4, -0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    return;
  }

  if (cape === "cape_jetpack_turbo") {
    for (const tx of [22, 65]) {
      ctx.fillStyle = p ? p.base : "#64748b";
      ctx.beginPath();
      ctx.roundRect(tx, bodyY + 56, 9, 28, 3);
      ctx.fill();
      ctx.fillStyle = p ? p.accent : "#ef4444";
      ctx.fillRect(tx + 1, bodyY + 60, 7, 5);
      const fl = 9 + (tick % 3) * 4;
      ctx.fillStyle = "#f97316";
      ctx.beginPath();
      ctx.moveTo(tx + 1, bodyY + 84);
      ctx.lineTo(tx + 4.5, bodyY + 84 + fl);
      ctx.lineTo(tx + 8, bodyY + 84);
      ctx.fill();
      ctx.fillStyle = "#fef08a";
      ctx.fillRect(tx + 3, bodyY + 84, 3, Math.round(fl * 0.6));
    }
  }
}

// =========================================================================
// 2. MIX & MATCH LEGS LAYER (18 items)
// =========================================================================
export function drawCustomLegsLayer(ctx, { legs, gender, bodyY, isJumping, style }) {
  const isBoy = gender === "boy";
  const lift = isJumping ? -5 : 0;
  const baseY = bodyY + 94 + lift;
  const p = palFor(style, null);

  // Skirt items
  const skirtStyles = {
    legs_pleated_plaid: { a: p ? p.base : "#ec4899", b: p ? p.shd : "#1e3a8a", leg: "#ffd7bc" },
    legs_pleated_tennis: { a: p ? p.hi : "#f8fafc", b: p ? p.base : "#38bdf8", leg: "#ffd7bc" },
    legs_tutu_starlight: { a: p ? p.base : "#9333ea", b: p ? p.accent : "#fde047", leg: "#ffd7bc" }
  };

  if (skirtStyles[legs] || (!isBoy && legs === "legs_uniform_shorts")) {
    const sk = skirtStyles[legs] || { a: "#1e293b", b: "#0f172a", leg: "#ffd7bc" };
    // Bare legs under skirt
    for (const [idx, lx] of [38, 52].entries()) {
      const legShift = isJumping ? (idx === 0 ? -2 : 2) : 0;
      const x = lx + legShift;
      ctx.fillStyle = sk.leg;
      ctx.fillRect(x, baseY, 9, 15);
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(x, baseY + 8, 9, 7);
    }
    // Pleated skirt silhouette
    ctx.fillStyle = sk.a;
    ctx.beginPath();
    ctx.moveTo(33, bodyY + 82);
    ctx.lineTo(63, bodyY + 82);
    ctx.lineTo(70, bodyY + 98 + lift * 0.4);
    ctx.quadraticCurveTo(48, bodyY + 102 + lift * 0.4, 26, bodyY + 98 + lift * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = sk.b;
    ctx.fillRect(28, bodyY + 94 + lift * 0.4, 40, 3);
    drawPatternRect(ctx, 29, bodyY + 84, 38, 13, style?.pattern, sk.b);
    return;
  }

  // Shorts vs Full-length trousers
  const shortsThemes = {
    legs_uniform_shorts: { main: "#1e293b", hi: "#334155", trim: "#60a5fa" },
    legs_soccer_shorts: { main: "#dc2626", hi: "#ef4444", trim: "#fde047" },
    legs_basketball_shorts: { main: "#7e22ce", hi: "#a855f7", trim: "#fde047" }
  };

  const pantsThemes = {
    legs_jeans_blue: { main: "#2563eb", hi: "#60a5fa", trim: "#93c5fd" },
    legs_cargo_street: { main: "#4d7c0f", hi: "#65a30d", trim: "#bef264" },
    legs_joggers_neon: { main: "#1e293b", hi: "#334155", trim: "#22d3ee" },
    legs_overalls_denim: { main: "#1d4ed8", hi: "#3b82f6", trim: "#fde047" },
    legs_ripped_skater: { main: "#334155", hi: "#64748b", trim: "#f97316" },
    legs_ninja_hakama: { main: "#111827", hi: "#1f2937", trim: "#ef4444" },
    legs_samurai_hakama: { main: "#991b1b", hi: "#dc2626", trim: "#fde047" },
    legs_cyber_leggings: { main: "#0f172a", hi: "#1e1b4b", trim: "#00f0ff" },
    legs_paladin_greaves: { main: "#94a3b8", hi: "#e2e8f0", trim: "#fbbf24" },
    legs_pirate_breeches: { main: "#1e293b", hi: "#475569", trim: "#ef4444" },
    legs_royal_slacks: { main: "#581c87", hi: "#7e22ce", trim: "#fde047" },
    legs_mecha_legs: { main: "#dc2626", hi: "#f87171", trim: "#22d3ee" }
  };

  const isShorts = Boolean(shortsThemes[legs]);
  const pt = p
    ? { main: p.base, hi: p.hi, trim: p.accent }
    : shortsThemes[legs] || pantsThemes[legs] || pantsThemes.legs_jeans_blue;

  // Waistband
  ctx.fillStyle = pt.main;
  ctx.fillRect(34, bodyY + 82, 28, 12);
  ctx.fillStyle = pt.trim;
  ctx.fillRect(34, bodyY + 82, 28, 3);

  for (const [idx, lx] of [37, 51].entries()) {
    const legShift = isJumping ? (idx === 0 ? -2 : 2) : 0;
    const x = lx + legShift;
    if (isShorts) {
      ctx.fillStyle = pt.main;
      ctx.fillRect(x, bodyY + 86, 11, 11);
      ctx.fillStyle = pt.trim;
      ctx.fillRect(idx === 0 ? x : x + 9, bodyY + 86, 2, 11);
      // Bare legs below shorts
      ctx.fillStyle = "#ffd7bc";
      ctx.fillRect(x + 1, baseY + 3, 9, 13);
    } else {
      const w = legs === "legs_samurai_hakama" ? 13 : 11;
      ctx.fillStyle = pt.main;
      ctx.fillRect(x, bodyY + 86, w, 24);
      ctx.fillStyle = pt.hi;
      ctx.fillRect(x + 2, bodyY + 88, 3, 20);
      ctx.fillStyle = pt.trim;
      ctx.fillRect(idx === 0 ? x : x + w - 2, bodyY + 88, 2, 20);
      drawPatternRect(ctx, x, bodyY + 86, w, 24, style?.pattern, pt.trim);
    }
  }
}

// =========================================================================
// 3. MIX & MATCH SHOES LAYER (18 items)
// =========================================================================
export function drawCustomShoesLayer(ctx, { shoes, bodyY, isJumping, tick, style }) {
  const lift = isJumping ? -5 : 0;
  const baseY = bodyY + 94 + lift;
  const p = palFor(style, null);

  const themes = {
    shoes_school_classic: { main: "#14171f", acc: "#f8fafc", sole: "#090b10", tall: false },
    shoes_canvas_hi: { main: "#1e293b", acc: "#f8fafc", sole: "#ffffff", tall: true },
    shoes_air_neon: { main: "#0ea5e9", acc: "#ec4899", sole: "#ffffff", tall: true },
    shoes_panda_dunk: { main: "#111827", acc: "#ffffff", sole: "#e2e8f0", tall: false },
    shoes_sakura_runners: { main: "#f472b6", acc: "#fce7f3", sole: "#ffffff", tall: false },
    shoes_cleats_gold: { main: "#eab308", acc: "#ffffff", sole: "#1e293b", tall: false },
    shoes_skate_suede: { main: "#ea580c", acc: "#fde047", sole: "#111827", tall: false },
    shoes_rain_frog: { main: "#16a34a", acc: "#bef264", sole: "#14532d", tall: true },
    shoes_mary_janes: { main: "#be123c", acc: "#fde047", sole: "#881337", tall: false },
    shoes_bunny_slippers: { main: "#ffffff", acc: "#f472b6", sole: "#cbd5e1", tall: false },
    shoes_combat_boots: { main: "#1e293b", acc: "#94a3b8", sole: "#020617", tall: true },
    shoes_roller_skates: { main: "#06b6d4", acc: "#ec4899", sole: "#fde047", tall: true },
    shoes_ninja_tabi: { main: "#0f172a", acc: "#ef4444", sole: "#020617", tall: true },
    shoes_pirate_boots: { main: "#78350f", acc: "#fbbf24", sole: "#451a03", tall: true },
    shoes_paladin_sabatons: { main: "#cbd5e1", acc: "#fbbf24", sole: "#64748b", tall: true },
    shoes_cyber_kicks: { main: "#0f172a", acc: "#00f0ff", sole: "#22d3ee", tall: true },
    shoes_rocket_boots: { main: "#94a3b8", acc: "#ef4444", sole: "#f97316", tall: true },
    shoes_hermes_winged: { main: "#eab308", acc: "#ffffff", sole: "#fef08a", tall: true }
  };

  const st = p
    ? { main: p.base, acc: p.accent, sole: "#f8fafc", tall: themes[shoes]?.tall || false }
    : themes[shoes] || themes.shoes_school_classic;

  for (const [idx, lx] of [38, 52].entries()) {
    const legShift = isJumping ? (idx === 0 ? -2 : 2) : 0;
    const sx = (idx === 0 ? lx - 2 : lx - 1) + legShift;

    // Boot cuff if tall
    if (st.tall) {
      ctx.fillStyle = st.main;
      ctx.fillRect(sx + 1, baseY + 10, 11, 7);
      ctx.fillStyle = st.acc;
      ctx.fillRect(sx + 1, baseY + 10, 11, 2);
    }

    // Shoe body
    ctx.fillStyle = st.main;
    ctx.beginPath();
    ctx.roundRect(sx, baseY + 15, 13, 8, [4, 4, 2, 2]);
    ctx.fill();
    ctx.fillStyle = st.acc;
    ctx.fillRect(sx + 2, baseY + 18, 9, 2);
    ctx.fillStyle = st.sole;
    ctx.fillRect(sx, baseY + 21, 13, 2);

    // Special visible shoe flair
    if (shoes === "shoes_roller_skates") {
      ctx.fillStyle = "#ec4899";
      ctx.fillRect(sx + 1, baseY + 21, 4, 4);
      ctx.fillRect(sx + 8, baseY + 21, 4, 4);
    } else if (shoes === "shoes_hermes_winged") {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(idx === 0 ? sx + 1 : sx + 12, baseY + 15);
      ctx.lineTo(idx === 0 ? sx - 6 : sx + 19, baseY + 9);
      ctx.lineTo(idx === 0 ? sx - 3 : sx + 16, baseY + 16);
      ctx.fill();
    } else if (shoes === "shoes_rocket_boots") {
      ctx.fillStyle = tick % 2 === 0 ? "#f97316" : "#fde047";
      ctx.fillRect(sx + 3, baseY + 23, 7, 3);
    }
  }
}

// =========================================================================
// 4. MIX & MATCH TORSO LAYER (20 items)
// =========================================================================
export function getCustomTorsoPalette(torso, style) {
  const p = palFor(style, null);
  const map = {
    torso_tee_arcade: { hi: "#38bdf8", base: "#0284c7", shd: "#0369a1", acc: "#fde047", short: true },
    torso_hoodie_neon: { hi: "#3b82f6", base: "#1d4ed8", shd: "#1e3a8a", acc: "#22d3ee", short: false },
    torso_varsity_tiger: { hi: "#ef4444", base: "#b91c1c", shd: "#7f1d1d", acc: "#fde047", short: false },
    torso_puffer_winter: { hi: "#fb923c", base: "#ea580c", shd: "#9a3412", acc: "#fef08a", short: false },
    torso_denim_patched: { hi: "#60a5fa", base: "#2563eb", shd: "#1e40af", acc: "#f472b6", short: false },
    torso_soccer_10: { hi: "#f87171", base: "#dc2626", shd: "#991b1b", acc: "#fde047", short: true },
    torso_basketball_23: { hi: "#a855f7", base: "#7e22ce", shd: "#581c87", acc: "#fde047", short: true },
    torso_kitty_knit: { hi: "#fbcfe8", base: "#f472b6", shd: "#db2777", acc: "#ffffff", short: false },
    torso_sweater_argyle: { hi: "#34d399", base: "#059669", shd: "#065f46", acc: "#fde047", short: false },
    torso_hawaiian_shirt: { hi: "#2dd4bf", base: "#0d9488", shd: "#115e59", acc: "#fb7185", short: true },
    torso_tuxedo_blazer: { hi: "#334155", base: "#1e293b", shd: "#0f172a", acc: "#ffffff", short: false },
    torso_chef_coat: { hi: "#ffffff", base: "#f1f5f9", shd: "#cbd5e1", acc: "#ef4444", short: false },
    torso_detective_trench: { hi: "#f59e0b", base: "#d97706", shd: "#92400e", acc: "#fef3c7", short: false },
    torso_kungfu_gi: { hi: "#f8fafc", base: "#e2e8f0", shd: "#94a3b8", acc: "#dc2626", short: false },
    torso_ninja_vest: { hi: "#334155", base: "#1e293b", shd: "#0f172a", acc: "#ef4444", short: false },
    torso_techwear_parka: { hi: "#475569", base: "#1e293b", shd: "#0f172a", acc: "#22d3ee", short: false },
    torso_pirate_coat: { hi: "#b91c1c", base: "#991b1b", shd: "#450a0a", acc: "#fbbf24", short: false },
    torso_paladin_plate: { hi: "#f8fafc", base: "#94a3b8", shd: "#475569", acc: "#fbbf24", short: false },
    torso_mecha_chest: { hi: "#ef4444", base: "#b91c1c", shd: "#7f1d1d", acc: "#22d3ee", short: false },
    torso_royal_tunic: { hi: "#a855f7", base: "#7e22ce", shd: "#4c1d95", acc: "#fde047", short: false }
  };
  const d = map[torso] || map.torso_tee_arcade;
  if (p) return { hi: p.hi, base: p.base, shd: p.shd, acc: p.accent, short: d.short };
  return d;
}

export function drawCustomTorsoDetails(ctx, { torso, bodyY, style }) {
  const t = getCustomTorsoPalette(torso, style);
  // Crisp emblem/detail per torso
  if (torso === "torso_tee_arcade" || torso === "torso_varsity_tiger") {
    ctx.fillStyle = t.acc;
    ctx.fillRect(46, bodyY + 63, 6, 6);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(48, bodyY + 65, 2, 2);
  } else if (torso === "torso_hoodie_neon" || torso === "torso_techwear_parka") {
    ctx.fillStyle = t.acc;
    ctx.fillRect(36, bodyY + 69, 24, 3);
    ctx.fillRect(47, bodyY + 59, 2, 22);
  } else if (torso === "torso_soccer_10" || torso === "torso_basketball_23") {
    ctx.fillStyle = t.acc;
    ctx.fillRect(43, bodyY + 62, 10, 10);
    ctx.fillStyle = t.shd;
    ctx.fillRect(45, bodyY + 64, 2, 6);
    ctx.fillRect(49, bodyY + 64, 3, 6);
  } else if (torso === "torso_tuxedo_blazer") {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(42, bodyY + 58); ctx.lineTo(48, bodyY + 72); ctx.lineTo(54, bodyY + 58);
    ctx.fill();
  } else if (torso === "torso_paladin_plate") {
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(46, bodyY + 60, 4, 20);
    ctx.fillRect(40, bodyY + 66, 16, 4);
  } else if (torso === "torso_mecha_chest") {
    ctx.fillStyle = "#22d3ee";
    ctx.beginPath();
    ctx.arc(48, bodyY + 67, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(47, bodyY + 66, 2, 2);
  } else if (torso === "torso_kitty_knit") {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(48, bodyY + 69, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(45, bodyY + 68, 2, 2);
    ctx.fillRect(49, bodyY + 68, 2, 2);
  }
  drawPatternRect(ctx, 35, bodyY + 59, 26, 23, style?.pattern, t.acc);
}

// =========================================================================
// 5. GLOVES LAYER (18 items)
// =========================================================================
export function drawGlovesLayer(ctx, { gloves, bodyY, isJumping, isWaving, tick, style }) {
  if (!gloves || gloves === "gloves_none") return;
  const p = palFor(style, null);
  const armSway = Math.sin(tick * 0.2) * 2.2;

  const themes = {
    gloves_fingerless_pro: { col: "#0f172a", trim: "#22d3ee", size: 4.4 },
    gloves_boxing_red: { col: "#dc2626", trim: "#fde047", size: 6.4 },
    gloves_paw_kitty: { col: "#f9a8d4", trim: "#ec4899", size: 5.5 },
    gloves_paw_panda: { col: "#1e293b", trim: "#ffffff", size: 5.5 },
    gloves_winter_knit: { col: "#dc2626", trim: "#ffffff", size: 5.2 },
    gloves_chef_oven: { col: "#38bdf8", trim: "#fde047", size: 5.8 },
    gloves_keeper_soccer: { col: "#4ade80", trim: "#1e293b", size: 5.3 },
    gloves_white_tux: { col: "#ffffff", trim: "#cbd5e1", size: 4.4 },
    gloves_leather_biker: { col: "#1e293b", trim: "#94a3b8", size: 4.5 },
    gloves_ninja_wraps: { col: "#b91c1c", trim: "#ffffff", size: 4.6 },
    gloves_ice_frost: { col: "#67e8f9", trim: "#ffffff", size: 5.3 },
    gloves_flame_pyro: { col: "#f97316", trim: "#fde047", size: 5.3 },
    gloves_cyber_power: { col: "#1e1b4b", trim: "#00f0ff", size: 5.2 },
    gloves_paladin_steel: { col: "#cbd5e1", trim: "#fbbf24", size: 5.2 },
    gloves_dragon_claws: { col: "#16a34a", trim: "#fde047", size: 5.6 },
    gloves_starlight_mage: { col: "#7e22ce", trim: "#fde047", size: 5.0 },
    gloves_infinity_gold: { col: "#eab308", trim: "#ec4899", size: 6.0 }
  };

  const gt = p
    ? { col: p.base, trim: p.accent, size: themes[gloves]?.size || 5.0 }
    : themes[gloves] || themes.gloves_fingerless_pro;

  for (const side of [-1, 1]) {
    const isLeft = side === -1;
    const raised = isJumping || (!isLeft && isWaving);
    const waveRot = !isLeft && isWaving ? Math.sin(tick * 0.9) * 0.25 : 0;

    ctx.save();
    ctx.translate(isLeft ? 33 : 63, bodyY + 63);
    if (raised) ctx.rotate((isLeft ? 2.45 : -2.45) + waveRot);
    else ctx.rotate((isLeft ? 0.22 : -0.22) + (isLeft ? armSway : -armSway) * 0.03);

    // Cuff band
    ctx.fillStyle = gt.trim;
    ctx.fillRect(-4, 13, 8, 4);
    // Main glove/gauntlet
    ctx.fillStyle = gt.col;
    ctx.beginPath();
    ctx.arc(0, 19, gt.size, 0, Math.PI * 2);
    ctx.fill();
    // Specular highlight / gem
    ctx.fillStyle = gt.trim;
    ctx.fillRect(-2, 17, 3, 2);
    if (gloves === "gloves_infinity_gold") {
      ctx.fillStyle = "#38bdf8"; ctx.fillRect(-2, 16, 2, 2);
      ctx.fillStyle = "#ef4444"; ctx.fillRect(1, 16, 2, 2);
      ctx.fillStyle = "#4ade80"; ctx.fillRect(-1, 19, 2, 2);
    }
    ctx.restore();
  }
}

// =========================================================================
// 6. NECK LAYER (18 items)
// =========================================================================
export function drawNeckLayer(ctx, { neck, bodyY, tick, style }) {
  if (!neck || neck === "neck_none") return;
  const p = palFor(style, null);
  const wave = Math.sin(tick * 0.35) * 2;
  const ny = bodyY + 57;

  if (neck === "neck_bowtie_red") {
    ctx.fillStyle = p ? p.base : "#dc2626";
    ctx.beginPath();
    ctx.moveTo(41, ny); ctx.lineTo(48, ny + 4); ctx.lineTo(41, ny + 8);
    ctx.moveTo(55, ny); ctx.lineTo(48, ny + 4); ctx.lineTo(55, ny + 8);
    ctx.fill();
    ctx.fillStyle = p ? p.accent : "#fde047";
    ctx.fillRect(46, ny + 2, 4, 4);
  } else if (neck === "neck_tie_gold") {
    ctx.fillStyle = p ? p.base : "#1e3a8a";
    ctx.beginPath();
    ctx.moveTo(46, ny + 1); ctx.lineTo(50, ny + 1); ctx.lineTo(51, ny + 17);
    ctx.lineTo(48, ny + 20); ctx.lineTo(45, ny + 17);
    ctx.fill();
    ctx.fillStyle = p ? p.accent : "#fde047";
    ctx.fillRect(46, ny + 6, 4, 2);
    ctx.fillRect(46, ny + 12, 4, 2);
  } else if (neck === "neck_scarf_cozy" || neck === "neck_scarf_sakura" || neck === "neck_scarf_ninja") {
    const col = p ? p.base : neck === "neck_scarf_sakura" ? "#f472b6" : "#dc2626";
    const acc = p ? p.accent : neck === "neck_scarf_sakura" ? "#fce7f3" : "#fde047";
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.roundRect(33, ny - 1, 30, 8, 4);
    ctx.fill();
    ctx.fillStyle = acc;
    ctx.fillRect(38, ny, 4, 6);
    ctx.fillRect(52, ny, 4, 6);
    const tailLen = neck === "neck_scarf_ninja" ? 26 : 14;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(53, ny + 4);
    ctx.lineTo(61 + wave, ny + 4 + tailLen);
    ctx.lineTo(53 + wave, ny + 4 + tailLen);
    ctx.closePath();
    ctx.fill();
  } else if (neck === "neck_pearl_necklace" || neck === "neck_gold_chain") {
    const isPearl = neck === "neck_pearl_necklace";
    ctx.fillStyle = p ? p.base : isPearl ? "#ffffff" : "#f59e0b";
    for (let a = 0; a <= 6; a++) {
      const px = 39 + a * 3;
      const py = ny + Math.round(Math.sin((a / 6) * Math.PI) * 6);
      ctx.beginPath();
      ctx.arc(px, py, isPearl ? 2 : 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
    if (!isPearl) {
      ctx.fillStyle = "#fde047";
      ctx.fillRect(46, ny + 7, 5, 5);
    }
  } else if (neck === "neck_headphones_rest") {
    ctx.fillStyle = p ? p.base : "#0f172a";
    ctx.fillRect(34, ny + 2, 28, 4);
    ctx.fillStyle = p ? p.accent : "#22d3ee";
    ctx.fillRect(32, ny + 1, 6, 8);
    ctx.fillRect(58, ny + 1, 6, 8);
  } else if (neck === "neck_camera_retro") {
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(42, ny + 4, 2, 6);
    ctx.fillRect(52, ny + 4, 2, 6);
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(40, ny + 9, 16, 11);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(40, ny + 14, 16, 2);
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.arc(48, ny + 14, 4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Heart locket, bell collar, whistle, bandana, lei, amulets, gold medal
    const pendantColors = {
      neck_heart_locket: { band: "#cbd5e1", gem: "#ec4899" },
      neck_bell_collar: { band: "#dc2626", gem: "#fde047" },
      neck_whistle_coach: { band: "#06b6d4", gem: "#e2e8f0" },
      neck_bandana_cowboy: { band: "#dc2626", gem: "#ffffff" },
      neck_lei_flower: { band: "#22c55e", gem: "#f472b6" },
      neck_amulet_emerald: { band: "#eab308", gem: "#10b981" },
      neck_amulet_fury: { band: "#dc2626", gem: "#1e293b" },
      neck_medal_champion: { band: "#2563eb", gem: "#fde047" }
    };
    const pc = p ? { band: p.base, gem: p.accent } : pendantColors[neck] || { band: "#eab308", gem: "#fde047" };
    ctx.fillStyle = pc.band;
    ctx.beginPath();
    ctx.moveTo(39, ny);
    ctx.lineTo(48, ny + 9);
    ctx.lineTo(57, ny);
    ctx.lineTo(54, ny);
    ctx.lineTo(48, ny + 6);
    ctx.lineTo(42, ny);
    ctx.fill();
    ctx.fillStyle = pc.gem;
    ctx.beginPath();
    ctx.arc(48, ny + 10, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(46, ny + 8, 2, 2);
  }
}

// =========================================================================
// 7. EYEWEAR LAYER (18 items)
// =========================================================================
export function drawEyewearLayer(ctx, { eyewear, headY, tick, style }) {
  if (!eyewear || eyewear === "eye_none") return;
  const p = palFor(style, null);
  const ey = headY + 34;

  if (eyewear === "eye_round_scholar" || eyewear === "eye_nerd_thick") {
    const col = p ? p.base : eyewear === "eye_round_scholar" ? "#d97706" : "#0f172a";
    ctx.strokeStyle = col;
    ctx.lineWidth = 2;
    if (eyewear === "eye_round_scholar") {
      ctx.beginPath();
      ctx.arc(41, ey + 4, 6, 0, Math.PI * 2);
      ctx.arc(55, ey + 4, 6, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.strokeRect(34, ey - 1, 12, 9);
      ctx.strokeRect(50, ey - 1, 12, 9);
    }
    ctx.fillStyle = col;
    ctx.fillRect(46, ey + 2, 4, 2);
  } else if (eyewear === "eye_shades_cool" || eyewear === "eye_aviator_gold" || eyewear === "eye_rainbow_prism") {
    const frame = p ? p.base : eyewear === "eye_aviator_gold" ? "#eab308" : "#0f172a";
    const lens =
      eyewear === "eye_rainbow_prism"
        ? `hsl(${(tick * 24) % 360}, 90%, 60%)`
        : eyewear === "eye_aviator_gold"
          ? "#b45309"
          : "#111827";
    ctx.fillStyle = frame;
    ctx.fillRect(32, ey - 1, 32, 3);
    ctx.fillStyle = lens;
    ctx.fillRect(33, ey + 1, 13, 8);
    ctx.fillRect(50, ey + 1, 13, 8);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(35, ey + 2, 4, 2);
    ctx.fillRect(52, ey + 2, 4, 2);
  } else if (eyewear === "eye_star_pop" || eyewear === "eye_heart_glasses") {
    const col = p ? p.base : eyewear === "eye_star_pop" ? "#f59e0b" : "#ec4899";
    for (const cx of [40, 56]) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(cx, ey + 4, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(cx - 2, ey + 1, 3, 2);
    }
    ctx.fillStyle = col;
    ctx.fillRect(46, ey + 2, 4, 2);
  } else if (eyewear === "eye_visor_cyber" || eyewear === "eye_ar_hololens" || eyewear === "eye_laser_visor" || eyewear === "eye_ski_goggles") {
    const col =
      p
        ? p.hi
        : eyewear === "eye_laser_visor"
          ? "#ef4444"
          : eyewear === "eye_ski_goggles"
            ? "#f97316"
            : "#22d3ee";
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(30, ey - 1, 36, 10);
    ctx.fillStyle = col;
    ctx.globalAlpha = eyewear === "eye_ar_hololens" ? 0.65 : 0.95;
    ctx.fillRect(32, ey + 1, 32, 6);
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(35, ey + 2, 12, 2);
  } else if (eyewear === "eye_monocle_gold") {
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(56, ey + 4, 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#fde047";
    ctx.fillRect(61, ey + 9, 2, 10);
  } else if (eyewear === "eye_pirate_patch") {
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(32, ey, 32, 2);
    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.roundRect(35, ey, 11, 9, 3);
    ctx.fill();
  } else if (eyewear === "eye_kitty_whiskers") {
    ctx.fillStyle = "#f472b6";
    ctx.fillRect(31, ey + 7, 5, 3);
    ctx.fillRect(60, ey + 7, 5, 3);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(27, ey + 6, 6, 1.5);
    ctx.fillRect(27, ey + 9, 6, 1.5);
    ctx.fillRect(63, ey + 6, 6, 1.5);
    ctx.fillRect(63, ey + 9, 6, 1.5);
  } else if (eyewear === "eye_3d_cinema") {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(32, ey - 1, 32, 9);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(34, ey + 1, 12, 5);
    ctx.fillStyle = "#06b6d4";
    ctx.fillRect(50, ey + 1, 12, 5);
  } else {
    // Steampunk / Masquerade mask
    ctx.fillStyle = p ? p.base : eyewear === "eye_masquerade" ? "#9333ea" : "#b45309";
    ctx.beginPath();
    ctx.roundRect(31, ey - 2, 34, 11, 5);
    ctx.fill();
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.arc(40, ey + 3, 4, 0, Math.PI * 2);
    ctx.arc(56, ey + 3, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

// =========================================================================
// 8. HEADWEAR LAYER (20 items)
// =========================================================================
export function drawHeadwearLayer(ctx, { head, headY, tick, style }) {
  if (!head || head === "head_none") return;
  const p = palFor(style, null);

  if (head === "head_cap_arcade") {
    ctx.fillStyle = p ? p.base : "#dc2626";
    ctx.beginPath();
    ctx.ellipse(48, headY + 19, 19, 10, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(42, headY + 11, 12, 6);
    ctx.fillStyle = p ? p.shd : "#1d4ed8";
    ctx.beginPath();
    ctx.roundRect(35, headY + 18, 30, 5, 2);
    ctx.fill();
  } else if (head === "head_beanie_skate") {
    ctx.fillStyle = p ? p.base : "#0d9488";
    ctx.beginPath();
    ctx.ellipse(48, headY + 17, 19, 11, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p ? p.accent : "#fde047";
    ctx.beginPath();
    ctx.roundRect(29, headY + 15, 38, 6, 3);
    ctx.fill();
    ctx.fillRect(44, headY + 5, 8, 5);
  } else if (head === "head_beret_artist") {
    ctx.fillStyle = p ? p.base : "#dc2626";
    ctx.beginPath();
    ctx.ellipse(46, headY + 15, 19, 8, -0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(44, headY + 7, 3, 4);
  } else if (head === "head_cat_ears" || head === "head_bunny_ears") {
    ctx.fillStyle = p ? p.base : head === "head_bunny_ears" ? "#ffffff" : "#ec4899";
    ctx.fillRect(31, headY + 17, 34, 3);
    if (head === "head_cat_ears") {
      ctx.beginPath();
      ctx.moveTo(29, headY + 18); ctx.lineTo(34, headY + 4); ctx.lineTo(41, headY + 16);
      ctx.moveTo(67, headY + 18); ctx.lineTo(62, headY + 4); ctx.lineTo(55, headY + 16);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.roundRect(33, headY - 4, 8, 22, 4);
      ctx.roundRect(55, headY - 4, 8, 22, 4);
      ctx.fill();
      ctx.fillStyle = "#f472b6";
      ctx.fillRect(35, headY, 4, 14);
      ctx.fillRect(57, headY, 4, 14);
    }
  } else if (head === "head_frog_bucket") {
    ctx.fillStyle = p ? p.base : "#16a34a";
    ctx.beginPath();
    ctx.roundRect(28, headY + 10, 40, 11, 5);
    ctx.fill();
    ctx.fillStyle = "#22c55e";
    ctx.fillRect(24, headY + 18, 48, 5);
    // Big cute frog eyes on top
    for (const ex of [37, 59]) {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(ex, headY + 10, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(ex - 1, headY + 9, 3, 3);
    }
  } else if (head === "head_chef_toque") {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(38, headY + 8, 8, 0, Math.PI * 2);
    ctx.arc(48, headY + 6, 9, 0, Math.PI * 2);
    ctx.arc(58, headY + 8, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f1f5f9";
    ctx.fillRect(33, headY + 11, 30, 10);
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(33, headY + 18, 30, 3);
  } else if (head === "head_straw_luffy") {
    ctx.fillStyle = "#facc15";
    ctx.beginPath();
    ctx.ellipse(48, headY + 19, 27, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(48, headY + 15, 16, 10, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(33, headY + 14, 30, 4);
  } else if (head === "head_headphones_cat") {
    ctx.strokeStyle = p ? p.base : "#0f172a";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(48, headY + 34, 21, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
    ctx.fillStyle = "#22d3ee";
    ctx.fillRect(25, headY + 28, 7, 15);
    ctx.fillRect(64, headY + 28, 7, 15);
    // Glowing cat ears on headset
    ctx.fillStyle = "#ec4899";
    ctx.beginPath();
    ctx.moveTo(31, headY + 16); ctx.lineTo(35, headY + 5); ctx.lineTo(41, headY + 14);
    ctx.moveTo(65, headY + 16); ctx.lineTo(61, headY + 5); ctx.lineTo(55, headY + 14);
    ctx.fill();
  } else if (head === "head_bandana_ninja") {
    ctx.fillStyle = p ? p.base : "#dc2626";
    ctx.fillRect(29, headY + 16, 38, 7);
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(39, headY + 17, 18, 5);
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(46, headY + 18, 4, 3);
  } else if (head === "head_wizard_star" || head === "head_witch_pumpkin") {
    const col = p ? p.base : head === "head_witch_pumpkin" ? "#1e1b4b" : "#7e22ce";
    const acc = p ? p.accent : head === "head_witch_pumpkin" ? "#f97316" : "#fde047";
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(48, headY + 19, 25, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(33, headY + 18); ctx.lineTo(50, headY - 8); ctx.lineTo(63, headY + 18);
    ctx.fill();
    ctx.fillStyle = acc;
    ctx.fillRect(37, headY + 13, 22, 4);
    ctx.fillRect(46, headY + 4, 4, 4);
  } else if (head === "head_pirate_tricorn") {
    ctx.fillStyle = p ? p.base : "#1e293b";
    ctx.beginPath();
    ctx.moveTo(24, headY + 18); ctx.lineTo(48, headY + 4); ctx.lineTo(72, headY + 18);
    ctx.lineTo(62, headY + 23); ctx.lineTo(34, headY + 23);
    ctx.fill();
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(44, headY + 12, 8, 5);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(61, headY + 8, 8, 4, -0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (head === "head_astronaut_helmet") {
    ctx.strokeStyle = "#f1f5f9";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(48, headY + 35, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "rgba(56, 189, 248, 0.25)";
    ctx.beginPath();
    ctx.arc(48, headY + 35, 20, 0, Math.PI * 2);
    ctx.fill();
  } else if (head === "head_knight_helm" || head === "head_samurai_kabuto" || head === "head_cyber_helm") {
    const col = p ? p.base : head === "head_samurai_kabuto" ? "#991b1b" : head === "head_cyber_helm" ? "#0f172a" : "#94a3b8";
    const acc = p ? p.accent : head === "head_cyber_helm" ? "#22d3ee" : "#fde047";
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(48, headY + 27, 21, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(27, headY + 18, 42, 12);
    ctx.fillStyle = acc;
    if (head === "head_samurai_kabuto") {
      ctx.beginPath();
      ctx.moveTo(48, headY + 14); ctx.lineTo(36, headY + 2); ctx.lineTo(42, headY + 16);
      ctx.moveTo(48, headY + 14); ctx.lineTo(60, headY + 2); ctx.lineTo(54, headY + 16);
      ctx.fill();
    } else if (head === "head_cyber_helm") {
      ctx.fillRect(32, headY + 28, 32, 10);
      ctx.fillStyle = "#ec4899";
      ctx.fillRect(36, headY + 31, 6, 4);
      ctx.fillRect(54, headY + 31, 6, 4);
    } else {
      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.ellipse(48, headY + 6, 12, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (head === "head_halo_angel") {
    const fy = Math.round(Math.sin(tick * 0.25) * 2);
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(48, headY + 7 + fy, 15, 4.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (head === "head_ruby_crown") {
    const cy = headY + 7;
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.moveTo(33, cy + 12);
    ctx.lineTo(35, cy);
    ctx.lineTo(42, cy + 6);
    ctx.lineTo(48, cy - 3);
    ctx.lineTo(54, cy + 6);
    ctx.lineTo(61, cy);
    ctx.lineTo(63, cy + 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ef4444"; ctx.fillRect(46, cy + 5, 4, 4);
    ctx.fillStyle = "#38bdf8"; ctx.fillRect(37, cy + 8, 3, 3);
    ctx.fillStyle = "#38bdf8"; ctx.fillRect(56, cy + 8, 3, 3);
  }
}

// =========================================================================
// 9. RING SIGNET & ELEMENTAL HAND/AURA FX (18 items)
// =========================================================================
export function drawRingFX(ctx, { rings, bodyY, tick, isJumping }) {
  if (!rings || rings === "ring_none") return;
  const rx = 29;
  const ry = bodyY + (isJumping ? 52 : 83);

  const gems = {
    ring_copper_lucky: "#b45309",
    ring_silver_moon: "#e2e8f0",
    ring_gold_band: "#facc15",
    ring_emerald_leaf: "#10b981",
    ring_sapphire_wave: "#3b82f6",
    ring_ruby_heart: "#ef4444",
    ring_amethyst_star: "#a855f7",
    ring_pixel_cat: "#f472b6",
    ring_diamond_halo: "#ffffff",
    ring_flame_inferno: "#f97316",
    ring_frost_blizzard: "#67e8f9",
    ring_lightning_volt: "#fde047",
    ring_sakura_petal: "#f9a8d4",
    ring_cyber_holo: "#22d3ee",
    ring_galaxy_orbit: "#818cf8",
    ring_dragon_eye: "#22c55e",
    ring_prism_eternal: `hsl(${(tick * 30) % 360}, 95%, 62%)`
  };
  const col = gems[rings] || "#fde047";

  // Visible gleaming signet band + gemstone directly on hand
  ctx.fillStyle = "#1e1b4b";
  ctx.fillRect(rx - 3, ry - 3, 7, 7);
  ctx.fillStyle = "#fde047";
  ctx.fillRect(rx - 2, ry - 1, 5, 3);
  ctx.fillStyle = col;
  ctx.fillRect(rx - 2, ry - 3, 4, 4);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(rx - 1, ry - 2, 1, 1);

  // Orbiting elemental/magical aura around the hand & feet for higher rings
  const isAura = [
    "ring_flame_inferno", "ring_frost_blizzard", "ring_lightning_volt",
    "ring_sakura_petal", "ring_cyber_holo", "ring_galaxy_orbit",
    "ring_dragon_eye", "ring_prism_eternal", "ring_diamond_halo"
  ].includes(rings);

  if (isAura) {
    for (let i = 0; i < 4; i++) {
      const ang = tick * 0.35 + (i * Math.PI) / 2;
      const ox = Math.round(48 + Math.cos(ang) * 32);
      const oy = Math.round(bodyY + 86 + Math.sin(ang) * 20);
      ctx.fillStyle = col;
      ctx.fillRect(ox - 2, oy, 5, 1);
      ctx.fillRect(ox, oy - 2, 1, 5);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(ox, oy, 1, 1);
    }
  }
}
