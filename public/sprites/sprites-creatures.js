// 32-Bit Semi-Realistic Creatures, Fish, Sharks, Aliens & Mythical Pets (96x96 Pixel Buffers)
import { PixelSurface, sampleRamp, hexToRgb } from "./sprites-core.js";

function drawFishBody(s, { cx = 48, cy = 48, rx = 24, ry = 13, ramp = "amber", belly = "warmCream", tailLen = 14, finRamp = null, dorsalH = 10, eyeX = -13, eyeY = -3, eyeR = 3.2, stripes = null, teeth = false, scar = false, glow = false } = {}) {
  const fRamp = finRamp || ramp;
  // Tail fin
  s.fillPoly([
    [cx + rx - 4, cy],
    [cx + rx + tailLen, cy - ry * 0.95],
    [cx + rx + tailLen * 0.68, cy],
    [cx + rx + tailLen, cy + ry * 0.95]
  ], (x, y, u, v) => sampleRamp(fRamp, 0.85 - u * 0.45 - Math.abs(v - 0.5) * 0.35, x, y));

  // Dorsal fin
  s.fillPoly([
    [cx - rx * 0.35, cy - ry + 2],
    [cx + rx * 0.15, cy - ry - dorsalH],
    [cx + rx * 0.52, cy - ry + 3]
  ], fRamp);

  // Lower pectoral & pelvic fins
  s.fillPoly([
    [cx - rx * 0.15, cy + ry * 0.45],
    [cx + rx * 0.25, cy + ry + 9],
    [cx + rx * 0.38, cy + ry * 0.55]
  ], fRamp);

  // Main anatomical body with top-to-bottom countershading & wet scale specular
  s.fillEllipse(cx, cy, rx, ry, (x, y, nx, ny) => {
    if (stripes && stripes(nx, ny)) return stripes(nx, ny, x, y);
    const useBelly = ny > 0.38;
    const rKey = useBelly ? belly : ramp;
    let lit = 0.62 - ny * 0.48 - nx * 0.14;
    // Wet scale pattern + dorsal specular sheen
    const scale = ((x + (y & 1) * 2) % 4 === 0 && (y % 3 === 0)) ? 0.08 : 0;
    const spec = (ny > -0.68 && ny < -0.25 && nx > -0.55 && nx < 0.35) ? 0.22 : 0;
    if (glow) lit += 0.14;
    return sampleRamp(rKey, lit + scale + spec, x, y);
  });

  // Gill slits
  for (let g = 0; g < 3; g++) {
    const gx = cx - rx * 0.35 + g * 3;
    s.thickLine(gx, cy - ry * 0.35, gx + 1, cy + ry * 0.32, 0.7, "obsidian", { alpha: 170 });
  }

  // Optional battle scars (Megalodon / Great White)
  if (scar) {
    s.thickLine(cx - 2, cy - 6, cx + 6, cy + 3, 0.7, "crimson", { alpha: 185 });
    s.thickLine(cx + 3, cy - 7, cx + 10, cy + 1, 0.6, "crimson", { alpha: 155 });
  }

  // Mouth + optional rows of serrated teeth
  if (teeth) {
    s.fillPoly([
      [cx - rx + 2, cy + 2],
      [cx - rx * 0.42, cy + 5],
      [cx - rx + 5, cy + ry * 0.72]
    ], "crimson");
    for (let t = 0; t < 6; t++) {
      const tx = cx - rx + 4 + t * 2.5;
      s.pxHex(tx, cy + 3 + t * 0.35, "#ffffff");
      s.pxHex(tx, cy + 4 + t * 0.35, "#e2e8f0");
      s.pxHex(tx + 1, cy + 7 - t * 0.1, "#ffffff");
    }
  } else {
    s.thickLine(cx - rx + 1, cy + 2, cx - rx + 6, cy + 3, 0.7, "obsidian", { alpha: 180 });
  }

  // Expressive glossy eye
  s.fillEllipse(cx + eyeX, cy + eyeY, eyeR, eyeR, "obsidian");
  s.fillEllipse(cx + eyeX - 0.5, cy + eyeY - 0.5, eyeR * 0.55, eyeR * 0.55, glow ? "cyanGlow" : "amber");
  s.pxHex(cx + eyeX - 1, cy + eyeY - 1, "#ffffff");
}

function drawQuadruped(s, { bodyRamp = "furBrown", bellyRamp = "warmCream", accentRamp = "crimson", earStyle = "fox", tailStyle = "fluffy", scale = 1, scarf = false, tangerine = false, crown = false, glow = false } = {}) {
  const cy = 54;
  // Back legs
  s.fillRoundRect(54, 58, 8, 19, 3, bodyRamp);
  s.fillRoundRect(30, 58, 8, 19, 3, bodyRamp);
  // Tail
  if (tailStyle === "fluffy") {
    s.quadCurve(62, 52, 78, 42, 74, 28, (t) => 5.5 - t * 1.5, bodyRamp);
    s.fillEllipse(74, 28, 5, 4, bellyRamp);
  } else if (tailStyle === "striped") {
    s.quadCurve(60, 54, 80, 46, 78, 30, (t) => 6 - t * 1.2, (x, y, t) => ((Math.floor(t * 7) & 1) ? sampleRamp(bodyRamp, 0.7, x, y) : sampleRamp(accentRamp, 0.35, x, y)));
  } else if (tailStyle === "curled") {
    s.quadCurve(62, 52, 74, 40, 66, 36, 4.2, bodyRamp);
  }
  // Torso
  s.fillEllipse(48, cy, 18 * scale, 13 * scale, bodyRamp);
  s.fillEllipse(46, cy + 4, 13 * scale, 8 * scale, bellyRamp);
  // Front legs
  s.fillRoundRect(34, 60, 8, 19, 3, bodyRamp);
  s.fillRoundRect(58, 60, 8, 18, 3, bodyRamp);
  // Paws
  s.fillEllipse(38, 79, 5, 2.5, bellyRamp);
  s.fillEllipse(62, 78, 5, 2.5, bellyRamp);
  // Scarf
  if (scarf) {
    s.fillRoundRect(26, 46, 22, 7, 3, "emerald");
    s.fillPoly([[32, 52], [27, 64], [35, 63]], "emerald");
  }
  // Head
  const hx = 34, hy = 39;
  if (earStyle === "fennec") {
    s.fillPoly([[hx - 8, hy - 6], [hx - 24, hy - 26], [hx - 1, hy - 14]], bodyRamp);
    s.fillPoly([[hx - 7, hy - 8], [hx - 19, hy - 22], [hx - 3, hy - 13]], "pinkPlush");
    s.fillPoly([[hx + 4, hy - 9], [hx + 22, hy - 28], [hx + 11, hy - 6]], bodyRamp);
    s.fillPoly([[hx + 6, hy - 9], [hx + 18, hy - 23], [hx + 10, hy - 8]], "pinkPlush");
  } else if (earStyle === "fox") {
    s.fillPoly([[hx - 9, hy - 6], [hx - 13, hy - 20], [hx - 2, hy - 12]], bodyRamp);
    s.fillPoly([[hx + 3, hy - 10], [hx + 11, hy - 21], [hx + 11, hy - 7]], bodyRamp);
  } else if (earStyle === "round") {
    s.fillEllipse(hx - 10, hy - 10, 5, 5, bodyRamp);
    s.fillEllipse(hx + 8, hy - 11, 5, 5, bodyRamp);
    s.fillEllipse(hx - 10, hy - 10, 2.5, 2.5, bellyRamp);
    s.fillEllipse(hx + 8, hy - 11, 2.5, 2.5, bellyRamp);
  } else if (earStyle === "goat") {
    s.quadCurve(hx - 4, hy - 10, hx - 12, hy - 24, hx - 2, hy - 27, 2.5, "bronze");
    s.quadCurve(hx + 6, hy - 10, hx + 16, hy - 24, hx + 8, hy - 27, 2.5, "bronze");
  }
  s.fillEllipse(hx, hy, 13, 11, bodyRamp);
  s.fillEllipse(hx - 4, hy + 4, 8, 6, bellyRamp);
  // Eyes & snout
  s.fillEllipse(hx - 6, hy - 1, 2.5, 2.5, "obsidian");
  s.fillEllipse(hx + 3, hy - 1, 2.5, 2.5, "obsidian");
  s.pxHex(hx - 7, hy - 2, "#ffffff");
  s.pxHex(hx + 2, hy - 2, "#ffffff");
  s.fillEllipse(hx - 4, hy + 3, 2.5, 1.8, "obsidian");
  if (tangerine) {
    s.fillEllipse(hx, hy - 14, 5.5, 4.8, "amber");
    s.fillPoly([[hx, hy - 19], [hx + 5, hy - 22], [hx + 3, hy - 18]], "emerald");
  }
  if (crown) {
    s.fillPoly([[hx - 7, hy - 12], [hx - 8, hy - 20], [hx - 3, hy - 16], [hx, hy - 22], [hx + 3, hy - 16], [hx + 8, hy - 20], [hx + 7, hy - 12]], "gold");
    s.drawSparkle(hx, hy - 22, 3, "#fff09a");
  }
  if (glow) {
    s.drawSparkle(18, 28, 3, "#7eeaff");
    s.drawSparkle(78, 24, 4, "#c2f6ff");
  }
}

export const CREATURE_RENDERERS = {
  bag_goldfish(s) {
    // Plastic water bag with knot & shimmering water
    s.fillPoly([[42, 12], [54, 12], [51, 22], [45, 22]], "glass", { alpha: 180 });
    s.fillRect(43, 20, 10, 3, "crimson");
    s.fillEllipse(48, 54, 27, 29, "glass", { alpha: 120 });
    s.fillEllipse(48, 61, 24, 20, "ocean", { alpha: 145 });
    drawFishBody(s, { cx: 47, cy: 59, rx: 12, ry: 8, ramp: "amber", belly: "warmCream", tailLen: 9, dorsalH: 5, eyeX: -6, eyeY: -2, eyeR: 2.2 });
    s.drawGlassGlare(28, 30, 38, 42, 95);
    s.addOutline(0.35);
    s.addContactShadow(48, 84, 24, 6);
  },

  sardine_tin(s) {
    // Metallic open sardine tin with curled lid & shiny silver fish packed inside
    s.fillRoundRect(16, 42, 64, 34, 8, "silver");
    s.fillRoundRect(20, 46, 56, 26, 6, "ocean");
    for (let i = 0; i < 3; i++) {
      const y = 51 + i * 7;
      s.fillEllipse(48, y, 22, 3.2, "sharkGray");
      s.pxHex(30, y - 1, "#ffffff");
      s.pxHex(29, y, "#0f172a");
    }
    // Curled metal pull-back lid & brass key
    s.fillPoly([[18, 42], [28, 22], [74, 26], [68, 42]], "titanium");
    s.fillEllipse(76, 26, 7, 7, "gold");
    s.fillEllipse(76, 26, 3, 3, "obsidian");
    s.addOutline(0.3);
    s.addContactShadow(48, 80, 32, 6);
  },

  clownfish(s) {
    drawFishBody(s, {
      cx: 46, cy: 50, rx: 25, ry: 15, ramp: "coral", belly: "amber", tailLen: 13, dorsalH: 9, eyeX: -14, eyeY: -3,
      stripes: (nx, ny, x, y) => {
        if ((nx > -0.52 && nx < -0.32) || (nx > -0.05 && nx < 0.16) || (nx > 0.56 && nx < 0.72)) {
          const edge = Math.abs(nx + 0.42) > 0.08 || Math.abs(nx - 0.055) > 0.085;
          return edge ? sampleRamp("obsidian", 0.25, x, y) : sampleRamp("whitePearl", 0.85 - ny * 0.25, x, y);
        }
        return null;
      }
    });
    s.drawSparkle(24, 26, 3, "#aee4ff");
    s.addOutline(0.3);
    s.addContactShadow(48, 76, 24, 5, 85);
  },

  rainbow_guppy(s) {
    const specs = [
      { cx: 34, cy: 36, r: "cyanGlow", f: "amethyst" },
      { cx: 56, cy: 52, r: "amber", f: "crimson" },
      { cx: 36, cy: 64, r: "emerald", f: "cyanGlow" }
    ];
    for (const g of specs) {
      drawFishBody(s, { cx: g.cx, cy: g.cy, rx: 13, ry: 6.5, ramp: g.r, belly: "whitePearl", finRamp: g.f, tailLen: 12, dorsalH: 5, eyeX: -7, eyeY: -1.5, eyeR: 2, glow: true });
    }
    s.drawSparkle(66, 28, 3, "#7eeaff");
    s.addOutline(0.32);
    s.addContactShadow(48, 80, 26, 5, 75);
  },

  pufferfish(s) {
    // Spikes around inflated spherical body
    for (let a = 0; a < 16; a++) {
      const ang = (a / 16) * Math.PI * 2;
      const sx = 48 + Math.cos(ang) * 24;
      const sy = 48 + Math.sin(ang) * 23;
      const ex = 48 + Math.cos(ang) * 33;
      const ey = 48 + Math.sin(ang) * 32;
      s.thickLine(sx, sy, ex, ey, (t) => 2.5 * (1 - t) + 0.5, "warmCream");
    }
    s.fillEllipse(48, 48, 25, 24, (x, y, nx, ny) => {
      const ramp = ny > 0.25 ? "warmCream" : "amber";
      const spot = (((x * 7 + y * 13) & 31) === 0 && ny < 0.2) ? -0.25 : 0;
      return sampleRamp(ramp, 0.65 - ny * 0.4 - nx * 0.15 + spot, x, y);
    });
    // Tiny side fins & cute wide eyes
    s.fillEllipse(20, 48, 5, 7, "warmCream");
    s.fillEllipse(76, 48, 5, 7, "warmCream");
    s.fillEllipse(38, 42, 4.5, 4.5, "whitePearl");
    s.fillEllipse(58, 42, 4.5, 4.5, "whitePearl");
    s.fillEllipse(38, 42, 2.3, 2.3, "obsidian");
    s.fillEllipse(58, 42, 2.3, 2.3, "obsidian");
    s.pxHex(37, 41, "#ffffff");
    s.pxHex(57, 41, "#ffffff");
    s.fillEllipse(48, 52, 4.5, 2.8, "coral");
    s.addOutline(0.32);
    s.addContactShadow(48, 83, 24, 6);
  },

  electric_eel(s) {
    // S-curved serpentine body with electric cyan arcs
    s.quadCurve(18, 62, 34, 24, 52, 48, (t) => 7.5 - t * 1.5, "ocean");
    s.quadCurve(52, 48, 68, 72, 82, 34, (t) => 6 - t * 2.5, "ocean");
    // Glowing dorsal fin & belly stripe
    s.quadCurve(20, 66, 36, 30, 52, 53, 2.2, "cyanGlow");
    s.quadCurve(52, 53, 68, 76, 81, 38, 1.8, "cyanGlow");
    // Head & electric eye
    s.fillEllipse(18, 62, 8, 6, "ocean");
    s.fillEllipse(15, 60, 2.4, 2.4, "gold");
    // Lightning arcs
    const bolts = [[[26, 26], [34, 18], [42, 24]], [[58, 28], [66, 20], [74, 26]], [[42, 70], [50, 78], [60, 72]]];
    for (const [p0, p1, p2] of bolts) {
      s.thickLine(p0[0], p0[1], p1[0], p1[1], 1, "cyanGlow");
      s.thickLine(p1[0], p1[1], p2[0], p2[1], 1, "gold");
    }
    s.drawSparkle(34, 18, 4, "#7eeaff");
    s.drawSparkle(66, 20, 4, "#fff09a");
    s.addOutline(0.3);
    s.addContactShadow(48, 83, 30, 5, 80);
  },

  seahorse_squad(s) {
    const drawOne = (cx, cy, sc, ramp) => {
      s.quadCurve(cx, cy - 16 * sc, cx + 10 * sc, cy, cx - 2 * sc, cy + 18 * sc, (t) => (5.5 - t * 2.8) * sc, ramp);
      s.quadCurve(cx - 2 * sc, cy + 18 * sc, cx - 10 * sc, cy + 22 * sc, cx - 6 * sc, cy + 14 * sc, 2 * sc, ramp);
      s.fillEllipse(cx - 2 * sc, cy - 15 * sc, 6 * sc, 5 * sc, ramp);
      s.thickLine(cx - 6 * sc, cy - 14 * sc, cx - 14 * sc, cy - 12 * sc, 2.2 * sc, ramp);
      // Tiny golden crown & armor plates
      s.fillPoly([[cx - 5 * sc, cy - 20 * sc], [cx - 2 * sc, cy - 26 * sc], [cx + 2 * sc, cy - 20 * sc]], "gold");
      s.fillEllipse(cx - 4 * sc, cy - 16 * sc, 1.8 * sc, 1.8 * sc, "obsidian");
      s.pxHex(cx - 4.5 * sc, cy - 16.5 * sc, "#ffffff");
    };
    drawOne(28, 52, 0.85, "cyanGlow");
    drawOne(68, 54, 0.85, "amethyst");
    drawOne(48, 48, 1.15, "gold");
    s.addOutline(0.32);
    s.addContactShadow(48, 82, 28, 5, 85);
  },

  hammerhead(s) {
    drawFishBody(s, { cx: 52, cy: 50, rx: 28, ry: 11, ramp: "sharkGray", belly: "whitePearl", tailLen: 14, dorsalH: 15, eyeX: -24, eyeY: -6, eyeR: 2.2, teeth: true });
    // Iconic T-shaped cephalofoil hammer head
    s.fillRoundRect(16, 36, 13, 24, 4, "sharkGray");
    s.fillEllipse(20, 38, 2.5, 2.5, "obsidian");
    s.fillEllipse(20, 58, 2.5, 2.5, "obsidian");
    s.pxHex(19, 37, "#ffffff");
    s.pxHex(19, 57, "#ffffff");
    s.addOutline(0.28);
    s.addContactShadow(48, 78, 32, 6, 95);
  },

  manta_ray(s) {
    // Sweeping stealth-jet diamond wings
    s.fillPoly([
      [48, 26], [86, 44], [64, 62], [48, 66], [32, 62], [10, 44]
    ], (x, y, u, v) => {
      const wingStripe = Math.abs(u - 0.5) > 0.14 && Math.abs(u - 0.5) < 0.24 && v < 0.55;
      return wingStripe ? sampleRamp("whitePearl", 0.85 - v * 0.3, x, y) : sampleRamp("ocean", 0.25 + (1 - v) * 0.45 - Math.abs(u - 0.5) * 0.25, x, y);
    });
    // Cephalic horn lobes & whip tail
    s.fillPoly([[40, 28], [36, 16], [44, 24]], "sharkGray");
    s.fillPoly([[56, 28], [60, 16], [52, 24]], "sharkGray");
    s.thickLine(48, 65, 52, 86, (t) => 2 * (1 - t) + 0.6, "obsidian");
    s.pxHex(39, 32, "#7eeaff");
    s.pxHex(57, 32, "#7eeaff");
    s.addOutline(0.28);
    s.addContactShadow(48, 82, 34, 6, 85);
  },

  great_white(s) {
    drawFishBody(s, { cx: 48, cy: 50, rx: 31, ry: 14, ramp: "sharkGray", belly: "whitePearl", tailLen: 15, dorsalH: 17, eyeX: -20, eyeY: -3, eyeR: 2.5, teeth: true, scar: true });
    s.addOutline(0.26);
    s.addContactShadow(48, 79, 34, 6, 100);
  },

  oarfish(s) {
    // Glowing silver-cyan 10m ribbon serpent with crimson crest plumes
    s.quadCurve(18, 42, 38, 18, 54, 48, (t) => 7 - t * 1.2, "silver");
    s.quadCurve(54, 48, 68, 76, 84, 42, (t) => 5.8 - t * 2.4, "silver");
    // Crimson dorsal ribbon along entire length
    s.quadCurve(20, 35, 38, 12, 54, 41, 2.2, "crimson");
    s.quadCurve(54, 41, 68, 69, 83, 36, 1.8, "crimson");
    // Flowing crown plumes on head
    s.quadCurve(18, 38, 10, 18, 22, 12, 1.8, "crimson");
    s.quadCurve(16, 40, 8, 26, 16, 16, 1.5, "coral");
    s.fillEllipse(18, 42, 7.5, 6, "silver");
    s.fillEllipse(15, 41, 2.6, 2.6, "cyanGlow");
    s.drawSparkle(36, 18, 3, "#7eeaff");
    s.drawSparkle(72, 66, 3, "#ff6b81");
    s.addOutline(0.3);
    s.addContactShadow(48, 82, 32, 5, 80);
  },

  coelacanth(s) {
    drawFishBody(s, {
      cx: 47, cy: 50, rx: 27, ry: 14, ramp: "ocean", belly: "sharkGray", tailLen: 14, dorsalH: 10, eyeX: -16, eyeY: -3, eyeR: 3,
      stripes: (nx, ny, x, y) => (((x * 5 + y * 7) % 19 === 0 && ny < 0.45) ? sampleRamp("whitePearl", 0.9, x, y) : null)
    });
    // Prehistoric lobe fins (distinctive limb-like paired fins)
    s.fillEllipse(42, 64, 6, 4, "ocean");
    s.fillEllipse(58, 62, 5, 3.5, "ocean");
    s.fillEllipse(58, 35, 5, 3.5, "ocean");
    s.addOutline(0.28);
    s.addContactShadow(48, 78, 30, 6, 90);
  },

  megalodon(s) {
    // Bus-sized apex prehistoric mega-shark with massive jaws & battle scars
    drawFishBody(s, { cx: 49, cy: 50, rx: 34, ry: 17, ramp: "carbon", belly: "silver", tailLen: 14, dorsalH: 20, eyeX: -22, eyeY: -5, eyeR: 2.8, teeth: true, scar: true });
    // Extra glowing apex eye rim & bubble wake
    s.pxHex(26, 44, "#ffd858");
    s.drawSparkle(20, 26, 3, "#aee4ff");
    s.drawSparkle(76, 30, 3, "#aee4ff");
    s.addOutline(0.22);
    s.addContactShadow(48, 82, 38, 7, 120);
  },

  martian_jar(s) {
    // Glass specimen jar with brass lid & tiny green Martian inside
    s.fillRoundRect(26, 22, 44, 58, 10, "glass", { alpha: 135 });
    s.fillRoundRect(30, 28, 36, 48, 7, "cyanGlow", { alpha: 75 });
    // Tiny green martian
    s.fillEllipse(48, 60, 10, 12, "alienGreen");
    s.fillEllipse(48, 45, 11, 9, "alienGreen");
    s.thickLine(43, 37, 39, 29, 1.3, "alienGreen");
    s.thickLine(53, 37, 57, 29, 1.3, "alienGreen");
    s.fillEllipse(39, 29, 2.2, 2.2, "gold");
    s.fillEllipse(57, 29, 2.2, 2.2, "gold");
    s.fillEllipse(43, 45, 3, 3.8, "obsidian");
    s.fillEllipse(53, 45, 3, 3.8, "obsidian");
    s.pxHex(42, 43, "#ffffff");
    s.pxHex(52, 43, "#ffffff");
    // Brass screw lid + glass reflections
    s.fillRoundRect(28, 14, 40, 10, 3, "bronze");
    s.drawGlassGlare(28, 24, 40, 52, 95);
    s.addOutline(0.3);
    s.addContactShadow(48, 83, 24, 6);
  },

  slime_alien(s) {
    // Translucent 3-eyed glossy purple slime alien with rainbow sparkle
    s.fillEllipse(48, 58, 28, 20, "amethyst", { spec: 0.45 });
    s.fillEllipse(48, 46, 21, 18, "amethyst", { spec: 0.45 });
    s.fillEllipse(30, 68, 9, 5, "amethyst");
    s.fillEllipse(66, 68, 9, 5, "amethyst");
    // 3 glossy eyes
    for (const [ex, ey] of [[37, 45], [48, 39], [59, 45]]) {
      s.fillEllipse(ex, ey, 4.2, 4.2, "whitePearl");
      s.fillEllipse(ex, ey, 2.2, 2.2, "obsidian");
      s.pxHex(ex - 1, ey - 1, "#ffffff");
    }
    s.fillEllipse(48, 55, 6, 3, "pinkPlush");
    s.drawSparkle(24, 30, 3, "#ffd858");
    s.drawSparkle(72, 28, 3, "#7eeaff");
    s.addOutline(0.32);
    s.addContactShadow(48, 81, 30, 6);
  },

  alien_commander(s) {
    // Armored alien general with cape & glowing cyan plasma blaster
    s.fillPoly([[28, 42], [20, 76], [76, 76], [68, 42]], "crimson");
    s.fillRoundRect(34, 44, 28, 30, 6, "titanium");
    s.fillRect(42, 50, 12, 6, "gold");
    // Head
    s.fillEllipse(48, 30, 14, 15, "alienGreen");
    s.fillEllipse(42, 30, 4.5, 6, "obsidian");
    s.fillEllipse(54, 30, 4.5, 6, "obsidian");
    s.pxHex(40, 28, "#7eeaff");
    s.pxHex(52, 28, "#7eeaff");
    // Commander visor helmet crest
    s.fillPoly([[32, 22], [48, 12], [64, 22], [58, 26], [38, 26]], "gold");
    // Laser blaster in right hand
    s.fillRoundRect(62, 50, 18, 8, 2, "carbon");
    s.fillEllipse(82, 54, 4, 4, "cyanGlow");
    s.drawSparkle(84, 54, 4, "#7eeaff");
    s.addOutline(0.28);
    s.addContactShadow(48, 82, 26, 6);
  },

  pet_rock(s) {
    // Realistic granite boulder with mineral speckles & oversized googly eyes
    s.fillPoly([[22, 66], [26, 38], [44, 26], [66, 32], [76, 56], [68, 76], [30, 76]], (x, y, u, v) => {
      const speckle = ((x * 13 + y * 29) % 17 === 0) ? -0.18 : ((x * 7 + y * 11) % 23 === 0 ? 0.16 : 0);
      return sampleRamp("titanium", 0.82 - u * 0.25 - v * 0.42 + speckle, x, y);
    });
    // Googly eyes
    s.fillEllipse(39, 48, 7.5, 7.5, "whitePearl");
    s.fillEllipse(56, 46, 7.5, 7.5, "whitePearl");
    s.fillEllipse(41, 49, 3.6, 3.6, "obsidian");
    s.fillEllipse(54, 47, 3.6, 3.6, "obsidian");
    s.pxHex(40, 47, "#ffffff");
    s.pxHex(53, 45, "#ffffff");
    s.addOutline(0.28);
    s.addContactShadow(48, 80, 28, 6);
  },

  capybara(s) {
    drawQuadruped(s, { bodyRamp: "furBrown", bellyRamp: "warmCream", earStyle: "round", tailStyle: "none", scale: 1.12, tangerine: true });
    s.addOutline(0.32);
    s.addContactShadow(48, 82, 28, 6);
  },

  mountain_goat(s) {
    drawQuadruped(s, { bodyRamp: "whitePearl", bellyRamp: "silver", earStyle: "goat", tailStyle: "curled", scale: 1.0 });
    // Screaming open mouth & beard
    s.fillEllipse(28, 43, 4, 3.5, "crimson");
    s.fillPoly([[28, 46], [25, 55], [33, 52]], "whitePearl");
    s.addOutline(0.3);
    s.addContactShadow(48, 82, 26, 6);
  },

  baby_trex(s) {
    // Cute semi-realistic emerald baby T-Rex with red dog leash
    s.quadCurve(54, 58, 76, 62, 84, 48, (t) => 7 * (1 - t) + 2, "emerald");
    s.fillEllipse(48, 56, 15, 16, "emerald");
    s.fillEllipse(44, 58, 10, 12, "warmCream");
    // Big hind legs
    s.fillRoundRect(42, 66, 9, 14, 3, "emerald");
    s.fillRoundRect(54, 66, 9, 14, 3, "emerald");
    // Tiny front arms
    s.thickLine(36, 52, 28, 56, 2.2, "emerald");
    // Big T-Rex head
    s.fillRoundRect(20, 22, 30, 22, 7, "emerald");
    s.fillRect(20, 36, 18, 6, "crimson");
    for (let t = 0; t < 4; t++) s.pxHex(22 + t * 4, 37, "#ffffff");
    s.fillEllipse(34, 28, 3.5, 3.5, "gold");
    s.fillEllipse(34, 28, 1.8, 1.8, "obsidian");
    // Red collar & leash
    s.fillRect(34, 42, 16, 4, "crimson");
    s.quadCurve(36, 45, 22, 56, 14, 68, 1.2, "crimson");
    s.addOutline(0.28);
    s.addContactShadow(48, 83, 28, 6);
  },

  cosmic_kirby(s) {
    // Large, radiant cosmic star-warrior pink puffball riding a gleaming golden warp star!
    // Golden 5-point warp star underneath
    const starPts = [];
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      const rad = i % 2 === 0 ? 34 : 15;
      starPts.push([48 + Math.cos(ang) * rad, 64 + Math.sin(ang) * rad * 0.62]);
    }
    s.fillPoly(starPts, "gold");
    // Red shoes
    s.fillEllipse(34, 62, 10, 6, "crimson");
    s.fillEllipse(62, 62, 10, 6, "crimson");
    // Big plush pink spherical body (scaled large per user request!)
    s.fillEllipse(48, 42, 25, 24, "pinkPlush", { spec: 0.35 });
    // Arms waving happily
    s.fillEllipse(22, 40, 8, 6, "pinkPlush");
    s.fillEllipse(74, 38, 8, 6, "pinkPlush");
    // Glossy cosmic blue eyes & rosy cheeks
    s.fillEllipse(40, 38, 3.5, 6.5, "obsidian");
    s.fillEllipse(56, 38, 3.5, 6.5, "obsidian");
    s.fillEllipse(40, 41, 2.2, 2.8, "cyanGlow");
    s.fillEllipse(56, 41, 2.2, 2.8, "cyanGlow");
    s.fillEllipse(40, 34, 1.6, 2.2, "whitePearl");
    s.fillEllipse(56, 34, 1.6, 2.2, "whitePearl");
    s.fillEllipse(32, 46, 4.5, 2.6, "coral");
    s.fillEllipse(64, 46, 4.5, 2.6, "coral");
    s.fillEllipse(48, 49, 4.2, 3.5, "crimson");
    s.drawSparkle(16, 20, 4, "#fff09a");
    s.drawSparkle(80, 22, 4, "#7eeaff");
    s.drawSparkle(76, 74, 3, "#ffd858");
    s.addOutline(0.32);
    s.addContactShadow(48, 85, 32, 6, 95);
  },

  moss_ball(s) {
    // Glass apothecary jar with velvety emerald marimo moss ball & pebbles
    s.fillRoundRect(26, 24, 44, 56, 12, "glass", { alpha: 140 });
    s.fillRoundRect(30, 32, 36, 44, 9, "ocean", { alpha: 95 });
    // Pebbles
    for (const [px, py] of [[36, 72], [44, 74], [54, 73], [60, 71]]) {
      s.fillEllipse(px, py, 4.5, 2.5, "warmCream");
    }
    // Velvety moss ball with organic dither texture
    s.fillEllipse(48, 56, 13, 12, "emerald", { fabric: true, spec: 0.12 });
    // Cork stopper
    s.fillRoundRect(34, 14, 28, 12, 3, "wood");
    s.drawGlassGlare(28, 26, 40, 50, 95);
    s.addOutline(0.32);
    s.addContactShadow(48, 82, 22, 5);
  },

  axolotl_pink(s) {
    // Smiling pink axolotl with feathery crimson external gills
    s.quadCurve(54, 58, 74, 56, 84, 44, (t) => 6 * (1 - t) + 1.5, "pinkPlush");
    s.fillEllipse(46, 56, 18, 12, "pinkPlush");
    s.fillEllipse(34, 67, 4, 6, "pinkPlush");
    s.fillEllipse(54, 67, 4, 6, "pinkPlush");
    // 6 feathery gills
    for (let i = -1; i <= 1; i++) {
      s.thickLine(24, 42 + i * 5, 13, 37 + i * 7, 2.2, "coral");
      s.thickLine(48, 42 + i * 5, 59, 37 + i * 7, 2.2, "coral");
    }
    s.fillEllipse(36, 44, 14, 11, "pinkPlush", { spec: 0.32 });
    s.fillEllipse(30, 43, 2.4, 2.4, "obsidian");
    s.fillEllipse(42, 43, 2.4, 2.4, "obsidian");
    s.pxHex(29, 42, "#ffffff");
    s.pxHex(41, 42, "#ffffff");
    s.thickLine(32, 48, 40, 48, 0.9, "crimson");
    s.addOutline(0.32);
    s.addContactShadow(48, 78, 28, 5);
  },

  shiba_inu(s) {
    drawQuadruped(s, { bodyRamp: "furOrange", bellyRamp: "warmCream", earStyle: "fox", tailStyle: "curled", scarf: true });
    s.addOutline(0.32);
    s.addContactShadow(48, 82, 26, 6);
  },

  fennec_fox(s) {
    drawQuadruped(s, { bodyRamp: "warmCream", bellyRamp: "whitePearl", earStyle: "fennec", tailStyle: "fluffy", scale: 0.92 });
    s.addOutline(0.32);
    s.addContactShadow(48, 82, 24, 5);
  },

  red_panda(s) {
    drawQuadruped(s, { bodyRamp: "furOrange", bellyRamp: "carbon", accentRamp: "warmCream", earStyle: "round", tailStyle: "striped" });
    // White face markings
    s.fillEllipse(28, 41, 4, 3, "whitePearl");
    s.fillEllipse(39, 41, 4, 3, "whitePearl");
    s.addOutline(0.3);
    s.addContactShadow(48, 82, 28, 6);
  },

  white_tiger_myth(s) {
    drawQuadruped(s, { bodyRamp: "whitePearl", bellyRamp: "silver", accentRamp: "ocean", earStyle: "round", tailStyle: "striped", scale: 1.15, glow: true });
    // Silver-blue stripes & azure spirit ribbon
    for (let i = 0; i < 4; i++) {
      s.thickLine(40 + i * 6, 44, 42 + i * 6, 56, 1.2, "ocean");
    }
    s.quadCurve(14, 62, 48, 12, 84, 52, 2.2, "cyanGlow", { alpha: 185 });
    s.addOutline(0.28);
    s.addContactShadow(48, 83, 30, 6);
  },

  kitsune_nine(s) {
    // 9 radiant starlight tails fanning behind celestial fox
    for (let i = 0; i < 9; i++) {
      const ang = -Math.PI * 0.88 + (i / 8) * Math.PI * 0.96;
      const ex = 52 + Math.cos(ang) * 34;
      const ey = 48 + Math.sin(ang) * 30;
      const cx = 52 + Math.cos(ang - 0.15) * 19;
      const cy = 48 + Math.sin(ang - 0.15) * 18;
      s.quadCurve(50, 54, cx, cy, ex, ey, (t) => 4.2 * (1 - t * 0.4), i % 2 === 0 ? "whitePearl" : "gold");
      s.fillEllipse(ex, ey, 3.2, 3.2, "crimson");
    }
    drawQuadruped(s, { bodyRamp: "whitePearl", bellyRamp: "gold", earStyle: "fox", tailStyle: "none", scale: 0.95, glow: true });
    s.drawSparkle(22, 22, 4, "#7eeaff");
    s.drawSparkle(78, 20, 4, "#ffd858");
    s.addOutline(0.28);
    s.addContactShadow(48, 83, 28, 6);
  },

  phoenix_solar(s) {
    // Blazing wings spread wide with golden & crimson plumage
    s.fillPoly([[48, 46], [10, 20], [16, 48], [32, 58]], "amber");
    s.fillPoly([[48, 46], [86, 20], [80, 48], [64, 58]], "amber");
    s.fillPoly([[48, 46], [16, 28], [24, 46], [38, 52]], "crimson");
    s.fillPoly([[48, 46], [80, 28], [72, 46], [58, 52]], "crimson");
    // Flowing solar tail feathers
    s.quadCurve(48, 58, 34, 76, 24, 84, 2.8, "gold");
    s.quadCurve(48, 58, 48, 78, 48, 88, 3.2, "amber");
    s.quadCurve(48, 58, 62, 76, 72, 84, 2.8, "gold");
    // Torso, crest & head
    s.fillEllipse(48, 48, 10, 14, "gold");
    s.fillEllipse(48, 30, 8, 8, "crimson");
    s.fillPoly([[46, 24], [48, 12], [53, 24]], "gold");
    s.fillPoly([[44, 30], [38, 33], [44, 34]], "gold");
    s.pxHex(46, 29, "#ffffff");
    s.drawSparkle(16, 18, 4, "#fff09a");
    s.drawSparkle(80, 18, 4, "#fff09a");
    s.addOutline(0.26);
    s.addContactShadow(48, 86, 28, 5, 95);
  },

  jade_dragon(s) {
    // Serpentine imperial jade sky dragon coiling around a radiant golden pearl
    s.quadCurve(20, 68, 16, 26, 48, 46, 6.2, "emerald");
    s.quadCurve(48, 46, 80, 66, 76, 26, 5.5, "emerald");
    // Golden dorsal ridge & belly scales
    s.quadCurve(22, 62, 18, 22, 48, 41, 2.2, "gold");
    s.quadCurve(48, 41, 78, 61, 75, 22, 2.0, "gold");
    // Dragon head with antlers & whiskers
    s.fillEllipse(24, 30, 11, 8, "emerald");
    s.thickLine(24, 22, 18, 12, 1.5, "gold");
    s.thickLine(28, 22, 34, 12, 1.5, "gold");
    s.quadCurve(15, 32, 6, 36, 12, 46, 1, "gold");
    s.fillEllipse(21, 29, 2.4, 2.4, "gold");
    // Radiant pearl
    s.fillEllipse(52, 26, 7, 7, "cyanGlow", { spec: 0.5 });
    s.drawSparkle(52, 26, 5, "#ffffff");
    s.addOutline(0.26);
    s.addContactShadow(48, 82, 32, 6);
  },

  robot_dog_ai(s) {
    // Sleek 2026 Boston-Dynamics-inspired white & titanium quadruped robopup
    s.fillRoundRect(30, 42, 36, 16, 6, "whitePearl");
    s.fillRect(36, 46, 24, 6, "titanium");
    // Cyan LED telemetry strip
    s.fillRect(38, 48, 20, 2, "cyanGlow");
    // Articulated metallic legs
    for (const lx of [34, 42, 56, 63]) {
      s.thickLine(lx, 56, lx - 3, 68, 2.6, "titanium");
      s.thickLine(lx - 3, 68, lx + 1, 79, 2.2, "carbon");
      s.fillEllipse(lx - 3, 68, 3, 3, "gold");
    }
    // Sensor head with glowing cyan visor
    s.fillRoundRect(18, 34, 16, 13, 4, "whitePearl");
    s.fillRoundRect(19, 37, 10, 6, 2, "obsidian");
    s.fillRect(21, 39, 6, 2, "cyanGlow");
    s.addOutline(0.26);
    s.addContactShadow(48, 82, 28, 6);
  },

  crystal_axolotl_king(s) {
    // Translucent diamond crystal axolotl wearing a floating golden crown
    s.quadCurve(54, 58, 74, 56, 84, 44, (t) => 6 * (1 - t) + 1.5, "cyanGlow");
    s.fillEllipse(46, 56, 18, 12, "glass", { spec: 0.55 });
    s.fillEllipse(34, 67, 4, 6, "cyanGlow");
    s.fillEllipse(54, 67, 4, 6, "cyanGlow");
    for (let i = -1; i <= 1; i++) {
      s.thickLine(24, 42 + i * 5, 13, 37 + i * 7, 2.3, "amethyst");
      s.thickLine(48, 42 + i * 5, 59, 37 + i * 7, 2.3, "amethyst");
    }
    s.fillEllipse(36, 44, 14, 11, "cyanGlow", { spec: 0.5 });
    s.fillEllipse(30, 43, 2.5, 2.5, "obsidian");
    s.fillEllipse(42, 43, 2.5, 2.5, "obsidian");
    s.pxHex(29, 42, "#ffffff");
    s.pxHex(41, 42, "#ffffff");
    // Floating golden crown
    s.fillPoly([[28, 28], [27, 18], [32, 23], [36, 16], [40, 23], [45, 18], [44, 28]], "gold");
    s.drawSparkle(36, 15, 4, "#fff09a");
    s.drawSparkle(68, 28, 4, "#7eeaff");
    s.addOutline(0.28);
    s.addContactShadow(48, 79, 28, 6);
  },

  mecha_companion(s) {
    // Towering crimson & gold orbital guardian mecha
    s.fillPoly([[32, 26], [14, 18], [22, 46], [34, 42]], "gold");
    s.fillPoly([[64, 26], [82, 18], [74, 46], [62, 42]], "gold");
    // Legs
    s.fillRoundRect(34, 56, 11, 24, 3, "crimson");
    s.fillRoundRect(51, 56, 11, 24, 3, "crimson");
    s.fillRect(35, 66, 9, 4, "gold");
    s.fillRect(52, 66, 9, 4, "gold");
    // Chest armor & reactor core
    s.fillPoly([[30, 32], [66, 32], [60, 56], [36, 56]], "crimson");
    s.fillEllipse(48, 44, 6, 6, "cyanGlow", { spec: 0.5 });
    // Shoulder pauldrons & arms
    s.fillRoundRect(20, 32, 12, 14, 4, "gold");
    s.fillRoundRect(64, 32, 12, 14, 4, "gold");
    s.fillRoundRect(22, 46, 8, 16, 3, "titanium");
    s.fillRoundRect(66, 46, 8, 16, 3, "titanium");
    // V-fin mecha helmet
    s.fillRoundRect(39, 18, 18, 14, 4, "whitePearl");
    s.fillRect(42, 23, 12, 4, "cyanGlow");
    s.fillPoly([[48, 18], [34, 10], [42, 20]], "gold");
    s.fillPoly([[48, 18], [62, 10], [54, 20]], "gold");
    s.drawSparkle(48, 44, 4, "#ffffff");
    s.addOutline(0.24);
    s.addContactShadow(48, 83, 28, 6);
  },

  celestial_leviathan(s) {
    // Colossal galaxy-finned starlight whale gliding through auroras
    s.fillPoly([[64, 48], [88, 34], [80, 50], [88, 64]], "amethyst");
    s.fillEllipse(44, 48, 30, 17, (x, y, nx, ny) => {
      const star = ((x * 17 + y * 31) % 37 === 0) ? 0.4 : 0;
      const ramp = ny > 0.35 ? "cyanGlow" : (nx + ny > 0.1 ? "amethyst" : "ocean");
      return sampleRamp(ramp, 0.55 - ny * 0.35 + star, x, y);
    });
    // Sweeping aurora pectoral fin
    s.fillPoly([[38, 54], [54, 78], [62, 68], [50, 52]], "cyanGlow");
    // Starry eye & aurora ribbon
    s.fillEllipse(24, 46, 3, 3, "gold");
    s.pxHex(23, 45, "#ffffff");
    s.drawSparkle(24, 24, 4, "#7eeaff");
    s.drawSparkle(68, 22, 5, "#ffd858");
    s.drawSparkle(42, 76, 3, "#d69eff");
    s.addOutline(0.26);
    s.addContactShadow(48, 84, 34, 6, 90);
  }
};
