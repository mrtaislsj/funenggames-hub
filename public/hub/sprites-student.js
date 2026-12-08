// High-Production 16-Bit Pixel-Art Student Sprite Engine
// Native 48x64 pixel-art canvas renderer with layered paper-doll customization
// (Hairstyles, Kid-Friendly Outfits, Accessories, Emperor Crown) & multi-frame animations.

const SPRITE_W = 48;
const SPRITE_H = 64;

// Hue-shifted 16-bit skin palette
const SKIN = {
  out: "#4a2520",
  shd: "#d99172",
  mid: "#f4b996",
  base: "#ffd7bc",
  hi: "#ffede0",
  blush: "#ff7a9e"
};

// Helper pixel drawing primitives on an integer grid
function px(ctx, x, y, color) {
  if (!color) return;
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
}

function rect(ctx, x, y, w, h, color) {
  if (!color || w <= 0 || h <= 0) return;
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function hline(ctx, x, y, len, color) {
  rect(ctx, x, y, len, 1, color);
}

function vline(ctx, x, y, len, color) {
  rect(ctx, x, y, 1, len, color);
}

// Draw a 16-bit pixel-art sparkle star (3x3 or 5x5)
function drawSparkle(ctx, cx, cy, color, big = false) {
  px(ctx, cx, cy, "#ffffff");
  px(ctx, cx - 1, cy, color);
  px(ctx, cx + 1, cy, color);
  px(ctx, cx, cy - 1, color);
  px(ctx, cx, cy + 1, color);
  if (big) {
    px(ctx, cx - 2, cy, color);
    px(ctx, cx + 2, cy, color);
    px(ctx, cx, cy - 2, color);
    px(ctx, cx, cy + 2, color);
  }
}

// Draw a small pixel music note
function drawMusicNote(ctx, x, y, color) {
  rect(ctx, x, y + 2, 2, 2, color);
  vline(ctx, x + 1, y, 3, color);
  hline(ctx, x + 1, y, 3, color);
  px(ctx, x + 3, y + 1, color);
}

// Rainbow color helper for Prism Rainbow Mane
function rainbowColor(tick, offset = 0) {
  const palette = ["#ff3b7f", "#ff8c2b", "#fde047", "#34d399", "#38bdf8", "#a855f7"];
  return palette[Math.floor((tick * 0.18 + offset) % palette.length + palette.length) % palette.length];
}

// =========================================================================
// BACK LAYER ACCESSORIES & OUTFIT EXTRAS (Capes, Wings, Jetpack, Backpack, Dino Tail)
// =========================================================================
function drawBackExtras(ctx, { outfit, accessory, tick, bodyY, isJumping }) {
  const wave = Math.round(Math.sin(tick * 0.22) * 1.3);
  const wingFlap = Math.floor(tick / 4) % 4; // 0,1,2,3

  // Superhero Cape
  if (outfit === "outfit_superhero") {
    const cx = 14 + wave;
    rect(ctx, cx, bodyY + 28, 20, 22, "#991b1b");
    rect(ctx, cx + 1, bodyY + 29, 18, 20, "#dc2626");
    rect(ctx, cx + 2, bodyY + 30, 14, 17, "#ef4444");
    hline(ctx, cx + 1, bodyY + 49, 18, "#7f1d1d");
    // Flutter bottom
    rect(ctx, cx - 1 + (wave > 0 ? 1 : 0), bodyY + 46, 3, 5, "#dc2626");
    rect(ctx, cx + 18 + (wave < 0 ? -1 : 0), bodyY + 46, 3, 5, "#dc2626");
  }

  // Royal Champion Cape
  if (outfit === "outfit_royal") {
    const cx = 13 + wave;
    rect(ctx, cx, bodyY + 28, 22, 23, "#3b0764");
    rect(ctx, cx + 1, bodyY + 29, 20, 21, "#6b21a8");
    rect(ctx, cx + 3, bodyY + 30, 16, 18, "#7e22ce");
    // White ermine fur trim with dark spots
    rect(ctx, cx + 1, bodyY + 47, 20, 3, "#f8fafc");
    px(ctx, cx + 4, bodyY + 48, "#1e1b4b");
    px(ctx, cx + 10, bodyY + 48, "#1e1b4b");
    px(ctx, cx + 16, bodyY + 48, "#1e1b4b");
  }

  // Dino Onesie wagging tail
  if (outfit === "outfit_dino") {
    const tailY = bodyY + 44 + (Math.floor(tick / 6) % 2);
    rect(ctx, 30, tailY, 6, 4, "#14532d");
    rect(ctx, 31, tailY + 1, 5, 2, "#22c55e");
    rect(ctx, 35, tailY - 1, 4, 3, "#16a34a");
    px(ctx, 33, tailY - 1, "#fde047");
    px(ctx, 36, tailY - 2, "#fde047");
  }

  // Adventure Backpack
  if (accessory === "acc_backpack") {
    rect(ctx, 13, bodyY + 29, 22, 16, "#1e3a8a");
    rect(ctx, 14, bodyY + 30, 20, 14, "#f59e0b");
    rect(ctx, 15, bodyY + 31, 18, 5, "#fbbf24");
    // Side pockets
    rect(ctx, 12, bodyY + 36, 3, 7, "#2563eb");
    rect(ctx, 33, bodyY + 36, 3, 7, "#2563eb");
  }

  // Fairy Starlight Wings (animated flapping!)
  if (accessory === "acc_wings") {
    const spread = wingFlap === 1 ? 2 : wingFlap === 3 ? -1 : 0;
    const wy = bodyY + 27 - spread;
    // Left upper wing
    rect(ctx, 6 - spread, wy, 11, 8, "#c084fc");
    rect(ctx, 7 - spread, wy + 1, 9, 6, "#f5d0fe");
    rect(ctx, 9 - spread, wy + 2, 5, 3, "#ffffff");
    // Right upper wing
    rect(ctx, 31 + spread, wy, 11, 8, "#c084fc");
    rect(ctx, 32 + spread, wy + 1, 9, 6, "#f5d0fe");
    rect(ctx, 34 + spread, wy + 2, 5, 3, "#ffffff");
    // Lower wings
    rect(ctx, 9 - spread, wy + 8, 8, 7, "#38bdf8");
    rect(ctx, 10 - spread, wy + 9, 6, 5, "#bae6fd");
    rect(ctx, 31 + spread, wy + 8, 8, 7, "#38bdf8");
    rect(ctx, 32 + spread, wy + 9, 6, 5, "#bae6fd");
    // Wing sparkles
    if (tick % 8 < 4) {
      px(ctx, 5 - spread, wy - 1, "#fef08a");
      px(ctx, 42 + spread, wy + 2, "#67e8f9");
    }
  }

  // Turbo Rocket Jetpack (with animated flames!)
  if (accessory === "acc_jetpack") {
    // Twin metal canisters
    rect(ctx, 12, bodyY + 28, 6, 15, "#334155");
    rect(ctx, 13, bodyY + 29, 4, 13, "#94a3b8");
    vline(ctx, 14, bodyY + 29, 12, "#e2e8f0");
    hline(ctx, 13, bodyY + 32, 4, "#ef4444");

    rect(ctx, 30, bodyY + 28, 6, 15, "#334155");
    rect(ctx, 31, bodyY + 29, 4, 13, "#94a3b8");
    vline(ctx, 32, bodyY + 29, 12, "#e2e8f0");
    hline(ctx, 31, bodyY + 32, 4, "#ef4444");

    // Nozzles
    rect(ctx, 13, bodyY + 43, 4, 2, "#1e293b");
    rect(ctx, 31, bodyY + 43, 4, 2, "#1e293b");

    // Animated thruster flames
    const flameLen = (isJumping ? 7 : 4) + (tick % 3);
    for (const fx of [14, 32]) {
      rect(ctx, fx - 1, bodyY + 45, 4, Math.max(2, flameLen - 2), "#f97316");
      rect(ctx, fx, bodyY + 45, 2, flameLen, "#fde047");
      px(ctx, fx, bodyY + 45, "#ffffff");
      px(ctx, fx + 1, bodyY + 45, "#67e8f9");
    }
  }
}

// =========================================================================
// BACK HAIR LAYER (behind head & neck)
// =========================================================================
function drawBackHair(ctx, { hair, gender, headY, tick }) {
  const sway = Math.floor(tick / 10) % 2;
  const isGirl = gender !== "boy";

  if (hair === "hair_classic") {
    if (isGirl) {
      // Neat shoulder-length dark navy/plum school hair
      rect(ctx, 12, headY + 12, 24, 18, "#141126");
      rect(ctx, 13, headY + 13, 22, 16, "#231e42");
      rect(ctx, 14, headY + 24, 5, 8, "#1b1736");
      rect(ctx, 29, headY + 24, 5, 8, "#1b1736");
      vline(ctx, 15, headY + 24, 7, "#312b5c");
      vline(ctx, 32, headY + 24, 7, "#312b5c");
    } else {
      rect(ctx, 14, headY + 11, 20, 12, "#14182b");
    }
    return;
  }

  if (hair === "hair_pigtails") {
    const colOut = "#2b1228", colBase = "#4c1d45", colHi = "#7c2d6f";
    // Left pigtail
    rect(ctx, 7, headY + 15 + sway, 6, 15, colOut);
    rect(ctx, 8, headY + 16 + sway, 4, 13, colBase);
    vline(ctx, 9, headY + 17 + sway, 10, colHi);
    rect(ctx, 6, headY + 26 + sway, 4, 5, colBase);
    // Right pigtail
    rect(ctx, 35, headY + 15 + sway, 6, 15, colOut);
    rect(ctx, 36, headY + 16 + sway, 4, 13, colBase);
    vline(ctx, 38, headY + 17 + sway, 10, colHi);
    rect(ctx, 38, headY + 26 + sway, 4, 5, colBase);
    // Pink ribbons
    rect(ctx, 11, headY + 14, 3, 3, "#ff2a85");
    px(ctx, 12, headY + 15, "#fbcfe8");
    rect(ctx, 34, headY + 14, 3, 3, "#ff2a85");
    px(ctx, 35, headY + 15, "#fbcfe8");
    return;
  }

  if (hair === "hair_ponytail") {
    const bounce = sway;
    rect(ctx, 30, headY + 8 + bounce, 8, 17, "#1e1b38");
    rect(ctx, 31, headY + 9 + bounce, 6, 15, "#312e59");
    vline(ctx, 33, headY + 10 + bounce, 12, "#4c4680");
    rect(ctx, 33, headY + 22 + bounce, 5, 5, "#312e59");
    // Cyan hairband
    rect(ctx, 29, headY + 9, 4, 3, "#00f0ff");
    px(ctx, 30, headY + 10, "#ffffff");
    return;
  }

  if (hair === "hair_bob") {
    rect(ctx, 11, headY + 12, 26, 17, "#3f1f13");
    rect(ctx, 12, headY + 13, 24, 15, "#6b3722");
    rect(ctx, 12, headY + 24, 6, 5, "#542a19");
    rect(ctx, 30, headY + 24, 6, 5, "#542a19");
    return;
  }

  if (hair === "hair_curly") {
    const puffs = [
      [10, 12, 7, 7], [31, 12, 7, 7],
      [9, 18, 7, 7], [32, 18, 7, 7],
      [11, 23, 6, 6], [31, 23, 6, 6]
    ];
    for (const [x, y, w, h] of puffs) {
      rect(ctx, x, headY + y, w, h, "#23120b");
      rect(ctx, x + 1, headY + y + 1, w - 2, h - 2, "#452315");
      px(ctx, x + 2, headY + y + 1, "#6b3822");
    }
    return;
  }

  if (hair === "hair_sakura") {
    rect(ctx, 10, headY + 12, 28, 21, "#831843");
    rect(ctx, 11, headY + 13, 26, 19, "#f472b6");
    rect(ctx, 12, headY + 15, 24, 15, "#f9a8d4");
    rect(ctx, 10, headY + 26 + sway, 6, 8, "#f472b6");
    rect(ctx, 32, headY + 26 + sway, 6, 8, "#f472b6");
    return;
  }

  if (hair === "hair_bun_duo") {
    // Twin panda buns on top-left and top-right
    rect(ctx, 9, headY + 5, 8, 8, "#0f172a");
    rect(ctx, 10, headY + 6, 6, 6, "#1e293b");
    rect(ctx, 11, headY + 6, 3, 2, "#475569");
    rect(ctx, 31, headY + 5, 8, 8, "#0f172a");
    rect(ctx, 32, headY + 6, 6, 6, "#1e293b");
    rect(ctx, 33, headY + 6, 3, 2, "#475569");
    // Red silk ties
    hline(ctx, 11, headY + 12, 5, "#ef4444");
    hline(ctx, 32, headY + 12, 5, "#ef4444");
    rect(ctx, 12, headY + 13, 2, 4, "#dc2626");
    rect(ctx, 34, headY + 13, 2, 4, "#dc2626");
    return;
  }

  if (hair === "hair_galaxy") {
    rect(ctx, 11, headY + 12, 26, 20, "#1e103d");
    rect(ctx, 12, headY + 13, 24, 18, "#3b1764");
    rect(ctx, 13, headY + 23, 5, 9, "#4c1d95");
    rect(ctx, 30, headY + 23, 5, 9, "#4c1d95");
    return;
  }

  if (hair === "hair_rainbow") {
    rect(ctx, 10, headY + 12, 28, 21, "#1e1b4b");
    for (let row = 0; row < 19; row++) {
      const c = rainbowColor(tick, row * 0.45);
      hline(ctx, 11, headY + 13 + row, 26, c);
    }
    return;
  }
}

// =========================================================================
// LEGS, SHOES & LOWER BODY
// =========================================================================
function drawLegsAndShoes(ctx, { outfit, gender, bodyY, isJumping, tick }) {
  const legLift = isJumping ? -2 : 0;
  const baseLegY = bodyY + 46 + legLift;
  const isBoy = gender === "boy";

  // Bare legs + socks default
  let legColor = SKIN.base;
  let legShd = SKIN.shd;
  let sockColor = "#f8fafc";
  let shoeMain = "#1e293b";
  let shoeTrim = isBoy ? "#38bdf8" : "#ff2a85";

  if (outfit === "outfit_astronaut") {
    legColor = "#e2e8f0"; legShd = "#94a3b8"; sockColor = "#f97316"; shoeMain = "#cbd5e1"; shoeTrim = "#f97316";
  } else if (outfit === "outfit_dino") {
    legColor = "#22c55e"; legShd = "#15803d"; sockColor = "#16a34a"; shoeMain = "#14532d"; shoeTrim = "#fde047";
  } else if (outfit === "outfit_superhero") {
    legColor = "#1d4ed8"; legShd = "#1e3a8a"; sockColor = "#dc2626"; shoeMain = "#dc2626"; shoeTrim = "#fde047";
  } else if (outfit === "outfit_cyber") {
    legColor = "#1e1b4b"; legShd = "#0f172a"; sockColor = "#312e81"; shoeMain = "#0f172a"; shoeTrim = "#00f0ff";
  } else if (outfit === "outfit_kungfu") {
    legColor = "#f8fafc"; legShd = "#cbd5e1"; sockColor = "#f8fafc"; shoeMain = "#111827"; shoeTrim = "#f8fafc";
  } else if (outfit === "outfit_overalls") {
    legColor = "#2563eb"; legShd = "#1d4ed8"; sockColor = "#fef08a"; shoeMain = "#b45309"; shoeTrim = "#fde047";
  } else if (outfit === "outfit_royal") {
    legColor = "#312e81"; legShd = "#1e1b4b"; sockColor = "#fbbf24"; shoeMain = "#4c1d95"; shoeTrim = "#fde047";
  }

  // Left & Right Legs
  for (const lx of [18, 26]) {
    rect(ctx, lx - 1, baseLegY, 6, 9, SKIN.out);
    rect(ctx, lx, baseLegY, 4, 8, legColor);
    vline(ctx, lx, baseLegY, 8, legShd);
    // Socks
    rect(ctx, lx, baseLegY + 4, 4, 4, sockColor);
    // Shoes
    rect(ctx, lx - 1, baseLegY + 7, 6, 4, "#0f172a");
    rect(ctx, lx, baseLegY + 8, 4, 2, shoeMain);
    hline(ctx, lx, baseLegY + 9, 4, shoeTrim);
    px(ctx, lx + 2, baseLegY + 8, "#ffffff"); // shoe highlight
  }
}

// =========================================================================
// TORSO, OUTFIT & ARMS
// =========================================================================
function drawOutfitAndArms(ctx, { outfit, gender, bodyY, isJumping, isWaving, tick }) {
  const isBoy = gender === "boy";
  const armSway = Math.round(Math.sin(tick * 0.16) * 0.6);

  // Outfit color themes
  let shirtOut = "#1e3a8a", shirtBase = "#f8fafc", shirtShd = "#cbd5e1", sleeveCol = "#f8fafc";
  let lowerOut = "#0f172a", lowerBase = "#1e3a8a", lowerHi = "#3b82f6";

  if (outfit === "outfit_hoodie") {
    shirtOut = "#0f172a"; shirtBase = "#1e293b"; shirtShd = "#0f172a"; sleeveCol = "#1e293b";
    lowerBase = "#334155"; lowerHi = "#475569";
  } else if (outfit === "outfit_soccer") {
    shirtOut = "#7f1d1d"; shirtBase = "#ef4444"; shirtShd = "#b91c1c"; sleeveCol = "#ef4444";
    lowerBase = "#1e293b"; lowerHi = "#ef4444";
  } else if (outfit === "outfit_cat_sweater") {
    shirtOut = "#7c2d12"; shirtBase = "#fef3c7"; shirtShd = "#fde68a"; sleeveCol = "#fef3c7";
    lowerBase = "#9d174d"; lowerHi = "#ec4899";
  } else if (outfit === "outfit_overalls") {
    shirtOut = "#854d0e"; shirtBase = "#fde047"; shirtShd = "#eab308"; sleeveCol = "#fde047";
    lowerBase = "#2563eb"; lowerHi = "#60a5fa";
  } else if (outfit === "outfit_dino") {
    shirtOut = "#14532d"; shirtBase = "#22c55e"; shirtShd = "#16a34a"; sleeveCol = "#22c55e";
    lowerBase = "#16a34a"; lowerHi = "#4ade80";
  } else if (outfit === "outfit_kungfu") {
    shirtOut = "#475569"; shirtBase = "#ffffff"; shirtShd = "#e2e8f0"; sleeveCol = "#ffffff";
    lowerBase = "#f1f5f9"; lowerHi = "#ffffff";
  } else if (outfit === "outfit_detective") {
    shirtOut = "#451a03"; shirtBase = "#d97706"; shirtShd = "#b45309"; sleeveCol = "#d97706";
    lowerBase = "#78350f"; lowerHi = "#b45309";
  } else if (outfit === "outfit_superhero") {
    shirtOut = "#1e3a8a"; shirtBase = "#2563eb"; shirtShd = "#1d4ed8"; sleeveCol = "#2563eb";
    lowerBase = "#1d4ed8"; lowerHi = "#60a5fa";
  } else if (outfit === "outfit_astronaut") {
    shirtOut = "#475569"; shirtBase = "#f8fafc"; shirtShd = "#cbd5e1"; sleeveCol = "#f8fafc";
    lowerBase = "#e2e8f0"; lowerHi = "#f97316";
  } else if (outfit === "outfit_cyber") {
    shirtOut = "#1e1b4b"; shirtBase = "#312e81"; shirtShd = "#1e1b4b"; sleeveCol = "#312e81";
    lowerBase = "#0f172a"; lowerHi = "#00f0ff";
  } else if (outfit === "outfit_royal") {
    shirtOut = "#3b0764"; shirtBase = "#7e22ce"; shirtShd = "#581c87"; sleeveCol = "#7e22ce";
    lowerBase = "#581c87"; lowerHi = "#fbbf24";
  }

  // ---- ARMS ----
  const drawLeftArm = () => {
    if (isJumping) {
      // Raised left arm!
      rect(ctx, 11, bodyY + 22, 5, 10, shirtOut);
      rect(ctx, 12, bodyY + 23, 3, 8, sleeveCol);
      rect(ctx, 11, bodyY + 19, 4, 4, SKIN.out);
      rect(ctx, 12, bodyY + 20, 2, 2, SKIN.base);
    } else {
      rect(ctx, 12, bodyY + 29 + armSway, 5, 11, shirtOut);
      rect(ctx, 13, bodyY + 30 + armSway, 3, 8, sleeveCol);
      rect(ctx, 12, bodyY + 38 + armSway, 4, 4, SKIN.out);
      rect(ctx, 13, bodyY + 39 + armSway, 2, 2, SKIN.base);
    }
  };

  const drawRightArm = () => {
    if (isJumping || isWaving) {
      const waveShift = isWaving ? (Math.floor(tick / 3) % 2 === 0 ? -1 : 1) : 0;
      rect(ctx, 32 + waveShift, bodyY + 22, 5, 10, shirtOut);
      rect(ctx, 33 + waveShift, bodyY + 23, 3, 8, sleeveCol);
      rect(ctx, 33 + waveShift, bodyY + 19, 4, 4, SKIN.out);
      rect(ctx, 34 + waveShift, bodyY + 20, 2, 2, SKIN.base);
    } else {
      rect(ctx, 31, bodyY + 29 - armSway, 5, 11, shirtOut);
      rect(ctx, 32, bodyY + 30 - armSway, 3, 8, sleeveCol);
      rect(ctx, 32, bodyY + 38 - armSway, 4, 4, SKIN.out);
      rect(ctx, 33, bodyY + 39 - armSway, 2, 2, SKIN.base);
    }
  };

  drawLeftArm();
  drawRightArm();

  // ---- TORSO BASE ----
  rect(ctx, 16, bodyY + 28, 16, 14, shirtOut);
  rect(ctx, 17, bodyY + 29, 14, 12, shirtBase);
  vline(ctx, 17, bodyY + 29, 12, shirtShd);
  vline(ctx, 30, bodyY + 29, 12, shirtShd);

  // ---- OUTFIT-SPECIFIC PIXEL DETAILS ----
  if (outfit === "outfit_uniform") {
    // Crisp collar
    hline(ctx, 20, bodyY + 29, 8, "#1e3a8a");
    hline(ctx, 21, bodyY + 30, 6, "#ffffff");
    if (isBoy) {
      // School tie
      rect(ctx, 23, bodyY + 30, 2, 8, "#0284c7");
      px(ctx, 23, bodyY + 31, "#38bdf8");
    } else {
      // Pink school bow
      rect(ctx, 21, bodyY + 30, 6, 3, "#ff2a85");
      px(ctx, 23, bodyY + 31, "#fde047");
      px(ctx, 24, bodyY + 31, "#fde047");
    }
    // SLSJ Gold Crest Pocket
    rect(ctx, 26, bodyY + 33, 3, 4, "#1e3a8a");
    px(ctx, 27, bodyY + 34, "#fde047");
    px(ctx, 27, bodyY + 35, "#fbbf24");
  } else if (outfit === "outfit_hoodie") {
    // Glowing cyan hoodie drawstrings & neon stripe
    vline(ctx, 22, bodyY + 30, 5, "#00f0ff");
    vline(ctx, 25, bodyY + 30, 5, "#00f0ff");
    rect(ctx, 19, bodyY + 36, 10, 4, "#0f172a"); // kangaroo pocket
    hline(ctx, 17, bodyY + 35, 14, "#ff2a85");
  } else if (outfit === "outfit_soccer") {
    // Gold collar & #10 pixel badge
    hline(ctx, 20, bodyY + 29, 8, "#fde047");
    vline(ctx, 22, bodyY + 32, 5, "#fde047"); // "1"
    rect(ctx, 24, bodyY + 32, 3, 5, "#fde047"); // "0"
    rect(ctx, 25, bodyY + 33, 1, 3, "#ef4444");
  } else if (outfit === "outfit_cat_sweater") {
    // Cute pixel cat face on chest
    rect(ctx, 21, bodyY + 33, 6, 5, "#f472b6");
    px(ctx, 21, bodyY + 32, "#f472b6");
    px(ctx, 26, bodyY + 32, "#f472b6");
    px(ctx, 22, bodyY + 35, "#1e1b4b");
    px(ctx, 25, bodyY + 35, "#1e1b4b");
    px(ctx, 23, bodyY + 36, "#ffffff");
    px(ctx, 24, bodyY + 36, "#ffffff");
  } else if (outfit === "outfit_overalls") {
    // Blue denim straps + bib + gold buttons
    vline(ctx, 19, bodyY + 29, 6, "#2563eb");
    vline(ctx, 28, bodyY + 29, 6, "#2563eb");
    rect(ctx, 19, bodyY + 33, 10, 8, "#2563eb");
    rect(ctx, 21, bodyY + 35, 6, 4, "#1d4ed8");
    px(ctx, 19, bodyY + 33, "#fde047");
    px(ctx, 28, bodyY + 33, "#fde047");
  } else if (outfit === "outfit_dino") {
    // Cream dino belly + zipper
    rect(ctx, 20, bodyY + 31, 8, 9, "#bbf7d0");
    hline(ctx, 21, bodyY + 33, 6, "#86efac");
    hline(ctx, 21, bodyY + 36, 6, "#86efac");
  } else if (outfit === "outfit_kungfu") {
    // Crimson crossover trim + gold belt
    for (let i = 0; i < 6; i++) {
      px(ctx, 20 + i, bodyY + 29 + i, "#dc2626");
      px(ctx, 27 - i, bodyY + 29 + i, "#dc2626");
    }
    rect(ctx, 17, bodyY + 38, 14, 3, "#f59e0b");
    rect(ctx, 22, bodyY + 38, 4, 3, "#fde047");
  } else if (outfit === "outfit_detective") {
    // Double-breasted buttons + checkered collar
    rect(ctx, 20, bodyY + 29, 8, 3, "#991b1b");
    px(ctx, 21, bodyY + 30, "#fde047");
    px(ctx, 25, bodyY + 30, "#fde047");
    px(ctx, 21, bodyY + 34, "#451a03");
    px(ctx, 26, bodyY + 34, "#451a03");
    px(ctx, 21, bodyY + 37, "#451a03");
    px(ctx, 26, bodyY + 37, "#451a03");
  } else if (outfit === "outfit_superhero") {
    // Golden star emblem on chest + gold belt
    drawSparkle(ctx, 23, bodyY + 34, "#fde047", false);
    rect(ctx, 17, bodyY + 39, 14, 2, "#fde047");
  } else if (outfit === "outfit_astronaut") {
    // Control panel on chest + orange straps
    vline(ctx, 19, bodyY + 29, 11, "#f97316");
    vline(ctx, 28, bodyY + 29, 11, "#f97316");
    rect(ctx, 21, bodyY + 32, 6, 5, "#334155");
    px(ctx, 22, bodyY + 33, "#00f0ff");
    px(ctx, 25, bodyY + 33, "#ef4444");
    px(ctx, 22, bodyY + 35, "#34d399");
  } else if (outfit === "outfit_cyber") {
    // Neon glowing V-chest lines
    vline(ctx, 20, bodyY + 30, 9, "#00f0ff");
    vline(ctx, 27, bodyY + 30, 9, "#ff2a85");
    rect(ctx, 22, bodyY + 33, 4, 3, "#00f0ff");
    px(ctx, 23, bodyY + 34, "#ffffff");
  } else if (outfit === "outfit_royal") {
    // Gold regal trim & jewel clasp
    vline(ctx, 23, bodyY + 29, 12, "#fbbf24");
    vline(ctx, 24, bodyY + 29, 12, "#fde047");
    rect(ctx, 22, bodyY + 30, 4, 3, "#ef4444");
    px(ctx, 23, bodyY + 31, "#ffffff");
  }

  // ---- LOWER UNIFORM (SKIRT OR SHORTS) ----
  const isSkirt = !isBoy && (outfit === "outfit_uniform" || outfit === "outfit_cat_sweater" || outfit === "outfit_royal");
  if (isSkirt) {
    rect(ctx, 15, bodyY + 41, 18, 7, lowerOut);
    rect(ctx, 16, bodyY + 41, 16, 6, lowerBase);
    // Pleats
    vline(ctx, 19, bodyY + 42, 5, lowerOut);
    vline(ctx, 24, bodyY + 42, 5, lowerOut);
    vline(ctx, 28, bodyY + 42, 5, lowerOut);
    hline(ctx, 16, bodyY + 46, 16, lowerHi);
  } else {
    rect(ctx, 16, bodyY + 41, 16, 6, lowerOut);
    rect(ctx, 17, bodyY + 41, 6, 5, lowerBase);
    rect(ctx, 25, bodyY + 41, 6, 5, lowerBase);
    rect(ctx, 17, bodyY + 41, 14, 2, lowerHi);
  }
}

// =========================================================================
// HEAD, EXPRESSIVE 16-BIT ANIME FACE & BLINKING EYES
// =========================================================================
function drawHeadAndFace(ctx, { gender, headY, isBlinking, isJumping, isWaving }) {
  const isBoy = gender === "boy";
  const eyeAccent = isBoy ? "#38bdf8" : "#ff66b2";

  // Neck
  rect(ctx, 21, headY + 25, 6, 4, SKIN.out);
  rect(ctx, 22, headY + 25, 4, 4, SKIN.shd);

  // Ears
  rect(ctx, 13, headY + 17, 2, 4, SKIN.out);
  rect(ctx, 14, headY + 18, 1, 2, SKIN.mid);
  rect(ctx, 33, headY + 17, 2, 4, SKIN.out);
  rect(ctx, 33, headY + 18, 1, 2, SKIN.mid);

  // Head Silhouette (Rounded 16-bit chibi/JRPG head: 18x16)
  rect(ctx, 15, headY + 10, 18, 16, SKIN.out);
  rect(ctx, 16, headY + 9, 16, 17, SKIN.out);
  rect(ctx, 16, headY + 11, 16, 14, SKIN.base);
  rect(ctx, 17, headY + 10, 14, 15, SKIN.base);
  // Subtle jaw shading & forehead highlight
  hline(ctx, 17, headY + 24, 14, SKIN.mid);
  hline(ctx, 19, headY + 11, 10, SKIN.hi);

  // Rosy Pixel Cheeks
  rect(ctx, 17, headY + 20, 2, 1, SKIN.blush);
  rect(ctx, 29, headY + 20, 2, 1, SKIN.blush);

  // Expressive Eyes
  if (isJumping) {
    // Joyful ^ ^ happy eyes!
    for (const ex of [19, 26]) {
      px(ctx, ex, headY + 18, "#1e1b4b");
      px(ctx, ex + 1, headY + 17, "#1e1b4b");
      px(ctx, ex + 2, headY + 18, "#1e1b4b");
    }
  } else if (isBlinking) {
    // Closed peaceful blink
    hline(ctx, 18, headY + 18, 4, "#1e1b4b");
    hline(ctx, 26, headY + 18, 4, "#1e1b4b");
  } else {
    // Full 16-bit gleaming eyes (3x4px each)
    for (const ex of [18, 27]) {
      rect(ctx, ex, headY + 16, 3, 4, "#0f172a");
      px(ctx, ex + 1, headY + 16, "#ffffff"); // bright catchlight
      px(ctx, ex, headY + 19, eyeAccent);     // colorful lower iris glow
      px(ctx, ex + 1, headY + 19, eyeAccent);
    }
  }

  // Cute Smile
  if (isJumping || isWaving) {
    // Big happy open grin!
    rect(ctx, 22, headY + 21, 4, 2, "#9a3412");
    hline(ctx, 23, headY + 21, 2, "#fda4af");
  } else {
    px(ctx, 22, headY + 21, "#9a3412");
    hline(ctx, 23, headY + 22, 2, "#9a3412");
    px(ctx, 25, headY + 21, "#9a3412");
  }
}

// =========================================================================
// FRONT HAIR LAYER (Bangs, Spikes, Highlights, Ribbons)
// =========================================================================
function drawFrontHair(ctx, { hair, gender, headY, tick }) {
  const isBoy = gender === "boy";

  if (hair === "hair_classic") {
    const out = "#141629", base = isBoy ? "#1e2948" : "#28224a", hi = isBoy ? "#38bdf8" : "#818cf8";
    rect(ctx, 14, headY + 7, 20, 7, out);
    rect(ctx, 15, headY + 8, 18, 6, base);
    // Bangs
    rect(ctx, 15, headY + 13, 3, 4, base);
    rect(ctx, 20, headY + 13, 3, 3, base);
    rect(ctx, 25, headY + 13, 3, 3, base);
    rect(ctx, 30, headY + 13, 3, 4, base);
    // Specular 16-bit hair shine band
    hline(ctx, 18, headY + 10, 4, hi);
    hline(ctx, 25, headY + 10, 4, hi);
    if (!isBoy) {
      // Cute pink headband
      hline(ctx, 16, headY + 9, 16, "#ff2a85");
      px(ctx, 29, headY + 8, "#fde047");
    }
    return;
  }

  if (hair === "hair_spiky") {
    const out = "#0f172a", base = "#1e3a8a", hi = "#38bdf8";
    rect(ctx, 14, headY + 7, 20, 7, out);
    rect(ctx, 15, headY + 8, 18, 6, base);
    // Dynamic anime hero spikes on top
    rect(ctx, 15, headY + 4, 3, 4, base); px(ctx, 15, headY + 3, out);
    rect(ctx, 20, headY + 3, 4, 5, base); px(ctx, 21, headY + 2, hi);
    rect(ctx, 26, headY + 4, 4, 4, base); px(ctx, 28, headY + 3, hi);
    rect(ctx, 31, headY + 5, 3, 4, base);
    // Sharp bangs
    rect(ctx, 16, headY + 13, 2, 4, base);
    rect(ctx, 22, headY + 13, 3, 4, base);
    rect(ctx, 29, headY + 13, 3, 3, base);
    hline(ctx, 18, headY + 9, 10, hi);
    return;
  }

  if (hair === "hair_pigtails") {
    const out = "#2b1228", base = "#4c1d45", hi = "#f472b6";
    rect(ctx, 14, headY + 7, 20, 7, out);
    rect(ctx, 15, headY + 8, 18, 6, base);
    rect(ctx, 15, headY + 13, 4, 4, base);
    rect(ctx, 22, headY + 13, 4, 3, base);
    rect(ctx, 29, headY + 13, 4, 4, base);
    hline(ctx, 18, headY + 10, 4, hi);
    hline(ctx, 26, headY + 10, 4, hi);
    return;
  }

  if (hair === "hair_ponytail") {
    const out = "#1e1b38", base = "#312e59", hi = "#00f0ff";
    rect(ctx, 14, headY + 7, 20, 7, out);
    rect(ctx, 15, headY + 8, 18, 6, base);
    rect(ctx, 15, headY + 13, 3, 4, base);
    rect(ctx, 21, headY + 13, 5, 3, base);
    rect(ctx, 30, headY + 13, 3, 4, base);
    hline(ctx, 17, headY + 9, 14, "#6366f1");
    px(ctx, 28, headY + 8, hi);
    return;
  }

  if (hair === "hair_bob") {
    const out = "#3f1f13", base = "#6b3722", hi = "#b45309";
    rect(ctx, 13, headY + 7, 22, 8, out);
    rect(ctx, 14, headY + 8, 20, 6, base);
    rect(ctx, 14, headY + 14, 3, 6, base);
    rect(ctx, 31, headY + 14, 3, 6, base);
    hline(ctx, 18, headY + 10, 5, hi);
    hline(ctx, 26, headY + 10, 4, hi);
    // Golden star clip
    drawSparkle(ctx, 30, headY + 11, "#fde047", false);
    return;
  }

  if (hair === "hair_curly") {
    const out = "#23120b", base = "#452315", hi = "#7c3f26";
    const topPuffs = [[13, 6, 7, 7], [19, 5, 10, 8], [28, 6, 7, 7]];
    for (const [x, y, w, h] of topPuffs) {
      rect(ctx, x, headY + y, w, h, out);
      rect(ctx, x + 1, headY + y + 1, w - 2, h - 2, base);
      hline(ctx, x + 2, headY + y + 2, w - 4, hi);
    }
    return;
  }

  if (hair === "hair_popstar") {
    const out = "#0f172a", base = "#1e1b4b", hi = "#00f0ff";
    rect(ctx, 14, headY + 6, 20, 8, out);
    rect(ctx, 15, headY + 7, 18, 7, base);
    // Swept bang with neon cyan tips
    rect(ctx, 15, headY + 13, 12, 3, base);
    rect(ctx, 14, headY + 14, 5, 4, base);
    hline(ctx, 14, headY + 17, 4, hi);
    hline(ctx, 19, headY + 15, 5, hi);
    hline(ctx, 20, headY + 9, 9, "#38bdf8");
    return;
  }

  if (hair === "hair_sakura") {
    const out = "#831843", base = "#f472b6", hi = "#fbcfe8";
    rect(ctx, 13, headY + 7, 22, 7, out);
    rect(ctx, 14, headY + 8, 20, 6, base);
    rect(ctx, 14, headY + 13, 4, 5, base);
    rect(ctx, 21, headY + 13, 5, 3, base);
    rect(ctx, 30, headY + 13, 4, 5, base);
    hline(ctx, 17, headY + 10, 6, hi);
    hline(ctx, 26, headY + 10, 5, hi);
    return;
  }

  if (hair === "hair_golden") {
    const out = "#854d0e", base = "#facc15", hi = "#fef9c3";
    // Tall blazing Super Power spikes!
    rect(ctx, 14, headY + 7, 20, 7, out);
    rect(ctx, 15, headY + 8, 18, 6, base);
    rect(ctx, 14, headY + 3, 4, 5, base);
    rect(ctx, 19, headY + 1, 5, 7, base);
    rect(ctx, 25, headY + 2, 5, 6, base);
    rect(ctx, 30, headY + 4, 4, 4, base);
    vline(ctx, 21, headY + 2, 6, hi);
    vline(ctx, 27, headY + 3, 5, hi);
    rect(ctx, 16, headY + 13, 3, 4, base);
    rect(ctx, 23, headY + 13, 2, 4, hi);
    rect(ctx, 29, headY + 13, 3, 4, base);
    // Electric golden aura sparks
    if (tick % 6 < 3) {
      px(ctx, 11, headY + 5, "#fef08a");
      px(ctx, 36, headY + 7, "#00f0ff");
    } else {
      px(ctx, 12, headY + 12, "#00f0ff");
      px(ctx, 35, headY + 3, "#fef08a");
    }
    return;
  }

  if (hair === "hair_bun_duo") {
    const out = "#0f172a", base = "#1e293b", hi = "#64748b";
    rect(ctx, 14, headY + 7, 20, 7, out);
    rect(ctx, 15, headY + 8, 18, 6, base);
    rect(ctx, 15, headY + 13, 4, 4, base);
    rect(ctx, 22, headY + 13, 4, 3, base);
    rect(ctx, 29, headY + 13, 4, 4, base);
    hline(ctx, 18, headY + 10, 5, hi);
    return;
  }

  if (hair === "hair_galaxy") {
    const out = "#1e103d", base = "#4c1d95", hi = "#c084fc";
    rect(ctx, 13, headY + 7, 22, 7, out);
    rect(ctx, 14, headY + 8, 20, 6, base);
    rect(ctx, 14, headY + 13, 4, 5, base);
    rect(ctx, 21, headY + 13, 6, 3, base);
    rect(ctx, 30, headY + 13, 4, 5, base);
    hline(ctx, 18, headY + 9, 10, hi);
    // Twinkling stars inside hair
    px(ctx, 17 + (tick % 3 === 0 ? 1 : 0), headY + 11, "#fef08a");
    px(ctx, 28, headY + 10, "#67e8f9");
    if (tick % 8 < 4) px(ctx, 23, headY + 9, "#ffffff");
    return;
  }

  if (hair === "hair_rainbow") {
    rect(ctx, 13, headY + 6, 22, 8, "#1e1b4b");
    for (let x = 0; x < 20; x++) {
      const c = rainbowColor(tick, x * 0.35);
      vline(ctx, 14 + x, headY + 7, 7, c);
    }
    rect(ctx, 14, headY + 13, 4, 4, rainbowColor(tick, 0));
    rect(ctx, 22, headY + 13, 4, 3, rainbowColor(tick, 2));
    rect(ctx, 30, headY + 13, 4, 4, rainbowColor(tick, 4));
    hline(ctx, 18, headY + 9, 12, "rgba(255,255,255,0.65)");
    return;
  }
}

// =========================================================================
// FRONT ACCESSORIES & EMPEROR CROWN
// =========================================================================
function drawFrontAccessories(ctx, { accessory, hasEmperorCrown, headY, bodyY, tick }) {
  const floatY = Math.round(Math.sin(tick * 0.2) * 1.1);

  if (accessory === "acc_cap") {
    // Red & white retro arcade baseball cap
    rect(ctx, 14, headY + 5, 20, 7, "#7f1d1d");
    rect(ctx, 15, headY + 6, 18, 5, "#ef4444");
    rect(ctx, 20, headY + 7, 8, 4, "#ffffff"); // white front panel
    px(ctx, 23, headY + 8, "#00f0ff");
    // Cap brim
    rect(ctx, 13, headY + 10, 23, 3, "#991b1b");
    hline(ctx, 14, headY + 11, 21, "#dc2626");
  }

  if (accessory === "acc_glasses") {
    // Cool neon pixel sunglasses
    rect(ctx, 16, headY + 16, 7, 4, "#0f172a");
    rect(ctx, 25, headY + 16, 7, 4, "#0f172a");
    hline(ctx, 23, headY + 17, 2, "#38bdf8");
    rect(ctx, 17, headY + 17, 5, 2, "#0284c7");
    rect(ctx, 26, headY + 17, 5, 2, "#0284c7");
    px(ctx, 18, headY + 17, "#ffffff");
    px(ctx, 27, headY + 17, "#ffffff");
  }

  if (accessory === "acc_cat_ears") {
    // Cute pixel cat ears headband
    hline(ctx, 16, headY + 8, 16, "#ff2a85");
    // Left ear
    rect(ctx, 14, headY + 3, 5, 6, "#1e1b4b");
    rect(ctx, 15, headY + 4, 3, 4, "#ff66b2");
    px(ctx, 16, headY + 5, "#fbcfe8");
    // Right ear
    rect(ctx, 29, headY + 3, 5, 6, "#1e1b4b");
    rect(ctx, 30, headY + 4, 3, 4, "#ff66b2");
    px(ctx, 31, headY + 5, "#fbcfe8");
  }

  if (accessory === "acc_headphones") {
    // Glowing pro gamer headphones + animated music notes!
    hline(ctx, 16, headY + 6, 16, "#1e293b");
    hline(ctx, 18, headY + 6, 12, "#00f0ff");
    rect(ctx, 12, headY + 14, 4, 7, "#0f172a");
    rect(ctx, 13, headY + 15, 2, 5, "#00f0ff");
    rect(ctx, 32, headY + 14, 4, 7, "#0f172a");
    rect(ctx, 33, headY + 15, 2, 5, "#ff2a85");
    // Floating pixel music note
    const noteY = headY + 3 - (Math.floor(tick / 4) % 5);
    drawMusicNote(ctx, 36, noteY, tick % 12 < 6 ? "#00f0ff" : "#fde047");
  }

  if (accessory === "acc_scarf") {
    const wave = Math.floor(tick / 6) % 2;
    rect(ctx, 16, bodyY + 26, 16, 4, "#7f1d1d");
    rect(ctx, 17, bodyY + 27, 14, 2, "#ef4444");
    px(ctx, 20, bodyY + 27, "#fde047");
    px(ctx, 24, bodyY + 27, "#fde047");
    px(ctx, 28, bodyY + 27, "#fde047");
    // Fluttering scarf tail
    rect(ctx, 28, bodyY + 29, 4, 7 + wave, "#dc2626");
    hline(ctx, 28, bodyY + 32, 4, "#fde047");
  }

  if (accessory === "acc_flowers") {
    const cols = ["#ff66b2", "#fde047", "#38bdf8", "#a855f7", "#34d399"];
    hline(ctx, 15, headY + 9, 18, "#16a34a");
    for (let i = 0; i < 5; i++) {
      const fx = 16 + i * 4;
      rect(ctx, fx, headY + 7, 3, 3, cols[i]);
      px(ctx, fx + 1, headY + 8, "#ffffff");
    }
  }

  if (accessory === "acc_wizard_hat") {
    // Tall starry purple wizard hat
    rect(ctx, 11, headY + 8, 26, 3, "#3b0764");
    hline(ctx, 12, headY + 9, 24, "#6b21a8");
    rect(ctx, 16, headY + 4, 16, 5, "#581c87");
    rect(ctx, 19, headY + 1, 10, 4, "#6b21a8");
    rect(ctx, 22, headY - 2, 5, 3, "#7e22ce");
    hline(ctx, 16, headY + 7, 16, "#fbbf24"); // gold band
    px(ctx, 23, headY + 3, "#fde047"); // star on hat
    px(ctx, 26, headY + 5, "#67e8f9");
  }

  if (accessory === "acc_halo") {
    const hy = headY + 1 + floatY;
    hline(ctx, 18, hy, 12, "#f59e0b");
    hline(ctx, 19, hy - 1, 10, "#fde047");
    hline(ctx, 20, hy, 8, "#ffffff");
    if (tick % 10 < 5) {
      px(ctx, 16, hy - 1, "#fef08a");
      px(ctx, 31, hy, "#fef08a");
    }
  }

  // Emperor Crown (always renders majestically on top if owned!)
  if (hasEmperorCrown) {
    const cy = headY + 1 + floatY;
    rect(ctx, 17, cy + 4, 14, 3, "#b45309");
    hline(ctx, 18, cy + 5, 12, "#fbbf24");
    // 3 Crown peaks
    rect(ctx, 17, cy + 1, 3, 4, "#f59e0b");
    rect(ctx, 22, cy - 1, 4, 6, "#fbbf24");
    rect(ctx, 28, cy + 1, 3, 4, "#f59e0b");
    // Gems & highlights
    px(ctx, 18, cy + 1, "#fef08a");
    px(ctx, 23, cy - 1, "#ffffff");
    px(ctx, 29, cy + 1, "#fef08a");
    px(ctx, 23, cy + 3, "#ff2a85");
    px(ctx, 19, cy + 5, "#00f0ff");
    px(ctx, 28, cy + 5, "#00f0ff");
    // Orbiting Emperor sparkles
    if (tick % 8 < 4) {
      drawSparkle(ctx, 12, cy + 2, "#fde047", false);
      drawSparkle(ctx, 36, cy + 4, "#00f0ff", false);
    } else {
      drawSparkle(ctx, 14, cy + 7, "#00f0ff", false);
      drawSparkle(ctx, 35, cy, "#fde047", false);
    }
  }
}

// =========================================================================
// MAIN FRAME RENDERER (48x64 logical pixels)
// =========================================================================
export function drawStudentFrame(ctx, opts = {}) {
  const {
    gender = "girl",
    hair = "hair_classic",
    outfit = "outfit_uniform",
    accessory = "acc_none",
    hasEmperorCrown = false,
    tick = 0,
    action = "idle", // "idle" | "jump" | "wave" | "sparkle"
    actionFrame = 0,
    drawShadow = true
  } = opts;

  ctx.clearRect(0, 0, SPRITE_W, SPRITE_H);

  const isJumping = action === "jump" && actionFrame >= 2 && actionFrame <= 14;
  const isWaving = action === "wave";
  let jumpArc = 0;
  if (action === "jump") {
    if (actionFrame < 2) jumpArc = 1; // anticipation crouch
    else if (actionFrame <= 14) {
      const t = (actionFrame - 2) / 12;
      jumpArc = -Math.round(Math.sin(t * Math.PI) * 7);
    }
  }

  // Smooth 6-phase 16-bit breathing cycle
  const breathePhase = Math.floor(tick / 7) % 6;
  const breatheY = breathePhase === 2 || breathePhase === 3 ? -1 : 0;
  const bodyY = (isJumping ? 0 : breatheY) + jumpArc;
  // Hair/head secondary motion follows 1 step behind breathing for lush 16-bit feel
  const headBreathe = breathePhase === 3 || breathePhase === 4 ? -1 : 0;
  const headY = (isJumping ? 0 : headBreathe) + jumpArc;

  // Natural blinking every ~64 ticks
  const isBlinking = !isJumping && (tick % 64 >= 60);

  // Ground contact shadow
  if (drawShadow) {
    const shadowW = isJumping ? 16 : 22;
    const shadowX = Math.round((SPRITE_W - shadowW) / 2);
    ctx.fillStyle = "rgba(4, 8, 24, 0.48)";
    ctx.fillRect(shadowX, 58, shadowW, 3);
    ctx.fillStyle = "rgba(0, 240, 255, 0.22)";
    ctx.fillRect(shadowX + 2, 59, shadowW - 4, 1);
  }

  // 1. Back extras (capes, wings, jetpack, dino tail, backpack)
  drawBackExtras(ctx, { outfit, accessory, tick, bodyY, isJumping });

  // 2. Back hair
  drawBackHair(ctx, { hair, gender, headY, tick });

  // 3. Legs & Shoes
  drawLegsAndShoes(ctx, { outfit, gender, bodyY, isJumping, tick });

  // 4. Outfit & Arms
  drawOutfitAndArms(ctx, { outfit, gender, bodyY, isJumping, isWaving, tick });

  // 5. Head & Face
  drawHeadAndFace(ctx, { gender, headY, isBlinking, isJumping, isWaving });

  // 6. Front Hair
  drawFrontHair(ctx, { hair, gender, headY, tick });

  // 7. Front Accessories & Emperor Crown
  drawFrontAccessories(ctx, { accessory, hasEmperorCrown, headY, bodyY, tick });

  // 8. Celebration / Makeover Sparkle Burst FX!
  if (action === "jump" || action === "sparkle") {
    const spread = Math.min(14, actionFrame * 1.4);
    const colors = ["#fde047", "#00f0ff", "#ff2a85", "#34d399"];
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + actionFrame * 0.2;
      const sx = Math.round(24 + Math.cos(ang) * (7 + spread));
      const sy = Math.round(30 + Math.sin(ang) * (7 + spread * 0.8) + jumpArc);
      if (sx > 2 && sx < SPRITE_W - 2 && sy > 2 && sy < SPRITE_H - 2) {
        drawSparkle(ctx, sx, sy, colors[i % colors.length], actionFrame % 4 < 2);
      }
    }
  }
}

// =========================================================================
// LIVE ANIMATED CANVAS CONTROLLER & PUBLIC API
// =========================================================================

/**
 * Create a live, interactive 16-bit animated student sprite canvas element.
 * Clicking triggers a joyful Victory Jump + Sparkle Burst!
 */
export function createAnimatedStudentCanvas(options = {}) {
  const scale = options.scale || 4;
  const canvas = document.createElement("canvas");
  canvas.width = SPRITE_W;
  canvas.height = SPRITE_H;
  canvas.className = "student-pixel-canvas";
  canvas.style.width = `${SPRITE_W * scale}px`;
  canvas.style.height = `${SPRITE_H * scale}px`;
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", `${options.gender === "boy" ? "Boy" : "Girl"} 16-bit Student Sprite`);

  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  const state = {
    gender: options.gender || "girl",
    hair: options.hair || "hair_classic",
    outfit: options.outfit || "outfit_uniform",
    accessory: options.accessory || "acc_none",
    hasEmperorCrown: Boolean(options.hasEmperorCrown),
    drawShadow: options.drawShadow !== false,
    tick: Math.floor(Math.random() * 40),
    action: "idle",
    actionFrame: 0
  };

  let rafId = null;
  let lastFrameMs = 0;
  const FRAME_INTERVAL = 95; // ~10.5 FPS authentic 16-bit sprite animation tempo

  function renderNow() {
    drawStudentFrame(ctx, state);
  }

  function loop(ts) {
    if (!canvas.isConnected) {
      rafId = null;
      return;
    }
    if (ts - lastFrameMs >= FRAME_INTERVAL) {
      lastFrameMs = ts;
      state.tick += 1;
      if (state.action !== "idle") {
        state.actionFrame += 1;
        if (state.action === "jump" && state.actionFrame > 16) {
          state.action = "idle";
          state.actionFrame = 0;
        } else if (state.action === "wave" && state.actionFrame > 18) {
          state.action = "idle";
          state.actionFrame = 0;
        } else if (state.action === "sparkle" && state.actionFrame > 12) {
          state.action = "idle";
          state.actionFrame = 0;
        }
      }
      renderNow();
    }
    rafId = requestAnimationFrame(loop);
  }

  canvas._studentCtrl = {
    update(patch = {}, triggerFx = false) {
      Object.assign(state, patch);
      if (triggerFx) {
        state.action = "sparkle";
        state.actionFrame = 0;
      }
      renderNow();
    },
    triggerAction(actionName = "jump") {
      state.action = actionName;
      state.actionFrame = 0;
      renderNow();
    }
  };

  renderNow();
  // Start loop once attached
  requestAnimationFrame((ts) => {
    lastFrameMs = ts;
    rafId = requestAnimationFrame(loop);
  });

  return canvas;
}

/**
 * Render a crisp 16-bit portrait data-URL (32x32 cropped head+shoulders) for HUD, Classmates, Leaderboard.
 */
export function renderMiniAvatar(gender = "girl", hasCrown = false, look = {}) {
  const hair = look.hair || look.equipped_hair || "hair_classic";
  const outfit = look.outfit || look.equipped_outfit || "outfit_uniform";
  const accessory = look.accessory || look.equipped_accessory || "acc_none";

  // Draw full sprite on an offscreen 48x64 canvas, then crop top 32x32 centered on head
  const full = document.createElement("canvas");
  full.width = SPRITE_W;
  full.height = SPRITE_H;
  const fctx = full.getContext("2d");
  fctx.imageSmoothingEnabled = false;
  drawStudentFrame(fctx, {
    gender,
    hair,
    outfit,
    accessory,
    hasEmperorCrown: hasCrown,
    tick: 4,
    drawShadow: false
  });

  const mini = document.createElement("canvas");
  mini.width = 36;
  mini.height = 36;
  const mctx = mini.getContext("2d");
  mctx.imageSmoothingEnabled = false;

  // Background glow gradient
  const isBoy = gender === "boy";
  mctx.fillStyle = hasCrown ? "#3b2304" : isBoy ? "#082f49" : "#3b0764";
  mctx.fillRect(0, 0, 36, 36);
  // Subtle pixel corner stars
  mctx.fillStyle = hasCrown ? "#fde047" : isBoy ? "#38bdf8" : "#f472b6";
  mctx.fillRect(3, 4, 1, 1);
  mctx.fillRect(32, 6, 1, 1);

  // Copy head + shoulders (x:6..42, y:1..37)
  mctx.drawImage(full, 6, 1, 36, 36, 0, 0, 36, 36);

  const dataUrl = mini.toDataURL("image/png");
  return `<img class="mini-avatar-pixel" src="${dataUrl}" alt="${isBoy ? "Boy" : "Girl"} 16-bit Avatar" />`;
}

/**
 * Render a 16-bit preview of a wardrobe item worn by the student (data-URL img for Style Studio cards).
 */
export function renderWardrobePreview(item, baseLook = {}) {
  const full = document.createElement("canvas");
  full.width = SPRITE_W;
  full.height = SPRITE_H;
  const ctx = full.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  const previewLook = {
    gender: baseLook.gender || "girl",
    hair: item.slot === "hair" ? item.id : (baseLook.hair || "hair_classic"),
    outfit: item.slot === "outfit" ? item.id : (baseLook.outfit || "outfit_uniform"),
    accessory: item.slot === "accessory" ? item.id : (baseLook.accessory || "acc_none"),
    hasEmperorCrown: false,
    tick: 6,
    drawShadow: true
  };

  drawStudentFrame(ctx, previewLook);
  return `<img class="wardrobe-preview-img" src="${full.toDataURL("image/png")}" alt="${item.name}" />`;
}

// Legacy compatibility wrapper returning an SVG-free pixel snapshot if called directly
export function renderStudentModel(gender = "girl", hasCrown = false, look = {}) {
  const full = document.createElement("canvas");
  full.width = SPRITE_W;
  full.height = SPRITE_H;
  const ctx = full.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  drawStudentFrame(ctx, {
    gender,
    hair: look.hair || look.equipped_hair || "hair_classic",
    outfit: look.outfit || look.equipped_outfit || "outfit_uniform",
    accessory: look.accessory || look.equipped_accessory || "acc_none",
    hasEmperorCrown: hasCrown,
    tick: 4
  });
  return `<img class="student-pixel-fallback" src="${full.toDataURL("image/png")}" alt="16-bit Student" />`;
}
