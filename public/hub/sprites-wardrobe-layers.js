// High-Production 32-Bit Modular Paper-Doll Layers & Zoomed Showcase Renderer (ZERO SVG)
// Covers all 16 subdivided categories × 30 items (480 items) + full-palette colour & pattern overrides!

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
  ctx.globalAlpha = 0.42;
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

function drawSparklePx(ctx, cx, cy, col, r = 2) {
  ctx.fillStyle = col;
  ctx.fillRect(Math.round(cx - r), Math.round(cy), r * 2 + 1, 1);
  ctx.fillRect(Math.round(cx), Math.round(cy - r), 1, r * 2 + 1);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(Math.round(cx), Math.round(cy), 1, 1);
}

// =========================================================================
// 1. CAPE & BACK LAYER (30 items)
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
  } else if (fullOutfit === "outfit_capybara_onesie") {
    ctx.fillStyle = "#b45309";
    ctx.beginPath();
    ctx.ellipse(62, bodyY + 90, 5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (
    fullOutfit === "outfit_medieval_monarch" ||
    fullOutfit === "outfit_astral_oracle" ||
    fullOutfit === "outfit_starlight_knight"
  ) {
    const cMap = {
      outfit_medieval_monarch: { hi: "#ef4444", base: "#b91c1c", shd: "#7f1d1d", trim: "#fde047" },
      outfit_astral_oracle: { hi: "#6366f1", base: "#312e81", shd: "#1e1b4b", trim: "#fde047" },
      outfit_starlight_knight: { hi: "#38bdf8", base: "#1d4ed8", shd: "#1e3a8a", trim: "#e0f2fe" }
    };
    const cp = cMap[fullOutfit];
    const g = ctx.createLinearGradient(48, bodyY + 58, 48, bodyY + 110);
    g.addColorStop(0, cp.hi);
    g.addColorStop(0.6, cp.base);
    g.addColorStop(1, cp.shd);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(30, bodyY + 59);
    ctx.lineTo(66, bodyY + 59);
    ctx.quadraticCurveTo(78 + wave, bodyY + 86, 73 + wave * 1.2, bodyY + 108);
    ctx.lineTo(23 + wave * 1.2, bodyY + 108);
    ctx.quadraticCurveTo(18 + wave, bodyY + 86, 30, bodyY + 59);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = cp.trim;
    ctx.fillRect(25 + Math.round(wave * 1.1), bodyY + 103, 46, 4);
  }

  if (!cape || cape === "cape_none" || cape === "acc_none") return;

  // Backpacks & Rucksacks
  if (cape === "cape_backpack_adventurer" || cape === "cape_school_satchel" || cape === "cape_alchemist_pack") {
    const def = {
      cape_backpack_adventurer: { base: "#d97706", hi: "#fbbf24", shd: "#92400e", trim: "#2563eb" },
      cape_school_satchel: { base: "#dc2626", hi: "#f87171", shd: "#7f1d1d", trim: "#fde047" },
      cape_alchemist_pack: { base: "#78350f", hi: "#b45309", shd: "#451a03", trim: "#10b981" }
    }[cape];
    const base = p ? p.base : def.base;
    const hi = p ? p.hi : def.hi;
    const shd = p ? p.shd : def.shd;
    const trim = p ? p.accent : def.trim;

    ctx.fillStyle = shd;
    ctx.beginPath();
    ctx.roundRect(23, bodyY + 59, 50, 34, 9);
    ctx.fill();
    ctx.fillStyle = base;
    ctx.beginPath();
    ctx.roundRect(25, bodyY + 58, 46, 32, 8);
    ctx.fill();
    ctx.fillStyle = hi;
    ctx.beginPath();
    ctx.roundRect(27, bodyY + 60, 42, 13, 6);
    ctx.fill();
    ctx.fillStyle = trim;
    ctx.fillRect(20, bodyY + 72, 6, 15);
    ctx.fillRect(70, bodyY + 72, 6, 15);
    if (cape === "cape_alchemist_pack") {
      // Glowing cyan & emerald potion flasks sticking out
      ctx.fillStyle = "#22d3ee";
      ctx.fillRect(20, bodyY + 63, 6, 8);
      ctx.fillStyle = "#4ade80";
      ctx.fillRect(70, bodyY + 63, 6, 8);
      ctx.fillStyle = "#fde047";
      ctx.fillRect(45, bodyY + 70, 6, 5);
    } else {
      ctx.fillStyle = "#fde047";
      ctx.fillRect(45, bodyY + 70, 6, 4);
    }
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
    ctx.fillStyle = p ? p.base : "#d97706";
    ctx.beginPath();
    ctx.moveTo(22, bodyY + 62); ctx.lineTo(27, bodyY + 50); ctx.lineTo(34, bodyY + 60);
    ctx.moveTo(74, bodyY + 62); ctx.lineTo(69, bodyY + 50); ctx.lineTo(62, bodyY + 60);
    ctx.fill();
    return;
  }

  if (cape === "cape_scarf_tails") {
    const col = p ? p.base : "#ef4444";
    const shd = p ? p.shd : "#991b1b";
    const acc = p ? p.accent : "#fde047";
    for (const dx of [-1, 1]) {
      ctx.fillStyle = shd;
      ctx.beginPath();
      ctx.moveTo(48 + dx * 8, bodyY + 58);
      ctx.quadraticCurveTo(48 + dx * 25 + wave, bodyY + 78, 48 + dx * 31 + wave * 1.4, bodyY + 106);
      ctx.lineTo(48 + dx * 20 + wave * 1.4, bodyY + 108);
      ctx.quadraticCurveTo(48 + dx * 15 + wave, bodyY + 78, 48 + dx * 4, bodyY + 60);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(48 + dx * 8, bodyY + 58);
      ctx.quadraticCurveTo(48 + dx * 23 + wave, bodyY + 78, 48 + dx * 28 + wave * 1.3, bodyY + 104);
      ctx.lineTo(48 + dx * 21 + wave * 1.3, bodyY + 105);
      ctx.quadraticCurveTo(48 + dx * 16 + wave, bodyY + 78, 48 + dx * 5, bodyY + 60);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = acc;
      ctx.fillRect(48 + dx * 22 + Math.round(wave * 1.3), bodyY + 100, 8, 4);
    }
    return;
  }

  // Flowing Capes & Cloaks (Hero, Starlight, Wizard, Royal Ermine, Ranger, Crusader, Northern Fur, Heraldic, Druid Leaves)
  const capeThemes = {
    cape_hero_crimson: { hi: "#ef4444", base: "#dc2626", shd: "#991b1b", accent: "#fde047", pat: "solid" },
    cape_starlight_velvet: { hi: "#38bdf8", base: "#1d4ed8", shd: "#1e1b4b", accent: "#fde047", pat: "stars" },
    cape_wizard_arcane: { hi: "#a855f7", base: "#6b21a8", shd: "#3b0764", accent: "#22d3ee", pat: "stars" },
    cape_royal_ermine: { hi: "#9333ea", base: "#6b21a8", shd: "#3b0764", accent: "#f8fafc", pat: "solid" },
    cape_ranger_cloak: { hi: "#4d7c0f", base: "#365314", shd: "#1a2e05", accent: "#d97706", pat: "solid" },
    cape_crusader_cloak: { hi: "#ffffff", base: "#e2e8f0", shd: "#94a3b8", accent: "#dc2626", pat: "solid" },
    cape_northern_fur: { hi: "#475569", base: "#1e293b", shd: "#0f172a", accent: "#cbd5e1", pat: "solid" },
    cape_heraldic_banner: { hi: "#ef4444", base: "#b91c1c", shd: "#7f1d1d", accent: "#fbbf24", pat: "checker" },
    cape_druid_leaves: { hi: "#22c55e", base: "#15803d", shd: "#14532d", accent: "#bef264", pat: "polka" }
  };

  if (capeThemes[cape]) {
    const pal = p ? { ...capeThemes[cape], hi: p.hi, base: p.base, shd: p.shd, accent: p.accent } : capeThemes[cape];
    const g = ctx.createLinearGradient(48, bodyY + 56, 48, bodyY + 112);
    g.addColorStop(0, pal.hi);
    g.addColorStop(0.55, pal.base);
    g.addColorStop(1, pal.shd);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(27, bodyY + 58);
    ctx.lineTo(69, bodyY + 58);
    ctx.quadraticCurveTo(81 + wave, bodyY + 86, 76 + wave * 1.3, bodyY + 110);
    if (cape === "cape_heraldic_banner") {
      ctx.lineTo(54 + wave * 1.1, bodyY + 104);
      ctx.lineTo(48 + wave, bodyY + 95);
      ctx.lineTo(42 + wave * 1.1, bodyY + 104);
    }
    ctx.lineTo(20 + wave * 1.3, bodyY + 110);
    ctx.quadraticCurveTo(15 + wave, bodyY + 86, 27, bodyY + 58);
    ctx.closePath();
    ctx.fill();

    // Inner fold shadows for 32-bit drapery depth
    ctx.fillStyle = pal.shd;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.moveTo(35, bodyY + 62);
    ctx.lineTo(39, bodyY + 62);
    ctx.lineTo(34 + wave, bodyY + 108);
    ctx.lineTo(29 + wave, bodyY + 108);
    ctx.closePath();
    ctx.moveTo(57, bodyY + 62);
    ctx.lineTo(61, bodyY + 62);
    ctx.lineTo(67 + wave, bodyY + 108);
    ctx.lineTo(62 + wave, bodyY + 108);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    const pat = style?.pattern && style.pattern !== "solid" ? style.pattern : pal.pat;
    drawPatternRect(ctx, 22, bodyY + 62, 52, 46, pat, pal.accent);

    if (cape === "cape_royal_ermine" || cape === "cape_northern_fur") {
      ctx.fillStyle = cape === "cape_royal_ermine" ? "#f8fafc" : "#94a3b8";
      ctx.fillRect(21 + Math.round(wave * 1.2), bodyY + 103, 54, 7);
      if (cape === "cape_royal_ermine") {
        ctx.fillStyle = "#1e1b4b";
        for (let sx = 27; sx <= 69; sx += 8) ctx.fillRect(sx + Math.round(wave * 1.2), bodyY + 105, 3, 2);
      }
      // Fur collar shoulder mantle
      ctx.fillRect(24, bodyY + 56, 48, 6);
    } else if (cape === "cape_crusader_cloak") {
      ctx.fillStyle = pal.accent;
      ctx.fillRect(25 + Math.round(wave), bodyY + 78, 5, 16);
      ctx.fillRect(22 + Math.round(wave), bodyY + 83, 11, 5);
    } else if (cape === "cape_druid_leaves") {
      ctx.fillStyle = pal.accent;
      for (let lx = 26; lx <= 66; lx += 10) {
        ctx.fillRect(lx + Math.round(wave * 1.1), bodyY + 104, 6, 4);
      }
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

  if (cape === "cape_guitar_rock" || cape === "cape_bard_lute_back") {
    ctx.save();
    ctx.translate(48, bodyY + 72);
    ctx.rotate(0.58);
    ctx.fillStyle = "#451a03";
    ctx.fillRect(-2, -38, 4, 32);
    ctx.fillStyle = p ? p.base : cape === "cape_bard_lute_back" ? "#b45309" : "#ef4444";
    ctx.beginPath();
    ctx.ellipse(0, 7, 12, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = cape === "cape_bard_lute_back" ? "#451a03" : "#f8fafc";
    if (cape === "cape_bard_lute_back") {
      ctx.beginPath();
      ctx.arc(0, 5, 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(-5, 0, 10, 11);
    }
    ctx.fillStyle = "#fde047";
    ctx.fillRect(-4, -40, 8, 5);
    ctx.restore();
    return;
  }

  if (cape === "cape_greatsword") {
    ctx.save();
    ctx.translate(48, bodyY + 70);
    ctx.rotate(-0.62);
    ctx.fillStyle = p ? p.shd : "#94a3b8";
    ctx.fillRect(-5, -42, 10, 56);
    ctx.fillStyle = p ? p.hi : "#e2e8f0";
    ctx.fillRect(-4, -41, 6, 54);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-2, -40, 2, 52);
    ctx.fillStyle = p ? p.accent : "#f59e0b";
    ctx.fillRect(-12, 14, 24, 5);
    ctx.fillStyle = "#7c2d12";
    ctx.fillRect(-2, 19, 4, 13);
    ctx.fillStyle = "#fde047";
    ctx.fillRect(-4, 31, 8, 5);
    ctx.restore();
    return;
  }

  if (cape === "cape_archer_quiver") {
    ctx.save();
    ctx.translate(48, bodyY + 70);
    ctx.rotate(0.5);
    // Curved yew bow
    ctx.strokeStyle = "#92400e";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(8, 0, 24, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
    // Leather quiver + crimson-fletched arrows
    ctx.fillStyle = p ? p.base : "#78350f";
    ctx.beginPath();
    ctx.roundRect(-6, -12, 10, 28, 3);
    ctx.fill();
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(-5, -20, 3, 7);
    ctx.fillRect(-1, -22, 3, 9);
    ctx.fillStyle = "#fde047";
    ctx.fillRect(-6, -8, 10, 3);
    ctx.restore();
    return;
  }

  if (cape === "cape_knight_shield_back") {
    const col = p ? p.base : "#1d4ed8";
    const trim = p ? p.accent : "#fbbf24";
    ctx.fillStyle = "#cbd5e1";
    ctx.beginPath();
    ctx.moveTo(31, bodyY + 54);
    ctx.lineTo(65, bodyY + 54);
    ctx.lineTo(65, bodyY + 76);
    ctx.quadraticCurveTo(48, bodyY + 95, 31, bodyY + 76);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(34, bodyY + 57);
    ctx.lineTo(62, bodyY + 57);
    ctx.lineTo(62, bodyY + 75);
    ctx.quadraticCurveTo(48, bodyY + 91, 34, bodyY + 75);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = trim;
    ctx.fillRect(46, bodyY + 62, 4, 18);
    ctx.fillRect(39, bodyY + 68, 18, 4);
    return;
  }

  if (cape === "cape_floating_tomes") {
    const positions = [
      [18, bodyY + 54, "#7e22ce", "#22d3ee"],
      [72, bodyY + 58, "#b91c1c", "#fde047"],
      [21, bodyY + 84, "#0f766e", "#a7f3d0"]
    ];
    positions.forEach(([bx, by, cover, rune], idx) => {
      const bob = Math.round(Math.sin(tick * 0.28 + idx * 2) * 3);
      ctx.fillStyle = cover;
      ctx.beginPath();
      ctx.roundRect(bx - 6, by + bob - 7, 12, 15, 2);
      ctx.fill();
      ctx.fillStyle = "#fef3c7";
      ctx.fillRect(bx - 4, by + bob - 5, 9, 11);
      ctx.fillStyle = rune;
      ctx.fillRect(bx - 2, by + bob - 2, 4, 4);
    });
    return;
  }

  if (cape.startsWith("cape_wings_") || cape === "cape_bubble_wings") {
    const flap = Math.sin(tick * 0.55) * 6;
    const wy = bodyY + 62 - flap * 0.45;
    const wingThemes = {
      cape_wings_fairy: { c1: "#67e8f9", c2: "#f472b6", alpha: 0.88 },
      cape_bubble_wings: { c1: "#e0f2fe", c2: "#f0abfc", alpha: 0.72 },
      cape_wings_angel: { c1: "#ffffff", c2: "#fde047", alpha: 0.96 },
      cape_wings_bat: { c1: "#7e22ce", c2: "#ec4899", alpha: 0.95 },
      cape_wings_dragon: { c1: "#dc2626", c2: "#f59e0b", alpha: 0.96 },
      cape_wings_phoenix: { c1: "#fde047", c2: "#ef4444", alpha: 0.96 },
      cape_wings_cyber: { c1: "#22d3ee", c2: "#3b82f6", alpha: 0.92 }
    };
    const wt = p ? { c1: p.hi, c2: p.accent, alpha: 0.92 } : wingThemes[cape] || wingThemes.cape_wings_fairy;

    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.translate(48, wy);
      ctx.scale(dir, 1);
      ctx.globalAlpha = wt.alpha;
      if (cape === "cape_wings_cyber") {
        for (let b = 0; b < 3; b++) {
          ctx.fillStyle = b % 2 === 0 ? wt.c1 : wt.c2;
          ctx.beginPath();
          ctx.moveTo(10, -4 + b * 8);
          ctx.lineTo(42 - b * 4, -22 + b * 12 - flap * 0.4);
          ctx.lineTo(34 - b * 4, -10 + b * 12);
          ctx.closePath();
          ctx.fill();
        }
      } else if (cape === "cape_bubble_wings") {
        const bg = ctx.createRadialGradient(24, -6 - flap * 0.4, 2, 24, -4, 20);
        bg.addColorStop(0, "#ffffff");
        bg.addColorStop(0.55, wt.c1);
        bg.addColorStop(1, wt.c2);
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.ellipse(24, -6 - flap * 0.35, 16, 11, -0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(20, 10 + flap * 0.25, 11, 8, 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(28, -11 - flap * 0.35, 4, 2);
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
        // Feather / wing membrane ribs
        ctx.strokeStyle = "rgba(255,255,255,0.45)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(12, 2); ctx.lineTo(36, -12 - flap * 0.6);
        ctx.moveTo(12, 6); ctx.lineTo(38, 2 - flap * 0.3);
        ctx.stroke();
      }
      ctx.restore();
    }
    return;
  }

  if (cape === "cape_jetpack_turbo") {
    for (const tx of [22, 65]) {
      const jg = ctx.createLinearGradient(tx, 0, tx + 9, 0);
      jg.addColorStop(0, p ? p.shd : "#334155");
      jg.addColorStop(0.5, p ? p.hi : "#cbd5e1");
      jg.addColorStop(1, p ? p.base : "#64748b");
      ctx.fillStyle = jg;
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
// 2. MIX & MATCH LEGS LAYER (30 items)
// =========================================================================
export function drawCustomLegsLayer(ctx, { legs, gender, bodyY, isJumping, style }) {
  const isBoy = gender === "boy";
  const lift = isJumping ? -5 : 0;
  const baseY = bodyY + 94 + lift;
  const p = palFor(style, null);

  const skirtStyles = {
    legs_pleated_plaid: { a: p ? p.base : "#ec4899", b: p ? p.shd : "#1e3a8a", hi: p ? p.hi : "#f9a8d4", leg: "#ffd7bc" },
    legs_pleated_tennis: { a: p ? p.hi : "#f8fafc", b: p ? p.base : "#38bdf8", hi: "#ffffff", leg: "#ffd7bc" },
    legs_star_denim_skirt: { a: p ? p.base : "#1d4ed8", b: p ? p.accent : "#fde047", hi: p ? p.hi : "#60a5fa", leg: "#ffd7bc" },
    legs_tutu_starlight: { a: p ? p.base : "#9333ea", b: p ? p.accent : "#fde047", hi: p ? p.hi : "#c084fc", leg: "#ffd7bc" },
    legs_medieval_gown: { a: p ? p.base : "#991b1b", b: p ? p.accent : "#fbbf24", hi: p ? p.hi : "#dc2626", leg: "#ffd7bc" },
    legs_arcane_skirt: { a: p ? p.base : "#312e81", b: p ? p.accent : "#22d3ee", hi: p ? p.hi : "#6366f1", leg: "#ffd7bc" },
    legs_astral_robes: { a: p ? p.base : "#1e1b4b", b: p ? p.accent : "#fde047", hi: p ? p.hi : "#4338ca", leg: "#ffd7bc" }
  };

  if (skirtStyles[legs] || (!isBoy && legs === "legs_uniform_shorts")) {
    const sk = skirtStyles[legs] || { a: "#1e293b", b: "#0f172a", hi: "#334155", leg: "#ffd7bc" };
    for (const [idx, lx] of [38, 52].entries()) {
      const legShift = isJumping ? (idx === 0 ? -2 : 2) : 0;
      const x = lx + legShift;
      const lg = ctx.createLinearGradient(x, 0, x + 9, 0);
      lg.addColorStop(0, "#dfa182");
      lg.addColorStop(0.55, sk.leg);
      lg.addColorStop(1, "#dfa182");
      ctx.fillStyle = lg;
      ctx.fillRect(x, baseY, 9, 15);
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(x, baseY + 8, 9, 7);
    }
    const isLongGown = legs === "legs_medieval_gown" || legs === "legs_astral_robes";
    const skirtBot = bodyY + (isLongGown ? 108 : 98) + lift * 0.4;
    const sg = ctx.createLinearGradient(28, bodyY + 82, 68, skirtBot);
    sg.addColorStop(0, sk.hi);
    sg.addColorStop(0.55, sk.a);
    sg.addColorStop(1, sk.b);
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(33, bodyY + 82);
    ctx.lineTo(63, bodyY + 82);
    ctx.lineTo(71, skirtBot);
    ctx.quadraticCurveTo(48, skirtBot + 4, 25, skirtBot);
    ctx.closePath();
    ctx.fill();
    // Pleat shadow lines
    ctx.fillStyle = "rgba(15,23,42,0.28)";
    for (const px of [38, 45, 51, 58]) {
      ctx.fillRect(px, bodyY + 84, 1.5, skirtBot - bodyY - 86);
    }
    ctx.fillStyle = sk.b;
    ctx.fillRect(27, skirtBot - 3, 42, 3);
    if (legs === "legs_star_denim_skirt" || legs === "legs_astral_robes") {
      drawSparklePx(ctx, 37, bodyY + 90, "#fde047", 2);
      drawSparklePx(ctx, 57, bodyY + 94, "#fde047", 2);
    }
    drawPatternRect(ctx, 29, bodyY + 84, 38, skirtBot - bodyY - 86, style?.pattern, sk.b);
    return;
  }

  const shortsThemes = {
    legs_uniform_shorts: { main: "#1e293b", hi: "#334155", shd: "#0f172a", trim: "#60a5fa" },
    legs_soccer_shorts: { main: "#dc2626", hi: "#ef4444", shd: "#991b1b", trim: "#fde047" },
    legs_basketball_shorts: { main: "#7e22ce", hi: "#a855f7", shd: "#581c87", trim: "#fde047" }
  };

  const pantsThemes = {
    legs_jeans_blue: { main: "#2563eb", hi: "#60a5fa", shd: "#1e3a8a", trim: "#93c5fd" },
    legs_cargo_street: { main: "#4d7c0f", hi: "#65a30d", shd: "#365314", trim: "#bef264" },
    legs_joggers_neon: { main: "#1e293b", hi: "#334155", shd: "#0f172a", trim: "#22d3ee" },
    legs_parachute_pants: { main: "#475569", hi: "#64748b", shd: "#334155", trim: "#38bdf8", wide: true },
    legs_overalls_denim: { main: "#1d4ed8", hi: "#3b82f6", shd: "#1e3a8a", trim: "#fde047" },
    legs_ripped_skater: { main: "#334155", hi: "#64748b", shd: "#1e293b", trim: "#f97316", wide: true },
    legs_ninja_hakama: { main: "#111827", hi: "#1f2937", shd: "#030712", trim: "#ef4444", wide: true },
    legs_samurai_hakama: { main: "#991b1b", hi: "#dc2626", shd: "#450a0a", trim: "#fde047", wide: true },
    legs_cyber_leggings: { main: "#0f172a", hi: "#1e1b4b", shd: "#020617", trim: "#00f0ff" },
    legs_paladin_greaves: { main: "#94a3b8", hi: "#e2e8f0", shd: "#475569", trim: "#fbbf24" },
    legs_pirate_breeches: { main: "#1e293b", hi: "#475569", shd: "#0f172a", trim: "#ef4444" },
    legs_royal_slacks: { main: "#581c87", hi: "#7e22ce", shd: "#3b0764", trim: "#fde047" },
    legs_mecha_legs: { main: "#dc2626", hi: "#f87171", shd: "#7f1d1d", trim: "#22d3ee" },
    legs_squire_hose: { main: "#78350f", hi: "#92400e", shd: "#451a03", trim: "#d97706" },
    legs_ranger_leggings: { main: "#3f6212", hi: "#4d7c0f", shd: "#1a2e05", trim: "#a16207" },
    legs_bard_stripes: { main: "#991b1b", hi: "#ef4444", shd: "#450a0a", trim: "#fde047" },
    legs_chainmail_chausses: { main: "#64748b", hi: "#cbd5e1", shd: "#334155", trim: "#92400e" },
    legs_druid_wraps: { main: "#166534", hi: "#22c55e", shd: "#14532d", trim: "#bef264" },
    legs_frost_trousers: { main: "#0284c7", hi: "#7dd3fc", shd: "#0c4a6e", trim: "#e0f2fe" },
    legs_pyro_greaves: { main: "#1e293b", hi: "#475569", shd: "#0f172a", trim: "#f97316" }
  };

  const isShorts = Boolean(shortsThemes[legs]);
  const baseTheme = shortsThemes[legs] || pantsThemes[legs] || pantsThemes.legs_jeans_blue;
  const pt = p ? { main: p.base, hi: p.hi, shd: p.shd, trim: p.accent, wide: baseTheme.wide } : baseTheme;

  ctx.fillStyle = pt.main;
  ctx.fillRect(34, bodyY + 82, 28, 12);
  ctx.fillStyle = pt.trim;
  ctx.fillRect(34, bodyY + 82, 28, 3);

  for (const [idx, lx] of [37, 51].entries()) {
    const legShift = isJumping ? (idx === 0 ? -2 : 2) : 0;
    const x = lx + legShift;
    if (isShorts) {
      const sg = ctx.createLinearGradient(x, 0, x + 11, 0);
      sg.addColorStop(0, pt.shd);
      sg.addColorStop(0.5, pt.main);
      sg.addColorStop(1, pt.shd);
      ctx.fillStyle = sg;
      ctx.fillRect(x, bodyY + 86, 11, 11);
      ctx.fillStyle = pt.trim;
      ctx.fillRect(idx === 0 ? x : x + 9, bodyY + 86, 2, 11);
      ctx.fillStyle = "#ffd7bc";
      ctx.fillRect(x + 1, baseY + 3, 9, 13);
    } else {
      const w = pt.wide ? 13 : 11;
      const pg = ctx.createLinearGradient(x, 0, x + w, 0);
      pg.addColorStop(0, pt.shd);
      pg.addColorStop(0.45, pt.hi);
      pg.addColorStop(1, pt.main);
      ctx.fillStyle = pg;
      ctx.fillRect(x, bodyY + 86, w, 24);
      ctx.fillStyle = pt.trim;
      ctx.fillRect(idx === 0 ? x : x + w - 2, bodyY + 88, 2, 20);
      if (legs === "legs_chainmail_chausses") {
        ctx.fillStyle = "rgba(255,255,255,0.28)";
        for (let py = bodyY + 88; py < bodyY + 108; py += 4) ctx.fillRect(x + 2, py, w - 4, 1);
      }
      drawPatternRect(ctx, x, bodyY + 86, w, 24, style?.pattern, pt.trim);
    }
  }
}

// =========================================================================
// 3. MIX & MATCH SHOES LAYER (30 items)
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
    shoes_cloud_clogs: { main: "#38bdf8", acc: "#ffffff", sole: "#bae6fd", tall: false },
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
    shoes_hover_skates: { main: "#1e1b4b", acc: "#22d3ee", sole: "#67e8f9", tall: true },
    shoes_rocket_boots: { main: "#94a3b8", acc: "#ef4444", sole: "#f97316", tall: true },
    shoes_hermes_winged: { main: "#eab308", acc: "#ffffff", sole: "#fef08a", tall: true },
    shoes_turnshoes: { main: "#92400e", acc: "#d97706", sole: "#451a03", tall: false },
    shoes_ranger_boots: { main: "#3f6212", acc: "#a16207", sole: "#1a2e05", tall: true },
    shoes_jester_curls: { main: "#dc2626", acc: "#fde047", sole: "#7f1d1d", tall: false },
    shoes_royal_slippers: { main: "#6b21a8", acc: "#fde047", sole: "#3b0764", tall: false },
    shoes_knight_spurs: { main: "#334155", acc: "#fbbf24", sole: "#0f172a", tall: true },
    shoes_druid_sandals: { main: "#15803d", acc: "#bef264", sole: "#78350f", tall: false },
    shoes_witch_buckles: { main: "#312e81", acc: "#fbbf24", sole: "#1e1b4b", tall: true },
    shoes_frost_greaves: { main: "#38bdf8", acc: "#ffffff", sole: "#0284c7", tall: true },
    shoes_ember_striders: { main: "#dc2626", acc: "#fde047", sole: "#f97316", tall: true },
    shoes_arcane_levitation: { main: "#7e22ce", acc: "#22d3ee", sole: "#c084fc", tall: true }
  };

  const st = p
    ? { main: p.base, acc: p.accent, sole: "#f8fafc", tall: themes[shoes]?.tall || false }
    : themes[shoes] || themes.shoes_school_classic;

  for (const [idx, lx] of [38, 52].entries()) {
    const legShift = isJumping ? (idx === 0 ? -2 : 2) : 0;
    const sx = (idx === 0 ? lx - 2 : lx - 1) + legShift;

    if (st.tall) {
      ctx.fillStyle = st.main;
      ctx.fillRect(sx + 1, baseY + 10, 11, 7);
      ctx.fillStyle = st.acc;
      ctx.fillRect(sx + 1, baseY + 10, 11, 2);
    }

    ctx.fillStyle = st.main;
    ctx.beginPath();
    ctx.roundRect(sx, baseY + 15, 13, 8, [4, 4, 2, 2]);
    ctx.fill();
    ctx.fillStyle = st.acc;
    ctx.fillRect(sx + 2, baseY + 18, 9, 2);
    ctx.fillStyle = st.sole;
    ctx.fillRect(sx, baseY + 21, 13, 2);
    // Crisp specular toe-cap gleam
    ctx.fillStyle = "rgba(255,255,255,0.42)";
    ctx.fillRect(sx + (idx === 0 ? 2 : 8), baseY + 16, 3, 1);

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
    } else if (shoes === "shoes_rocket_boots" || shoes === "shoes_ember_striders") {
      ctx.fillStyle = tick % 2 === 0 ? "#f97316" : "#fde047";
      ctx.fillRect(sx + 3, baseY + 23, 7, 3);
    } else if (shoes === "shoes_hover_skates" || shoes === "shoes_arcane_levitation") {
      ctx.fillStyle = shoes === "shoes_arcane_levitation" ? "#c084fc" : "#22d3ee";
      ctx.fillRect(sx - 1, baseY + 24, 15, 2);
    } else if (shoes === "shoes_jester_curls") {
      ctx.fillStyle = "#fde047";
      ctx.fillRect(idx === 0 ? sx - 2 : sx + 12, baseY + 17, 3, 3);
    } else if (shoes === "shoes_knight_spurs") {
      ctx.fillStyle = "#fde047";
      ctx.fillRect(idx === 0 ? sx + 11 : sx - 1, baseY + 19, 3, 2);
    }
  }
}

// =========================================================================
// 4. MIX & MATCH TORSO LAYER (30 items)
// =========================================================================
export function getCustomTorsoPalette(torso, style) {
  const p = palFor(style, null);
  const map = {
    torso_tee_arcade: { hi: "#38bdf8", base: "#0284c7", shd: "#0369a1", acc: "#fde047", short: true },
    torso_hoodie_neon: { hi: "#3b82f6", base: "#1d4ed8", shd: "#1e3a8a", acc: "#22d3ee", short: false },
    torso_varsity_tiger: { hi: "#ef4444", base: "#b91c1c", shd: "#7f1d1d", acc: "#fde047", short: false },
    torso_puffer_winter: { hi: "#fb923c", base: "#ea580c", shd: "#9a3412", acc: "#fef08a", short: false },
    torso_cardigan_cozy: { hi: "#fef3c7", base: "#fde68a", shd: "#d97706", acc: "#78350f", short: false },
    torso_denim_patched: { hi: "#60a5fa", base: "#2563eb", shd: "#1e40af", acc: "#f472b6", short: false },
    torso_soccer_10: { hi: "#f87171", base: "#dc2626", shd: "#991b1b", acc: "#fde047", short: true },
    torso_basketball_23: { hi: "#a855f7", base: "#7e22ce", shd: "#581c87", acc: "#fde047", short: true },
    torso_kitty_knit: { hi: "#fbcfe8", base: "#f472b6", shd: "#db2777", acc: "#ffffff", short: false },
    torso_sweater_argyle: { hi: "#34d399", base: "#059669", shd: "#065f46", acc: "#fde047", short: false },
    torso_hawaiian_shirt: { hi: "#2dd4bf", base: "#0d9488", shd: "#115e59", acc: "#fb7185", short: true },
    torso_jersey_esports: { hi: "#334155", base: "#0f172a", shd: "#020617", acc: "#22d3ee", short: true },
    torso_tuxedo_blazer: { hi: "#334155", base: "#1e293b", shd: "#0f172a", acc: "#ffffff", short: false },
    torso_chef_coat: { hi: "#ffffff", base: "#f1f5f9", shd: "#cbd5e1", acc: "#ef4444", short: false },
    torso_detective_trench: { hi: "#f59e0b", base: "#d97706", shd: "#92400e", acc: "#fef3c7", short: false },
    torso_kungfu_gi: { hi: "#f8fafc", base: "#e2e8f0", shd: "#94a3b8", acc: "#dc2626", short: false },
    torso_ninja_vest: { hi: "#334155", base: "#1e293b", shd: "#0f172a", acc: "#ef4444", short: false },
    torso_techwear_parka: { hi: "#475569", base: "#1e293b", shd: "#0f172a", acc: "#22d3ee", short: false },
    torso_dragon_haori: { hi: "#4338ca", base: "#1e1b4b", shd: "#0f172a", acc: "#38bdf8", short: false },
    torso_pirate_coat: { hi: "#b91c1c", base: "#991b1b", shd: "#450a0a", acc: "#fbbf24", short: false },
    torso_paladin_plate: { hi: "#f8fafc", base: "#94a3b8", shd: "#475569", acc: "#fbbf24", short: false },
    torso_mecha_chest: { hi: "#ef4444", base: "#b91c1c", shd: "#7f1d1d", acc: "#22d3ee", short: false },
    torso_royal_tunic: { hi: "#a855f7", base: "#7e22ce", shd: "#4c1d95", acc: "#fde047", short: false },
    torso_bard_doublet: { hi: "#22c55e", base: "#15803d", shd: "#14532d", acc: "#fde047", short: false },
    torso_ranger_jerkin: { hi: "#b45309", base: "#78350f", shd: "#451a03", acc: "#4ade80", short: false },
    torso_chainmail_hauberk: { hi: "#cbd5e1", base: "#64748b", shd: "#334155", acc: "#78350f", short: false },
    torso_heraldic_surcoat: { hi: "#3b82f6", base: "#1d4ed8", shd: "#1e3a8a", acc: "#fde047", short: false },
    torso_alchemist_coat: { hi: "#2dd4bf", base: "#0f766e", shd: "#134e4a", acc: "#4ade80", short: false },
    torso_druid_tunic: { hi: "#4ade80", base: "#166534", shd: "#14532d", acc: "#fef08a", short: false },
    torso_arcane_robe: { hi: "#9333ea", base: "#581c87", shd: "#3b0764", acc: "#22d3ee", short: false }
  };
  const d = map[torso] || map.torso_tee_arcade;
  if (p) return { hi: p.hi, base: p.base, shd: p.shd, acc: p.accent, short: d.short };
  return d;
}

export function drawCustomTorsoDetails(ctx, { torso, bodyY, style }) {
  const t = getCustomTorsoPalette(torso, style);
  if (torso === "torso_tee_arcade" || torso === "torso_varsity_tiger") {
    ctx.fillStyle = t.acc;
    ctx.fillRect(45, bodyY + 63, 6, 6);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(47, bodyY + 65, 2, 2);
  } else if (torso === "torso_hoodie_neon" || torso === "torso_techwear_parka" || torso === "torso_jersey_esports") {
    ctx.fillStyle = t.acc;
    ctx.fillRect(36, bodyY + 69, 24, 3);
    ctx.fillRect(47, bodyY + 59, 2, 22);
  } else if (torso === "torso_soccer_10" || torso === "torso_basketball_23") {
    ctx.fillStyle = t.acc;
    ctx.fillRect(43, bodyY + 62, 10, 10);
    ctx.fillStyle = t.shd;
    ctx.fillRect(45, bodyY + 64, 2, 6);
    ctx.fillRect(49, bodyY + 64, 3, 6);
  } else if (torso === "torso_cardigan_cozy") {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(43, bodyY + 58); ctx.lineTo(48, bodyY + 70); ctx.lineTo(53, bodyY + 58);
    ctx.fill();
    ctx.fillStyle = t.acc;
    for (const by of [66, 72, 78]) ctx.fillRect(47, bodyY + by, 2, 2);
  } else if (torso === "torso_tuxedo_blazer") {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(42, bodyY + 58); ctx.lineTo(48, bodyY + 72); ctx.lineTo(54, bodyY + 58);
    ctx.fill();
  } else if (torso === "torso_paladin_plate" || torso === "torso_heraldic_surcoat") {
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(46, bodyY + 60, 4, 20);
    ctx.fillRect(40, bodyY + 66, 16, 4);
  } else if (torso === "torso_chainmail_hauberk") {
    ctx.fillStyle = "rgba(255,255,255,0.32)";
    for (let cy = bodyY + 60; cy <= bodyY + 80; cy += 4) ctx.fillRect(36, cy, 24, 1);
    ctx.fillStyle = t.acc;
    ctx.fillRect(34, bodyY + 76, 28, 4);
  } else if (torso === "torso_bard_doublet" || torso === "torso_ranger_jerkin") {
    ctx.fillStyle = "#fef3c7";
    ctx.fillRect(45, bodyY + 58, 6, 12);
    ctx.fillStyle = t.acc;
    ctx.fillRect(35, bodyY + 75, 26, 3);
  } else if (torso === "torso_alchemist_coat") {
    ctx.fillStyle = "#134e4a";
    ctx.fillRect(37, bodyY + 66, 7, 8);
    ctx.fillRect(52, bodyY + 66, 7, 8);
    ctx.fillStyle = "#4ade80";
    ctx.fillRect(39, bodyY + 64, 3, 5);
    ctx.fillStyle = "#22d3ee";
    ctx.fillRect(54, bodyY + 64, 3, 5);
  } else if (torso === "torso_druid_tunic") {
    ctx.fillStyle = t.acc;
    ctx.fillRect(41, bodyY + 59, 14, 3);
    ctx.fillRect(47, bodyY + 62, 2, 16);
  } else if (torso === "torso_arcane_robe" || torso === "torso_dragon_haori") {
    ctx.fillStyle = t.acc;
    ctx.fillRect(45, bodyY + 60, 6, 22);
    drawSparklePx(ctx, 48, bodyY + 67, "#fde047", 3);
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
// 5. GLOVES LAYER (30 items)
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
    gloves_infinity_gold: { col: "#eab308", trim: "#ec4899", size: 6.0 },
    gloves_falconer_leather: { col: "#92400e", trim: "#d97706", size: 5.0 },
    gloves_archer_bracer: { col: "#15803d", trim: "#a16207", size: 4.7 },
    gloves_chainmail_mitts: { col: "#64748b", trim: "#cbd5e1", size: 5.2 },
    gloves_jousting_plate: { col: "#e2e8f0", trim: "#dc2626", size: 5.4 },
    gloves_royal_velvet: { col: "#6b21a8", trim: "#fde047", size: 4.8 },
    gloves_crusader_vanguard: { col: "#94a3b8", trim: "#fde047", size: 5.4 },
    gloves_alchemist_apron: { col: "#0d9488", trim: "#4ade80", size: 5.0 },
    gloves_arcane_wraps: { col: "#581c87", trim: "#22d3ee", size: 4.7 },
    gloves_druid_thorns: { col: "#78350f", trim: "#4ade80", size: 5.0 },
    gloves_necro_shadow: { col: "#1e1b4b", trim: "#ec4899", size: 5.2 },
    gloves_astral_oracle: { col: "#312e81", trim: "#fef08a", size: 5.0 },
    gloves_aether_chronos: { col: "#eab308", trim: "#38bdf8", size: 5.5 }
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

    ctx.fillStyle = gt.trim;
    ctx.fillRect(-4, 13, 8, 4);
    const gg = ctx.createRadialGradient(-1, 17, 1, 0, 19, gt.size);
    gg.addColorStop(0, "#ffffff");
    gg.addColorStop(0.28, gt.col);
    gg.addColorStop(1, gt.col);
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.arc(0, 19, gt.size, 0, Math.PI * 2);
    ctx.fill();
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
// 6. NECK LAYER (30 items)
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
  } else if (neck === "neck_knight_gorget" || neck === "neck_bard_ruff" || neck === "neck_fur_mantle" || neck === "neck_jester_collar") {
    const col = p ? p.base : neck === "neck_bard_ruff" ? "#ffffff" : neck === "neck_fur_mantle" ? "#475569" : neck === "neck_jester_collar" ? "#dc2626" : "#cbd5e1";
    const acc = p ? p.accent : neck === "neck_bard_ruff" ? "#e2e8f0" : "#fde047";
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.roundRect(32, ny - 1, 32, 9, 4);
    ctx.fill();
    ctx.fillStyle = acc;
    for (let sx = 34; sx <= 58; sx += 6) ctx.fillRect(sx, ny + 5, 4, 3);
  } else if (neck === "neck_pearl_necklace" || neck === "neck_gold_chain" || neck === "neck_royal_chain") {
    const isPearl = neck === "neck_pearl_necklace";
    ctx.fillStyle = p ? p.base : isPearl ? "#ffffff" : "#f59e0b";
    for (let a = 0; a <= 6; a++) {
      const px = 39 + a * 3;
      const py = ny + Math.round(Math.sin((a / 6) * Math.PI) * 6);
      ctx.beginPath();
      ctx.arc(px, py, isPearl ? 2 : 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    if (!isPearl) {
      ctx.fillStyle = neck === "neck_royal_chain" ? "#ef4444" : "#fde047";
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
    const pendantColors = {
      neck_heart_locket: { band: "#cbd5e1", gem: "#ec4899" },
      neck_bell_collar: { band: "#dc2626", gem: "#fde047" },
      neck_whistle_coach: { band: "#06b6d4", gem: "#e2e8f0" },
      neck_bandana_cowboy: { band: "#dc2626", gem: "#ffffff" },
      neck_lei_flower: { band: "#22c55e", gem: "#f472b6" },
      neck_amulet_emerald: { band: "#eab308", gem: "#10b981" },
      neck_amulet_fury: { band: "#dc2626", gem: "#1e293b" },
      neck_medal_champion: { band: "#2563eb", gem: "#fde047" },
      neck_heraldic_medal: { band: "#dc2626", gem: "#fbbf24" },
      neck_mana_pendant: { band: "#cbd5e1", gem: "#22d3ee" },
      neck_druid_torc: { band: "#eab308", gem: "#22c55e" },
      neck_star_choker: { band: "#3b0764", gem: "#fde047" },
      neck_dragonfang: { band: "#78350f", gem: "#fef3c7" },
      neck_philosopher_stone: { band: "#eab308", gem: "#ef4444" },
      neck_astral_collar: { band: "#4338ca", gem: "#fef08a" }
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
// 7. EYEWEAR LAYER (30 items)
// =========================================================================
export function drawEyewearLayer(ctx, { eyewear, headY, tick, style }) {
  if (!eyewear || eyewear === "eye_none") return;
  const p = palFor(style, null);
  const ey = headY + 34;

  if (eyewear === "eye_round_scholar" || eyewear === "eye_nerd_thick" || eyewear === "eye_scholar_halfmoon" || eyewear === "eye_royal_spectacles" || eyewear === "eye_frost_specs") {
    const col = p
      ? p.base
      : eyewear === "eye_nerd_thick"
        ? "#0f172a"
        : eyewear === "eye_frost_specs"
          ? "#38bdf8"
          : "#eab308";
    ctx.strokeStyle = col;
    ctx.lineWidth = 2;
    if (eyewear === "eye_round_scholar" || eyewear === "eye_royal_spectacles") {
      ctx.beginPath();
      ctx.arc(41, ey + 4, 6, 0, Math.PI * 2);
      ctx.arc(55, ey + 4, 6, 0, Math.PI * 2);
      ctx.stroke();
    } else if (eyewear === "eye_scholar_halfmoon") {
      ctx.beginPath();
      ctx.arc(41, ey + 5, 5.5, 0, Math.PI);
      ctx.arc(55, ey + 5, 5.5, 0, Math.PI);
      ctx.stroke();
    } else {
      ctx.strokeRect(34, ey - 1, 12, 9);
      ctx.strokeRect(50, ey - 1, 12, 9);
    }
    ctx.fillStyle = col;
    ctx.fillRect(46, ey + 2, 4, 2);
  } else if (eyewear === "eye_shades_cool" || eyewear === "eye_aviator_gold" || eyewear === "eye_rainbow_prism" || eyewear === "eye_dragon_gaze") {
    const frame = p ? p.base : eyewear === "eye_aviator_gold" || eyewear === "eye_dragon_gaze" ? "#eab308" : "#0f172a";
    const lens =
      eyewear === "eye_rainbow_prism"
        ? `hsl(${(tick * 24) % 360}, 90%, 60%)`
        : eyewear === "eye_dragon_gaze"
          ? "#f59e0b"
          : eyewear === "eye_aviator_gold"
            ? "#b45309"
            : "#111827";
    ctx.fillStyle = frame;
    ctx.fillRect(32, ey - 1, 32, 3);
    ctx.fillStyle = lens;
    ctx.fillRect(33, ey + 1, 13, 8);
    ctx.fillRect(50, ey + 1, 13, 8);
    if (eyewear === "eye_dragon_gaze") {
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(39, ey + 2, 2, 6);
      ctx.fillRect(56, ey + 2, 2, 6);
    }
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
  } else if (eyewear === "eye_visor_cyber" || eyewear === "eye_ar_hololens" || eyewear === "eye_laser_visor" || eyewear === "eye_ski_goggles" || eyewear === "eye_knight_visor") {
    const col = p
      ? p.hi
      : eyewear === "eye_laser_visor"
        ? "#ef4444"
        : eyewear === "eye_ski_goggles"
          ? "#f97316"
          : eyewear === "eye_knight_visor"
            ? "#cbd5e1"
            : "#22d3ee";
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(30, ey - 1, 36, 10);
    ctx.fillStyle = col;
    ctx.globalAlpha = eyewear === "eye_ar_hololens" ? 0.65 : 0.95;
    ctx.fillRect(32, ey + 1, 32, 6);
    ctx.globalAlpha = 1;
    ctx.fillStyle = eyewear === "eye_knight_visor" ? "#0f172a" : "#ffffff";
    ctx.fillRect(35, ey + 2, 12, 2);
  } else if (eyewear === "eye_monocle_gold" || eyewear === "eye_alchemist_loupe" || eyewear === "eye_rune_monocle") {
    const col = p ? p.base : eyewear === "eye_rune_monocle" ? "#22d3ee" : eyewear === "eye_alchemist_loupe" ? "#4ade80" : "#fde047";
    ctx.strokeStyle = col;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(56, ey + 4, 6, 0, Math.PI * 2);
    ctx.stroke();
    if (eyewear !== "eye_monocle_gold") {
      ctx.fillStyle = col;
      ctx.globalAlpha = 0.32;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = col;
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
  } else if (eyewear === "eye_anime_sparkles") {
    drawSparklePx(ctx, 37, ey + 4, "#fde047", 4);
    drawSparklePx(ctx, 59, ey + 4, "#fde047", 4);
  } else if (eyewear === "eye_third_eye") {
    ctx.fillStyle = "#fde047";
    ctx.beginPath();
    ctx.arc(48, ey - 6, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#a855f7";
    ctx.fillRect(46, ey - 8, 4, 4);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(47, ey - 7, 1, 1);
  } else if (eyewear === "eye_mystic_blindfold") {
    ctx.fillStyle = p ? p.base : "#4c1d95";
    ctx.fillRect(28, ey - 1, 40, 10);
    ctx.fillStyle = "#fde047";
    ctx.fillRect(45, ey + 2, 6, 4);
  } else if (eyewear === "eye_3d_cinema") {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(32, ey - 1, 32, 9);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(34, ey + 1, 12, 5);
    ctx.fillStyle = "#06b6d4";
    ctx.fillRect(50, ey + 1, 12, 5);
  } else {
    // Steampunk / Masquerade / Domino / Falcon Hood
    const col = p
      ? p.base
      : eyewear === "eye_masquerade"
        ? "#9333ea"
        : eyewear === "eye_jester_domino"
          ? "#dc2626"
          : eyewear === "eye_falcon_hood"
            ? "#1e293b"
            : "#b45309";
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.roundRect(31, ey - 2, 34, 11, 5);
    ctx.fill();
    ctx.fillStyle = eyewear === "eye_steampunk" ? "#38bdf8" : "#fef3c7";
    ctx.beginPath();
    ctx.arc(40, ey + 3, 3.8, 0, Math.PI * 2);
    ctx.arc(56, ey + 3, 3.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

// =========================================================================
// 8. HEADWEAR LAYER (30 items)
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
  } else if (head === "head_beret_artist" || head === "head_bard_feather") {
    ctx.fillStyle = p ? p.base : head === "head_bard_feather" ? "#15803d" : "#dc2626";
    ctx.beginPath();
    ctx.ellipse(46, headY + 15, 19, 8, -0.18, 0, Math.PI * 2);
    ctx.fill();
    if (head === "head_bard_feather") {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.ellipse(63, headY + 8, 9, 3.5, -0.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(44, headY + 7, 3, 4);
    }
  } else if (head === "head_cat_ears" || head === "head_bunny_ears" || head === "head_shiba_hood") {
    ctx.fillStyle = p ? p.base : head === "head_bunny_ears" ? "#ffffff" : head === "head_shiba_hood" ? "#d97706" : "#ec4899";
    if (head === "head_shiba_hood") {
      ctx.beginPath();
      ctx.ellipse(48, headY + 17, 21, 9, 0, Math.PI, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(31, headY + 17, 34, 3);
    }
    if (head === "head_cat_ears" || head === "head_shiba_hood") {
      ctx.beginPath();
      ctx.moveTo(29, headY + 18); ctx.lineTo(34, headY + 4); ctx.lineTo(41, headY + 16);
      ctx.moveTo(67, headY + 18); ctx.lineTo(62, headY + 4); ctx.lineTo(55, headY + 16);
      ctx.fill();
      ctx.fillStyle = "#fef3c7";
      ctx.fillRect(33, headY + 11, 4, 4);
      ctx.fillRect(59, headY + 11, 4, 4);
    } else {
      ctx.beginPath();
      ctx.roundRect(33, headY - 4, 8, 22, 4);
      ctx.roundRect(55, headY - 4, 8, 22, 4);
      ctx.fill();
      ctx.fillStyle = "#f472b6";
      ctx.fillRect(35, headY, 4, 14);
      ctx.fillRect(57, headY, 4, 14);
    }
  } else if (head === "head_flower_crown") {
    const cols = ["#f472b6", "#fde047", "#38bdf8", "#a855f7", "#4ade80"];
    ctx.fillStyle = "#15803d";
    ctx.fillRect(30, headY + 16, 36, 4);
    cols.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(32 + i * 8, headY + 16, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(31 + i * 8, headY + 15, 2, 2);
    });
  } else if (head === "head_frog_bucket") {
    ctx.fillStyle = p ? p.base : "#16a34a";
    ctx.beginPath();
    ctx.roundRect(28, headY + 10, 40, 11, 5);
    ctx.fill();
    ctx.fillStyle = "#22c55e";
    ctx.fillRect(24, headY + 18, 48, 5);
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
  } else if (head === "head_ranger_hood") {
    ctx.fillStyle = p ? p.base : "#15803d";
    ctx.beginPath();
    ctx.ellipse(48, headY + 19, 23, 12, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#166534";
    ctx.beginPath();
    ctx.moveTo(25, headY + 19); ctx.lineTo(48, headY + 24); ctx.lineTo(71, headY + 19);
    ctx.lineTo(71, headY + 15); ctx.lineTo(25, headY + 15);
    ctx.fill();
  } else if (head === "head_jester_bells") {
    ctx.fillStyle = p ? p.base : "#dc2626";
    ctx.beginPath();
    ctx.moveTo(29, headY + 20); ctx.quadraticCurveTo(22, headY + 2, 17, headY + 10);
    ctx.lineTo(44, headY + 14);
    ctx.moveTo(67, headY + 20); ctx.quadraticCurveTo(74, headY + 2, 79, headY + 10);
    ctx.lineTo(52, headY + 14);
    ctx.fill();
    ctx.fillStyle = "#fde047";
    ctx.fillRect(32, headY + 15, 32, 5);
    ctx.beginPath();
    ctx.arc(17, headY + 10, 3, 0, Math.PI * 2);
    ctx.arc(79, headY + 10, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (head === "head_wizard_star" || head === "head_witch_pumpkin" || head === "head_astral_mitre") {
    const col = p ? p.base : head === "head_witch_pumpkin" ? "#1e1b4b" : head === "head_astral_mitre" ? "#312e81" : "#7e22ce";
    const acc = p ? p.accent : head === "head_witch_pumpkin" ? "#f97316" : "#fde047";
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(48, headY + 19, 25, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(33, headY + 18); ctx.lineTo(50, headY - 9); ctx.lineTo(63, headY + 18);
    ctx.fill();
    ctx.fillStyle = acc;
    ctx.fillRect(37, headY + 13, 22, 4);
    ctx.fillRect(46, headY + 4, 4, 4);
    if (head === "head_astral_mitre") {
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.arc(48, headY - 12, 4, 0, Math.PI * 2);
      ctx.fill();
    }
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
  } else if (head === "head_druid_antlers") {
    ctx.strokeStyle = p ? p.base : "#78350f";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(35, headY + 17); ctx.lineTo(24, headY + 2);
    ctx.moveTo(29, headY + 9); ctx.lineTo(33, headY + 2);
    ctx.moveTo(61, headY + 17); ctx.lineTo(72, headY + 2);
    ctx.moveTo(67, headY + 9); ctx.lineTo(63, headY + 2);
    ctx.stroke();
    ctx.fillStyle = "#4ade80";
    ctx.fillRect(22, headY, 5, 4);
    ctx.fillRect(69, headY, 5, 4);
  } else if (head === "head_valkyrie_wings") {
    ctx.fillStyle = p ? p.base : "#cbd5e1";
    ctx.fillRect(30, headY + 15, 36, 4);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(30, headY + 17); ctx.lineTo(17, headY + 4); ctx.lineTo(27, headY + 14);
    ctx.moveTo(66, headY + 17); ctx.lineTo(79, headY + 4); ctx.lineTo(69, headY + 14);
    ctx.fill();
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(46, headY + 14, 4, 5);
  } else if (head === "head_knight_helm" || head === "head_crusader_helm" || head === "head_samurai_kabuto" || head === "head_cyber_helm") {
    const col = p
      ? p.base
      : head === "head_samurai_kabuto"
        ? "#991b1b"
        : head === "head_cyber_helm"
          ? "#0f172a"
          : "#94a3b8";
    const acc = p ? p.accent : head === "head_cyber_helm" ? "#22d3ee" : "#fde047";
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(48, headY + 27, 21, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(27, headY + 18, 42, head === "head_crusader_helm" ? 26 : 12);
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
    } else if (head === "head_crusader_helm") {
      ctx.fillRect(46, headY + 18, 4, 24);
      ctx.fillRect(35, headY + 27, 26, 4);
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(35, headY + 28, 10, 2);
      ctx.fillRect(51, headY + 28, 10, 2);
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
  } else if (head === "head_ruby_crown" || head === "head_royal_coronet") {
    const cy = headY + 7;
    ctx.fillStyle = head === "head_royal_coronet" ? "#cbd5e1" : "#f59e0b";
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
    ctx.fillStyle = head === "head_royal_coronet" ? "#2563eb" : "#ef4444";
    ctx.fillRect(46, cy + 5, 4, 4);
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(37, cy + 8, 3, 3);
    ctx.fillRect(56, cy + 8, 3, 3);
  }
}

// =========================================================================
// 9. RING SIGNET & ELEMENTAL HAND/AURA FX (30 items)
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
    ring_prism_eternal: `hsl(${(tick * 30) % 360}, 95%, 62%)`,
    ring_iron_knight: "#94a3b8",
    ring_archer_thumb: "#16a34a",
    ring_seal_crown: "#eab308",
    ring_templar_cross: "#dc2626",
    ring_valkyrie_wing: "#e2e8f0",
    ring_sovereign_ruby: "#ef4444",
    ring_alchemist_mercury: "#67e8f9",
    ring_mana_flow: "#38bdf8",
    ring_druid_oak: "#4ade80",
    ring_arcane_teleport: "#c084fc",
    ring_phoenix_rebirth: "#f97316",
    ring_celestial_eclipse: "#fde047"
  };
  const col = gems[rings] || "#fde047";

  ctx.fillStyle = "#1e1b4b";
  ctx.fillRect(rx - 3, ry - 3, 7, 7);
  ctx.fillStyle = "#fde047";
  ctx.fillRect(rx - 2, ry - 1, 5, 3);
  ctx.fillStyle = col;
  ctx.fillRect(rx - 2, ry - 3, 4, 4);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(rx - 1, ry - 2, 1, 1);

  const isAura = new Set([
    "ring_flame_inferno", "ring_frost_blizzard", "ring_lightning_volt",
    "ring_sakura_petal", "ring_cyber_holo", "ring_galaxy_orbit",
    "ring_dragon_eye", "ring_prism_eternal", "ring_diamond_halo",
    "ring_valkyrie_wing", "ring_sovereign_ruby", "ring_mana_flow",
    "ring_druid_oak", "ring_arcane_teleport", "ring_phoenix_rebirth",
    "ring_celestial_eclipse"
  ]).has(rings);

  if (isAura) {
    for (let i = 0; i < 4; i++) {
      const ang = tick * 0.35 + (i * Math.PI) / 2;
      const ox = Math.round(48 + Math.cos(ang) * 32);
      const oy = Math.round(bodyY + 86 + Math.sin(ang) * 20);
      drawSparklePx(ctx, ox, oy, col, 2);
    }
  }
}

// =========================================================================
// 10. BELTS & WAIST LAYER (30 items) — NEW CATEGORY!
// =========================================================================
export function drawWaistLayer(ctx, { waist, bodyY, isJumping, tick, style }) {
  if (!waist || waist === "waist_none") return;
  const p = palFor(style, null);
  const wy = bodyY + 80 + (isJumping ? -2 : 0);

  const themes = {
    waist_arcade_belt: { band: "#0f172a", buckle: "#22d3ee", acc: "#ec4899", kind: "buckle" },
    waist_utility_pouch: { band: "#475569", buckle: "#fbbf24", acc: "#64748b", kind: "pouch" },
    waist_champion_belt: { band: "#7f1d1d", buckle: "#fde047", acc: "#ffffff", kind: "champ" },
    waist_obi_ribbon: { band: "#ec4899", buckle: "#fde047", acc: "#fbcfe8", kind: "obi" },
    waist_heart_chain: { band: "#e2e8f0", buckle: "#ec4899", acc: "#fbcfe8", kind: "chain" },
    waist_tech_holster: { band: "#1e293b", buckle: "#22d3ee", acc: "#0f172a", kind: "pouch" },
    waist_hero_utility: { band: "#eab308", buckle: "#ef4444", acc: "#fef08a", kind: "champ" },
    waist_rope_monk: { band: "#d97706", buckle: "#92400e", acc: "#fde68a", kind: "sash" },
    waist_coin_pouch: { band: "#78350f", buckle: "#fbbf24", acc: "#dc2626", kind: "pouch" },
    waist_leather_sword: { band: "#78350f", buckle: "#fbbf24", acc: "#cbd5e1", kind: "sheath" },
    waist_bard_sash: { band: "#dc2626", buckle: "#fde047", acc: "#ef4444", kind: "sash" },
    waist_archer_quiver: { band: "#166534", buckle: "#d97706", acc: "#ef4444", kind: "pouch" },
    waist_knight_girdle: { band: "#cbd5e1", buckle: "#fbbf24", acc: "#64748b", kind: "champ" },
    waist_katana_sheath: { band: "#0f172a", buckle: "#16a34a", acc: "#fde047", kind: "sheath" },
    waist_pirate_cutlass: { band: "#991b1b", buckle: "#fbbf24", acc: "#ffffff", kind: "sash" },
    waist_heraldic_tasset: { band: "#1d4ed8", buckle: "#fbbf24", acc: "#cbd5e1", kind: "tasset" },
    waist_dragon_buckle: { band: "#991b1b", buckle: "#f59e0b", acc: "#fde047", kind: "champ" },
    waist_royal_sash: { band: "#6b21a8", buckle: "#fde047", acc: "#f8fafc", kind: "sash" },
    waist_apprentice_cord: { band: "#312e81", buckle: "#cbd5e1", acc: "#fde047", kind: "sash" },
    waist_potion_bandolier: { band: "#78350f", buckle: "#22d3ee", acc: "#4ade80", kind: "potions" },
    waist_druid_vine: { band: "#15803d", buckle: "#fde047", acc: "#4ade80", kind: "sash" },
    waist_scroll_belt: { band: "#92400e", buckle: "#fef3c7", acc: "#dc2626", kind: "pouch" },
    waist_grimoire_chain: { band: "#eab308", buckle: "#7e22ce", acc: "#22d3ee", kind: "chain" },
    waist_arcane_cincture: { band: "#581c87", buckle: "#22d3ee", acc: "#c084fc", kind: "sash" },
    waist_frost_crystal: { band: "#0284c7", buckle: "#e0f2fe", acc: "#67e8f9", kind: "champ" },
    waist_phoenix_cord: { band: "#dc2626", buckle: "#fde047", acc: "#f97316", kind: "obi" },
    waist_moon_phases: { band: "#312e81", buckle: "#fef08a", acc: "#cbd5e1", kind: "chain" },
    waist_star_constellation: { band: "#1e1b4b", buckle: "#fde047", acc: "#38bdf8", kind: "sash" },
    waist_aether_prism: { band: `hsl(${(tick * 20) % 360}, 85%, 55%)`, buckle: "#ffffff", acc: "#fde047", kind: "champ" }
  };

  const wt = p
    ? { band: p.base, buckle: p.accent, acc: p.hi, kind: themes[waist]?.kind || "buckle" }
    : themes[waist] || themes.waist_arcade_belt;

  // Belt strap
  ctx.fillStyle = wt.band;
  ctx.fillRect(33, wy, 30, 5);
  drawPatternRect(ctx, 33, wy, 30, 5, style?.pattern, wt.acc);

  if (wt.kind === "champ") {
    ctx.fillStyle = wt.buckle;
    ctx.beginPath();
    ctx.roundRect(43, wy - 1, 10, 7, 2);
    ctx.fill();
    ctx.fillStyle = wt.acc;
    ctx.fillRect(46, wy + 1, 4, 3);
  } else if (wt.kind === "obi") {
    ctx.fillStyle = wt.band;
    ctx.fillRect(33, wy - 1, 30, 7);
    ctx.fillStyle = wt.buckle;
    ctx.fillRect(45, wy, 6, 5);
  } else if (wt.kind === "sash") {
    ctx.fillStyle = wt.band;
    ctx.beginPath();
    ctx.moveTo(54, wy + 4);
    ctx.lineTo(63, wy + 14);
    ctx.lineTo(56, wy + 15);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = wt.buckle;
    ctx.fillRect(45, wy + 1, 6, 3);
  } else if (wt.kind === "pouch") {
    ctx.fillStyle = wt.buckle;
    ctx.fillRect(46, wy + 1, 4, 3);
    ctx.fillStyle = wt.acc;
    ctx.beginPath();
    ctx.roundRect(54, wy + 3, 8, 8, 2);
    ctx.fill();
  } else if (wt.kind === "potions") {
    ctx.fillStyle = "#22d3ee"; ctx.fillRect(36, wy + 3, 4, 7);
    ctx.fillStyle = "#4ade80"; ctx.fillRect(46, wy + 3, 4, 7);
    ctx.fillStyle = "#ec4899"; ctx.fillRect(56, wy + 3, 4, 7);
  } else if (wt.kind === "sheath") {
    ctx.fillStyle = wt.buckle;
    ctx.fillRect(46, wy + 1, 4, 3);
    ctx.save();
    ctx.translate(34, wy + 4);
    ctx.rotate(0.5);
    ctx.fillStyle = wt.acc;
    ctx.fillRect(-2, -2, 4, 18);
    ctx.fillStyle = "#fde047";
    ctx.fillRect(-3, -4, 6, 3);
    ctx.restore();
  } else if (wt.kind === "tasset") {
    ctx.fillStyle = wt.acc;
    ctx.fillRect(32, wy + 4, 10, 9);
    ctx.fillRect(54, wy + 4, 10, 9);
    ctx.fillStyle = wt.buckle;
    ctx.fillRect(45, wy, 6, 5);
  } else if (wt.kind === "chain") {
    for (let cx = 34; cx <= 60; cx += 4) {
      ctx.fillStyle = wt.band;
      ctx.fillRect(cx, wy + (cx % 8 === 0 ? 2 : 1), 3, 2);
    }
    ctx.fillStyle = wt.buckle;
    ctx.fillRect(46, wy + 2, 4, 4);
  } else {
    ctx.fillStyle = wt.buckle;
    ctx.fillRect(45, wy, 6, 5);
  }
}

// =========================================================================
// 11. FACE & CHEEKS LAYER (30 items) — NEW CATEGORY!
// =========================================================================
export function drawFacewearLayer(ctx, { facewear, headY, tick, style }) {
  if (!facewear || facewear === "face_none") return;
  const p = palFor(style, null);
  const fy = headY + 42;

  if (facewear === "face_bandaid_cheek") {
    ctx.fillStyle = "#fef3c7";
    ctx.fillRect(56, fy, 7, 3);
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(58, fy + 1, 3, 1);
  } else if (facewear === "face_star_stickers" || facewear === "face_fairy_dust") {
    const col = p ? p.accent : "#fde047";
    drawSparklePx(ctx, 35, fy + 1, col, 2);
    drawSparklePx(ctx, 61, fy + 1, col, 2);
  } else if (facewear === "face_kawaii_mask" || facewear === "face_cyber_mask" || facewear === "face_shinobi_mask" || facewear === "face_chainmail_veil" || facewear === "face_mystic_veil") {
    const col = p
      ? p.base
      : facewear === "face_kawaii_mask"
        ? "#fef3c7"
        : facewear === "face_cyber_mask"
          ? "#0f172a"
          : facewear === "face_chainmail_veil"
            ? "#94a3b8"
            : facewear === "face_mystic_veil"
              ? "#6b21a8"
              : "#1e293b";
    ctx.fillStyle = col;
    ctx.globalAlpha = facewear === "face_mystic_veil" ? 0.78 : 1;
    ctx.beginPath();
    ctx.roundRect(35, fy, 26, 11, 5);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (facewear === "face_cyber_mask") {
      ctx.fillStyle = "#22d3ee";
      ctx.fillRect(39, fy + 4, 5, 2);
      ctx.fillRect(52, fy + 4, 5, 2);
    } else if (facewear === "face_kawaii_mask") {
      ctx.fillStyle = "#78350f";
      ctx.fillRect(45, fy + 4, 2, 2);
      ctx.fillRect(49, fy + 4, 2, 2);
      ctx.fillRect(46, fy + 6, 4, 2);
    } else if (facewear === "face_mystic_veil") {
      ctx.fillStyle = "#fde047";
      ctx.fillRect(37, fy + 9, 22, 2);
    }
  } else if (facewear === "face_lollipop") {
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(53, fy + 4, 8, 2);
    ctx.fillStyle = "#ec4899";
    ctx.beginPath();
    ctx.arc(62, fy + 5, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(61, fy + 4, 2, 2);
  } else if (facewear === "face_knight_bevor" || facewear === "face_emperor_guard") {
    ctx.fillStyle = facewear === "face_emperor_guard" ? "#f59e0b" : "#cbd5e1";
    ctx.beginPath();
    ctx.moveTo(31, fy);
    ctx.lineTo(65, fy);
    ctx.lineTo(57, fy + 12);
    ctx.lineTo(39, fy + 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = facewear === "face_emperor_guard" ? "#dc2626" : "#64748b";
    ctx.fillRect(42, fy + 3, 12, 2);
  } else if (facewear === "face_plague_beak") {
    ctx.fillStyle = "#451a03";
    ctx.beginPath();
    ctx.roundRect(35, fy - 2, 26, 12, 4);
    ctx.fill();
    ctx.fillStyle = "#eab308";
    ctx.beginPath();
    ctx.moveTo(46, fy + 1); ctx.lineTo(60, fy + 7); ctx.lineTo(46, fy + 9);
    ctx.closePath();
    ctx.fill();
  } else if (facewear === "face_holo_hud") {
    ctx.fillStyle = "rgba(34, 211, 238, 0.55)";
    ctx.fillRect(57, fy - 6, 11, 7);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(59, fy - 4, 6, 1);
    ctx.fillRect(59, fy - 2, 4, 1);
  } else if (facewear === "face_celestial_mask") {
    // Side-worn kitsune spirit mask
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(65, fy - 12, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(62, fy - 13, 3, 2);
    ctx.fillRect(66, fy - 13, 3, 2);
  } else {
    // Cheek markings, freckles, war paint, arcane runes, moon sigil, flame/frost marks
    const markCol = {
      face_freckles_village: "#b45309",
      face_rose_petal: "#fb7185",
      face_rainbow_blush: `hsl(${(tick * 25) % 360}, 90%, 68%)`,
      face_ranger_paint: "#16a34a",
      face_heraldic_mark: "#dc2626",
      face_royal_monogram: "#eab308",
      face_valkyrie_paint: "#fde047",
      face_moon_sigil: "#e2e8f0",
      face_kitsune_cheek: "#ef4444",
      face_druid_leaf: "#4ade80",
      face_arcane_runes: "#22d3ee",
      face_frost_kiss: "#67e8f9",
      face_flame_crest: "#f97316",
      face_starlight_tear: "#e0f2fe",
      face_elven_runes: "#fde047"
    }[facewear] || "#f472b6";

    ctx.fillStyle = p ? p.accent : markCol;
    ctx.fillRect(32, fy + 1, 5, 2);
    ctx.fillRect(59, fy + 1, 5, 2);
    if (facewear === "face_kitsune_cheek" || facewear === "face_arcane_runes" || facewear === "face_elven_runes") {
      ctx.fillRect(32, fy + 4, 4, 1.5);
      ctx.fillRect(60, fy + 4, 4, 1.5);
    }
  }
}

// =========================================================================
// 12. HANDHELD PROPS LAYER (30 items) — NEW CATEGORY!
// =========================================================================
export function drawHandheldLayer(ctx, { handheld, bodyY, isJumping, isWaving, tick, style }) {
  if (!handheld || handheld === "hand_none") return;
  const p = palFor(style, null);
  const armSway = Math.sin(tick * 0.2) * 2.2;

  ctx.save();
  ctx.translate(33, bodyY + 63);
  if (isJumping) ctx.rotate(2.45);
  else ctx.rotate(0.22 + armSway * 0.03);
  // Hand center is at (0, 19); undo slight rotation for upright items where helpful
  ctx.translate(0, 19);
  ctx.rotate(isJumping ? -2.2 : -0.22);

  if (handheld === "hand_bubble_tea") {
    ctx.fillStyle = "#fef3c7";
    ctx.fillRect(-4, -9, 8, 11);
    ctx.fillStyle = p ? p.base : "#d97706";
    ctx.fillRect(-4, -4, 8, 6);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(-2, -1, 2, 2);
    ctx.fillRect(1, -1, 2, 2);
    ctx.fillStyle = "#ec4899";
    ctx.fillRect(0, -14, 2, 6);
  } else if (handheld === "hand_skateboard") {
    ctx.fillStyle = p ? p.base : "#0ea5e9";
    ctx.beginPath();
    ctx.roundRect(-4, -14, 8, 24, 3);
    ctx.fill();
    ctx.fillStyle = p ? p.accent : "#ec4899";
    ctx.fillRect(-3, -6, 6, 8);
    ctx.fillStyle = "#fde047";
    ctx.fillRect(-5, -10, 2, 3);
    ctx.fillRect(3, 6, 2, 3);
  } else if (handheld === "hand_game_console") {
    ctx.fillStyle = p ? p.base : "#6366f1";
    ctx.beginPath();
    ctx.roundRect(-5, -7, 10, 12, 2);
    ctx.fill();
    ctx.fillStyle = "#67e8f9";
    ctx.fillRect(-3, -5, 6, 5);
    ctx.fillStyle = "#ec4899";
    ctx.fillRect(1, 2, 2, 2);
  } else if (handheld === "hand_plush_bunny") {
    ctx.fillStyle = "#fbcfe8";
    ctx.beginPath();
    ctx.arc(0, -4, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-4, -13, 3, 6);
    ctx.fillRect(1, -13, 3, 6);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(-2, -5, 1, 1);
    ctx.fillRect(1, -5, 1, 1);
  } else if (handheld === "hand_microphone") {
    ctx.fillStyle = "#334155";
    ctx.fillRect(-1, -8, 2, 11);
    ctx.fillStyle = p ? p.accent : "#e2e8f0";
    ctx.beginPath();
    ctx.arc(0, -11, 4, 0, Math.PI * 2);
    ctx.fill();
    drawSparklePx(ctx, -4, -14, "#fde047", 2);
  } else if (handheld === "hand_kite_shield") {
    const col = p ? p.base : "#1d4ed8";
    const trim = p ? p.accent : "#fde047";
    ctx.fillStyle = "#cbd5e1";
    ctx.beginPath();
    ctx.moveTo(-8, -10); ctx.lineTo(8, -10); ctx.lineTo(8, 3); ctx.lineTo(0, 12); ctx.lineTo(-8, 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(-6, -8); ctx.lineTo(6, -8); ctx.lineTo(6, 2); ctx.lineTo(0, 9); ctx.lineTo(-6, 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = trim;
    ctx.fillRect(-1, -6, 2, 12);
    ctx.fillRect(-5, -2, 10, 2);
  } else if (handheld === "hand_lute_bard") {
    ctx.fillStyle = "#78350f";
    ctx.fillRect(-1, -17, 3, 12);
    ctx.fillStyle = p ? p.base : "#d97706";
    ctx.beginPath();
    ctx.ellipse(0, -1, 6, 8, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#451a03";
    ctx.beginPath();
    ctx.arc(0, -1, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (handheld === "hand_longbow") {
    ctx.strokeStyle = p ? p.base : "#92400e";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(3, -4, 14, Math.PI * 0.65, Math.PI * 1.35);
    ctx.stroke();
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-3, -16); ctx.lineTo(-3, 8);
    ctx.stroke();
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(-11, -5, 11, 2);
  } else if (handheld === "hand_grimoire_spell" || handheld === "hand_pyro_tome") {
    const isPyro = handheld === "hand_pyro_tome";
    ctx.fillStyle = p ? p.base : isPyro ? "#991b1b" : "#581c87";
    ctx.beginPath();
    ctx.roundRect(-7, -9, 14, 13, 2);
    ctx.fill();
    ctx.fillStyle = "#fef3c7";
    ctx.fillRect(-5, -7, 10, 9);
    ctx.fillStyle = isPyro ? "#f97316" : "#22d3ee";
    ctx.fillRect(-2, -4, 4, 4);
  } else if (handheld === "hand_potion_mana" || handheld === "hand_potion_elixir") {
    const col = p ? p.base : handheld === "hand_potion_mana" ? "#38bdf8" : "#f59e0b";
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(-2, -12, 4, 4);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(0, -4, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-2, -6, 2, 2);
  } else if (handheld === "hand_crystal_orb") {
    ctx.fillStyle = "#eab308";
    ctx.fillRect(-4, 0, 8, 4);
    ctx.fillStyle = p ? p.hi : "#c084fc";
    ctx.beginPath();
    ctx.arc(0, -6, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-2, -9, 3, 2);
  } else if (handheld === "hand_lantern_wisp") {
    ctx.fillStyle = "#b45309";
    ctx.fillRect(-4, -3, 8, 10);
    ctx.fillStyle = "#67e8f9";
    ctx.fillRect(-2, -1, 4, 6);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-1, 1, 2, 2);
  } else if (handheld === "hand_torch_flame") {
    ctx.fillStyle = "#78350f";
    ctx.fillRect(-2, -8, 4, 15);
    ctx.fillStyle = tick % 2 === 0 ? "#f97316" : "#ef4444";
    ctx.beginPath();
    ctx.arc(0, -12, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fde047";
    ctx.fillRect(-2, -14, 4, 4);
  } else if (handheld === "hand_warhammer") {
    ctx.fillStyle = "#78350f";
    ctx.fillRect(-1, -18, 3, 24);
    ctx.fillStyle = p ? p.accent : "#eab308";
    ctx.beginPath();
    ctx.roundRect(-6, -24, 13, 8, 2);
    ctx.fill();
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(-1, -21, 3, 3);
  } else if (
    handheld === "hand_wooden_sword" ||
    handheld === "hand_broadsword" ||
    handheld === "hand_katana_jade" ||
    handheld === "hand_excalibur_blade" ||
    handheld === "hand_light_blade" ||
    handheld === "hand_halberd" ||
    handheld === "hand_lunar_scythe"
  ) {
    const bladeCol =
      p ? p.hi :
      handheld === "hand_wooden_sword" ? "#b45309" :
      handheld === "hand_light_blade" ? "#22d3ee" :
      handheld === "hand_excalibur_blade" ? "#e0f2fe" :
      handheld === "hand_lunar_scythe" ? "#c084fc" :
      "#cbd5e1";
    const guardCol =
      handheld === "hand_katana_jade" ? "#16a34a" :
      handheld === "hand_light_blade" ? "#0f172a" :
      "#eab308";
    ctx.fillStyle = "#78350f";
    ctx.fillRect(-1, -2, 3, 8);
    ctx.fillStyle = guardCol;
    ctx.fillRect(-5, -4, 11, 3);
    ctx.fillStyle = bladeCol;
    ctx.fillRect(-2, -32, 4, 28);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-1, -30, 1, 24);
    if (handheld === "hand_halberd" || handheld === "hand_lunar_scythe") {
      ctx.fillStyle = handheld === "hand_lunar_scythe" ? "#fde047" : "#94a3b8";
      ctx.beginPath();
      ctx.arc(-5, -24, 7, Math.PI * 0.5, Math.PI * 1.5);
      ctx.fill();
    }
  } else {
    // Staves, Wands, Royal Scepter (hand_magic_wand, hand_druid_staff, hand_frost_wand, hand_crystal_staff, hand_aether_staff, hand_scepter_royal)
    const isShort = handheld === "hand_magic_wand" || handheld === "hand_frost_wand" || handheld === "hand_scepter_royal";
    const topY = isShort ? -20 : -34;
    ctx.fillStyle = handheld === "hand_druid_staff" ? "#78350f" : handheld === "hand_frost_wand" ? "#bae6fd" : "#eab308";
    ctx.fillRect(-1.5, topY + 6, 3, Math.abs(topY));
    const gemCol =
      p ? p.accent :
      handheld === "hand_magic_wand" ? "#ec4899" :
      handheld === "hand_druid_staff" ? "#22c55e" :
      handheld === "hand_frost_wand" ? "#38bdf8" :
      handheld === "hand_scepter_royal" ? "#ef4444" :
      handheld === "hand_aether_staff" ? `hsl(${(tick * 25) % 360}, 95%, 65%)` :
      "#22d3ee";
    ctx.fillStyle = gemCol;
    ctx.beginPath();
    ctx.arc(0, topY + 2, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-2, topY, 2, 2);
  }
  ctx.restore();
}

// =========================================================================
// 13. SHOULDER BUDDIES LAYER (30 items) — NEW CATEGORY!
// =========================================================================
export function drawShoulderBuddyLayer(ctx, { shoulder, bodyY, isJumping, tick, style }) {
  if (!shoulder || shoulder === "shoulder_none") return;
  const p = palFor(style, null);
  const bob = Math.round(Math.sin(tick * 0.35) * 1.8) + (isJumping ? -3 : 0);
  const sx = 66;
  const sy = bodyY + 51 + bob;

  const specs = {
    shoulder_rubber_duck: { body: "#fde047", acc: "#f97316", kind: "bird" },
    shoulder_chibi_cat: { body: "#fef3c7", acc: "#d97706", kind: "cat" },
    shoulder_yuzu_capy: { body: "#b45309", acc: "#fde047", kind: "capy" },
    shoulder_mini_drone: { body: "#334155", acc: "#22d3ee", kind: "orb" },
    shoulder_pixel_hamster: { body: "#fbbf24", acc: "#fef3c7", kind: "cat" },
    shoulder_arcade_ghost: { body: "#22d3ee", acc: "#ffffff", kind: "slime" },
    shoulder_parrot_pirate: { body: "#ef4444", acc: "#fde047", kind: "bird" },
    shoulder_pigeon_post: { body: "#94a3b8", acc: "#fef3c7", kind: "bird" },
    shoulder_barn_owl: { body: "#f8fafc", acc: "#cbd5e1", kind: "bird" },
    shoulder_raven_knight: { body: "#1e293b", acc: "#fde047", kind: "bird" },
    shoulder_squire_mouse: { body: "#cbd5e1", acc: "#64748b", kind: "cat" },
    shoulder_royal_falcon: { body: "#92400e", acc: "#fde047", kind: "bird" },
    shoulder_mini_knight: { body: "#cbd5e1", acc: "#dc2626", kind: "knight" },
    shoulder_castle_gargoyle: { body: "#64748b", acc: "#fbbf24", kind: "dragon" },
    shoulder_gryphon_cub: { body: "#f59e0b", acc: "#fef08a", kind: "bird" },
    shoulder_royal_lion: { body: "#eab308", acc: "#ef4444", kind: "cat" },
    shoulder_dragon_knight: { body: "#94a3b8", acc: "#ef4444", kind: "dragon" },
    shoulder_alchemist_slime: { body: "#4ade80", acc: "#bbf7d0", kind: "slime" },
    shoulder_mana_wisp: { body: "#38bdf8", acc: "#e0f2fe", kind: "orb" },
    shoulder_black_cat_witch: { body: "#1e293b", acc: "#a855f7", kind: "cat" },
    shoulder_mini_grimoire: { body: "#7e22ce", acc: "#fde047", kind: "book" },
    shoulder_crystal_fairy: { body: "#f472b6", acc: "#e0f2fe", kind: "bird" },
    shoulder_mandrake: { body: "#a16207", acc: "#22c55e", kind: "slime" },
    shoulder_kitsune_pup: { body: "#f8fafc", acc: "#38bdf8", kind: "cat" },
    shoulder_baby_dragon: { body: "#dc2626", acc: "#fde047", kind: "dragon" },
    shoulder_ice_penguin: { body: "#38bdf8", acc: "#ffffff", kind: "bird" },
    shoulder_star_sprite: { body: "#fde047", acc: "#ffffff", kind: "orb" },
    shoulder_phoenix_chick: { body: "#f97316", acc: "#fde047", kind: "bird" },
    shoulder_celestial_dragon: { body: "#10b981", acc: "#fde047", kind: "dragon" }
  };

  const sp = p
    ? { body: p.base, acc: p.accent, kind: specs[shoulder]?.kind || "cat" }
    : specs[shoulder] || specs.shoulder_chibi_cat;

  if (sp.kind === "book") {
    ctx.fillStyle = sp.body;
    ctx.fillRect(sx - 5, sy - 5, 11, 11);
    ctx.fillStyle = "#fef3c7";
    ctx.fillRect(sx - 3, sy - 3, 7, 7);
    ctx.fillStyle = sp.acc;
    ctx.fillRect(sx - 1, sy - 1, 3, 3);
    return;
  }

  // Body sphere/blob
  ctx.fillStyle = sp.body;
  ctx.beginPath();
  ctx.arc(sx, sy + 1, 6, 0, Math.PI * 2);
  ctx.fill();

  if (sp.kind === "bird") {
    // Wing + beak
    ctx.fillStyle = sp.acc;
    ctx.fillRect(sx - 8, sy - 1, 3, 2);
    ctx.fillRect(sx + 2, sy, 4, 4);
  } else if (sp.kind === "cat" || sp.kind === "dragon") {
    // Ears or horns
    ctx.fillStyle = sp.kind === "dragon" ? sp.acc : sp.body;
    ctx.beginPath();
    ctx.moveTo(sx - 5, sy - 3); ctx.lineTo(sx - 4, sy - 8); ctx.lineTo(sx - 1, sy - 4);
    ctx.moveTo(sx + 5, sy - 3); ctx.lineTo(sx + 4, sy - 8); ctx.lineTo(sx + 1, sy - 4);
    ctx.fill();
    if (shoulder === "shoulder_black_cat_witch") {
      ctx.fillStyle = "#7e22ce";
      ctx.beginPath();
      ctx.moveTo(sx - 5, sy - 4); ctx.lineTo(sx, sy - 12); ctx.lineTo(sx + 5, sy - 4);
      ctx.fill();
    }
  } else if (sp.kind === "capy") {
    ctx.fillStyle = sp.acc;
    ctx.beginPath();
    ctx.arc(sx, sy - 6, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (sp.kind === "knight") {
    ctx.fillStyle = sp.acc;
    ctx.fillRect(sx - 2, sy - 7, 4, 3);
  } else if (sp.kind === "orb") {
    ctx.fillStyle = sp.acc;
    ctx.beginPath();
    ctx.arc(sx, sy + 1, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cute eyes
  ctx.fillStyle = sp.kind === "orb" ? "#ffffff" : "#0f172a";
  ctx.fillRect(sx - 3, sy - 1, 2, 2);
  ctx.fillRect(sx + 1, sy - 1, 2, 2);
}

// =========================================================================
// 14. AURAS & TRAILS LAYER (30 items) — NEW CATEGORY!
// =========================================================================
export function drawAuraLayer(ctx, { aura, bodyY, tick, isJumping, style, phase = "front" }) {
  if (!aura || aura === "aura_none") return;
  const p = palFor(style, null);

  const auraColors = {
    aura_butterflies: ["#f472b6", "#38bdf8"],
    aura_music_beats: ["#22d3ee", "#fde047"],
    aura_cherry_blossoms: ["#fbcfe8", "#f472b6"],
    aura_pixel_hearts: ["#fb7185", "#f43f5e"],
    aura_cyber_grid: ["#22d3ee", "#a855f7"],
    aura_golden_flame: ["#fde047", "#f97316"],
    aura_galaxy_nebula: ["#a855f7", "#38bdf8"],
    aura_rainbow_halo: [`hsl(${(tick * 24) % 360}, 95%, 62%)`, `hsl(${(tick * 24 + 120) % 360}, 95%, 62%)`],
    aura_dust_motes: ["#fbbf24", "#fef3c7"],
    aura_wind_leaves: ["#4ade80", "#16a34a"],
    aura_chivalry_gold: ["#fde047", "#eab308"],
    aura_heraldic_shields: ["#3b82f6", "#fde047"],
    aura_royal_banners: ["#ef4444", "#fde047"],
    aura_crusader_light: ["#fef08a", "#fbbf24"],
    aura_valkyrie_feathers: ["#ffffff", "#fde047"],
    aura_dragon_cinders: ["#ef4444", "#f97316"],
    aura_sovereign_crowns: ["#9333ea", "#fde047"],
    aura_excalibur_swords: ["#e0f2fe", "#38bdf8"],
    aura_fireflies: ["#bef264", "#fde047"],
    aura_alchemy_bubbles: ["#67e8f9", "#f0abfc"],
    aura_mana_vortex: ["#22d3ee", "#3b82f6"],
    aura_arcane_runes: ["#c084fc", "#22d3ee"],
    aura_druid_bloom: ["#4ade80", "#fde047"],
    aura_frost_blizzard: ["#e0f2fe", "#38bdf8"],
    aura_pyro_spiral: ["#f97316", "#fde047"],
    aura_lightning_storm: ["#fde047", "#22d3ee"],
    aura_lunar_phases: ["#f8fafc", "#818cf8"],
    aura_aurora_curtain: ["#34d399", "#a855f7"],
    aura_celestial_zodiac: ["#fde047", "#818cf8"]
  };

  const pair = p ? [p.hi, p.accent] : auraColors[aura] || ["#22d3ee", "#fde047"];
  const [c1, c2] = pair;

  if (phase === "back") {
    // Ground magic circle / soft energy ring drawn behind character
    const gy = 117;
    ctx.save();
    ctx.strokeStyle = c1;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(48, gy, 28, 7, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = c2;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(48, gy, 21 + Math.sin(tick * 0.25) * 2, 4.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    if (
      aura === "aura_golden_flame" ||
      aura === "aura_pyro_spiral" ||
      aura === "aura_aurora_curtain" ||
      aura === "aura_crusader_light" ||
      aura === "aura_rainbow_halo"
    ) {
      const ag = ctx.createRadialGradient(48, bodyY + 75, 4, 48, bodyY + 75, 38);
      ag.addColorStop(0, c1);
      ag.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalAlpha = 0.24;
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.ellipse(48, bodyY + 75, 34, 44, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // Front post-outline luminous orbiting particles
  const count = aura === "aura_heraldic_shields" || aura === "aura_excalibur_swords" ? 3 : 6;
  for (let i = 0; i < count; i++) {
    const ang = tick * 0.18 + (i * Math.PI * 2) / count;
    const ox = Math.round(48 + Math.cos(ang) * 33);
    const oy = Math.round(bodyY + 66 + Math.sin(ang) * 26 - (isJumping ? 4 : 0));
    const col = i % 2 === 0 ? c1 : c2;

    if (aura === "aura_heraldic_shields") {
      ctx.fillStyle = col;
      ctx.fillRect(ox - 3, oy - 3, 6, 7);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(ox - 1, oy - 1, 2, 3);
    } else if (aura === "aura_excalibur_swords") {
      ctx.fillStyle = col;
      ctx.fillRect(ox - 1, oy - 5, 2, 10);
      ctx.fillStyle = "#fde047";
      ctx.fillRect(ox - 3, oy + 2, 6, 2);
    } else if (aura === "aura_pixel_hearts") {
      ctx.fillStyle = col;
      ctx.fillRect(ox - 2, oy - 1, 2, 2);
      ctx.fillRect(ox + 1, oy - 1, 2, 2);
      ctx.fillRect(ox - 1, oy + 1, 3, 2);
    } else if (aura === "aura_alchemy_bubbles") {
      ctx.strokeStyle = col;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(ox, oy, 3, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      drawSparklePx(ctx, ox, oy, col, i % 2 === 0 ? 2 : 1);
    }
  }
}
