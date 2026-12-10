// 32-Bit Semi-Realistic Medical Specialties, Ward Specimens, Relics & Chief Portrait (96x96)
import { PixelSurface, SPRITE_SIZE } from "./pixel-core.js";

const MED_RENDERERS = {
  toxicologist(s) {
    // Glowing emerald-amber Erlenmeyer bio-flask with molecular rings
    s.fillRoundRect(39, 14, 18, 22, 3, "glass", { alpha: 180 });
    s.fillPoly([[40, 34], [56, 34], [76, 76], [20, 76]], "glass", { alpha: 150 });
    s.fillPoly([[32, 52], [64, 52], [73, 74], [23, 74]], "emerald");
    s.fillEllipse(48, 52, 16, 4, "cyan");
    s.fillRoundRect(36, 11, 24, 5, 2, "gold");
    // Bubbles inside serum
    s.fillEllipse(42, 63, 3.2, 3.2, "cyan");
    s.fillEllipse(54, 67, 2.4, 2.4, "gold");
    s.drawGlassGlare(26, 36, 44, 38, 95);
    s.drawSparkle(68, 26, 4, "#7cf0b8");
    s.addOutline(0.26);
    s.addContactShadow(48, 82, 28, 6);
  },

  surgeon(s) {
    // Brushed titanium surgical laser scalpel + emerald triage cross shield
    s.fillPoly([[24, 22], [72, 22], [72, 54], [48, 78], [24, 54]], "titanium");
    s.fillPoly([[28, 26], [68, 26], [68, 52], [48, 72], [28, 52]], "carbon");
    s.fillRect(43, 32, 10, 28, "emerald");
    s.fillRect(34, 41, 28, 10, "emerald");
    // Diagonal gleaming scalpel blade
    s.thickLine(20, 74, 76, 18, 3, "silver");
    s.fillPoly([[72, 22], [82, 12], [78, 26]], "cyan");
    s.drawSparkle(80, 14, 4, "#ffffff");
    s.addOutline(0.26);
    s.addContactShadow(48, 83, 26, 6);
  },

  xenobiologist(s) {
    // Bioluminescent double-helix DNA containment tube
    s.fillRoundRect(26, 14, 44, 68, 10, "glass", { alpha: 135 });
    s.fillRoundRect(24, 12, 48, 8, 3, "titanium");
    s.fillRoundRect(24, 76, 48, 8, 3, "titanium");
    for (let i = 0; i < 10; i++) {
      const y = 24 + i * 5.2;
      const off = Math.sin(i * 0.85) * 12;
      s.thickLine(48 - off, y, 48 + off, y, 1, "gold");
      s.fillEllipse(48 - off, y, 3.2, 2.6, "cyan");
      s.fillEllipse(48 + off, y, 3.2, 2.6, "amethyst");
    }
    s.drawGlassGlare(28, 20, 40, 56, 90);
    s.drawSparkle(74, 24, 4, "#80ebff");
    s.addOutline(0.26);
    s.addContactShadow(48, 86, 26, 5);
  },

  ward_01_orbital_flu(s) {
    // Aberdeen wooden fishing junk boat on glowing harbour waves + red Lunar New Year banner!
    s.fillEllipse(48, 74, 40, 9, "ocean");
    s.fillPoly([[14, 58], [82, 58], [72, 72], [24, 72]], "wood");
    s.fillRect(22, 56, 52, 4, "crimson"); // Festive red paper trim
    // Ribbed junk sails
    s.thickLine(44, 58, 44, 16, 2, "wood");
    s.fillPoly([[44, 18], [72, 26], [68, 52], [44, 52]], "amber");
    for (let y = 24; y <= 48; y += 6) s.thickLine(44, y, 70, y + 2, 0.9, "wood");
    s.thickLine(30, 58, 30, 28, 1.6, "wood");
    s.fillPoly([[30, 30], [42, 34], [40, 52], [30, 52]], "gold");
    // Glowing sea lantern
    s.fillEllipse(20, 52, 4.5, 5, "crimson");
    s.drawSparkle(20, 52, 3, "#fff09a");
    s.addOutline(0.28);
  },

  ward_02_silicon_blight(s) {
    // Crystalline cyan-violet silicate pathogen inside titanium specimen chamber
    s.fillEllipse(48, 48, 30, 30, "glass", { alpha: 130 });
    s.fillPoly([[48, 18], [62, 44], [48, 74], [34, 44]], "cyan");
    s.fillPoly([[28, 36], [42, 48], [30, 64], [20, 50]], "amethyst");
    s.fillPoly([[68, 36], [76, 50], [66, 64], [54, 48]], "amethyst");
    s.drawGlassGlare(22, 22, 52, 52, 85);
    s.drawSparkle(48, 18, 4, "#ffffff");
    s.addOutline(0.26);
    s.addContactShadow(48, 84, 28, 5);
  },

  ward_03_outbreak_omega(s) {
    // Deep-orbital crimson-gold bio-hazard containment sphere with rotating rings
    s.fillEllipse(48, 48, 34, 12, "gold", { alpha: 145 });
    s.fillEllipse(48, 48, 24, 24, "crimson", { spec: 0.45 });
    s.fillEllipse(48, 48, 12, 12, "obsidian");
    s.fillEllipse(48, 48, 6, 6, "amber");
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      s.fillEllipse(48 + Math.cos(a) * 26, 48 + Math.sin(a) * 26, 3.2, 3.2, "gold");
    }
    s.drawSparkle(74, 22, 4, "#ffd858");
    s.addOutline(0.24);
    s.addContactShadow(48, 84, 28, 5);
  },

  ocular_hud(s) {
    // Titanium medical ocular visor with glowing cyan EKG readout
    s.fillRoundRect(14, 34, 68, 28, 12, "titanium");
    s.fillRoundRect(18, 38, 60, 20, 9, "obsidian");
    s.fillRoundRect(21, 41, 54, 14, 6, "cyan", { alpha: 170 });
    s.thickLine(24, 48, 38, 48, 1, "emerald");
    s.thickLine(38, 48, 44, 40, 1, "emerald");
    s.thickLine(44, 40, 50, 54, 1, "emerald");
    s.thickLine(50, 54, 56, 48, 1, "emerald");
    s.thickLine(56, 48, 72, 48, 1, "emerald");
    s.drawGlassGlare(21, 41, 54, 14, 95);
    s.addOutline(0.26);
    s.addContactShadow(48, 72, 30, 5);
  },

  defib_failsafe(s) {
    // Charged crimson & gold defibrillator paddles with electric cyan arc
    s.fillRoundRect(14, 38, 28, 32, 6, "crimson");
    s.fillRoundRect(54, 38, 28, 32, 6, "crimson");
    s.fillRect(16, 64, 24, 8, "silver");
    s.fillRect(56, 64, 24, 8, "silver");
    s.fillRoundRect(20, 28, 16, 12, 3, "carbon");
    s.fillRoundRect(60, 28, 16, 12, 3, "carbon");
    s.thickLine(42, 56, 48, 46, 1.6, "cyan");
    s.thickLine(48, 46, 54, 56, 1.6, "gold");
    s.drawSparkle(48, 46, 5, "#80ebff");
    s.addOutline(0.26);
    s.addContactShadow(48, 79, 34, 5);
  },

  case_compendium(s) {
    // Holographic gold-trimmed Xenomed clinical codex
    s.fillRoundRect(20, 16, 56, 66, 6, "ocean");
    s.fillRect(20, 16, 10, 66, "obsidian");
    s.fillRoundRect(26, 20, 46, 58, 4, "ocean");
    s.fillRect(46, 32, 8, 24, "gold");
    s.fillRect(38, 40, 24, 8, "gold");
    s.drawSparkle(68, 22, 4, "#fff09a");
    s.addOutline(0.26);
    s.addContactShadow(48, 85, 28, 5);
  },

  chief_portrait(s) {
    // 32-bit Chief of Xenomed pixel portrait with white lab coat & cyan visor glasses
    s.fillRoundRect(24, 58, 48, 26, 10, "silver"); // White lab coat
    s.fillPoly([[40, 58], [56, 58], [48, 74]], "ocean"); // Scrubs V-neck
    s.fillEllipse(48, 38, 18, 20, "skin");
    s.fillEllipse(48, 22, 19, 10, "carbon"); // Hair
    // Glowing medical visor glasses
    s.fillRoundRect(32, 33, 14, 8, 2, "cyan");
    s.fillRoundRect(50, 33, 14, 8, 2, "cyan");
    s.fillRect(46, 36, 4, 2, "titanium");
    s.thickLine(43, 48, 53, 47, 1.2, "obsidian");
    s.addOutline(0.28);
  }
};

const _cache = new Map();

export function getMedSpriteCanvas(id) {
  if (_cache.has(id)) return _cache.get(id);
  const fn = MED_RENDERERS[id] || MED_RENDERERS.xenobiologist;
  const surf = new PixelSurface(SPRITE_SIZE, SPRITE_SIZE);
  fn(surf);
  const canvas = surf.toCanvas();
  _cache.set(id, canvas);
  return canvas;
}

export function renderMedSpriteToCanvas(id, canvas, animated = false) {
  if (!canvas) return { stop() {} };
  const ctx = canvas.getContext("2d");
  const base = getMedSpriteCanvas(id);
  const w = canvas.width || 96;
  const h = canvas.height || 96;

  const draw = (t) => {
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = false;
    const dy = animated ? Math.sin(t * 2.8) * (h * 0.04) : 0;
    const pad = animated ? w * 0.08 : 2;
    ctx.drawImage(base, pad, pad + dy, w - pad * 2, h - pad * 2);
    if (animated) {
      for (let i = 0; i < 6; i++) {
        const a = t * 1.2 + (i / 6) * Math.PI * 2;
        const px = w * 0.5 + Math.cos(a) * (w * 0.36);
        const py = h * 0.48 + Math.sin(a) * (h * 0.3);
        ctx.fillStyle = i % 2 === 0 ? "#80ebff" : "#ffd858";
        ctx.fillRect(Math.round(px - 2), Math.round(py), 5, 1);
        ctx.fillRect(Math.round(px), Math.round(py - 2), 1, 5);
      }
    }
  };

  draw(0);
  if (!animated || typeof requestAnimationFrame !== "function") return { stop() {} };
  let raf = 0;
  let stopped = false;
  const start = performance.now();
  const loop = (now) => {
    if (stopped) return;
    draw((now - start) / 1000);
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  return {
    stop() {
      stopped = true;
      cancelAnimationFrame(raf);
    }
  };
}
