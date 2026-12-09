// 32-Bit Semi-Realistic Apple/2026 Tech Gadgets, Plushies & Toys (96x96 Pixel Buffers)
import { PixelSurface, sampleRamp, hexToRgb } from "./sprites-core.js";

function drawScreenUI(s, x, y, w, h, theme = "ios") {
  // Deep OLED gradient backdrop
  s.fillRect(x, y, w, h, (px, py, u, v) => {
    const r = theme === "gold" ? "amber" : theme === "game" ? "emerald" : "ocean";
    return sampleRamp(r, 0.22 + (1 - v) * 0.5 + u * 0.15, px, py);
  });
  // Miniature pixel app icons / dock
  const cols = ["#38d9ff", "#ff6b81", "#42d991", "#ffd858", "#b96bff"];
  const step = Math.max(4, Math.floor(w / 5));
  for (let iy = y + 4; iy < y + h - 8; iy += step) {
    for (let ix = x + 3; ix < x + w - 4; ix += step) {
      const c = cols[((ix + iy) / step) % cols.length | 0];
      s.fillRect(ix, iy, Math.max(2, step - 2), Math.max(2, step - 2), () => hexToRgb(c));
    }
  }
  s.drawGlassGlare(x, y, w, h, 90);
}

function drawPlushBear(s, { bodyRamp = "furBrown", bellyRamp = "warmCream", shirtRamp = null, noseHex = "#24140c", ribbonRamp = null, earStyle = "bear", eyes = 2, bow = false } = {}) {
  // Plush body
  s.fillEllipse(48, 60, 18, 17, bodyRamp, { fabric: true });
  s.fillEllipse(48, 62, 11, 10, bellyRamp, { fabric: true });
  if (shirtRamp) {
    s.fillRoundRect(31, 50, 34, 16, 6, shirtRamp, { fabric: true });
  }
  // Arms & legs with stitched seams
  s.fillEllipse(28, 56, 7, 10, bodyRamp, { fabric: true });
  s.fillEllipse(68, 56, 7, 10, bodyRamp, { fabric: true });
  s.fillEllipse(37, 74, 8, 6, bodyRamp, { fabric: true });
  s.fillEllipse(59, 74, 8, 6, bodyRamp, { fabric: true });
  s.fillEllipse(37, 74, 4.5, 3.2, bellyRamp);
  s.fillEllipse(59, 74, 4.5, 3.2, bellyRamp);
  // Ears
  if (earStyle === "bear") {
    s.fillEllipse(32, 22, 7.5, 7.5, bodyRamp, { fabric: true });
    s.fillEllipse(64, 22, 7.5, 7.5, bodyRamp, { fabric: true });
    s.fillEllipse(32, 22, 4, 4, bellyRamp);
    s.fillEllipse(64, 22, 4, 4, bellyRamp);
  } else if (earStyle === "fox") {
    s.fillPoly([[30, 28], [20, 10], [42, 20]], bodyRamp);
    s.fillPoly([[66, 28], [76, 10], [54, 20]], bodyRamp);
    s.fillPoly([[31, 26], [24, 15], [39, 21]], "whitePearl");
    s.fillPoly([[65, 26], [72, 15], [57, 21]], "whitePearl");
  } else if (earStyle === "stitch") {
    s.fillPoly([[30, 32], [10, 16], [16, 36], [30, 40]], bodyRamp);
    s.fillPoly([[66, 32], [86, 16], [80, 36], [66, 40]], bodyRamp);
    s.fillPoly([[28, 33], [15, 21], [20, 34]], "pinkPlush");
    s.fillPoly([[68, 33], [81, 21], [76, 34]], "pinkPlush");
  }
  // Head
  s.fillEllipse(48, 35, 19, 16, bodyRamp, { fabric: true });
  s.fillEllipse(48, 40, 10, 7, bellyRamp, { fabric: true });
  // Eyes
  if (eyes === 3) {
    for (const ex of [38, 48, 58]) {
      s.fillEllipse(ex, 33, 4.2, 4.2, "whitePearl");
      s.fillEllipse(ex, 33, 2, 2, "obsidian");
      s.pxHex(ex - 1, 32, "#ffffff");
    }
  } else {
    s.fillEllipse(40, 33, 3, 3.2, "obsidian");
    s.fillEllipse(56, 33, 3, 3.2, "obsidian");
    s.pxHex(39, 32, "#ffffff");
    s.pxHex(55, 32, "#ffffff");
  }
  // Nose & smile
  s.fillEllipse(48, 38, 3.8, 2.6, () => hexToRgb(noseHex));
  s.thickLine(45, 42, 51, 42, 0.8, "obsidian");
  if (bow && ribbonRamp) {
    s.fillPoly([[48, 20], [38, 14], [38, 24]], ribbonRamp);
    s.fillPoly([[48, 20], [58, 14], [58, 24]], ribbonRamp);
    s.fillEllipse(48, 20, 3, 3, "gold");
  }
}

export const TECH_PLUSH_RENDERERS = {
  // === TECH & GADGETS ===
  nokia_3310(s) {
    s.fillRoundRect(30, 12, 36, 72, 10, "ocean");
    s.fillRoundRect(34, 16, 28, 64, 7, "silver");
    // Classic olive LCD screen
    s.fillRoundRect(37, 23, 22, 18, 2, "emerald");
    s.fillRect(40, 29, 16, 2, "obsidian");
    s.fillRect(40, 33, 10, 2, "obsidian");
    // Navigation & numeric keypad
    s.fillRoundRect(41, 44, 14, 5, 2, "ocean");
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 3; c++) {
        s.fillRoundRect(36 + c * 8, 53 + r * 6, 6, 4, 1, "whitePearl");
      }
    }
    s.addOutline(0.28);
    s.addContactShadow(48, 86, 20, 5);
  },

  tamagotchi(s) {
    // Egg-shaped translucent shell + keychain + pixel pet screen
    s.thickLine(48, 10, 48, 18, 1.4, "silver");
    s.fillEllipse(48, 52, 26, 30, "pinkPlush", { spec: 0.42 });
    s.fillRoundRect(32, 36, 32, 26, 4, "warmCream");
    s.fillRoundRect(35, 39, 26, 20, 2, "emerald");
    // Tiny pixel pet inside LCD
    s.fillEllipse(48, 50, 5, 4.5, "obsidian");
    s.pxHex(46, 49, "#bcfadc");
    s.pxHex(50, 49, "#bcfadc");
    // 3 classic yellow buttons
    for (const bx of [37, 48, 59]) s.fillEllipse(bx, 71, 3.6, 3.6, "gold");
    s.addOutline(0.3);
    s.addContactShadow(48, 85, 22, 5);
  },

  airpods(s) {
    // Glossy white charging case with LED + twin AirPods emerging
    s.fillRoundRect(24, 34, 48, 44, 12, "whitePearl", { spec: 0.4 });
    s.fillRect(25, 47, 46, 2, "silver");
    s.fillEllipse(48, 56, 2.2, 2.2, "emerald");
    // Left & Right AirPod stems sticking out
    s.fillRoundRect(33, 20, 6, 20, 3, "whitePearl");
    s.fillEllipse(34, 21, 7, 5.5, "whitePearl");
    s.fillEllipse(31, 21, 2, 2.5, "obsidian");
    s.fillRoundRect(57, 20, 6, 20, 3, "whitePearl");
    s.fillEllipse(62, 21, 7, 5.5, "whitePearl");
    s.fillEllipse(65, 21, 2, 2.5, "obsidian");
    s.addOutline(0.28);
    s.addContactShadow(48, 82, 24, 5);
  },

  switch_lite(s) {
    // Nintendo Switch 2 handheld with cyan & coral magnetic Joy-Cons
    s.fillRoundRect(10, 30, 16, 36, 7, "cyanGlow");
    s.fillRoundRect(70, 30, 16, 36, 7, "coral");
    s.fillRoundRect(24, 29, 48, 38, 3, "carbon");
    drawScreenUI(s, 27, 32, 42, 32, "game");
    // Thumbsticks & buttons
    s.fillEllipse(18, 41, 3.8, 3.8, "obsidian");
    s.fillEllipse(78, 53, 3.8, 3.8, "obsidian");
    s.fillEllipse(78, 40, 2, 2, "whitePearl");
    s.fillRect(16, 51, 4, 4, "obsidian");
    s.addOutline(0.26);
    s.addContactShadow(48, 74, 36, 6);
  },

  ipad_mini(s) {
    s.fillRoundRect(24, 16, 48, 64, 6, "titanium");
    s.fillRoundRect(27, 19, 42, 58, 4, "obsidian");
    drawScreenUI(s, 29, 21, 38, 54, "ios");
    s.addOutline(0.26);
    s.addContactShadow(48, 84, 24, 5);
  },

  ipad_air(s) {
    s.fillRoundRect(20, 14, 52, 68, 6, "ocean");
    s.fillRoundRect(23, 17, 46, 62, 4, "obsidian");
    drawScreenUI(s, 25, 19, 42, 58, "ios");
    // Apple Pencil beside it
    s.thickLine(76, 20, 82, 74, 2.2, "whitePearl");
    s.pxHex(76, 18, "#64748b");
    s.addOutline(0.26);
    s.addContactShadow(48, 85, 28, 5);
  },

  iphone_16(s) {
    // Ultra-thin titanium iPhone 18 Air with glowing holographic edge
    s.fillRoundRect(28, 12, 40, 72, 8, "titanium");
    s.fillRoundRect(30, 14, 36, 68, 6, "obsidian");
    drawScreenUI(s, 32, 16, 32, 64, "ios");
    // Dynamic Island + holographic rim glow
    s.fillRoundRect(42, 18, 12, 3, 1, "obsidian");
    s.drawSparkle(68, 22, 3, "#7eeaff");
    s.addOutline(0.26);
    s.addContactShadow(48, 86, 20, 5);
  },

  iphone_16_pro_max(s) {
    // iPhone Duo: Dual-screen foldable flagship unfolded at an angle!
    s.fillRoundRect(14, 16, 34, 64, 6, "titanium");
    s.fillRoundRect(48, 16, 34, 64, 6, "titanium");
    s.fillRect(46, 18, 4, 60, "silver"); // Sapphire hinge
    drawScreenUI(s, 17, 19, 28, 58, "ios");
    drawScreenUI(s, 51, 19, 28, 58, "ios");
    s.drawSparkle(48, 16, 4, "#7eeaff");
    s.addOutline(0.26);
    s.addContactShadow(48, 84, 34, 6);
  },

  ipad_pro_13(s) {
    s.fillRoundRect(12, 20, 72, 54, 6, "carbon");
    s.fillRoundRect(15, 23, 66, 48, 4, "obsidian");
    drawScreenUI(s, 17, 25, 62, 44, "ios");
    s.addOutline(0.26);
    s.addContactShadow(48, 79, 36, 6);
  },

  macbook_air(s) {
    // Ultra-thin open aluminum laptop
    s.fillRoundRect(20, 18, 56, 38, 4, "silver");
    s.fillRoundRect(22, 20, 52, 34, 2, "obsidian");
    drawScreenUI(s, 24, 22, 48, 30, "ios");
    // Slanted keyboard base
    s.fillPoly([[20, 56], [76, 56], [86, 72], [10, 72]], "silver");
    s.fillPoly([[24, 59], [72, 59], [77, 67], [19, 67]], "carbon");
    s.fillRect(10, 72, 76, 3, "titanium");
    s.addOutline(0.26);
    s.addContactShadow(48, 79, 38, 6);
  },

  macbook_pro_m4(s) {
    // Space-black MacBook Pro M6 Max with cyan neural glow
    s.fillRoundRect(18, 16, 60, 40, 4, "carbon");
    s.fillRoundRect(20, 18, 56, 36, 2, "obsidian");
    drawScreenUI(s, 22, 20, 52, 32, "ios");
    s.fillPoly([[18, 56], [78, 56], [88, 74], [8, 74]], "carbon");
    s.fillPoly([[22, 59], [74, 59], [79, 68], [17, 68]], "obsidian");
    // Backlit cyan keyboard rows
    for (let y = 61; y <= 66; y += 2) s.fillRect(22, y, 52, 1, "cyanGlow", { alpha: 180 });
    s.fillRect(8, 74, 80, 4, "titanium");
    s.drawSparkle(74, 22, 3, "#7eeaff");
    s.addOutline(0.24);
    s.addContactShadow(48, 81, 40, 6);
  },

  vision_pro(s) {
    // Curved laminated glass visor + aluminum frame + knit head strap
    s.fillRoundRect(12, 34, 72, 24, 10, "warmCream", { fabric: true });
    s.fillRoundRect(18, 28, 60, 34, 14, "silver");
    s.fillRoundRect(22, 31, 52, 28, 12, "obsidian");
    // Curved cyan/indigo holographic EyeSight reflection
    s.fillEllipse(37, 45, 9, 7, "cyanGlow", { alpha: 140 });
    s.fillEllipse(59, 45, 9, 7, "cyanGlow", { alpha: 140 });
    s.drawGlassGlare(22, 31, 52, 28, 115);
    // Digital Crown dial on top-right
    s.fillEllipse(70, 29, 3.5, 3.5, "titanium");
    s.addOutline(0.26);
    s.addContactShadow(48, 72, 30, 6);
  },

  polaroid_cam(s) {
    s.fillRoundRect(18, 26, 60, 44, 7, "whitePearl");
    // Iconic rainbow stripe
    const stripes = ["crimson", "amber", "gold", "emerald", "ocean"];
    stripes.forEach((r, i) => s.fillRect(43 + i * 2, 50, 2, 20, r));
    // Big glass lens
    s.fillEllipse(48, 46, 13, 13, "carbon");
    s.fillEllipse(48, 46, 8, 8, "ocean");
    s.fillEllipse(45, 43, 3, 2, "whitePearl");
    // Flash & viewfinder
    s.fillRoundRect(24, 31, 12, 8, 2, "silver");
    s.fillEllipse(68, 36, 4, 4, "crimson");
    // Instant photo sliding out bottom
    s.fillRect(30, 68, 36, 14, "whitePearl");
    s.fillRect(34, 70, 28, 8, "cyanGlow");
    s.addOutline(0.28);
    s.addContactShadow(48, 85, 30, 5);
  },

  mechanical_keeb(s) {
    // 3/4 tilted custom RGB artisan mechanical keyboard
    s.fillPoly([[10, 48], [22, 30], [86, 30], [74, 48]], "titanium");
    s.fillPoly([[10, 48], [74, 48], [74, 62], [10, 62]], "carbon");
    s.fillPoly([[74, 48], [86, 30], [86, 44], [74, 62]], "obsidian");
    // Neon RGB keycap rows
    const rowRamps = ["pinkPlush", "cyanGlow", "amethyst", "gold"];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 9; c++) {
        const kx = 17 + c * 6.5 + (3 - r) * 2.5;
        const ky = 33 + r * 3.5;
        s.fillRect(kx, ky, 5, 2.5, rowRamps[r]);
      }
    }
    s.addOutline(0.26);
    s.addContactShadow(48, 69, 38, 6);
  },

  steam_deck_oled(s) {
    s.fillRoundRect(8, 28, 80, 40, 12, "carbon");
    drawScreenUI(s, 24, 32, 48, 32, "game");
    s.fillEllipse(16, 40, 4.5, 4.5, "obsidian");
    s.fillEllipse(80, 40, 4.5, 4.5, "obsidian");
    s.fillRect(13, 50, 7, 7, "titanium");
    s.fillRect(76, 50, 7, 7, "titanium");
    s.addOutline(0.24);
    s.addContactShadow(48, 74, 38, 6);
  },

  smart_glasses_ar(s) {
    // Sleek AR smart glasses with holographic cyan HUD projection
    s.thickLine(12, 46, 26, 32, 2.5, "carbon");
    s.thickLine(84, 46, 70, 32, 2.5, "carbon");
    s.fillRoundRect(16, 42, 28, 18, 5, "carbon");
    s.fillRoundRect(52, 42, 28, 18, 5, "carbon");
    s.fillRect(42, 46, 12, 4, "carbon");
    s.fillRoundRect(19, 45, 22, 12, 3, "cyanGlow", { alpha: 180 });
    s.fillRoundRect(55, 45, 22, 12, 3, "cyanGlow", { alpha: 180 });
    s.drawGlassGlare(19, 45, 22, 12, 100);
    s.drawGlassGlare(55, 45, 22, 12, 100);
    s.drawSparkle(68, 34, 3, "#7eeaff");
    s.addOutline(0.26);
    s.addContactShadow(48, 68, 34, 5);
  },

  cyber_watch_ultra(s) {
    // Titanium smartwatch band + glowing 3D holographic clock above it
    s.fillRoundRect(38, 14, 20, 68, 5, "ocean");
    s.fillRoundRect(30, 30, 36, 36, 9, "titanium");
    s.fillRoundRect(34, 34, 28, 28, 6, "obsidian");
    s.fillEllipse(48, 48, 10, 10, "cyanGlow", { alpha: 150 });
    s.thickLine(48, 48, 48, 41, 1.2, "whitePearl");
    s.thickLine(48, 48, 54, 48, 1.2, "gold");
    s.drawSparkle(48, 24, 4, "#7eeaff");
    s.addOutline(0.26);
    s.addContactShadow(48, 84, 20, 5);
  },

  drone_camera_4k(s) {
    // Quadcopter cinema drone with 4 rotors & 8K gimbal lens
    s.thickLine(20, 32, 76, 62, 3.2, "titanium");
    s.thickLine(76, 32, 20, 62, 3.2, "titanium");
    for (const [rx, ry] of [[20, 32], [76, 32], [20, 62], [76, 62]]) {
      s.fillEllipse(rx, ry, 11, 4, "cyanGlow", { alpha: 135 });
      s.fillEllipse(rx, ry, 3, 3, "carbon");
    }
    s.fillRoundRect(34, 38, 28, 18, 6, "whitePearl");
    s.fillEllipse(48, 56, 7, 7, "carbon");
    s.fillEllipse(48, 56, 4, 4, "ocean");
    s.pxHex(46, 54, "#ffffff");
    s.addOutline(0.26);
    s.addContactShadow(48, 78, 30, 5, 85);
  },

  iphone_duo_gold(s) {
    // 24K mirror-gold dual-screen foldable flagship + diamond camera ring
    s.fillRoundRect(14, 16, 34, 64, 6, "gold");
    s.fillRoundRect(48, 16, 34, 64, 6, "gold");
    s.fillRect(46, 18, 4, 60, "amber");
    drawScreenUI(s, 17, 19, 28, 58, "gold");
    drawScreenUI(s, 51, 19, 28, 58, "gold");
    s.drawSparkle(24, 18, 4, "#fff09a");
    s.drawSparkle(74, 24, 4, "#ffffff");
    s.addOutline(0.26);
    s.addContactShadow(48, 84, 34, 6);
  },

  quantum_pc_rig(s) {
    // Cryo-cooled tempered-glass prism tower with cyan liquid cooling coils & RGB fans
    s.fillRoundRect(22, 14, 52, 68, 6, "carbon");
    s.fillRoundRect(26, 18, 44, 60, 4, "obsidian");
    // Triple glowing RGB cryo fans
    for (const fy of [30, 48, 66]) {
      s.fillEllipse(38, fy, 7.5, 7.5, "cyanGlow");
      s.fillEllipse(38, fy, 3.5, 3.5, "obsidian");
    }
    // Glowing liquid-helium cooling tube & quantum prism core
    s.quadCurve(50, 26, 66, 44, 52, 68, 2.4, "amethyst");
    s.fillPoly([[56, 36], [64, 46], [56, 56], [48, 46]], "cyanGlow");
    s.drawGlassGlare(26, 18, 44, 60, 80);
    s.drawSparkle(56, 46, 4, "#ffffff");
    s.addOutline(0.24);
    s.addContactShadow(48, 84, 28, 6);
  },

  // === DISNEY PLUSHIES, 2026 PLUSHIES & TOYS ===
  tsum_tsum(s) {
    // Stacked cylindrical plushie beans (3 stacked Tsum Tsums!)
    s.fillEllipse(48, 66, 24, 13, "amber", { fabric: true });
    s.fillEllipse(48, 48, 20, 12, "pinkPlush", { fabric: true });
    s.fillEllipse(48, 32, 16, 10, "bluePlush", { fabric: true });
    for (const [y, r] of [[66, 2], [48, 2], [32, 1.8]]) {
      s.fillEllipse(42, y, r, r, "obsidian");
      s.fillEllipse(54, y, r, r, "obsidian");
      s.pxHex(41, y - 1, "#ffffff");
      s.pxHex(53, y - 1, "#ffffff");
    }
    s.addOutline(0.32);
    s.addContactShadow(48, 82, 26, 5);
  },

  pooh_plush(s) {
    drawPlushBear(s, { bodyRamp: "gold", bellyRamp: "amber", shirtRamp: "crimson", noseHex: "#1c0e06", earStyle: "bear" });
    s.addOutline(0.32);
    s.addContactShadow(48, 82, 24, 6);
  },

  stitch_plush(s) {
    drawPlushBear(s, { bodyRamp: "bluePlush", bellyRamp: "cyanGlow", noseHex: "#122c61", earStyle: "stitch" });
    s.addOutline(0.3);
    s.addContactShadow(48, 82, 24, 6);
  },

  alien_plush(s) {
    drawPlushBear(s, { bodyRamp: "alienGreen", bellyRamp: "alienGreen", shirtRamp: "bluePlush", noseHex: "#104215", earStyle: "fox", eyes: 3 });
    // Antenna
    s.thickLine(48, 19, 48, 11, 1.8, "alienGreen");
    s.fillEllipse(48, 10, 3.2, 3.2, "alienGreen");
    s.addOutline(0.3);
    s.addContactShadow(48, 82, 24, 6);
  },

  linabell_plush(s) {
    // Pink detective fox plushie with giant magnifying glass & orchid bow!
    drawPlushBear(s, { bodyRamp: "pinkPlush", bellyRamp: "whitePearl", earStyle: "fox", bow: true, ribbonRamp: "amethyst", noseHex: "#5c163a" });
    // Magnifying glass in paw
    s.thickLine(72, 62, 82, 74, 2.2, "wood");
    s.fillEllipse(70, 56, 8, 8, "gold");
    s.fillEllipse(70, 56, 5.5, 5.5, "glass");
    s.addOutline(0.32);
    s.addContactShadow(48, 82, 26, 6);
  },

  duffy_duo(s) {
    // Twin Duffy & ShellieMay plushies side by side
    const drawMini = (ox, ramp, bowR) => {
      s.fillEllipse(ox, 62, 13, 13, ramp, { fabric: true });
      s.fillEllipse(ox - 10, 30, 5, 5, ramp, { fabric: true });
      s.fillEllipse(ox + 10, 30, 5, 5, ramp, { fabric: true });
      s.fillEllipse(ox, 40, 14, 12, ramp, { fabric: true });
      s.fillEllipse(ox, 43, 8, 5, "warmCream");
      s.fillEllipse(ox - 5, 38, 2.2, 2.2, "obsidian");
      s.fillEllipse(ox + 5, 38, 2.2, 2.2, "obsidian");
      s.fillEllipse(ox, 42, 2.5, 1.8, "wood");
      if (bowR) s.fillRoundRect(ox - 6, 26, 12, 5, 2, bowR);
    };
    drawMini(31, "furBrown", "ocean");
    drawMini(65, "pinkPlush", "crimson");
    s.addOutline(0.32);
    s.addContactShadow(48, 79, 34, 6);
  },

  lotso_bear(s) {
    drawPlushBear(s, { bodyRamp: "crimson", bellyRamp: "pinkPlush", noseHex: "#521c8a", earStyle: "bear" });
    // Thick purple eyebrows
    s.fillRect(36, 27, 8, 2.5, "amethyst");
    s.fillRect(52, 27, 8, 2.5, "amethyst");
    s.addOutline(0.3);
    s.addContactShadow(48, 82, 26, 6);
  },

  baymax_plush(s) {
    // Giant huggable white marshmallow robot with iconic connected eyes
    s.fillEllipse(48, 58, 25, 22, "whitePearl", { fabric: true, spec: 0.3 });
    s.fillEllipse(24, 56, 8, 15, "whitePearl", { fabric: true });
    s.fillEllipse(72, 56, 8, 15, "whitePearl", { fabric: true });
    s.fillEllipse(37, 76, 8, 7, "whitePearl");
    s.fillEllipse(59, 76, 8, 7, "whitePearl");
    s.fillEllipse(48, 29, 13, 10, "whitePearl", { spec: 0.35 });
    s.fillEllipse(42, 29, 2.6, 2.6, "obsidian");
    s.fillEllipse(54, 29, 2.6, 2.6, "obsidian");
    s.thickLine(42, 29, 54, 29, 1, "obsidian");
    s.addOutline(0.32);
    s.addContactShadow(48, 84, 28, 6);
  },

  boba_plush(s) {
    // Jumbo squishy brown-sugar boba milk tea cup plushie
    s.fillRect(45, 10, 7, 20, "obsidian"); // Wide boba straw
    s.fillEllipse(48, 26, 23, 7, "whitePearl");
    s.fillPoly([[26, 28], [70, 28], [63, 78], [33, 78]], "warmCream", { fabric: true });
    // Brown sugar drips & tapioca pearls at bottom
    for (const [px, py] of [[38, 70], [45, 72], [53, 71], [59, 69], [42, 65], [50, 66]]) {
      s.fillEllipse(px, py, 3.2, 3.2, "wood");
    }
    // Cute blushing plush face
    s.fillEllipse(40, 48, 3, 3, "obsidian");
    s.fillEllipse(56, 48, 3, 3, "obsidian");
    s.pxHex(39, 47, "#ffffff");
    s.pxHex(55, 47, "#ffffff");
    s.fillEllipse(34, 52, 4, 2.5, "pinkPlush");
    s.fillEllipse(62, 52, 4, 2.5, "pinkPlush");
    s.addOutline(0.32);
    s.addContactShadow(48, 82, 22, 5);
  },

  labubu_plush(s) {
    // Viral 2026 mischievous vinyl forest-elf plushie with long rabbit ears & toothy grin
    s.fillEllipse(36, 20, 6, 14, "furBrown", { fabric: true });
    s.fillEllipse(60, 20, 6, 14, "furBrown", { fabric: true });
    s.fillEllipse(36, 20, 3, 9, "pinkPlush");
    s.fillEllipse(60, 20, 3, 9, "pinkPlush");
    s.fillEllipse(48, 62, 16, 16, "furBrown", { fabric: true });
    s.fillEllipse(48, 40, 19, 16, "furBrown", { fabric: true });
    s.fillEllipse(48, 42, 14, 11, "warmCream");
    // Big mischievous eyes & iconic jagged toothy grin
    s.fillEllipse(41, 39, 3.5, 4.5, "obsidian");
    s.fillEllipse(55, 39, 3.5, 4.5, "obsidian");
    s.pxHex(40, 37, "#ffffff");
    s.pxHex(54, 37, "#ffffff");
    s.thickLine(37, 46, 59, 46, 1.2, "obsidian");
    for (let tx = 39; tx <= 57; tx += 3) s.pxHex(tx, 47, "#ffffff");
    s.addOutline(0.32);
    s.addContactShadow(48, 81, 22, 5);
  },

  capybara_plush_xl(s) {
    // Oversized squishy capybara plushie with bright golden yuzu on head
    s.fillEllipse(48, 56, 27, 22, "furBrown", { fabric: true });
    s.fillEllipse(48, 46, 22, 16, "furBrown", { fabric: true });
    s.fillEllipse(32, 34, 5, 5, "wood");
    s.fillEllipse(64, 34, 5, 5, "wood");
    s.fillEllipse(48, 52, 10, 7, "warmCream");
    s.thickLine(36, 44, 42, 44, 1.2, "obsidian");
    s.thickLine(54, 44, 60, 44, 1.2, "obsidian");
    // Golden yuzu citrus + leaf
    s.fillEllipse(48, 24, 7.5, 6.5, "gold");
    s.fillPoly([[48, 17], [55, 13], [52, 19]], "emerald");
    s.addOutline(0.32);
    s.addContactShadow(48, 82, 30, 6);
  },

  rubber_chicken(s) {
    // Classic bright yellow screaming rubber chicken
    s.fillEllipse(48, 66, 15, 14, "gold");
    s.quadCurve(48, 54, 44, 36, 52, 24, 5.2, "gold");
    s.fillEllipse(52, 22, 9, 8, "gold");
    // Red comb & open screaming beak
    s.fillPoly([[48, 15], [52, 9], [56, 15]], "crimson");
    s.fillPoly([[58, 20], [72, 18], [60, 24]], "coral");
    s.fillPoly([[58, 25], [70, 29], [58, 28]], "coral");
    s.fillEllipse(53, 20, 2.8, 2.8, "whitePearl");
    s.pxHex(54, 20, "#05050a");
    s.addOutline(0.3);
    s.addContactShadow(48, 82, 20, 5);
  },

  fidget_spinner(s) {
    // Metallic 3-lobe neon spinner with ceramic bearings
    for (let i = 0; i < 3; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI * 2) / 3;
      const lx = 48 + Math.cos(ang) * 23;
      const ly = 48 + Math.sin(ang) * 23;
      s.thickLine(48, 48, lx, ly, 7.5, "cyanGlow");
      s.fillEllipse(lx, ly, 12, 12, "cyanGlow");
      s.fillEllipse(lx, ly, 6.5, 6.5, "silver");
      s.fillEllipse(lx, ly, 3.5, 3.5, "obsidian");
    }
    s.fillEllipse(48, 48, 11, 11, "titanium");
    s.fillEllipse(48, 48, 6, 6, "gold");
    s.addOutline(0.28);
    s.addContactShadow(48, 82, 26, 5);
  }
};
