// 32-Bit Semi-Realistic Vehicles, UFOs, Crafts, Mega-Properties & Automotive Fallbacks (96x96)
import { sampleRamp, hexToRgb } from "./sprites-core.js";

function drawWheel(s, cx, cy, r = 9, caliper = "crimson") {
  s.fillEllipse(cx, cy, r, r, "obsidian");
  s.fillEllipse(cx, cy, r * 0.65, r * 0.65, "silver");
  s.fillEllipse(cx + r * 0.25, cy, r * 0.22, r * 0.34, caliper);
  s.fillEllipse(cx, cy, r * 0.26, r * 0.26, "carbon");
  // Multi-spoke alloy glint
  s.pxHex(cx, cy - r * 0.45, "#ffffff");
  s.pxHex(cx, cy + r * 0.45, "#cbd5e1");
  s.pxHex(cx - r * 0.45, cy, "#ffffff");
}

function drawCarFallback(s, { body = "crimson", accent = "carbon", roof = null, wing = false, boxy = false, minibus = false } = {}) {
  if (minibus) {
    // HK Red & Cream Minibus
    s.fillRoundRect(12, 30, 72, 38, 8, "warmCream");
    s.fillRect(12, 28, 72, 12, "crimson");
    s.fillRect(12, 54, 72, 5, "crimson");
    s.fillRoundRect(16, 40, 62, 12, 3, "glass");
    s.drawGlassGlare(16, 40, 62, 12, 95);
    s.fillRect(14, 31, 16, 6, "gold"); // Destination sign
    drawWheel(s, 28, 68, 9, "gold");
    drawWheel(s, 68, 68, 9, "gold");
  } else if (boxy) {
    // Sharp brushed stainless Cybertruck polygon
    s.fillPoly([[10, 56], [42, 32], [86, 46], [86, 66], [10, 66]], body);
    s.fillPoly([[24, 50], [44, 36], [64, 44], [64, 52], [24, 52]], "glass");
    s.fillRect(10, 55, 8, 3, "cyanGlow");
    drawWheel(s, 27, 66, 10, "silver");
    drawWheel(s, 70, 66, 10, "silver");
  } else {
    // Sleek 3/4 hypercar/sedan profile
    if (wing) {
      s.fillRect(72, 34, 4, 14, "carbon");
      s.fillRect(68, 32, 16, 4, "carbon");
    }
    s.fillPoly([[10, 62], [14, 48], [32, 36], [62, 36], [84, 48], [86, 64], [10, 64]], body);
    if (roof) s.fillPoly([[32, 36], [62, 36], [68, 46], [24, 46]], roof);
    s.fillPoly([[28, 46], [36, 38], [58, 38], [64, 46]], "glass");
    s.drawGlassGlare(28, 38, 36, 10, 100);
    s.fillRect(10, 54, 7, 4, "cyanGlow"); // LED Headlight
    s.fillRect(80, 52, 6, 4, "crimson"); // Taillight
    drawWheel(s, 26, 64, 9.5, accent);
    drawWheel(s, 70, 64, 9.5, accent);
  }
  s.addOutline(0.25);
  s.addContactShadow(48, 76, 40, 6, 120);
}

export const VEHICLE_RENDERERS = {
  // === NON-CAR RIDES, UFOS, CRAFTS & MEGA-PROPERTIES ===
  cardboard_fort(s) {
    // Corrugated cardboard castle fort with battlements & taped doorway
    s.fillRect(16, 32, 64, 46, "wood");
    for (let x = 16; x < 80; x += 12) s.fillRect(x, 22, 8, 12, "wood");
    // Packing tape strips & hand-drawn flag
    s.fillRect(16, 46, 64, 4, "warmCream", { alpha: 185 });
    s.fillRoundRect(38, 52, 20, 26, 8, "obsidian");
    s.thickLine(48, 26, 48, 10, 1.4, "warmCream");
    s.fillPoly([[48, 10], [64, 15], [48, 20]], "crimson");
    s.addOutline(0.32);
    s.addContactShadow(48, 81, 34, 6);
  },

  rusty_trolley(s) {
    // Wire-mesh supermarket trolley with one jammed crooked wheel
    s.thickLine(18, 24, 30, 56, 2.2, "silver");
    s.fillRect(12, 22, 10, 5, "crimson"); // Handle
    s.fillPoly([[26, 30], [80, 34], [74, 58], [30, 58]], "bronze", { alpha: 110 });
    // Metal grid bars
    for (let x = 32; x <= 74; x += 7) s.thickLine(x, 32, x - 2, 58, 1, "silver");
    for (let y = 36; y <= 56; y += 6) s.thickLine(28, y, 78, y, 1, "silver");
    s.thickLine(28, 66, 76, 66, 2, "bronze");
    s.fillEllipse(34, 73, 5.5, 5.5, "carbon");
    s.fillEllipse(68, 74, 5.5, 4.2, "crimson"); // Jammed wobbly wheel!
    s.addOutline(0.28);
    s.addContactShadow(48, 81, 30, 5);
  },

  plastic_tricycle(s) {
    s.thickLine(30, 32, 34, 64, 2.5, "crimson");
    s.thickLine(32, 46, 68, 60, 3, "crimson");
    s.fillRoundRect(22, 28, 16, 5, 2, "gold"); // Handlebars
    s.fillEllipse(52, 46, 9, 4, "gold"); // Seat
    s.fillEllipse(32, 66, 13, 13, "ocean");
    s.fillEllipse(32, 66, 6, 6, "gold");
    s.fillEllipse(68, 70, 9, 9, "ocean");
    s.fillEllipse(68, 70, 4, 4, "gold");
    s.addOutline(0.3);
    s.addContactShadow(48, 82, 30, 5);
  },

  banana_kart(s) {
    // Curved golden banana-shaped go-kart with racing exhaust & rubber tires!
    s.quadCurve(14, 42, 46, 74, 82, 36, (t) => 9 + Math.sin(t * Math.PI) * 5, "gold");
    s.fillRoundRect(40, 44, 16, 12, 4, "crimson"); // Bucket seat
    s.thickLine(36, 42, 30, 52, 2, "carbon"); // Steering wheel
    drawWheel(s, 28, 67, 9, "gold");
    drawWheel(s, 68, 67, 10, "gold");
    s.addOutline(0.28);
    s.addContactShadow(48, 80, 34, 6);
  },

  mini_ufo_drone(s) {
    // Tractor beam cone
    s.fillPoly([[36, 54], [60, 54], [74, 82], [22, 82]], "cyanGlow", { alpha: 95 });
    // Brushed metallic saucer + dome
    s.fillEllipse(48, 40, 16, 12, "glass", { spec: 0.5 });
    s.fillEllipse(48, 48, 32, 11, "titanium");
    s.fillEllipse(48, 52, 24, 6, "carbon");
    // Pulsing neon rim lights
    for (const lx of [24, 36, 48, 60, 72]) s.fillEllipse(lx, 49, 2.5, 2.5, "cyanGlow");
    s.drawSparkle(48, 70, 3, "#7eeaff");
    s.addOutline(0.26);
    s.addContactShadow(48, 84, 28, 5, 85);
  },

  flying_saucer(s) {
    // Full-size riveted metallic UFO with emerald plasma tractor beam & glass cockpit
    s.fillPoly([[32, 54], [64, 54], [82, 86], [14, 86]], "emerald", { alpha: 100 });
    s.fillEllipse(48, 35, 20, 15, "glass", { spec: 0.55 });
    s.drawGlassGlare(32, 22, 32, 22, 110);
    s.fillEllipse(48, 46, 40, 13, "silver");
    s.fillEllipse(48, 52, 30, 7, "titanium");
    for (let i = 0; i < 7; i++) {
      const lx = 16 + i * 10.6;
      s.fillEllipse(lx, 47, 3, 2.4, i % 2 === 0 ? "cyanGlow" : "gold");
    }
    s.drawSparkle(24, 30, 3, "#7eeaff");
    s.drawSparkle(74, 28, 3, "#7cf0b8");
    s.addOutline(0.24);
    s.addContactShadow(48, 87, 34, 5, 80);
  },

  alien_mothership(s) {
    // Colossal multi-ringed capital starship with glowing plasma core & twin energy beams
    s.fillPoly([[38, 60], [58, 60], [72, 88], [24, 88]], "amethyst", { alpha: 105 });
    s.fillEllipse(48, 46, 44, 15, "obsidian");
    s.fillEllipse(48, 42, 38, 12, "titanium");
    s.fillEllipse(48, 34, 24, 12, "amethyst");
    s.fillEllipse(48, 30, 14, 8, "cyanGlow", { spec: 0.5 });
    // Glowing hangar bays & plasma ring
    for (let i = 0; i < 9; i++) {
      const lx = 12 + i * 9;
      s.fillEllipse(lx, 46, 2.6, 2.2, i % 2 === 0 ? "cyanGlow" : "pinkPlush");
    }
    s.drawSparkle(16, 26, 4, "#7eeaff");
    s.drawSparkle(80, 24, 4, "#d69eff");
    s.addOutline(0.22);
    s.addContactShadow(48, 88, 38, 5, 85);
  },

  golden_toilet(s) {
    // Rocket-powered 24K solid-gold throne blasting off with twin flame thrusters!
    s.fillPoly([[32, 72], [40, 88], [46, 72]], "amber");
    s.fillPoly([[50, 72], [56, 88], [64, 72]], "amber");
    s.fillPoly([[36, 72], [40, 82], [43, 72]], "gold");
    s.fillPoly([[53, 72], [56, 82], [60, 72]], "gold");
    // Tank & pedestal
    s.fillRoundRect(26, 20, 22, 32, 4, "gold");
    s.fillRect(22, 26, 6, 3, "silver"); // Flush handle
    s.fillRoundRect(30, 48, 40, 22, 9, "gold");
    s.fillEllipse(52, 48, 18, 6, "amber");
    s.fillRect(36, 66, 24, 8, "gold");
    s.drawSparkle(24, 18, 4, "#fff09a");
    s.drawSparkle(72, 40, 4, "#ffffff");
    s.addOutline(0.26);
  },

  tropical_island(s) {
    // Turquoise ocean lagoon ring + golden sandy islet + swaying palm trees & cabana
    s.fillEllipse(48, 66, 42, 16, "cyanGlow");
    s.fillEllipse(48, 62, 32, 12, "warmCream");
    s.fillEllipse(48, 56, 22, 8, "emerald");
    // Curved palm trunk & lush fronds
    s.quadCurve(40, 54, 34, 36, 30, 24, 3, "wood");
    for (const [fx, fy] of [[14, 24], [18, 14], [32, 12], [46, 16], [44, 26]]) {
      s.quadCurve(30, 24, (30 + fx) / 2, Math.min(24, fy) - 4, fx, fy, 2.4, "emerald");
    }
    // Beach hut
    s.fillRect(52, 48, 14, 10, "wood");
    s.fillPoly([[48, 48], [59, 38], [70, 48]], "amber");
    s.drawSparkle(74, 24, 4, "#fff09a");
    s.addOutline(0.28);
  },

  volcano_lair(s) {
    // Secret volcanic island fortress with glowing molten magma rivers & steel skull vault
    s.fillEllipse(48, 74, 42, 12, "ocean");
    s.fillPoly([[10, 74], [34, 22], [62, 22], [86, 74]], "carbon");
    // Glowing lava crater & magma veins
    s.fillEllipse(48, 22, 15, 5, "amber");
    s.quadCurve(46, 24, 40, 46, 34, 72, 2.5, "coral");
    s.quadCurve(52, 24, 60, 48, 66, 72, 2.2, "amber");
    // High-tech titanium entrance bay
    s.fillRoundRect(40, 54, 16, 16, 4, "titanium");
    s.fillRect(43, 58, 10, 8, "cyanGlow");
    s.drawSparkle(48, 14, 4, "#ffd858");
    s.addOutline(0.24);
  },

  hk_disneyland(s) {
    // Fairytale multi-spire castle with sapphire roofs, golden pennants & fireworks!
    s.fillRoundRect(20, 48, 56, 32, 4, "warmCream");
    s.fillRoundRect(32, 34, 32, 46, 4, "whitePearl");
    // Central grand turret & twin side spires
    const spires = [[24, 48, 10, 18], [48, 34, 14, 24], [72, 48, 10, 18], [36, 40, 8, 15], [60, 40, 8, 15]];
    for (const [cx, baseY, w, h] of spires) {
      s.fillPoly([[cx - w / 2, baseY], [cx, baseY - h], [cx + w / 2, baseY]], "ocean");
      s.pxHex(cx, baseY - h - 1, "#ffd858");
    }
    // Arched royal gateway
    s.fillRoundRect(42, 62, 12, 18, 6, "amethyst");
    // Fireworks bursts
    s.drawSparkle(18, 20, 5, "#ff6b81");
    s.drawSparkle(78, 18, 5, "#ffd858");
    s.drawSparkle(48, 8, 4, "#7eeaff");
    s.addOutline(0.28);
    s.addContactShadow(48, 82, 36, 5);
  },

  siumai_factory(s) {
    // Industrial golden dim-sum factory with steaming bamboo towers & conveyor belt
    s.fillRoundRect(16, 38, 64, 40, 4, "crimson");
    s.fillRect(24, 18, 12, 22, "titanium");
    s.fillRect(42, 14, 12, 26, "titanium");
    // Steam clouds
    s.fillEllipse(30, 12, 7, 5, "whitePearl");
    s.fillEllipse(48, 9, 8, 5, "whitePearl");
    // Giant golden siu mai roof emblem!
    s.fillRoundRect(58, 22, 18, 16, 4, "gold");
    s.fillEllipse(67, 22, 9, 4, "amber");
    // Glowing factory windows
    for (const wx of [22, 38, 54, 68]) s.fillRect(wx, 48, 8, 10, "gold");
    s.addOutline(0.26);
    s.addContactShadow(48, 81, 36, 6);
  },

  planet_mars(s) {
    // Realistic atmospheric red planet with Valles Marineris canyon, polar ice cap & orbiting moons!
    s.fillEllipse(48, 48, 31, 31, (x, y, nx, ny) => {
      if (ny < -0.78 && Math.abs(nx) < 0.48) return sampleRamp("whitePearl", 0.9, x, y); // Polar ice cap
      const crater = (Math.hypot(nx + 0.25, ny - 0.1) < 0.22 || Math.hypot(nx - 0.3, ny + 0.2) < 0.16) ? -0.18 : 0;
      const canyon = (Math.abs(ny - nx * 0.25) < 0.09 && Math.abs(nx) < 0.55) ? -0.22 : 0;
      const lit = 0.65 - nx * 0.35 - ny * 0.32 + crater + canyon;
      return sampleRamp("coral", lit, x, y);
    });
    // Orbiting moons Phobos & Deimos
    s.fillEllipse(14, 28, 5, 4, "titanium");
    s.fillEllipse(82, 66, 4, 3.5, "silver");
    s.drawSparkle(20, 16, 3, "#fff09a");
    s.addOutline(0.26);
    s.addContactShadow(48, 84, 28, 5, 75);
  },

  hong_kong_tram(s) {
    // Classic green & gold double-decker HK Ding Ding Tram with trolley pole
    s.thickLine(48, 18, 60, 8, 1.5, "silver");
    s.fillRoundRect(20, 18, 56, 56, 5, "emerald");
    s.fillRect(20, 44, 56, 5, "gold");
    s.fillRect(20, 18, 56, 4, "warmCream");
    // Upper & lower deck windows
    for (let x = 25; x <= 63; x += 12) {
      s.fillRect(x, 25, 9, 14, "glass");
      s.fillRect(x, 52, 9, 14, "glass");
    }
    s.fillRect(16, 74, 64, 4, "carbon");
    s.fillEllipse(32, 77, 5, 5, "silver");
    s.fillEllipse(64, 77, 5, 5, "silver");
    s.addOutline(0.26);
    s.addContactShadow(48, 83, 34, 5);
  },

  vespa_mint(s) {
    // Pastel mint Italian scooter with wicker basket & chrome headlight
    s.thickLine(28, 34, 34, 62, 3, "emerald");
    s.fillEllipse(24, 34, 5, 5, "gold"); // Headlight
    s.fillRoundRect(16, 40, 12, 10, 2, "wood"); // Wicker basket
    s.fillPoly([[32, 62], [68, 62], [74, 48], [52, 48], [38, 58]], "emerald");
    s.fillRoundRect(48, 44, 22, 6, 3, "wood"); // Leather seat
    drawWheel(s, 30, 68, 9, "silver");
    drawWheel(s, 68, 68, 9, "silver");
    s.addOutline(0.28);
    s.addContactShadow(48, 79, 32, 5);
  },

  shinkansen_dr(s) {
    // Sleek aerodynamic Golden Doctor Yellow Shinkansen nose!
    s.fillPoly([[8, 62], [26, 42], [86, 40], [86, 66], [8, 66]], "gold");
    s.fillRect(16, 56, 70, 5, "ocean"); // Blue stripe
    s.fillPoly([[24, 47], [40, 42], [50, 42], [44, 50]], "glass");
    for (let x = 54; x <= 78; x += 10) s.fillRect(x, 45, 7, 7, "glass");
    s.fillRect(12, 66, 74, 4, "carbon");
    s.drawSparkle(26, 34, 4, "#fff09a");
    s.addOutline(0.26);
    s.addContactShadow(48, 76, 42, 6);
  },

  golden_galleon(s) {
    // Flying gilded sky galleon with billowing emerald sails & glowing rune keel
    s.fillPoly([[16, 54], [80, 54], [70, 72], [26, 72]], "gold");
    s.fillRect(24, 58, 48, 4, "cyanGlow"); // Anti-gravity rune strip
    s.thickLine(38, 54, 38, 16, 2, "wood");
    s.thickLine(58, 54, 58, 12, 2, "wood");
    s.fillPoly([[38, 20], [50, 34], [38, 48], [24, 34]], "emerald");
    s.fillPoly([[58, 16], [74, 32], [58, 48], [46, 32]], "emerald");
    s.drawSparkle(58, 10, 4, "#fff09a");
    s.addOutline(0.26);
    s.addContactShadow(48, 82, 34, 5, 85);
  },

  pegasus_chariot(s) {
    // Opalescent winged Pegasus drawing a golden sun chariot
    s.fillPoly([[46, 46], [62, 18], [76, 34], [58, 52]], "cyanGlow"); // Crystal wings
    s.fillEllipse(42, 54, 14, 10, "whitePearl");
    s.fillEllipse(28, 38, 8, 7, "whitePearl");
    s.thickLine(34, 46, 28, 38, 4, "whitePearl");
    s.fillRoundRect(34, 62, 4, 14, 2, "whitePearl");
    s.fillRoundRect(48, 62, 4, 14, 2, "whitePearl");
    // Golden chariot behind
    s.fillPoly([[58, 48], [84, 48], [80, 68], [62, 68]], "gold");
    drawWheel(s, 72, 68, 9, "gold");
    s.drawSparkle(24, 24, 4, "#fff09a");
    s.addOutline(0.28);
    s.addContactShadow(48, 81, 36, 6);
  },

  hoverboard_neo(s) {
    // Futuristic tilted anti-gravity hoverboard with glowing cyan underside jets
    s.fillEllipse(30, 66, 12, 5, "cyanGlow", { alpha: 140 });
    s.fillEllipse(66, 56, 12, 5, "cyanGlow", { alpha: 140 });
    s.fillPoly([[14, 56], [76, 38], [84, 48], [22, 66]], "carbon");
    s.fillPoly([[18, 54], [74, 38], [80, 44], [24, 60]], "pinkPlush");
    s.fillPoly([[36, 48], [56, 42], [60, 48], [40, 54]], "cyanGlow");
    s.drawSparkle(48, 36, 3, "#7eeaff");
    s.addOutline(0.26);
    s.addContactShadow(48, 78, 34, 5, 85);
  },

  hk_ferry_star(s) {
    // Heritage Victoria Star Ferry in iconic forest-green & ivory livery with golden funnel!
    s.fillEllipse(48, 74, 42, 8, "ocean");
    s.fillPoly([[10, 60], [86, 60], [78, 72], [18, 72]], "emerald");
    s.fillRoundRect(18, 40, 60, 20, 3, "whitePearl");
    for (let x = 22; x <= 68; x += 9) s.fillRect(x, 45, 6, 8, "glass");
    s.fillRect(42, 24, 12, 16, "gold"); // Iconic funnel
    s.fillRect(42, 24, 12, 4, "emerald");
    s.drawSparkle(48, 18, 3, "#fff09a");
    s.addOutline(0.26);
  },

  electric_hyperbike(s) {
    // Futuristic neon hubless electric superbike!
    // Hubless glowing wheels (hollow center!)
    for (const wx of [24, 72]) {
      s.fillEllipse(wx, 64, 14, 14, "obsidian");
      s.fillEllipse(wx, 64, 10, 10, "cyanGlow");
      s.fillEllipse(wx, 64, 7, 7, () => [10, 15, 28]);
    }
    s.fillPoly([[24, 52], [46, 36], [70, 44], [62, 60], [34, 60]], "carbon");
    s.fillPoly([[32, 46], [52, 38], [60, 44], [42, 50]], "crimson");
    s.fillRect(20, 46, 8, 4, "cyanGlow");
    s.addOutline(0.24);
    s.addContactShadow(48, 80, 38, 5);
  },

  orbital_yacht(s) {
    // Sleek 200m pearl starcruiser unfurling twin golden photonic solar sails!
    s.fillPoly([[46, 44], [26, 12], [68, 22]], "gold", { alpha: 215 });
    s.fillPoly([[46, 56], [26, 84], [68, 76]], "gold", { alpha: 215 });
    s.fillPoly([[10, 50], [34, 40], [82, 44], [88, 52], [34, 60]], "whitePearl");
    s.fillRect(26, 48, 42, 4, "cyanGlow");
    s.fillEllipse(84, 50, 5, 5, "cyanGlow");
    s.drawSparkle(24, 16, 4, "#fff09a");
    s.drawSparkle(84, 50, 4, "#7eeaff");
    s.addOutline(0.24);
    s.addContactShadow(48, 86, 36, 5, 75);
  },

  // === AUTOMOTIVE FALLBACK PROFILES (for all 22 car IDs, used if car PNG is loading/offline) ===
  peugeot_206: (s) => drawCarFallback(s, { body: "ocean" }),
  peugeot_308: (s) => drawCarFallback(s, { body: "silver" }),
  hk_minibus: (s) => drawCarFallback(s, { minibus: true }),
  mini_cooper: (s) => drawCarFallback(s, { body: "crimson", roof: "whitePearl" }),
  tesla_model_3: (s) => drawCarFallback(s, { body: "whitePearl", accent: "crimson" }),
  tesla_model_y: (s) => drawCarFallback(s, { body: "ocean", accent: "silver" }),
  bmw_m3: (s) => drawCarFallback(s, { body: "emerald", accent: "gold", wing: true }),
  bmw_i8: (s) => drawCarFallback(s, { body: "whitePearl", accent: "cyanGlow" }),
  cybertruck: (s) => drawCarFallback(s, { body: "silver", boxy: true }),
  lotus_elise: (s) => drawCarFallback(s, { body: "gold", accent: "carbon" }),
  lotus_evija: (s) => drawCarFallback(s, { body: "emerald", accent: "gold", wing: true }),
  aston_vantage: (s) => drawCarFallback(s, { body: "emerald", accent: "silver" }),
  aston_valkyrie: (s) => drawCarFallback(s, { body: "titanium", accent: "cyanGlow", wing: true }),
  rr_ghost: (s) => drawCarFallback(s, { body: "obsidian", roof: "silver" }),
  rr_phantom: (s) => drawCarFallback(s, { body: "amethyst", roof: "silver" }),
  bugatti_veyron: (s) => drawCarFallback(s, { body: "ocean", roof: "obsidian" }),
  bugatti_chiron: (s) => drawCarFallback(s, { body: "ocean", accent: "cyanGlow" }),
  pagani_huayra: (s) => drawCarFallback(s, { body: "carbon", accent: "gold" }),
  pagani_zonda_r: (s) => drawCarFallback(s, { body: "carbon", accent: "gold", wing: true }),
  delorean_dmc: (s) => drawCarFallback(s, { body: "silver", accent: "cyanGlow" }),
  koenigsegg_jesko: (s) => drawCarFallback(s, { body: "whitePearl", accent: "gold", wing: true }),
  porsche_mission_x: (s) => drawCarFallback(s, { body: "silver", accent: "crimson", wing: true })
};
