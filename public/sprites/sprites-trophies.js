// 32-Bit Semi-Realistic Food, Gags, Museum Treasures, Galactic Trophies & Rods (96x96)
import { sampleRamp, hexToRgb } from "./sprites-core.js";

export const TROPHY_RENDERERS = {
  siumai(s) {
    // Bamboo toothpick piercing a pleated golden HK yellow-wrapper Siu Mai with crab roe & steam
    s.thickLine(66, 14, 42, 74, 1.8, "warmCream");
    // Pleated tapered dumpling wrapper
    s.fillPoly([[30, 42], [66, 42], [61, 70], [35, 70]], "gold", { fabric: true });
    s.fillEllipse(48, 69, 13, 5, "amber");
    // Scalloped wrapper folds along the rim
    for (const fx of [33, 40, 48, 56, 63]) {
      s.fillEllipse(fx, 43, 5.5, 4, "gold");
    }
    // Savory filling top & bright orange crab roe garnish
    s.fillEllipse(48, 41, 15, 6, "amber");
    for (const [rx, ry] of [[42, 40], [47, 38], [53, 40], [45, 42], [51, 42]]) {
      s.fillEllipse(rx, ry, 2.5, 2, "coral");
    }
    // Subtle rising steam wisps
    s.quadCurve(38, 30, 34, 24, 40, 18, 1.2, "whitePearl", { alpha: 150 });
    s.quadCurve(54, 29, 58, 23, 52, 17, 1.2, "whitePearl", { alpha: 150 });
    s.addOutline(0.3);
    s.addContactShadow(48, 78, 22, 5);
  },

  gym_sock(s) {
    // Crisp, unmistakable tilted athletic crew sock with ribbed cuff, varsity stripes & heel/toe patches
    // Inner cuff opening
    s.fillEllipse(40, 24, 12, 4.5, "obsidian");
    // Ribbed athletic sock shaft (slightly tilted)
    s.fillPoly([[28, 24], [52, 24], [54, 54], [32, 56]], "whitePearl", { fabric: true });
    // Varsity stripes on cuff
    s.fillPoly([[29, 30], [52, 30], [52.5, 34], [29.5, 34]], "crimson");
    s.fillPoly([[29.8, 37], [52.8, 37], [53.2, 41], [30.2, 41]], "ocean");
    // Curved ankle & foot silhouette
    s.fillPoly([[32, 52], [54, 52], [72, 62], [68, 74], [36, 70]], "whitePearl", { fabric: true });
    // Soft grey heel patch & rounded toe box
    s.fillEllipse(35, 62, 7.5, 7, "titanium", { fabric: true });
    s.fillEllipse(68, 67, 7, 6.5, "titanium", { fabric: true });
    // Comic green stink vapor wisps rising from the cuff opening
    s.quadCurve(34, 19, 28, 13, 35, 7, 1.4, "alienGreen", { alpha: 190 });
    s.quadCurve(46, 18, 52, 12, 45, 6, 1.4, "alienGreen", { alpha: 190 });
    s.addOutline(0.32);
    s.addContactShadow(50, 79, 24, 5);
  },

  whoopee_cushion(s) {
    // Classic comic inflated red/pink rubber whoopee cushion with tapered nozzle & air-puff swirl
    // Tapered rubber neck / flapper nozzle on bottom-right
    s.fillPoly([[62, 54], [80, 50], [82, 60], [64, 62]], "crimson");
    s.fillRoundRect(78, 49, 5, 12, 2, "pinkPlush");
    // Inflated round rubber cushion body
    s.fillEllipse(44, 52, 26, 22, "pinkPlush", { spec: 0.4 });
    s.fillEllipse(44, 52, 20, 16, "coral", { alpha: 110 });
    // Glossy specular shine arc
    s.quadCurve(30, 42, 38, 36, 50, 38, 2.2, "whitePearl", { alpha: 165 });
    // Comic air-puff lines near nozzle
    s.quadCurve(84, 48, 89, 44, 86, 40, 1.3, "whitePearl", { alpha: 180 });
    s.quadCurve(85, 58, 90, 62, 87, 66, 1.3, "whitePearl", { alpha: 180 });
    s.addOutline(0.3);
    s.addContactShadow(48, 78, 28, 5);
  },

  time_machine(s) {
    // Steampunk-sci-fi brass & cyan flux time-machine console with glowing portal rings
    s.fillEllipse(48, 46, 30, 30, "bronze");
    s.fillEllipse(48, 46, 23, 23, "obsidian");
    s.fillEllipse(48, 46, 17, 17, "cyanGlow", { spec: 0.5 });
    s.fillEllipse(48, 46, 9, 9, "amethyst");
    // Clock hands & sparks
    s.thickLine(48, 46, 48, 32, 1.6, "gold");
    s.thickLine(48, 46, 59, 46, 1.6, "gold");
    s.fillRoundRect(24, 70, 48, 10, 4, "titanium");
    s.drawSparkle(24, 24, 4, "#7eeaff");
    s.drawSparkle(74, 26, 4, "#ffd858");
    s.addOutline(0.26);
    s.addContactShadow(48, 83, 30, 5);
  },

  red_pen(s) {
    // Mr. Tai's Legendary Crimson & 24K Gold Fountain Pen radiating 100% golden aura!
    s.thickLine(24, 74, 72, 20, 5.5, "crimson");
    s.thickLine(58, 36, 72, 20, 6.2, "gold"); // Gold cap band & clip
    // Gleaming gold fountain nib
    s.fillPoly([[24, 74], [14, 84], [28, 78]], "gold");
    s.fillRect(14, 82, 3, 3, "crimson");
    // Radiant legendary sparkles
    s.drawSparkle(74, 18, 5, "#fff09a");
    s.drawSparkle(22, 34, 4, "#ff6b81");
    s.drawSparkle(68, 62, 4, "#ffd858");
    s.addOutline(0.26);
    s.addContactShadow(48, 85, 28, 5, 80);
  },

  emperor_crown(s) {
    // Regal 24K solid-gold imperial crown lined with crimson velvet & sapphires/rubies!
    s.fillEllipse(48, 44, 24, 18, "crimson");
    s.fillPoly([
      [18, 66], [14, 34], [30, 46], [40, 22], [48, 38], [56, 22], [66, 46], [82, 34], [78, 66]
    ], "gold");
    s.fillRoundRect(18, 58, 60, 12, 4, "gold");
    // Crown jewels
    s.fillEllipse(48, 64, 4.5, 4.5, "crimson");
    s.fillEllipse(30, 64, 3.5, 3.5, "cyanGlow");
    s.fillEllipse(66, 64, 3.5, 3.5, "cyanGlow");
    s.fillEllipse(40, 20, 3.5, 3.5, "whitePearl");
    s.fillEllipse(56, 20, 3.5, 3.5, "whitePearl");
    s.drawSparkle(48, 14, 5, "#fff09a");
    s.drawSparkle(16, 26, 4, "#ffffff");
    s.drawSparkle(80, 26, 4, "#7eeaff");
    s.addOutline(0.24);
    s.addContactShadow(48, 77, 34, 6);
  },

  lucky_cat(s) {
    // Glossy porcelain white Maneki-Neko with raised golden paw & red collar bell
    s.fillEllipse(48, 60, 20, 19, "whitePearl", { spec: 0.42 });
    s.fillEllipse(48, 36, 17, 15, "whitePearl", { spec: 0.42 });
    s.fillPoly([[34, 26], [30, 14], [42, 22]], "whitePearl");
    s.fillPoly([[62, 26], [66, 14], [54, 22]], "whitePearl");
    s.fillPoly([[34, 24], [32, 17], [40, 22]], "crimson");
    s.fillPoly([[62, 24], [64, 17], [56, 22]], "crimson");
    // Raised waving paw
    s.fillRoundRect(62, 24, 10, 24, 5, "whitePearl");
    // Red collar & gold bell + koban coin
    s.fillRect(33, 48, 30, 5, "crimson");
    s.fillEllipse(48, 53, 4.5, 4.5, "gold");
    s.fillRoundRect(38, 60, 20, 14, 5, "gold");
    // Happy curved eyes
    s.thickLine(39, 36, 44, 34, 1.2, "obsidian");
    s.thickLine(52, 34, 57, 36, 1.2, "obsidian");
    s.addOutline(0.3);
    s.addContactShadow(48, 82, 24, 5);
  },

  egg_waffle(s) {
    // Crispy golden HK Gai Daan Zai honeycomb waffle inside a paper cone!
    s.fillPoly([[30, 56], [66, 56], [56, 82], [40, 82]], "crimson");
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const bx = 28 + c * 13 + (r & 1) * 5;
        const by = 22 + r * 10;
        if (Math.hypot(bx - 48, by - 40) < 26) {
          s.fillEllipse(bx, by, 7, 6.2, "amber");
        }
      }
    }
    s.addOutline(0.3);
    s.addContactShadow(48, 84, 20, 5);
  },

  ship_in_bottle(s) {
    // Corked horizontal glass bottle containing a miniature 3-masted sailing brig
    s.fillRoundRect(16, 36, 54, 34, 12, "glass", { alpha: 145 });
    s.fillRoundRect(68, 45, 14, 16, 4, "glass", { alpha: 155 });
    s.fillRoundRect(78, 46, 8, 14, 2, "wood"); // Cork
    // Sea inside bottle + tiny brig
    s.fillRect(20, 58, 46, 8, "ocean");
    s.fillPoly([[28, 56], [58, 56], [54, 62], [32, 62]], "wood");
    for (const mx of [36, 44, 52]) {
      s.thickLine(mx, 56, mx, 42, 1, "wood");
      s.fillRect(mx - 3, 44, 6, 8, "whitePearl");
    }
    s.drawGlassGlare(18, 38, 50, 30, 100);
    s.addOutline(0.28);
    s.addContactShadow(48, 76, 34, 5);
  },

  faberge_egg(s) {
    // Imperial sapphire-enamel & 24K gold jeweled egg on a golden pedestal
    s.fillPoly([[34, 80], [62, 80], [56, 70], [40, 70]], "gold");
    s.fillEllipse(48, 46, 22, 28, "ocean", { spec: 0.45 });
    // Golden filigree bands & diamond studs
    s.fillRect(26, 44, 44, 5, "gold");
    s.thickLine(48, 18, 48, 74, 2.2, "gold");
    for (const dx of [32, 40, 48, 56, 64]) s.fillEllipse(dx, 46, 2.2, 2.2, "whitePearl");
    s.fillPoly([[42, 20], [48, 10], [54, 20]], "gold");
    s.drawSparkle(48, 10, 4, "#fff09a");
    s.drawSparkle(36, 32, 3, "#ffffff");
    s.addOutline(0.26);
    s.addContactShadow(48, 83, 22, 5);
  },

  clockwork_automaton(s) {
    // Ornate golden Victorian birdcage housing a ruby-jeweled mechanical songbird
    s.fillEllipse(48, 76, 24, 6, "gold");
    s.fillEllipse(48, 22, 22, 12, "gold", { alpha: 180 });
    // Cage bars
    for (const bx of [28, 38, 48, 58, 68]) s.thickLine(bx, 24, bx, 74, 1.3, "gold");
    s.fillRect(26, 48, 44, 3, "gold");
    // Ruby songbird inside
    s.fillEllipse(48, 54, 10, 7, "crimson", { spec: 0.45 });
    s.fillEllipse(40, 48, 6, 5, "crimson");
    s.fillPoly([[35, 48], [30, 50], [35, 51]], "gold");
    s.pxHex(39, 47, "#ffffff");
    s.drawSparkle(48, 12, 4, "#fff09a");
    s.addOutline(0.26);
    s.addContactShadow(48, 83, 26, 5);
  },

  excalibur_stone(s) {
    // Ancient glowing crystal monolith with legendary prism-forged sword embedded upright!
    s.fillPoly([[20, 80], [28, 52], [48, 46], [68, 54], [76, 80]], "titanium");
    s.fillPoly([[38, 56], [48, 52], [56, 60], [46, 74]], "cyanGlow", { alpha: 150 });
    // Sword blade & ornate golden crossguard
    s.fillPoly([[45, 56], [45, 22], [51, 22], [51, 56]], "whitePearl");
    s.fillRect(47, 22, 2, 34, "cyanGlow");
    s.fillRoundRect(30, 22, 36, 6, 2, "gold");
    s.fillRect(45, 10, 6, 12, "ocean");
    s.fillEllipse(48, 9, 4.5, 4.5, "gold");
    s.drawSparkle(48, 25, 5, "#ffffff");
    s.drawSparkle(28, 38, 3, "#7eeaff");
    s.addOutline(0.24);
    s.addContactShadow(48, 83, 30, 6);
  },

  chronos_orrery(s) {
    // Celestial brass & diamond mechanical solar system orbiting a blazing miniature sun!
    s.fillPoly([[34, 82], [62, 82], [54, 70], [42, 70]], "bronze");
    s.thickLine(48, 70, 48, 44, 2.5, "gold");
    // Hollow tilted brass orbital rings (back arc -> sun -> front arc)
    s.quadCurve(14, 44, 48, 30, 82, 44, 1.8, "bronze");
    s.quadCurve(24, 44, 48, 35, 72, 44, 1.4, "gold");
    // Blazing central sun + orbiting planets
    s.fillEllipse(48, 42, 10, 10, "gold", { spec: 0.55 });
    s.quadCurve(14, 44, 48, 58, 82, 44, 2.0, "gold");
    s.quadCurve(24, 44, 48, 53, 72, 44, 1.5, "bronze");
    s.fillEllipse(18, 46, 5.5, 5.5, "cyanGlow");
    s.fillEllipse(76, 38, 6.5, 6.5, "amethyst");
    s.fillEllipse(62, 54, 4.5, 4.5, "crimson");
    s.drawSparkle(48, 42, 6, "#ffffff");
    s.drawSparkle(18, 36, 3, "#7eeaff");
    s.addOutline(0.24);
    s.addContactShadow(48, 84, 26, 5);
  },

  philosopher_gem(s) {
    // Million-coin Mythical Prism Aether Heart: faceted rainbow diamond floating above golden aura rings
    s.fillEllipse(48, 50, 32, 12, "gold", { alpha: 90 });
    s.fillPoly([[48, 12], [74, 44], [48, 80], [22, 44]], (x, y, u, v) => {
      const facet = (u < 0.5 && v < 0.48) ? "cyanGlow" : (u >= 0.5 && v < 0.48) ? "pinkPlush" : (u < 0.5 ? "amethyst" : "gold");
      return sampleRamp(facet, 0.92 - Math.abs(u - 0.5) * 0.45 - v * 0.3, x, y);
    });
    // Inner glowing crystal facet
    s.fillPoly([[48, 26], [62, 44], [48, 64], [34, 44]], "whitePearl", { alpha: 165 });
    s.drawSparkle(48, 12, 6, "#ffffff");
    s.drawSparkle(22, 34, 4, "#7eeaff");
    s.drawSparkle(74, 52, 4, "#ffd858");
    s.addOutline(0.24);
    s.addContactShadow(48, 85, 24, 5, 85);
  },

  // Fishing rods (bonus 32-bit renderers so rods work seamlessly in ShopSprites too)
  rod_bamboo(s) {
    s.thickLine(18, 78, 78, 18, 2.6, "wood");
    s.quadCurve(78, 18, 82, 44, 70, 62, 0.8, "silver");
    s.fillEllipse(70, 66, 4.5, 4.5, "crimson");
    s.addOutline(0.28);
  },
  rod_carbon(s) {
    s.thickLine(18, 78, 78, 18, 2.8, "carbon");
    s.fillEllipse(32, 68, 6, 6, "silver");
    s.quadCurve(78, 18, 82, 44, 70, 62, 0.8, "cyanGlow");
    s.fillEllipse(70, 66, 5, 5, "cyanGlow");
    s.addOutline(0.26);
  },
  rod_moonlight(s) {
    s.thickLine(18, 78, 78, 18, 3, "amethyst");
    s.fillEllipse(32, 68, 6.5, 6.5, "gold");
    s.quadCurve(78, 18, 82, 44, 70, 62, 1, "cyanGlow");
    s.fillEllipse(70, 66, 5.5, 5.5, "gold");
    s.drawSparkle(78, 18, 4, "#fff09a");
    s.addOutline(0.26);
  }
};
