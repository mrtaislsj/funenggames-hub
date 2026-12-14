// High-Production 32-Bit Pixel-Art Student Sprite Engine
// Native 96x128 pixel-art canvas renderer using organic cel-shaded anatomy +
// crisp pixel-quantization & colored 1px sprite-outline post-processing (PS1 / DS / MapleStory style).
import {
  drawAuraLayer,
  drawCapeBackLayer,
  drawCustomLegsLayer,
  drawCustomShoesLayer,
  drawCustomTorsoDetails,
  drawEyewearLayer,
  drawFacewearLayer,
  drawGlovesLayer,
  drawHandheldLayer,
  drawHeadwearLayer,
  drawNeckLayer,
  drawRingFX,
  drawShoulderBuddyLayer,
  drawWaistLayer,
  getCustomTorsoPalette
} from "./sprites-wardrobe-layers.js";
import { parseEquippedPokemonId } from "../safari/safari-roster.js";

let _shinyBadgeStarUrl = null;
function getShinyBadgeStarDataUrl() {
  if (_shinyBadgeStarUrl) return _shinyBadgeStarUrl;
  const c = document.createElement("canvas");
  c.width = 12;
  c.height = 12;
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const star = [
    ".....YY.....",
    ".....YY.....",
    "..Y..YY..Y..",
    "...YYYYYY...",
    "YYYYWWWWYYYY",
    "YYYYWWWWYYYY",
    "...YYYYYY...",
    "..Y..YY..Y..",
    ".....YY.....",
    ".....YY.....",
    "............",
    "............"
  ];
  for (let y = 0; y < 12; y += 1) {
    for (let x = 0; x < 12; x += 1) {
      const ch = star[y][x];
      if (ch === ".") continue;
      ctx.fillStyle = ch === "W" ? "#ffffff" : "#facc15";
      ctx.fillRect(x, y, 1, 1);
    }
  }
  _shinyBadgeStarUrl = c.toDataURL("image/png");
  return _shinyBadgeStarUrl;
}

function escapeHtmlAttr(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

const SPRITE_W = 96;
const SPRITE_TOP_PAD = 20; // Headroom so tall hats & jump arcs (up to -14px) never clip at y=0
const SPRITE_H = 128 + SPRITE_TOP_PAD;

// Reusable offscreen buffer for crisp 32-bit pixel quantization + outline pass
let _workCanvas = null;
let _workCtx = null;

function getWorkBuffer() {
  if (!_workCanvas) {
    _workCanvas = document.createElement("canvas");
    _workCanvas.width = SPRITE_W;
    _workCanvas.height = SPRITE_H;
    _workCtx = _workCanvas.getContext("2d", { willReadFrequently: true });
  }
  return { canvas: _workCanvas, ctx: _workCtx };
}

/**
 * Snaps anti-aliased alpha to crisp 32-bit pixel edges (6-bit RGB quantization)
 * and draws selective tinted 1px sprite outlines (sel-out) based on adjacent colors.
 */
function quantizeAndOutline(workCtx) {
  const img = workCtx.getImageData(0, 0, SPRITE_W, SPRITE_H);
  const data = img.data;
  const mask = new Uint8Array(SPRITE_W * SPRITE_H);

  // 1. Snap alpha & apply 6-bit color quantization for smooth cel-shading
  for (let i = 0, p = 0; i < data.length; i += 4, p += 1) {
    if (data[i + 3] >= 110) {
      data[i] = data[i] & 0xfc;
      data[i + 1] = data[i + 1] & 0xfc;
      data[i + 2] = data[i + 2] & 0xfc;
      data[i + 3] = 255;
      mask[p] = 1;
    } else {
      data[i + 3] = 0;
    }
  }

  // 2. 4-connected selective tinted 1px outline (sel-out) around opaque silhouette
  for (let y = 1; y < SPRITE_H - 1; y += 1) {
    const row = y * SPRITE_W;
    for (let x = 1; x < SPRITE_W - 1; x += 1) {
      const idx = row + x;
      if (mask[idx] === 1) continue;
      let sumR = 0;
      let sumG = 0;
      let sumB = 0;
      let count = 0;
      for (const nIdx of [idx - 1, idx + 1, idx - SPRITE_W, idx + SPRITE_W]) {
        if (mask[nIdx] === 1) {
          const no = nIdx * 4;
          sumR += data[no];
          sumG += data[no + 1];
          sumB += data[no + 2];
          count += 1;
        }
      }
      if (count > 0) {
        const avgR = sumR / count;
        const avgG = sumG / count;
        const avgB = sumB / count;
        const o = idx * 4;
        data[o] = Math.min(255, Math.round(avgR * 0.26 + 14));
        data[o + 1] = Math.min(255, Math.round(avgG * 0.22 + 10));
        data[o + 2] = Math.min(255, Math.round(avgB * 0.34 + 26));
        data[o + 3] = 255;
      }
    }
  }

  workCtx.putImageData(img, 0, 0);
}

// Helper: crisp integer pixel sparkle
function drawSparkle(ctx, cx, cy, color, size = 3) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(cx - size), Math.round(cy), size * 2 + 1, 1);
  ctx.fillRect(Math.round(cx), Math.round(cy - size), 1, size * 2 + 1);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(Math.round(cx - 1), Math.round(cy - 1), 3, 3);
}

function drawMusicNote(ctx, x, y, color) {
  ctx.fillStyle = "#1a1430";
  ctx.fillRect(x - 1, y + 4, 6, 5);
  ctx.fillRect(x + 3, y - 1, 6, 3);
  ctx.fillRect(x + 2, y, 3, 7);
  ctx.fillStyle = color;
  ctx.fillRect(x, y + 5, 4, 3);
  ctx.fillRect(x + 3, y, 2, 6);
  ctx.fillRect(x + 4, y, 4, 2);
}

function rainbowStop(tick, shift = 0) {
  const cols = ["#ff3b82", "#ff8c2b", "#fde047", "#34d399", "#38bdf8", "#a855f7"];
  const idx = Math.floor((tick * 0.25 + shift) % cols.length + cols.length) % cols.length;
  return cols[idx];
}

const WARDROBE_PALETTES = {
  crimson: { hi: "#f87171", base: "#dc2626", shd: "#991b1b", accent: "#fde047" },
  cobalt: { hi: "#60a5fa", base: "#2563eb", shd: "#1e3a8a", accent: "#38bdf8" },
  emerald: { hi: "#4ade80", base: "#16a34a", shd: "#14532d", accent: "#fef08a" },
  gold: { hi: "#fde047", base: "#eab308", shd: "#a16207", accent: "#ffffff" },
  sakura: { hi: "#f9a8d4", base: "#ec4899", shd: "#9d174d", accent: "#fef08a" },
  violet: { hi: "#c084fc", base: "#9333ea", shd: "#581c87", accent: "#38bdf8" },
  obsidian: { hi: "#64748b", base: "#1e293b", shd: "#0f172a", accent: "#22d3ee" }
};

function drawPatternOverlay(ctx, x, y, w, h, pattern, accent = "#ffffff") {
  if (!pattern || pattern === "solid") return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.42;
  if (pattern === "stripes") {
    for (let py = y + 2; py < y + h; py += 5) {
      ctx.fillRect(x, py, w, 2);
    }
  } else if (pattern === "checker") {
    for (let py = y; py < y + h; py += 4) {
      for (let px = x; px < x + w; px += 4) {
        if (((px + py) / 4) % 2 === 0) ctx.fillRect(px, py, 4, 4);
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
      for (let px = x + 3; px < x + w; px += 6) {
        ctx.fillRect(px, py, 2, 2);
      }
    }
  }
  ctx.restore();
}

// =========================================================================
// 1. BACK EXTRAS (Capes, Wings, Jetpack, Backpack, Dino Tail, Guitar, Sword)
// =========================================================================
function drawBackExtras(ctx, { outfit, accessory, tick, bodyY, isJumping, accStyle = {} }) {
  const wave = Math.sin(tick * 0.28) * 3.5;
  const accPal = WARDROBE_PALETTES[accStyle?.color] || null;

  // Starlight Velvet Cape (works with ANY outfit + supports color & pattern!)
  if (accessory === "acc_cape_star") {
    const cTop = accPal ? accPal.hi : "#38bdf8";
    const cMid = accPal ? accPal.base : "#1d4ed8";
    const cBot = accPal ? accPal.shd : "#1e1b4b";
    const grad = ctx.createLinearGradient(48, bodyY + 58, 48, bodyY + 109);
    grad.addColorStop(0, cTop);
    grad.addColorStop(0.6, cMid);
    grad.addColorStop(1, cBot);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(32, bodyY + 60);
    ctx.lineTo(64, bodyY + 60);
    ctx.quadraticCurveTo(75 + wave, bodyY + 86, 71 + wave * 1.3, bodyY + 108);
    ctx.lineTo(25 + wave * 1.3, bodyY + 108);
    ctx.quadraticCurveTo(21 + wave, bodyY + 86, 32, bodyY + 60);
    ctx.closePath();
    ctx.fill();
    drawPatternOverlay(ctx, 26, bodyY + 64, 44, 42, accStyle?.pattern || "stars", accPal?.accent || "#fde047");
  }

  // Hero's 16-Bit Pixel Greatsword (slung diagonally across back)
  if (accessory === "acc_sword_back") {
    ctx.save();
    ctx.translate(48, bodyY + 72);
    ctx.rotate(-0.62);
    ctx.fillStyle = accPal ? accPal.hi : "#e2e8f0";
    ctx.fillRect(-4, -36, 8, 50);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-2, -34, 2, 46);
    ctx.fillStyle = accPal ? accPal.accent : "#f59e0b";
    ctx.fillRect(-10, 12, 20, 4);
    ctx.fillStyle = "#7c2d12";
    ctx.fillRect(-2, 16, 4, 12);
    ctx.fillStyle = "#fde047";
    ctx.fillRect(-3, 27, 6, 4);
    ctx.restore();
  }

  // Retro Electric Guitar (slung across back)
  if (accessory === "acc_guitar") {
    ctx.save();
    ctx.translate(48, bodyY + 74);
    ctx.rotate(0.58);
    ctx.fillStyle = "#451a03";
    ctx.fillRect(-2, -34, 4, 28);
    ctx.fillStyle = accPal ? accPal.base : "#ef4444";
    ctx.beginPath();
    ctx.ellipse(0, 6, 11, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(-4, 0, 8, 10);
    ctx.fillStyle = "#fde047";
    ctx.fillRect(-3, -36, 6, 4);
    ctx.restore();
  }

  // Superhero billowing crimson cape
  if (outfit === "outfit_superhero") {
    const grad = ctx.createLinearGradient(48, bodyY + 58, 48, bodyY + 108);
    grad.addColorStop(0, "#ef4444");
    grad.addColorStop(0.65, "#dc2626");
    grad.addColorStop(1, "#991b1b");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(34, bodyY + 60);
    ctx.lineTo(62, bodyY + 60);
    ctx.quadraticCurveTo(72 + wave, bodyY + 84, 68 + wave * 1.4, bodyY + 105);
    ctx.quadraticCurveTo(48 + wave * 0.5, bodyY + 101, 28 + wave * 1.4, bodyY + 105);
    ctx.quadraticCurveTo(24 + wave, bodyY + 84, 34, bodyY + 60);
    ctx.closePath();
    ctx.fill();
    // Inner cape fold shadow
    ctx.fillStyle = "#7f1d1d";
    ctx.beginPath();
    ctx.moveTo(38, bodyY + 64);
    ctx.lineTo(58, bodyY + 64);
    ctx.lineTo(61 + wave, bodyY + 102);
    ctx.lineTo(35 + wave, bodyY + 102);
    ctx.closePath();
    ctx.fill();
  }

  // Royal Champion Velvet Cape with Ermine Fur
  if (outfit === "outfit_royal") {
    const grad = ctx.createLinearGradient(48, bodyY + 58, 48, bodyY + 110);
    grad.addColorStop(0, "#9333ea");
    grad.addColorStop(0.7, "#6b21a8");
    grad.addColorStop(1, "#4c1d95");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(32, bodyY + 59);
    ctx.lineTo(64, bodyY + 59);
    ctx.quadraticCurveTo(76 + wave, bodyY + 86, 72 + wave * 1.2, bodyY + 108);
    ctx.lineTo(24 + wave * 1.2, bodyY + 108);
    ctx.quadraticCurveTo(20 + wave, bodyY + 86, 32, bodyY + 59);
    ctx.closePath();
    ctx.fill();
    // White ermine trim & dark spots
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(25 + Math.round(wave), bodyY + 102, 46, 6);
    ctx.fillStyle = "#1e1b4b";
    for (let sx = 30; sx <= 66; sx += 9) {
      ctx.fillRect(sx + Math.round(wave), bodyY + 104, 3, 2);
    }
  }

  // Emerald Dino Onesie Wagging Tail
  if (outfit === "outfit_dino") {
    const tw = Math.sin(tick * 0.35) * 3;
    ctx.fillStyle = "#16a34a";
    ctx.beginPath();
    ctx.moveTo(58, bodyY + 86);
    ctx.quadraticCurveTo(75, bodyY + 90 + tw, 84, bodyY + 80 + tw * 1.4);
    ctx.quadraticCurveTo(75, bodyY + 99 + tw, 57, bodyY + 96);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#4ade80";
    ctx.beginPath();
    ctx.moveTo(60, bodyY + 88);
    ctx.quadraticCurveTo(73, bodyY + 91 + tw, 81, bodyY + 83 + tw * 1.4);
    ctx.quadraticCurveTo(73, bodyY + 94 + tw, 60, bodyY + 92);
    ctx.closePath();
    ctx.fill();
    // Yellow tail spikes
    ctx.fillStyle = "#fde047";
    ctx.beginPath();
    ctx.moveTo(68, bodyY + 86 + tw * 0.5); ctx.lineTo(71, bodyY + 80 + tw * 0.5); ctx.lineTo(73, bodyY + 86 + tw * 0.5);
    ctx.moveTo(75, bodyY + 84 + tw); ctx.lineTo(78, bodyY + 78 + tw); ctx.lineTo(80, bodyY + 83 + tw);
    ctx.fill();
  }

  // Adventure Backpack
  if (accessory === "acc_backpack") {
    ctx.fillStyle = "#d97706";
    ctx.beginPath();
    ctx.roundRect(26, bodyY + 60, 44, 32, 9);
    ctx.fill();
    ctx.fillStyle = "#fbbf24";
    ctx.beginPath();
    ctx.roundRect(29, bodyY + 62, 38, 13, 6);
    ctx.fill();
    ctx.fillStyle = "#2563eb";
    ctx.beginPath();
    ctx.roundRect(22, bodyY + 74, 8, 15, 3);
    ctx.roundRect(66, bodyY + 74, 8, 15, 3);
    ctx.fill();
  }

  // Shimmering Fairy Starlight Wings (smooth multi-frame flapping)
  if (accessory === "acc_wings") {
    const flap = Math.sin(tick * 0.55) * 6;
    const wy = bodyY + 62 - flap * 0.5;
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.translate(48, wy);
      ctx.scale(dir, 1);
      // Upper gossamer wing
      const wg = ctx.createLinearGradient(8, -14, 38, 8);
      wg.addColorStop(0, "#ffffff");
      wg.addColorStop(0.4, "#f5d0fe");
      wg.addColorStop(1, "#a855f7");
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.moveTo(8, 2);
      ctx.bezierCurveTo(22, -20 - flap, 44, -14 - flap, 39, 4 - flap * 0.3);
      ctx.bezierCurveTo(34, 14, 18, 12, 8, 6);
      ctx.closePath();
      ctx.fill();
      // Lower wing
      const lg = ctx.createLinearGradient(8, 8, 30, 26);
      lg.addColorStop(0, "#e0f2fe");
      lg.addColorStop(1, "#38bdf8");
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.moveTo(8, 8);
      ctx.bezierCurveTo(26, 10, 34, 24 + flap * 0.4, 22, 28 + flap * 0.4);
      ctx.bezierCurveTo(14, 28, 10, 18, 8, 12);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // Turbo Rocket Jetpack (metallic canisters + animated plasma flames)
  if (accessory === "acc_jetpack") {
    for (const jx of [25, 59]) {
      const mg = ctx.createLinearGradient(jx, 0, jx + 12, 0);
      mg.addColorStop(0, "#475569");
      mg.addColorStop(0.45, "#e2e8f0");
      mg.addColorStop(1, "#64748b");
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.roundRect(jx, bodyY + 58, 12, 30, 5);
      ctx.fill();
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(jx, bodyY + 65, 12, 4);
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(jx + 2, bodyY + 87, 8, 4);

      // Animated plasma flames
      const flen = (isJumping ? 16 : 10) + ((tick * 3) % 7);
      ctx.fillStyle = "#f97316";
      ctx.beginPath();
      ctx.moveTo(jx + 1, bodyY + 91);
      ctx.lineTo(jx + 11, bodyY + 91);
      ctx.lineTo(jx + 6, bodyY + 91 + flen);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.moveTo(jx + 3, bodyY + 91);
      ctx.lineTo(jx + 9, bodyY + 91);
      ctx.lineTo(jx + 6, bodyY + 91 + flen * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#67e8f9";
      ctx.fillRect(jx + 4, bodyY + 91, 4, 3);
    }
  }
}

// =========================================================================
// 2. BACK HAIR (Flowing 32-Bit Layered Silhouettes)
// =========================================================================
function drawBackHair(ctx, { hair, gender, headY, tick }) {
  const sway = Math.sin(tick * 0.22) * 1.8;
  const isGirl = gender !== "boy";

  if (hair === "hair_classic") {
    if (isGirl) {
      const hg = ctx.createLinearGradient(48, headY + 22, 48, headY + 68);
      hg.addColorStop(0, "#2c2454");
      hg.addColorStop(1, "#181433");
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.moveTo(24, headY + 34);
      ctx.quadraticCurveTo(20, headY + 56, 26 + sway * 0.5, headY + 70);
      ctx.quadraticCurveTo(33, headY + 64, 35, headY + 56);
      ctx.lineTo(61, headY + 56);
      ctx.quadraticCurveTo(63, headY + 64, 70 + sway * 0.5, headY + 70);
      ctx.quadraticCurveTo(76, headY + 56, 72, headY + 34);
      ctx.quadraticCurveTo(70, headY + 14, 48, headY + 14);
      ctx.quadraticCurveTo(26, headY + 14, 24, headY + 34);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = "#1b2442";
      ctx.beginPath();
      ctx.ellipse(48, headY + 36, 23, 20, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  if (hair === "hair_pigtails") {
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.translate(48, headY + 34);
      ctx.scale(dir, 1);
      const pg = ctx.createLinearGradient(20, 0, 36, 36);
      pg.addColorStop(0, "#702459");
      pg.addColorStop(1, "#3b1332");
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.moveTo(21, -2);
      ctx.bezierCurveTo(36, 0, 40 + sway, 22, 34 + sway * 1.4, 38);
      ctx.bezierCurveTo(26 + sway, 32, 24, 18, 19, 8);
      ctx.closePath();
      ctx.fill();
      // Highlight lock
      ctx.fillStyle = "#be3e8a";
      ctx.beginPath();
      ctx.ellipse(29 + sway * 0.5, 14, 2.5, 9, -0.2, 0, Math.PI * 2);
      ctx.fill();
      // Pink satin ribbon bow
      ctx.fillStyle = "#ff2a85";
      ctx.beginPath();
      ctx.ellipse(22, -1, 5, 3.5, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fbcfe8";
      ctx.fillRect(21, -2, 2, 2);
      ctx.restore();
    }
    return;
  }

  if (hair === "hair_ponytail") {
    const pg = ctx.createLinearGradient(58, headY + 16, 80, headY + 62);
    pg.addColorStop(0, "#433878");
    pg.addColorStop(1, "#1e1a3d");
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.moveTo(58, headY + 20);
    ctx.bezierCurveTo(78, headY + 16, 84 + sway, headY + 42, 74 + sway * 1.4, headY + 62);
    ctx.bezierCurveTo(66 + sway, headY + 52, 66, headY + 36, 56, headY + 28);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#00f0ff";
    ctx.beginPath();
    ctx.ellipse(60, headY + 22, 4, 5, 0.3, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (hair === "hair_bob") {
    const bg = ctx.createLinearGradient(48, headY + 16, 48, headY + 64);
    bg.addColorStop(0, "#854d27");
    bg.addColorStop(1, "#4a2511");
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(22, headY + 36);
    ctx.quadraticCurveTo(18, headY + 56, 30, headY + 63);
    ctx.lineTo(66, headY + 63);
    ctx.quadraticCurveTo(78, headY + 56, 74, headY + 36);
    ctx.quadraticCurveTo(72, headY + 14, 48, headY + 14);
    ctx.quadraticCurveTo(24, headY + 14, 22, headY + 36);
    ctx.closePath();
    ctx.fill();
    return;
  }

  if (hair === "hair_curly") {
    const puffs = [
      [23, 30, 11], [73, 30, 11],
      [20, 42, 12], [76, 42, 12],
      [25, 53, 10], [71, 53, 10]
    ];
    for (const [cx, cy, r] of puffs) {
      const cg = ctx.createRadialGradient(cx - 2, headY + cy - 3, 2, cx, headY + cy, r);
      cg.addColorStop(0, "#7c3f26");
      cg.addColorStop(0.6, "#452315");
      cg.addColorStop(1, "#261209");
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(cx, headY + cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  if (hair === "hair_sakura") {
    const sg = ctx.createLinearGradient(48, headY + 16, 48, headY + 78);
    sg.addColorStop(0, "#fbcfe8");
    sg.addColorStop(0.45, "#f472b6");
    sg.addColorStop(1, "#be185d");
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(22, headY + 34);
    ctx.bezierCurveTo(16, headY + 54, 18 + sway, headY + 72, 27 + sway * 1.2, headY + 80);
    ctx.quadraticCurveTo(36, headY + 72, 36, headY + 60);
    ctx.lineTo(60, headY + 60);
    ctx.quadraticCurveTo(60, headY + 72, 69 + sway * 1.2, headY + 80);
    ctx.bezierCurveTo(78 + sway, headY + 72, 80, headY + 54, 74, headY + 34);
    ctx.quadraticCurveTo(72, headY + 14, 48, headY + 14);
    ctx.quadraticCurveTo(24, headY + 14, 22, headY + 34);
    ctx.closePath();
    ctx.fill();
    return;
  }

  if (hair === "hair_bun_duo") {
    for (const bx of [26, 70]) {
      const bg = ctx.createRadialGradient(bx - 2, headY + 16, 2, bx, headY + 20, 11);
      bg.addColorStop(0, "#475569");
      bg.addColorStop(0.5, "#1e293b");
      bg.addColorStop(1, "#0f172a");
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(bx, headY + 20, 10.5, 0, Math.PI * 2);
      ctx.fill();
      // Red silk ribbon wraps + dangling ties
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(bx - 7, headY + 26, 14, 3);
      ctx.fillRect(bx - 2, headY + 29, 3, 9);
    }
    return;
  }

  if (hair === "hair_galaxy") {
    const gg = ctx.createLinearGradient(22, headY + 16, 74, headY + 76);
    gg.addColorStop(0, "#6d28d9");
    gg.addColorStop(0.5, "#3b0764");
    gg.addColorStop(1, "#1e1b4b");
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.moveTo(22, headY + 34);
    ctx.quadraticCurveTo(17, headY + 58, 26 + sway, headY + 75);
    ctx.lineTo(70 + sway, headY + 75);
    ctx.quadraticCurveTo(79, headY + 58, 74, headY + 34);
    ctx.quadraticCurveTo(72, headY + 14, 48, headY + 14);
    ctx.quadraticCurveTo(24, headY + 14, 22, headY + 34);
    ctx.closePath();
    ctx.fill();
    return;
  }

  if (hair === "hair_rainbow") {
    const rg = ctx.createLinearGradient(20, headY + 18, 76, headY + 78);
    rg.addColorStop(0, rainbowStop(tick, 0));
    rg.addColorStop(0.25, rainbowStop(tick, 1));
    rg.addColorStop(0.5, rainbowStop(tick, 2));
    rg.addColorStop(0.75, rainbowStop(tick, 3));
    rg.addColorStop(1, rainbowStop(tick, 4));
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(21, headY + 34);
    ctx.quadraticCurveTo(16, headY + 58, 25 + sway, headY + 78);
    ctx.lineTo(71 + sway, headY + 78);
    ctx.quadraticCurveTo(80, headY + 58, 75, headY + 34);
    ctx.quadraticCurveTo(72, headY + 14, 48, headY + 14);
    ctx.quadraticCurveTo(24, headY + 14, 21, headY + 34);
    ctx.closePath();
    ctx.fill();
    return;
  }

  // Data-driven Back Hair for the 18 Medieval, Magic & Modern hairstyles
  const backHairMap = {
    hair_wolf_cut: { top: "#8b5cf6", bot: "#312e81", len: 64 },
    hair_pageboy_squire: { top: "#78350f", bot: "#451a03", len: 54 },
    hair_noble_waves: { top: "#b45309", bot: "#7c2d12", len: 74 },
    hair_bard_feather: { top: "#92400e", bot: "#451a03", len: 66 },
    hair_shieldmaiden: { top: "#facc15", bot: "#ca8a04", len: 72 },
    hair_braids_crown: { top: "#eab308", bot: "#a16207", len: 60 },
    hair_knight_slick: { top: "#e2e8f0", bot: "#94a3b8", len: 56 },
    hair_elven_silver: { top: "#f8fafc", bot: "#94a3b8", len: 80 },
    hair_king_crimson: { top: "#dc2626", bot: "#7f1d1d", len: 70 },
    hair_apprentice_tuft: { top: "#1e3a8a", bot: "#0f172a", len: 55 },
    hair_witch_curls: { top: "#9333ea", bot: "#4c1d95", len: 74 },
    hair_druid_vines: { top: "#16a34a", bot: "#14532d", len: 74 },
    hair_frost_crystal: { top: "#7dd3fc", bot: "#0284c7", len: 76 },
    hair_alchemist_bob: { top: "#ea580c", bot: "#9a3412", len: 62 },
    hair_flame_gradient: { top: "#fde047", bot: "#dc2626", len: 76 },
    hair_archmage_long: { top: "#ffffff", bot: "#c4b5fd", len: 82 },
    hair_aurora_veil: { top: "#34d399", bot: "#6d28d9", len: 78 },
    hair_twin_drills: { top: "#f472b6", bot: "#be185d", len: 76 }
  };

  const bh = backHairMap[hair];
  if (bh) {
    const hg = ctx.createLinearGradient(48, headY + 14, 48, headY + bh.len);
    hg.addColorStop(0, bh.top);
    hg.addColorStop(1, bh.bot);
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(22, headY + 34);
    ctx.quadraticCurveTo(17, headY + 56, 26 + sway, headY + bh.len);
    ctx.lineTo(70 + sway, headY + bh.len);
    ctx.quadraticCurveTo(79, headY + 56, 74, headY + 34);
    ctx.quadraticCurveTo(72, headY + 14, 48, headY + 14);
    ctx.quadraticCurveTo(24, headY + 14, 22, headY + 34);
    ctx.closePath();
    ctx.fill();
    if (hair === "hair_twin_drills") {
      for (const dir of [-1, 1]) {
        const dx = 48 + dir * 28 + sway * 0.6;
        ctx.fillStyle = bh.top;
        ctx.beginPath();
        ctx.ellipse(dx, headY + 46, 6, 16, dir * 0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fde047";
        ctx.fillRect(dx - 3, headY + 31, 6, 3);
      }
    }
  }
}

// =========================================================================
// SLSJ OFFICIAL UNIFORM HELPERS (Shield Badge, Tartan Plaid & PE House Palettes)
// =========================================================================
const PE_HOUSE_STYLES = {
  outfit_pe_green: { hi: "#178a52", base: "#0f6b3e", shd: "#094a29", collar: "#073b20", cuff: "#084526" },
  outfit_pe_yellow: { hi: "#fde047", base: "#eab308", shd: "#ca8a04", collar: "#d97706", cuff: "#ca8a04" },
  outfit_pe_red: { hi: "#ef2323", base: "#cc1414", shd: "#990f0f", collar: "#7f0d0d", cuff: "#8f1010" },
  outfit_pe_blue: { hi: "#7ba7d1", base: "#5b89b5", shd: "#446c94", collar: "#173573", cuff: "#173573" }
};

function drawSlsjShieldBadge(ctx, cx, cy) {
  // Purple-bordered white shield with SLSJ cross (matches Pic 2 & Pic 3)
  ctx.fillStyle = "#4c1d95";
  ctx.beginPath();
  ctx.roundRect(cx - 3.5, cy - 3.5, 7, 7.5, [1, 1, 3.5, 3.5]);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.roundRect(cx - 2.3, cy - 2.3, 4.6, 5.2, [0.5, 0.5, 2.3, 2.3]);
  ctx.fill();
  ctx.fillStyle = "#b91c1c";
  ctx.fillRect(cx - 0.6, cy - 1.6, 1.2, 3.6);
  ctx.fillRect(cx - 1.6, cy - 0.6, 3.2, 1.1);
}

function drawTartanRect(ctx, x, y, w, h, withBurgundy = false) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  // Deep green-navy tartan base
  ctx.fillStyle = "#1a3830";
  ctx.fillRect(x, y, w, h);

  // Navy & optional burgundy woven checks
  for (let gx = x; gx < x + w; gx += 6) {
    ctx.fillStyle = "rgba(18, 30, 58, 0.65)";
    ctx.fillRect(gx, y, 3, h);
    if (withBurgundy) {
      ctx.fillStyle = "rgba(122, 28, 46, 0.55)";
      ctx.fillRect(gx + 3, y, 1.5, h);
    }
  }
  for (let gy = y; gy < y + h; gy += 6) {
    ctx.fillStyle = "rgba(18, 30, 58, 0.55)";
    ctx.fillRect(x, gy, w, 3);
    if (withBurgundy) {
      ctx.fillStyle = "rgba(122, 28, 46, 0.5)";
      ctx.fillRect(x, gy + 3, w, 1.5);
    }
  }
  // Crisp fine cream tartan overcheck lines
  ctx.fillStyle = "rgba(245, 240, 215, 0.36)";
  for (let gx = x + 2; gx < x + w; gx += 6) ctx.fillRect(gx, y, 1, h);
  for (let gy = y + 2; gy < y + h; gy += 6) ctx.fillRect(x, gy, w, 1);

  ctx.restore();
}

// =========================================================================
// 3. SCULPTED LEGS, SOCKS / TIGHTS / TROUSERS & AUTHENTIC SCHOOL SHOES
// =========================================================================
function drawLegsAndShoes(ctx, { outfit, gender, bodyY, isJumping }) {
  const isBoy = gender === "boy";
  const lift = isJumping ? -5 : 0;
  const baseY = bodyY + 94 + lift;
  const isPe = Boolean(PE_HOUSE_STYLES[outfit]);
  const isSummerUniform = outfit === "outfit_uniform";
  const isWinterUniform = outfit === "outfit_winter";

  let legBase = "#ffd7bc", legShd = "#dfa182";
  let sockMain = "#f8fafc", sockStripe = null;
  let shoeMain = "#1e293b", shoeAccent = isBoy ? "#00f0ff" : "#ff2a85", shoeSole = "#e2e8f0";
  let isMaryJane = false;
  let isBlackLeather = false;
  let isWhitePeShoe = false;
  let isLongTrousers = false;

  if (isPe) {
    // Pic 1: Bare legs, crisp plain white crew socks, all-white velcro PE sneakers
    sockMain = "#f8fafc";
    isWhitePeShoe = true;
  } else if (isSummerUniform) {
    // Pic 3: Bare legs, crisp plain white crew socks, black Mary Janes (girl) / black leather shoes (boy)
    sockMain = "#f8fafc";
    if (!isBoy) isMaryJane = true;
    else isBlackLeather = true;
  } else if (isWinterUniform) {
    // Pic 2: Charcoal-grey winter tights + Mary Janes (girl) / Long charcoal-grey winter trousers + black leather shoes (boy)
    if (!isBoy) {
      legBase = "#636773";
      legShd = "#484b54";
      sockMain = "#5a5e69";
      isMaryJane = true;
    } else {
      isLongTrousers = true;
      isBlackLeather = true;
    }
  } else if (outfit === "outfit_astronaut") {
    legBase = "#f1f5f9"; legShd = "#94a3b8"; sockMain = "#f97316"; shoeMain = "#cbd5e1"; shoeAccent = "#f97316";
  } else if (outfit === "outfit_dino") {
    legBase = "#22c55e"; legShd = "#15803d"; sockMain = "#16a34a"; shoeMain = "#14532d"; shoeAccent = "#fde047";
  } else if (outfit === "outfit_superhero") {
    legBase = "#2563eb"; legShd = "#1e3a8a"; sockMain = "#dc2626"; shoeMain = "#dc2626"; shoeAccent = "#fde047";
  } else if (outfit === "outfit_cyber") {
    legBase = "#1e1b4b"; legShd = "#0f172a"; sockMain = "#312e81"; shoeMain = "#0f172a"; shoeAccent = "#00f0ff";
  } else if (outfit === "outfit_kungfu") {
    legBase = "#ffffff"; legShd = "#cbd5e1"; sockMain = "#f8fafc"; shoeMain = "#111827"; shoeAccent = "#ef4444";
  } else if (outfit === "outfit_overalls") {
    legBase = "#2563eb"; legShd = "#1d4ed8"; sockMain = "#fef08a"; shoeMain = "#b45309"; shoeAccent = "#fde047";
  } else if (outfit === "outfit_royal") {
    legBase = "#312e81"; legShd = "#1e1b4b"; sockMain = "#fbbf24"; shoeMain = "#4c1d95"; shoeAccent = "#fde047";
  } else if (outfit === "outfit_axolotl_onesie") {
    legBase = "#f472b6"; legShd = "#db2777"; sockMain = "#fbcfe8"; shoeMain = "#db2777"; shoeAccent = "#ffffff";
  } else if (outfit === "outfit_shark_onesie") {
    legBase = "#0284c7"; legShd = "#0369a1"; sockMain = "#e0f2fe"; shoeMain = "#0369a1"; shoeAccent = "#38bdf8";
  } else if (outfit === "outfit_panda_suit") {
    legBase = "#1e293b"; legShd = "#0f172a"; sockMain = "#ffffff"; shoeMain = "#111827"; shoeAccent = "#22c55e";
  } else if (outfit === "outfit_idol_pop") {
    legBase = "#ffd7bc"; legShd = "#dfa182"; sockMain = "#f3e8ff"; shoeMain = "#9333ea"; shoeAccent = "#22d3ee";
  } else if (outfit === "outfit_mage_robes") {
    legBase = "#581c87"; legShd = "#3b0764"; sockMain = "#fde047"; shoeMain = "#4c1d95"; shoeAccent = "#fde047";
  } else if (outfit === "outfit_capybara_onesie") {
    legBase = "#b45309"; legShd = "#78350f"; sockMain = "#fef3c7"; shoeMain = "#78350f"; shoeAccent = "#fde047";
  } else if (outfit === "outfit_starlight_knight" || outfit === "outfit_templar_knight") {
    legBase = "#cbd5e1"; legShd = "#64748b"; sockMain = "#1d4ed8"; shoeMain = "#94a3b8"; shoeAccent = "#fde047";
  } else if (outfit === "outfit_medieval_bard" || outfit === "outfit_sherwood_archer" || outfit === "outfit_druid_grove") {
    legBase = "#3f6212"; legShd = "#1a2e05"; sockMain = "#78350f"; shoeMain = "#451a03"; shoeAccent = "#4ade80";
  } else if (outfit === "outfit_court_jester" || outfit === "outfit_medieval_monarch" || outfit === "outfit_pyro_battlemage") {
    legBase = "#dc2626"; legShd = "#7f1d1d"; sockMain = "#fde047"; shoeMain = "#7f1d1d"; shoeAccent = "#fde047";
  } else if (outfit === "outfit_alchemy_scholar") {
    legBase = "#1e293b"; legShd = "#0f172a"; sockMain = "#2dd4bf"; shoeMain = "#78350f"; shoeAccent = "#4ade80";
  } else if (outfit === "outfit_frost_enchantress") {
    legBase = "#38bdf8"; legShd = "#0369a1"; sockMain = "#e0f2fe"; shoeMain = "#0284c7"; shoeAccent = "#ffffff";
  } else if (outfit === "outfit_astral_oracle") {
    legBase = "#312e81"; legShd = "#1e1b4b"; sockMain = "#fde047"; shoeMain = "#1e1b4b"; shoeAccent = "#fde047";
  } else {
    sockStripe = isBoy ? "#38bdf8" : "#ff2a85";
  }

  for (const [idx, lx] of [38, 52].entries()) {
    const legShift = isJumping ? (idx === 0 ? -2 : 2) : 0;
    const x = lx + legShift;

    if (isLongTrousers) {
      // Boy Winter full-length charcoal-grey dress trousers (Pic 2)
      const pg = ctx.createLinearGradient(x - 1, 0, x + 10, 0);
      pg.addColorStop(0, "#383b42");
      pg.addColorStop(0.5, "#525661");
      pg.addColorStop(1, "#32353b");
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.roundRect(x - 1, baseY - 2, 11, 19, 2);
      ctx.fill();
      // Subtle trouser crease
      ctx.fillStyle = "rgba(255,255,255,0.14)";
      ctx.fillRect(x + 4, baseY, 1.5, 15);
    } else {
      // Tapered leg (bare skin or grey winter tights)
      const lg = ctx.createLinearGradient(x, 0, x + 9, 0);
      lg.addColorStop(0, legShd);
      lg.addColorStop(0.55, legBase);
      lg.addColorStop(1, legShd);
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.roundRect(x, baseY, 9, 17, 3);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.22)";
      ctx.fillRect(x + 3, baseY + 3, 3, 2);

      // Crew socks (or lower tights)
      ctx.fillStyle = sockMain;
      ctx.fillRect(x, baseY + 8, 9, 9);
      if (sockStripe) {
        ctx.fillStyle = sockStripe;
        ctx.fillRect(x, baseY + 9, 9, 2);
      }
    }

    // Footwear rendering
    const sx = idx === 0 ? x - 2 : x - 1;
    if (isMaryJane) {
      // Girl Black Mary Jane Strap Leather School Shoes (Pic 2 & Pic 3)
      ctx.fillStyle = "#14171f";
      ctx.beginPath();
      ctx.roundRect(sx, baseY + 15, 12, 8, [4, 4, 2, 2]);
      ctx.fill();
      // Open instep cutout showing white sock (Summer) or grey tights (Winter)
      ctx.fillStyle = sockMain;
      ctx.fillRect(sx + 3, baseY + 15, 6, 3);
      // Mary Jane ankle strap across instep
      ctx.fillStyle = "#14171f";
      ctx.fillRect(sx + 2, baseY + 16, 8, 1.8);
      // Glossy black leather toe highlight
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.fillRect(sx + (idx === 0 ? 2 : 7), baseY + 19, 3, 1.5);
    } else if (isBlackLeather) {
      // Boy Polished Black Leather School Shoes (Pic 2 & Pic 3)
      ctx.fillStyle = "#14171f";
      ctx.beginPath();
      ctx.roundRect(sx, baseY + 15, 13, 8, [4, 4, 2, 2]);
      ctx.fill();
      ctx.fillStyle = "#262b38";
      ctx.fillRect(sx + 2, baseY + 16, 9, 2);
      ctx.fillStyle = "#090b10";
      ctx.fillRect(sx, baseY + 21, 13, 2);
      ctx.fillStyle = "rgba(255,255,255,0.4)";
      ctx.fillRect(sx + (idx === 0 ? 2 : 8), baseY + 18, 3, 1.5);
    } else if (isWhitePeShoe) {
      // All-White Velcro PE Sneakers (Pic 1)
      ctx.fillStyle = "#f8fafc";
      ctx.beginPath();
      ctx.roundRect(sx, baseY + 15, 13, 8, [4, 4, 2, 2]);
      ctx.fill();
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(sx + 2, baseY + 17, 9, 2); // velcro strap shading
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(sx, baseY + 21, 13, 2);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(sx + 2, baseY + 16, 8, 1.5);
    } else {
      // Custom Outfit Sneakers
      ctx.fillStyle = shoeMain;
      ctx.beginPath();
      ctx.roundRect(sx, baseY + 15, 13, 8, [4, 4, 2, 2]);
      ctx.fill();
      ctx.fillStyle = shoeAccent;
      ctx.fillRect(sx + 2, baseY + 18, 9, 2);
      ctx.fillStyle = shoeSole;
      ctx.fillRect(sx, baseY + 21, 13, 2);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(sx + (idx === 0 ? 2 : 8), baseY + 16, 3, 1);
    }
  }
}

// =========================================================================
// 4. TORSO, OUTFIT & SCULPTED ARMS / HANDS
// =========================================================================
function drawOutfitAndArms(ctx, { outfit, torso, gender, bodyY, isJumping, isWaving, tick, outfitStyle = {}, torsoStyle = {} }) {
  const isBoy = gender === "boy";
  const armSway = Math.sin(tick * 0.2) * 2.2;
  const isCustomMix = outfit === "outfit_custom";
  const peHouse = PE_HOUSE_STYLES[outfit] || null;
  const isSummerUniform = outfit === "outfit_uniform";
  const isWinterUniform = outfit === "outfit_winter";

  let topHi = "#ffffff", topBase = "#f1f5f9", topShd = "#cbd5e1";
  let botBase = "#1e3a8a", botShd = "#172554", botHi = "#3b82f6";
  let shortSleeve = false;
  let sleeveCuffColor = null;

  if (isCustomMix) {
    const ct = getCustomTorsoPalette(torso, torsoStyle);
    topHi = ct.hi; topBase = ct.base; topShd = ct.shd;
    shortSleeve = ct.short;
  } else if (peHouse) {
    // Pic 1: Colored House Polo Shirt + Dark Navy Double-Stripe PE Shorts
    topHi = peHouse.hi; topBase = peHouse.base; topShd = peHouse.shd;
    botBase = "#0f172a"; botShd = "#080d1a"; botHi = "#1e293b";
    shortSleeve = true;
    sleeveCuffColor = peHouse.cuff;
  } else if (isSummerUniform) {
    // Pic 3: Soft Cream / Pale-Buttercup Summer Blouse/Shirt
    topHi = "#fcf9e3"; topBase = "#f3ecc4"; topShd = "#dcd3a2";
    botBase = "#1c2636"; botShd = "#111824"; botHi = "#2c3a52";
    shortSleeve = true;
  } else if (isWinterUniform) {
    // Pic 2: Long-Sleeved Deep Navy Cardigan Sleeves
    topHi = "#293866"; topBase = "#1c2747"; topShd = "#121930";
    botBase = "#4b4e57"; botShd = "#353840"; botHi = "#636773";
  } else if (outfit === "outfit_hoodie") {
    topHi = "#334155"; topBase = "#1e293b"; topShd = "#0f172a";
    botBase = "#334155"; botShd = "#1e293b"; botHi = "#64748b";
  } else if (outfit === "outfit_soccer") {
    topHi = "#f87171"; topBase = "#ef4444"; topShd = "#b91c1c";
    botBase = "#1e293b"; botShd = "#0f172a"; botHi = "#ef4444";
    shortSleeve = true;
  } else if (outfit === "outfit_cat_sweater") {
    topHi = "#fffbeb"; topBase = "#fef3c7"; topShd = "#fde68a";
    botBase = "#be185d"; botShd = "#831843"; botHi = "#f472b6";
  } else if (outfit === "outfit_overalls") {
    topHi = "#fef08a"; topBase = "#facc15"; topShd = "#eab308";
    botBase = "#2563eb"; botShd = "#1d4ed8"; botHi = "#60a5fa";
    shortSleeve = true;
  } else if (outfit === "outfit_dino") {
    topHi = "#4ade80"; topBase = "#22c55e"; topShd = "#15803d";
    botBase = "#16a34a"; botShd = "#14532d"; botHi = "#4ade80";
  } else if (outfit === "outfit_kungfu") {
    topHi = "#ffffff"; topBase = "#f8fafc"; topShd = "#cbd5e1";
    botBase = "#f1f5f9"; botShd = "#cbd5e1"; botHi = "#ffffff";
  } else if (outfit === "outfit_detective") {
    topHi = "#f59e0b"; topBase = "#d97706"; topShd = "#92400e";
    botBase = "#78350f"; botShd = "#451a03"; botHi = "#b45309";
  } else if (outfit === "outfit_superhero") {
    topHi = "#60a5fa"; topBase = "#2563eb"; topShd = "#1d4ed8";
    botBase = "#1d4ed8"; botShd = "#1e3a8a"; botHi = "#60a5fa";
  } else if (outfit === "outfit_astronaut") {
    topHi = "#ffffff"; topBase = "#f1f5f9"; topShd = "#cbd5e1";
    botBase = "#e2e8f0"; botShd = "#94a3b8"; botHi = "#f97316";
  } else if (outfit === "outfit_cyber") {
    topHi = "#4338ca"; topBase = "#312e81"; topShd = "#1e1b4b";
    botBase = "#0f172a"; botShd = "#020617"; botHi = "#00f0ff";
  } else if (outfit === "outfit_royal") {
    topHi = "#a855f7"; topBase = "#7e22ce"; topShd = "#581c87";
    botBase = "#581c87"; botShd = "#3b0764"; botHi = "#fbbf24";
  } else if (outfit === "outfit_varsity") {
    topHi = "#ef4444"; topBase = "#b91c1c"; topShd = "#7f1d1d";
    botBase = "#1e3a8a"; botShd = "#172554"; botHi = "#f8fafc";
  } else if (outfit === "outfit_kimono") {
    topHi = "#f9a8d4"; topBase = "#ec4899"; topShd = "#be185d";
    botBase = "#be185d"; botShd = "#831843"; botHi = "#fde047";
  } else if (outfit === "outfit_chef") {
    topHi = "#ffffff"; topBase = "#f1f5f9"; topShd = "#cbd5e1";
    botBase = "#1e293b"; botShd = "#0f172a"; botHi = "#ef4444";
  } else if (outfit === "outfit_pirate") {
    topHi = "#991b1b"; topBase = "#7f1d1d"; topShd = "#450a0a";
    botBase = "#1e293b"; botShd = "#0f172a"; botHi = "#fbbf24";
  } else if (outfit === "outfit_streetwear") {
    topHi = "#334155"; topBase = "#1e293b"; topShd = "#0f172a";
    botBase = "#0f172a"; botShd = "#020617"; botHi = "#22d3ee";
  } else if (outfit === "outfit_knight") {
    topHi = "#f1f5f9"; topBase = "#94a3b8"; topShd = "#475569";
    botBase = "#475569"; botShd = "#1e293b"; botHi = "#fbbf24";
  } else if (outfit === "outfit_axolotl_onesie") {
    topHi = "#fbcfe8"; topBase = "#f472b6"; topShd = "#db2777";
    botBase = "#ec4899"; botShd = "#be185d"; botHi = "#fbcfe8";
  } else if (outfit === "outfit_shark_onesie") {
    topHi = "#38bdf8"; topBase = "#0284c7"; topShd = "#0369a1";
    botBase = "#0369a1"; botShd = "#0c4a6e"; botHi = "#e0f2fe";
  } else if (outfit === "outfit_panda_suit") {
    topHi = "#ffffff"; topBase = "#f8fafc"; topShd = "#1e293b";
    botBase = "#1e293b"; botShd = "#0f172a"; botHi = "#4ade80";
  } else if (outfit === "outfit_idol_pop") {
    topHi = "#c084fc"; topBase = "#9333ea"; topShd = "#6b21a8";
    botBase = "#db2777"; botShd = "#9d174d"; botHi = "#22d3ee";
    shortSleeve = true;
  } else if (outfit === "outfit_mage_robes") {
    topHi = "#7e22ce"; topBase = "#581c87"; topShd = "#3b0764";
    botBase = "#4c1d95"; botShd = "#2e1065"; botHi = "#fde047";
  } else if (outfit === "outfit_capybara_onesie") {
    topHi = "#d97706"; topBase = "#b45309"; topShd = "#78350f";
    botBase = "#92400e"; botShd = "#78350f"; botHi = "#fef3c7";
  } else if (outfit === "outfit_starlight_knight") {
    topHi = "#38bdf8"; topBase = "#1d4ed8"; topShd = "#1e3a8a";
    botBase = "#1e40af"; botShd = "#172554"; botHi = "#fde047";
  } else if (outfit === "outfit_medieval_bard") {
    topHi = "#4ade80"; topBase = "#15803d"; topShd = "#14532d";
    botBase = "#78350f"; botShd = "#451a03"; botHi = "#fde047";
  } else if (outfit === "outfit_sherwood_archer") {
    topHi = "#22c55e"; topBase = "#166534"; topShd = "#14532d";
    botBase = "#78350f"; botShd = "#451a03"; botHi = "#a16207";
  } else if (outfit === "outfit_court_jester") {
    topHi = "#ef4444"; topBase = "#dc2626"; topShd = "#7f1d1d";
    botBase = "#eab308"; botShd = "#a16207"; botHi = "#fde047";
  } else if (outfit === "outfit_templar_knight") {
    topHi = "#f8fafc"; topBase = "#cbd5e1"; topShd = "#64748b";
    botBase = "#991b1b"; botShd = "#450a0a"; botHi = "#fde047";
  } else if (outfit === "outfit_medieval_monarch") {
    topHi = "#ef4444"; topBase = "#b91c1c"; topShd = "#7f1d1d";
    botBase = "#6b21a8"; botShd = "#3b0764"; botHi = "#fde047";
  } else if (outfit === "outfit_alchemy_scholar") {
    topHi = "#2dd4bf"; topBase = "#0f766e"; topShd = "#134e4a";
    botBase = "#1e293b"; botShd = "#0f172a"; botHi = "#4ade80";
  } else if (outfit === "outfit_druid_grove") {
    topHi = "#4ade80"; topBase = "#15803d"; topShd = "#14532d";
    botBase = "#166534"; botShd = "#052e16"; botHi = "#bef264";
  } else if (outfit === "outfit_frost_enchantress") {
    topHi = "#7dd3fc"; topBase = "#0284c7"; topShd = "#0c4a6e";
    botBase = "#0369a1"; botShd = "#082f49"; botHi = "#e0f2fe";
  } else if (outfit === "outfit_pyro_battlemage") {
    topHi = "#475569"; topBase = "#1e293b"; topShd = "#0f172a";
    botBase = "#991b1b"; botShd = "#450a0a"; botHi = "#f97316";
  } else if (outfit === "outfit_astral_oracle") {
    topHi = "#4338ca"; topBase = "#312e81"; topShd = "#1e1b4b";
    botBase = "#1e1b4b"; botShd = "#0f172a"; botHi = "#fde047";
  }

  // Apply custom user-chosen Colour Palette to the equipped outfit!
  const customOutPal = !isCustomMix ? WARDROBE_PALETTES[outfitStyle?.color] : null;
  if (customOutPal) {
    topHi = customOutPal.hi;
    topBase = customOutPal.base;
    topShd = customOutPal.shd;
    botHi = customOutPal.accent;
  }

  // ---- SCULPTED ARMS (Supports Short Sleeves w/ Bare Forearms & Winter Sleeve Stripes!) ----
  const drawArm = (side) => {
    const isLeft = side === -1; // viewer's left = character's right arm!
    const raised = isJumping || (!isLeft && isWaving);
    const waveRot = !isLeft && isWaving ? Math.sin(tick * 0.9) * 0.25 : 0;

    ctx.save();
    ctx.translate(isLeft ? 33 : 63, bodyY + 63);
    if (raised) {
      ctx.rotate((isLeft ? 2.45 : -2.45) + waveRot);
    } else {
      ctx.rotate((isLeft ? 0.22 : -0.22) + (isLeft ? armSway : -armSway) * 0.03);
    }

    if (shortSleeve) {
      // Bare skin forearm underneath short sleeve
      ctx.fillStyle = "#ffd7bc";
      ctx.beginPath();
      ctx.roundRect(-3.6, 5, 7.2, 13, 3);
      ctx.fill();
      ctx.fillStyle = "#dfa182";
      ctx.fillRect(isLeft ? -3.6 : 1.6, 6, 2, 11);

      // Short shirt/polo sleeve cap
      const sg = ctx.createLinearGradient(-4.5, 0, 4.5, 0);
      sg.addColorStop(0, topShd);
      sg.addColorStop(0.5, topBase);
      sg.addColorStop(1, topHi);
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.roundRect(-4.6, -1, 9.2, 10, [4, 4, 2, 2]);
      ctx.fill();

      if (sleeveCuffColor) {
        ctx.fillStyle = sleeveCuffColor;
        ctx.fillRect(-4.6, 6.8, 9.2, 2.2);
      }
    } else {
      // Full-length long sleeve
      const sg = ctx.createLinearGradient(-4.5, 0, 4.5, 0);
      sg.addColorStop(0, topShd);
      sg.addColorStop(0.5, topBase);
      sg.addColorStop(1, topHi);
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.roundRect(-4.6, -1, 9.2, 18, 4);
      ctx.fill();

      // Pic 2 signature detail: Two sky-blue horizontal stripes on the right cardigan sleeve!
      if (isWinterUniform && isLeft) {
        ctx.fillStyle = "#93c5fd";
        ctx.fillRect(-4.6, 7.5, 9.2, 2);
        ctx.fillRect(-4.6, 11, 9.2, 2);
      }
    }

    // Rounded 32-bit hand
    ctx.fillStyle = "#ffd7bc";
    ctx.beginPath();
    ctx.arc(0, 19, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#dfa182";
    ctx.beginPath();
    ctx.arc(isLeft ? -1.5 : 1.5, 20, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  drawArm(-1);
  drawArm(1);

  // =========================================================================
  // AUTHENTIC SLSJ UNIFORMS (PIC 1: PE, PIC 2: WINTER, PIC 3: SUMMER)
  // =========================================================================

  // ---- PIC 1: SLSJ PE UNIFORM (4 HOUSE POLOS + DOUBLE-STRIPE NAVY PE SHORTS) ----
  if (peHouse) {
    // House Polo Torso
    const tg = ctx.createLinearGradient(32, bodyY + 58, 64, bodyY + 84);
    tg.addColorStop(0, peHouse.hi);
    tg.addColorStop(0.55, peHouse.base);
    tg.addColorStop(1, peHouse.shd);
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(35, bodyY + 58);
    ctx.quadraticCurveTo(48, bodyY + 55, 61, bodyY + 58);
    ctx.lineTo(63, bodyY + 83);
    ctx.lineTo(33, bodyY + 83);
    ctx.closePath();
    ctx.fill();

    // Polo shirt placket + 2 crisp white buttons
    ctx.fillStyle = peHouse.shd;
    ctx.fillRect(46.5, bodyY + 59, 3, 11);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(47.2, bodyY + 62, 1.6, 1.6);
    ctx.fillRect(47.2, bodyY + 66, 1.6, 1.6);

    // Folded Polo Collar Wings
    ctx.fillStyle = peHouse.collar;
    ctx.beginPath();
    ctx.moveTo(40, bodyY + 56); ctx.lineTo(48, bodyY + 61); ctx.lineTo(43, bodyY + 63); ctx.lineTo(38, bodyY + 59);
    ctx.closePath();
    ctx.moveTo(56, bodyY + 56); ctx.lineTo(48, bodyY + 61); ctx.lineTo(53, bodyY + 63); ctx.lineTo(58, bodyY + 59);
    ctx.closePath();
    ctx.fill();

    // Embroidered SLSJ Cross Emblem on Left Chest
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(54.5, bodyY + 65, 1.6, 5.5);
    ctx.fillRect(53, bodyY + 66.5, 4.6, 1.5);
    ctx.fillStyle = "#fde047";
    ctx.fillRect(55, bodyY + 66.5, 1, 1.5);

    // Dark Navy Athletic PE Shorts with Twin Light-Blue/White Vertical Side Stripes!
    ctx.fillStyle = "#0d1526";
    ctx.beginPath();
    ctx.moveTo(33, bodyY + 82);
    ctx.lineTo(63, bodyY + 82);
    ctx.lineTo(65, bodyY + 98);
    ctx.lineTo(50, bodyY + 98);
    ctx.lineTo(48, bodyY + 91);
    ctx.lineTo(46, bodyY + 98);
    ctx.lineTo(31, bodyY + 98);
    ctx.closePath();
    ctx.fill();

    // Twin vertical athletic stripes down both outer sides of the shorts
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(32.5, bodyY + 82, 1.5, 15.5);
    ctx.fillRect(35, bodyY + 82, 1.2, 15.5);
    ctx.fillRect(62, bodyY + 82, 1.5, 15.5);
    ctx.fillRect(59.8, bodyY + 82, 1.2, 15.5);
    return;
  }

  // ---- PIC 3: SLSJ SUMMER UNIFORM ----
  if (isSummerUniform) {
    if (!isBoy) {
      // GIRL SUMMER: Cream blouse top + rounded Peter Pan collar + throat shield badge + V-neck tartan pinafore dress!
      ctx.fillStyle = "#f5efc8";
      ctx.beginPath();
      ctx.moveTo(35, bodyY + 57);
      ctx.lineTo(61, bodyY + 57);
      ctx.lineTo(60, bodyY + 72);
      ctx.lineTo(36, bodyY + 72);
      ctx.closePath();
      ctx.fill();

      // Tartan V-neck Pinafore Bodice + Pleated Tartan Skirt (green, navy & burgundy plaid)
      ctx.save();
      ctx.beginPath();
      // Bodice with deep V-neck revealing cream blouse & SLSJ badge
      ctx.moveTo(35, bodyY + 58);
      ctx.lineTo(41, bodyY + 58);
      ctx.lineTo(48, bodyY + 69);
      ctx.lineTo(55, bodyY + 58);
      ctx.lineTo(61, bodyY + 58);
      ctx.lineTo(63, bodyY + 82);
      ctx.lineTo(69, bodyY + 99);
      ctx.quadraticCurveTo(48, bodyY + 102, 27, bodyY + 99);
      ctx.lineTo(33, bodyY + 82);
      ctx.closePath();
      ctx.clip();
      drawTartanRect(ctx, 26, bodyY + 57, 44, 46, true);
      ctx.restore();

      // Tartan waist sash/belt + subtle skirt pleat shadows
      ctx.fillStyle = "rgba(15, 23, 42, 0.42)";
      ctx.fillRect(33, bodyY + 80, 30, 3);
      for (const px of [39, 46, 52, 58]) {
        ctx.fillRect(px, bodyY + 84, 1.5, 15);
      }

      // Rounded Cream Peter Pan Collar + SLSJ Shield Badge at throat
      ctx.fillStyle = "#fcf9e3";
      ctx.beginPath();
      ctx.ellipse(43, bodyY + 58, 5.5, 3, 0.25, 0, Math.PI * 2);
      ctx.ellipse(53, bodyY + 58, 5.5, 3, -0.25, 0, Math.PI * 2);
      ctx.fill();
      drawSlsjShieldBadge(ctx, 48, bodyY + 62);
    } else {
      // BOY SUMMER: Dark charcoal-navy shorts + untucked soft cream open-collar shirt with SLSJ badge pocket!
      ctx.fillStyle = "#1c2636";
      ctx.beginPath();
      ctx.moveTo(33, bodyY + 83);
      ctx.lineTo(63, bodyY + 83);
      ctx.lineTo(65, bodyY + 98);
      ctx.lineTo(50, bodyY + 98);
      ctx.lineTo(48, bodyY + 91);
      ctx.lineTo(46, bodyY + 98);
      ctx.lineTo(31, bodyY + 98);
      ctx.closePath();
      ctx.fill();

      // Untucked boxy pale-cream short-sleeved school shirt
      const sg = ctx.createLinearGradient(32, bodyY + 57, 64, bodyY + 86);
      sg.addColorStop(0, "#fcf9e3");
      sg.addColorStop(0.6, "#f2ebc2");
      sg.addColorStop(1, "#dcd3a2");
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.moveTo(35, bodyY + 58);
      ctx.quadraticCurveTo(48, bodyY + 55, 61, bodyY + 58);
      ctx.lineTo(64, bodyY + 86);
      ctx.lineTo(32, bodyY + 86);
      ctx.closePath();
      ctx.fill();

      // Open summer camp collar (showing V-neck skin) & button placket
      ctx.fillStyle = "#f4b898";
      ctx.beginPath();
      ctx.moveTo(44, bodyY + 56); ctx.lineTo(52, bodyY + 56); ctx.lineTo(48, bodyY + 63);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#fcf9e3";
      ctx.beginPath();
      ctx.moveTo(39, bodyY + 57); ctx.lineTo(44, bodyY + 56); ctx.lineTo(47, bodyY + 63); ctx.lineTo(41, bodyY + 63);
      ctx.closePath();
      ctx.moveTo(57, bodyY + 57); ctx.lineTo(52, bodyY + 56); ctx.lineTo(49, bodyY + 63); ctx.lineTo(55, bodyY + 63);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#d4ca96";
      ctx.fillRect(47.5, bodyY + 63, 1.5, 22);
      // Left chest pocket with SLSJ Shield Badge
      ctx.fillStyle = "#ebe3b7";
      ctx.fillRect(52, bodyY + 66, 8, 9);
      drawSlsjShieldBadge(ctx, 56, bodyY + 70.5);
    }
    return;
  }

  // ---- PIC 2: SLSJ WINTER UNIFORM (OPEN NAVY CARDIGAN + TARTAN DRESS / STRIPED TIE & GREY TROUSERS) ----
  if (isWinterUniform) {
    if (!isBoy) {
      // GIRL WINTER: Green/navy tartan dress underneath + rounded cream collar + SLSJ badge + open navy cardigan!
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(35, bodyY + 58);
      ctx.lineTo(61, bodyY + 58);
      ctx.lineTo(69, bodyY + 99);
      ctx.quadraticCurveTo(48, bodyY + 102, 27, bodyY + 99);
      ctx.closePath();
      ctx.clip();
      drawTartanRect(ctx, 26, bodyY + 57, 44, 46, false);
      ctx.restore();

      // Front dress placket buttons
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(47, bodyY + 68, 2, 2);
      ctx.fillRect(47, bodyY + 75, 2, 2);

      // Open-front Deep Navy Knit Cardigan draping on left & right sides
      ctx.fillStyle = "#1c2747";
      ctx.beginPath();
      ctx.moveTo(34, bodyY + 58);
      ctx.lineTo(43, bodyY + 58);
      ctx.lineTo(42, bodyY + 90);
      ctx.lineTo(31, bodyY + 89);
      ctx.closePath();
      ctx.moveTo(62, bodyY + 58);
      ctx.lineTo(53, bodyY + 58);
      ctx.lineTo(54, bodyY + 90);
      ctx.lineTo(65, bodyY + 89);
      ctx.closePath();
      ctx.fill();
      // Ribbed navy cardigan lapels
      ctx.fillStyle = "#121930";
      ctx.fillRect(41, bodyY + 58, 2, 32);
      ctx.fillRect(53, bodyY + 58, 2, 32);

      // Rounded Cream Peter Pan Collar + SLSJ Shield Badge at throat
      ctx.fillStyle = "#fcf9e3";
      ctx.beginPath();
      ctx.ellipse(43, bodyY + 58, 5.5, 3.2, 0.22, 0, Math.PI * 2);
      ctx.ellipse(53, bodyY + 58, 5.5, 3.2, -0.22, 0, Math.PI * 2);
      ctx.fill();
      drawSlsjShieldBadge(ctx, 48, bodyY + 62);
    } else {
      // BOY WINTER: Charcoal-grey trousers waist + cream dress shirt + diagonal grey-blue striped tie + open navy cardigan!
      ctx.fillStyle = "#484c56";
      ctx.beginPath();
      ctx.moveTo(33, bodyY + 81);
      ctx.lineTo(63, bodyY + 81);
      ctx.lineTo(64, bodyY + 96);
      ctx.lineTo(50, bodyY + 96);
      ctx.lineTo(48, bodyY + 90);
      ctx.lineTo(46, bodyY + 96);
      ctx.lineTo(32, bodyY + 96);
      ctx.closePath();
      ctx.fill();

      // Cream dress shirt center panel
      ctx.fillStyle = "#f7f3df";
      ctx.fillRect(38, bodyY + 57, 20, 25);

      // Pointed cream shirt collar
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(41, bodyY + 56); ctx.lineTo(48, bodyY + 61); ctx.lineTo(44, bodyY + 63);
      ctx.closePath();
      ctx.moveTo(55, bodyY + 56); ctx.lineTo(48, bodyY + 61); ctx.lineTo(52, bodyY + 63);
      ctx.closePath();
      ctx.fill();

      // Grey-blue & silver diagonal-striped winter tie (Pic 2)
      ctx.fillStyle = "#5b7388";
      ctx.beginPath();
      ctx.moveTo(46.5, bodyY + 60);
      ctx.lineTo(49.5, bodyY + 60);
      ctx.lineTo(51, bodyY + 78);
      ctx.lineTo(48, bodyY + 82);
      ctx.lineTo(45, bodyY + 78);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#bae6fd";
      ctx.lineWidth = 1.3;
      for (const ty of [65, 70, 75]) {
        ctx.beginPath();
        ctx.moveTo(46, bodyY + ty);
        ctx.lineTo(50.5, bodyY + ty - 2.5);
        ctx.stroke();
      }

      // Open-front Deep Navy Knit Cardigan panels draping over shirt & waist
      ctx.fillStyle = "#1c2747";
      ctx.beginPath();
      ctx.moveTo(34, bodyY + 58);
      ctx.lineTo(42, bodyY + 58);
      ctx.lineTo(41, bodyY + 88);
      ctx.lineTo(31, bodyY + 87);
      ctx.closePath();
      ctx.moveTo(62, bodyY + 58);
      ctx.lineTo(54, bodyY + 58);
      ctx.lineTo(55, bodyY + 88);
      ctx.lineTo(65, bodyY + 87);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#121930";
      ctx.fillRect(40, bodyY + 58, 2, 30);
      ctx.fillRect(54, bodyY + 58, 2, 30);
    }
    return;
  }

  // ---- SCULPTED TORSO FOR EXTRA / COSTUME OUTFITS ----
  const tg = ctx.createLinearGradient(32, bodyY + 58, 64, bodyY + 88);
  tg.addColorStop(0, topHi);
  tg.addColorStop(0.55, topBase);
  tg.addColorStop(1, topShd);
  ctx.fillStyle = tg;
  ctx.beginPath();
  ctx.moveTo(35, bodyY + 58);
  ctx.quadraticCurveTo(48, bodyY + 55, 61, bodyY + 58);
  ctx.lineTo(64, bodyY + 84);
  ctx.lineTo(32, bodyY + 84);
  ctx.closePath();
  ctx.fill();

  // ---- OUTFIT-SPECIFIC 32-BIT DETAILS ----
  if (outfit === "outfit_hoodie") {
    // Hood collar + glowing cyan stripes & pocket
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.roundRect(36, bodyY + 57, 24, 6, 3);
    ctx.fill();
    ctx.fillStyle = "#ff2a85";
    ctx.fillRect(34, bodyY + 71, 28, 3);
    ctx.fillStyle = "#00f0ff";
    ctx.fillRect(44, bodyY + 62, 2, 10);
    ctx.fillRect(50, bodyY + 62, 2, 10);
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.roundRect(38, bodyY + 75, 20, 8, 3);
    ctx.fill();
  } else if (outfit === "outfit_soccer") {
    ctx.fillStyle = "#fde047";
    ctx.fillRect(40, bodyY + 57, 16, 3);
    // Bold "#10" jersey number
    ctx.fillRect(43, bodyY + 65, 3, 11);
    ctx.fillRect(48, bodyY + 65, 6, 11);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(50, bodyY + 67, 2, 7);
  } else if (outfit === "outfit_cat_sweater") {
    // Embroidered pastel kitty face
    ctx.fillStyle = "#f472b6";
    ctx.beginPath();
    ctx.ellipse(48, bodyY + 72, 7, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(41, bodyY + 70); ctx.lineTo(42, bodyY + 64); ctx.lineTo(46, bodyY + 68);
    ctx.moveTo(55, bodyY + 70); ctx.lineTo(54, bodyY + 64); ctx.lineTo(50, bodyY + 68);
    ctx.fill();
    ctx.fillStyle = "#1e1b4b";
    ctx.fillRect(44, bodyY + 71, 2, 2);
    ctx.fillRect(50, bodyY + 71, 2, 2);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(47, bodyY + 73, 2, 2);
  } else if (outfit === "outfit_overalls") {
    ctx.fillStyle = "#2563eb";
    ctx.fillRect(38, bodyY + 58, 4, 12);
    ctx.fillRect(54, bodyY + 58, 4, 12);
    ctx.beginPath();
    ctx.roundRect(37, bodyY + 67, 22, 17, 2);
    ctx.fill();
    ctx.fillStyle = "#1d4ed8";
    ctx.fillRect(42, bodyY + 72, 12, 7);
    ctx.fillStyle = "#fde047";
    ctx.fillRect(39, bodyY + 67, 2, 2);
    ctx.fillRect(55, bodyY + 67, 2, 2);
  } else if (outfit === "outfit_dino") {
    ctx.fillStyle = "#bbf7d0";
    ctx.beginPath();
    ctx.ellipse(48, bodyY + 73, 9, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#86efac";
    ctx.fillRect(42, bodyY + 69, 12, 2);
    ctx.fillRect(42, bodyY + 75, 12, 2);
  } else if (outfit === "outfit_kungfu") {
    ctx.strokeStyle = "#dc2626";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(40, bodyY + 58); ctx.lineTo(53, bodyY + 76);
    ctx.moveTo(56, bodyY + 58); ctx.lineTo(43, bodyY + 76);
    ctx.stroke();
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(33, bodyY + 77, 30, 5);
    ctx.fillStyle = "#fde047";
    ctx.fillRect(45, bodyY + 76, 6, 7);
  } else if (outfit === "outfit_detective") {
    ctx.fillStyle = "#991b1b";
    ctx.fillRect(40, bodyY + 57, 16, 6);
    ctx.fillStyle = "#fde047";
    ctx.fillRect(42, bodyY + 58, 3, 4);
    ctx.fillRect(50, bodyY + 58, 3, 4);
    ctx.fillStyle = "#451a03";
    for (const by of [68, 75]) {
      ctx.fillRect(42, bodyY + by, 3, 3);
      ctx.fillRect(51, bodyY + by, 3, 3);
    }
    ctx.fillRect(33, bodyY + 79, 30, 4);
  } else if (outfit === "outfit_superhero") {
    drawSparkle(ctx, 48, bodyY + 69, "#fde047", 5);
    ctx.fillStyle = "#fde047";
    ctx.fillRect(33, bodyY + 79, 30, 4);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(45, bodyY + 78, 6, 6);
  } else if (outfit === "outfit_astronaut") {
    ctx.fillStyle = "#f97316";
    ctx.fillRect(38, bodyY + 58, 3, 25);
    ctx.fillRect(55, bodyY + 58, 3, 25);
    ctx.fillStyle = "#334155";
    ctx.beginPath();
    ctx.roundRect(42, bodyY + 65, 12, 10, 2);
    ctx.fill();
    ctx.fillStyle = "#00f0ff"; ctx.fillRect(44, bodyY + 67, 3, 3);
    ctx.fillStyle = "#ef4444"; ctx.fillRect(49, bodyY + 67, 3, 3);
    ctx.fillStyle = "#34d399"; ctx.fillRect(44, bodyY + 71, 8, 2);
  } else if (outfit === "outfit_cyber") {
    ctx.fillStyle = "#00f0ff";
    ctx.fillRect(39, bodyY + 60, 2, 20);
    ctx.fillStyle = "#ff2a85";
    ctx.fillRect(55, bodyY + 60, 2, 20);
    ctx.fillStyle = "#00f0ff";
    ctx.beginPath();
    ctx.roundRect(44, bodyY + 66, 8, 7, 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(46, bodyY + 68, 4, 3);
  } else if (outfit === "outfit_royal") {
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(46, bodyY + 58, 4, 26);
    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.arc(48, bodyY + 63, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(47, bodyY + 62, 2, 2);
  } else if (outfit === "outfit_varsity") {
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(46, bodyY + 58, 4, 24);
    ctx.fillStyle = "#fde047";
    ctx.fillRect(39, bodyY + 64, 5, 6);
  } else if (outfit === "outfit_kimono") {
    ctx.fillStyle = "#fde047";
    ctx.fillRect(34, bodyY + 75, 28, 7);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(45, bodyY + 58, 6, 17);
  } else if (outfit === "outfit_chef") {
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(42, bodyY + 58, 12, 5);
    ctx.fillStyle = "#1e293b";
    for (const by of [66, 72, 78]) {
      ctx.fillRect(43, bodyY + by, 2, 2);
      ctx.fillRect(51, bodyY + by, 2, 2);
    }
  } else if (outfit === "outfit_pirate") {
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(46, bodyY + 58, 4, 24);
    ctx.fillRect(35, bodyY + 76, 26, 4);
  } else if (outfit === "outfit_streetwear") {
    ctx.fillStyle = "#22d3ee";
    ctx.fillRect(36, bodyY + 68, 24, 3);
    ctx.fillStyle = "#f472b6";
    ctx.fillRect(45, bodyY + 62, 6, 14);
  } else if (outfit === "outfit_knight" || outfit === "outfit_templar_knight" || outfit === "outfit_starlight_knight") {
    ctx.fillStyle = outfit === "outfit_templar_knight" ? "#dc2626" : "#fbbf24";
    ctx.fillRect(46, bodyY + 60, 4, 20);
    ctx.fillRect(40, bodyY + 66, 16, 4);
  } else if (outfit === "outfit_capybara_onesie") {
    ctx.fillStyle = "#fef3c7";
    ctx.beginPath();
    ctx.ellipse(48, bodyY + 73, 9, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.arc(48, bodyY + 62, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (outfit === "outfit_medieval_bard" || outfit === "outfit_sherwood_archer") {
    ctx.fillStyle = "#fef3c7";
    ctx.fillRect(45, bodyY + 58, 6, 12);
    ctx.fillStyle = "#78350f";
    ctx.fillRect(34, bodyY + 76, 28, 4);
    ctx.fillStyle = "#fde047";
    ctx.fillRect(46, bodyY + 76, 4, 4);
  } else if (outfit === "outfit_court_jester") {
    ctx.fillStyle = "#fde047";
    ctx.fillRect(34, bodyY + 58, 14, 13);
    ctx.fillRect(48, bodyY + 71, 14, 13);
  } else if (outfit === "outfit_medieval_monarch" || outfit === "outfit_astral_oracle") {
    ctx.fillStyle = "#fde047";
    ctx.fillRect(46, bodyY + 58, 4, 26);
    ctx.fillRect(34, bodyY + 77, 28, 4);
    drawSparkle(ctx, 48, bodyY + 65, "#38bdf8", 3);
  } else if (outfit === "outfit_alchemy_scholar" || outfit === "outfit_druid_grove" || outfit === "outfit_frost_enchantress" || outfit === "outfit_pyro_battlemage") {
    ctx.fillStyle = outfit === "outfit_pyro_battlemage" ? "#f97316" : outfit === "outfit_frost_enchantress" ? "#e0f2fe" : "#bef264";
    ctx.fillRect(46, bodyY + 59, 4, 22);
    ctx.fillRect(36, bodyY + 75, 24, 3);
  }

  if (isCustomMix) {
    drawCustomTorsoDetails(ctx, { torso, bodyY, style: torsoStyle });
    return;
  }

  // Apply custom user-chosen Pixel Pattern onto torso!
  if (outfitStyle?.pattern && outfitStyle.pattern !== "solid") {
    drawPatternOverlay(ctx, 35, bodyY + 59, 26, 23, outfitStyle.pattern, customOutPal?.accent || "#ffffff");
  }

  // ---- LOWER UNIFORM (PLEATED SKIRT OR TAILORED SHORTS) ----
  const isSkirt = !isBoy && (
    outfit === "outfit_uniform" || outfit === "outfit_cat_sweater" || outfit === "outfit_royal" ||
    outfit === "outfit_kimono" || outfit === "outfit_idol_pop" || outfit === "outfit_mage_robes" ||
    outfit === "outfit_medieval_monarch" || outfit === "outfit_frost_enchantress" || outfit === "outfit_astral_oracle" ||
    outfit === "outfit_druid_grove"
  );
  const bg = ctx.createLinearGradient(30, bodyY + 82, 66, bodyY + 98);
  bg.addColorStop(0, botHi);
  bg.addColorStop(0.4, botBase);
  bg.addColorStop(1, botShd);
  ctx.fillStyle = bg;

  if (isSkirt) {
    ctx.beginPath();
    ctx.moveTo(33, bodyY + 82);
    ctx.lineTo(63, bodyY + 82);
    ctx.lineTo(69, bodyY + 98);
    ctx.quadraticCurveTo(48, bodyY + 101, 27, bodyY + 98);
    ctx.closePath();
    ctx.fill();
    // Crisp 32-bit skirt pleats
    ctx.fillStyle = botShd;
    for (const px of [38, 45, 51, 58]) {
      ctx.beginPath();
      ctx.moveTo(px, bodyY + 83);
      ctx.lineTo(px + (px < 48 ? -3 : 3), bodyY + 99);
      ctx.lineTo(px + (px < 48 ? -1 : 5), bodyY + 99);
      ctx.lineTo(px + 2, bodyY + 83);
      ctx.fill();
    }
    ctx.fillStyle = botHi;
    ctx.fillRect(30, bodyY + 95, 36, 2);
  } else {
    ctx.beginPath();
    ctx.moveTo(33, bodyY + 82);
    ctx.lineTo(63, bodyY + 82);
    ctx.lineTo(65, bodyY + 98);
    ctx.lineTo(50, bodyY + 98);
    ctx.lineTo(48, bodyY + 91);
    ctx.lineTo(46, bodyY + 98);
    ctx.lineTo(31, bodyY + 98);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = botHi;
    ctx.fillRect(34, bodyY + 82, 28, 3);
  }
}

// =========================================================================
// 5. SCULPTED 32-BIT ANIME HEAD & EXPRESSIVE GRADIENT EYES
// =========================================================================
function drawHeadAndFace(ctx, { gender, headY, blinkStage, isJumping, isWaving }) {
  const isBoy = gender === "boy";

  // Shaded neck with deeper chin-to-neck occlusion shadow
  ctx.fillStyle = "#dfa182";
  ctx.fillRect(43, headY + 51, 10, 9);
  ctx.fillStyle = "#b87356";
  ctx.fillRect(43, headY + 51, 10, 5);

  // Cute ears with warm inner-ear shadow
  ctx.fillStyle = "#f4b898";
  ctx.beginPath();
  ctx.ellipse(27, headY + 39, 3.5, 5.5, -0.15, 0, Math.PI * 2);
  ctx.ellipse(69, headY + 39, 3.5, 5.5, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#dc9274";
  ctx.fillRect(26, headY + 38, 2, 3);
  ctx.fillRect(68, headY + 38, 2, 3);

  // Sculpted 32-bit anime head with gentle jawline taper
  const fg = ctx.createRadialGradient(45, headY + 30, 5, 48, headY + 38, 25);
  fg.addColorStop(0, "#fff0e5");
  fg.addColorStop(0.55, "#ffd8be");
  fg.addColorStop(0.9, "#f3b896");
  fg.addColorStop(1, "#dfa182");
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.moveTo(28, headY + 34);
  ctx.bezierCurveTo(28, headY + 17, 68, headY + 17, 68, headY + 34);
  ctx.bezierCurveTo(68, headY + 47, 58, headY + 55, 48, headY + 55);
  ctx.bezierCurveTo(38, headY + 55, 28, headY + 47, 28, headY + 34);
  ctx.closePath();
  ctx.fill();

  // Soft cast hairline shadow under bangs
  ctx.fillStyle = "rgba(195, 120, 90, 0.26)";
  ctx.beginPath();
  ctx.ellipse(48, headY + 30, 17, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rosy 32-bit cheeks + subtle cheek shine dot
  ctx.fillStyle = "rgba(255, 110, 150, 0.42)";
  ctx.beginPath();
  ctx.ellipse(34, headY + 44, 4.5, 2.3, 0, 0, Math.PI * 2);
  ctx.ellipse(62, headY + 44, 4.5, 2.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
  ctx.fillRect(32, headY + 43, 1, 1);
  ctx.fillRect(60, headY + 43, 1, 1);

  // Expressive 32-Bit Eyes!
  const irisTop = isBoy ? "#1d4ed8" : "#9333ea";
  const irisBot = isBoy ? "#38bdf8" : "#ff66b2";

  for (const ex of [37, 59]) {
    if (isJumping) {
      // Joyful curved ^ ^ happy anime eyes
      ctx.strokeStyle = "#1b1430";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(ex, headY + 41, 4.5, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else if (blinkStage === 2) {
      // Full peaceful blink
      ctx.strokeStyle = "#1b1430";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(ex - 4.5, headY + 39);
      ctx.quadraticCurveTo(ex, headY + 42, ex + 4.5, headY + 39);
      ctx.stroke();
    } else {
      const eyeH = blinkStage === 1 ? 3 : 5.6;
      // White sclera + subtle upper-lid shadow
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.ellipse(ex, headY + 38.5, 4.8, eyeH, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(28, 18, 52, 0.18)";
      ctx.fillRect(ex - 4, headY + 34, 8, 2);

      // Gradient iris
      const ig = ctx.createLinearGradient(ex, headY + 34, ex, headY + 43);
      ig.addColorStop(0, "#120d26");
      ig.addColorStop(0.45, irisTop);
      ig.addColorStop(1, irisBot);
      ctx.fillStyle = ig;
      ctx.beginPath();
      ctx.ellipse(ex, headY + 39, 3.6, Math.max(2, eyeH - 0.8), 0, 0, Math.PI * 2);
      ctx.fill();

      // Vibrant lower-iris bounce crescent
      ctx.fillStyle = irisBot;
      ctx.fillRect(ex - 2, headY + 41, 4, 1.5);

      // Dark center pupil
      ctx.fillStyle = "#0b0818";
      ctx.beginPath();
      ctx.arc(ex, headY + 39, 1.8, 0, Math.PI * 2);
      ctx.fill();

      // Dual anime specular catchlights!
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(ex - 2, headY + 35, 2.5, 2.5);
      ctx.fillRect(ex + 1, headY + 40, 1.5, 1.5);

      // Thick curved upper eyelash arch + outer lash accent
      ctx.strokeStyle = "#1a122e";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(ex, headY + 39, 5, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
      ctx.fillStyle = "#1a122e";
      ctx.fillRect(ex < 48 ? ex - 5.5 : ex + 4, headY + 35, 2, 1.5);
    }

    // Subtle eyebrows
    ctx.strokeStyle = "#3b2338";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(ex - 3.5, headY + 31);
    ctx.quadraticCurveTo(ex, headY + 29.5, ex + 3.5, headY + 31);
    ctx.stroke();
  }

  // Cute Nose dot & Expressive Smile
  ctx.fillStyle = "#d99272";
  ctx.fillRect(47.5, headY + 42.5, 1.5, 1.5);

  if (isJumping || isWaving) {
    ctx.fillStyle = "#9f1239";
    ctx.beginPath();
    ctx.arc(48, headY + 46, 4.2, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#fda4af";
    ctx.beginPath();
    ctx.ellipse(48, headY + 49, 2.5, 1.4, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = "#9a3412";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(48, headY + 45.5, 3.6, 0.18 * Math.PI, 0.82 * Math.PI);
    ctx.stroke();
  }
}

// =========================================================================
// 6. FRONT HAIR (Flowing Locks, Anime Bangs & Specular Shine Bands)
// =========================================================================
function drawFrontHair(ctx, { hair, gender, headY, tick }) {
  const isBoy = gender === "boy";

  const drawGlossBand = (color, y = headY + 21) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(39, y, 5.5, 1.8, -0.15, 0, Math.PI * 2);
    ctx.ellipse(57, y, 5.5, 1.8, 0.15, 0, Math.PI * 2);
    ctx.fill();
  };

  if (hair === "hair_classic") {
    const hg = ctx.createLinearGradient(48, headY + 12, 48, headY + 36);
    hg.addColorStop(0, isBoy ? "#2c3e6b" : "#3a2f6b");
    hg.addColorStop(1, isBoy ? "#17203d" : "#1e1840");
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(25, headY + 36);
    ctx.bezierCurveTo(24, headY + 12, 72, headY + 12, 71, headY + 36);
    ctx.lineTo(66, headY + 42);
    ctx.lineTo(64, headY + 29);
    ctx.lineTo(56, headY + 35);
    ctx.lineTo(52, headY + 27);
    ctx.lineTo(45, headY + 35);
    ctx.lineTo(39, headY + 28);
    ctx.lineTo(32, headY + 36);
    ctx.lineTo(30, headY + 42);
    ctx.closePath();
    ctx.fill();
    drawGlossBand(isBoy ? "#60a5fa" : "#a78bfa");
    if (!isBoy) {
      // Sleek pink school headband
      ctx.strokeStyle = "#ff2a85";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(48, headY + 33, 21, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.arc(62, headY + 20, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  if (hair === "hair_spiky") {
    const hg = ctx.createLinearGradient(48, headY + 4, 48, headY + 36);
    hg.addColorStop(0, "#38bdf8");
    hg.addColorStop(0.4, "#1e3a8a");
    hg.addColorStop(1, "#0f172a");
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(25, headY + 36);
    ctx.lineTo(22, headY + 20);
    ctx.lineTo(32, headY + 17);
    ctx.lineTo(31, headY + 7);
    ctx.lineTo(43, headY + 13);
    ctx.lineTo(48, headY + 4);
    ctx.lineTo(55, headY + 13);
    ctx.lineTo(67, headY + 8);
    ctx.lineTo(66, headY + 18);
    ctx.lineTo(75, headY + 22);
    ctx.lineTo(70, headY + 36);
    ctx.lineTo(62, headY + 28);
    ctx.lineTo(55, headY + 37);
    ctx.lineTo(48, headY + 28);
    ctx.lineTo(41, headY + 37);
    ctx.lineTo(34, headY + 29);
    ctx.closePath();
    ctx.fill();
    drawGlossBand("#7dd3fc", headY + 18);
    return;
  }

  if (hair === "hair_pigtails" || hair === "hair_bun_duo") {
    const isBun = hair === "hair_bun_duo";
    const hg = ctx.createLinearGradient(48, headY + 12, 48, headY + 38);
    hg.addColorStop(0, isBun ? "#334155" : "#702459");
    hg.addColorStop(1, isBun ? "#0f172a" : "#3b1332");
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(25, headY + 38);
    ctx.bezierCurveTo(24, headY + 12, 72, headY + 12, 71, headY + 38);
    ctx.lineTo(64, headY + 30);
    ctx.lineTo(57, headY + 36);
    ctx.lineTo(48, headY + 28);
    ctx.lineTo(39, headY + 36);
    ctx.lineTo(32, headY + 30);
    ctx.closePath();
    ctx.fill();
    drawGlossBand(isBun ? "#94a3b8" : "#f472b6");
    return;
  }

  if (hair === "hair_ponytail") {
    const hg = ctx.createLinearGradient(48, headY + 12, 48, headY + 36);
    hg.addColorStop(0, "#4f46e5");
    hg.addColorStop(1, "#1e1b4b");
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(25, headY + 35);
    ctx.bezierCurveTo(25, headY + 12, 71, headY + 12, 71, headY + 35);
    ctx.lineTo(63, headY + 27);
    ctx.lineTo(52, headY + 35);
    ctx.lineTo(45, headY + 27);
    ctx.lineTo(35, headY + 34);
    ctx.closePath();
    ctx.fill();
    drawGlossBand("#38bdf8");
    return;
  }

  if (hair === "hair_bob") {
    const hg = ctx.createLinearGradient(48, headY + 12, 48, headY + 46);
    hg.addColorStop(0, "#9a552d");
    hg.addColorStop(1, "#542a14");
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(23, headY + 46);
    ctx.bezierCurveTo(22, headY + 12, 74, headY + 12, 73, headY + 46);
    ctx.lineTo(66, headY + 45);
    ctx.lineTo(64, headY + 29);
    ctx.lineTo(54, headY + 35);
    ctx.lineTo(48, headY + 28);
    ctx.lineTo(42, headY + 35);
    ctx.lineTo(32, headY + 29);
    ctx.lineTo(30, headY + 45);
    ctx.closePath();
    ctx.fill();
    drawGlossBand("#d97706");
    drawSparkle(ctx, 61, headY + 24, "#fde047", 4);
    return;
  }

  if (hair === "hair_curly") {
    const puffs = [
      [30, 20, 10], [42, 16, 11], [54, 16, 11], [66, 20, 10], [36, 25, 8], [60, 25, 8]
    ];
    for (const [cx, cy, r] of puffs) {
      const cg = ctx.createRadialGradient(cx - 2, headY + cy - 3, 2, cx, headY + cy, r);
      cg.addColorStop(0, "#854d27");
      cg.addColorStop(0.6, "#452315");
      cg.addColorStop(1, "#261209");
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(cx, headY + cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  if (hair === "hair_popstar") {
    const hg = ctx.createLinearGradient(24, headY + 12, 72, headY + 40);
    hg.addColorStop(0, "#00f0ff");
    hg.addColorStop(0.32, "#1e1b4b");
    hg.addColorStop(1, "#312e81");
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(24, headY + 40);
    ctx.bezierCurveTo(23, headY + 10, 72, headY + 10, 72, headY + 35);
    ctx.lineTo(65, headY + 28);
    ctx.lineTo(56, headY + 33);
    ctx.lineTo(44, headY + 32);
    ctx.lineTo(33, headY + 42);
    ctx.closePath();
    ctx.fill();
    drawGlossBand("#38bdf8");
    return;
  }

  if (hair === "hair_sakura") {
    const sg = ctx.createLinearGradient(48, headY + 12, 48, headY + 44);
    sg.addColorStop(0, "#fbcfe8");
    sg.addColorStop(0.5, "#f472b6");
    sg.addColorStop(1, "#db2777");
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(23, headY + 44);
    ctx.bezierCurveTo(22, headY + 12, 74, headY + 12, 73, headY + 44);
    ctx.lineTo(65, headY + 42);
    ctx.lineTo(63, headY + 29);
    ctx.lineTo(54, headY + 36);
    ctx.lineTo(48, headY + 28);
    ctx.lineTo(42, headY + 36);
    ctx.lineTo(33, headY + 29);
    ctx.lineTo(31, headY + 42);
    ctx.closePath();
    ctx.fill();
    drawGlossBand("#ffffff");
    return;
  }

  if (hair === "hair_golden") {
    const gg = ctx.createLinearGradient(48, headY + 2, 48, headY + 38);
    gg.addColorStop(0, "#fef9c3");
    gg.addColorStop(0.45, "#facc15");
    gg.addColorStop(1, "#ca8a04");
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.moveTo(24, headY + 36);
    ctx.lineTo(19, headY + 18);
    ctx.lineTo(30, headY + 15);
    ctx.lineTo(29, headY + 4);
    ctx.lineTo(42, headY + 12);
    ctx.lineTo(48, headY + 1);
    ctx.lineTo(55, headY + 12);
    ctx.lineTo(68, headY + 4);
    ctx.lineTo(67, headY + 16);
    ctx.lineTo(77, headY + 19);
    ctx.lineTo(72, headY + 36);
    ctx.lineTo(63, headY + 27);
    ctx.lineTo(55, headY + 38);
    ctx.lineTo(48, headY + 27);
    ctx.lineTo(41, headY + 38);
    ctx.lineTo(33, headY + 28);
    ctx.closePath();
    ctx.fill();
    drawGlossBand("#ffffff", headY + 16);
    return;
  }

  if (hair === "hair_galaxy") {
    const gg = ctx.createLinearGradient(24, headY + 12, 72, headY + 38);
    gg.addColorStop(0, "#a855f7");
    gg.addColorStop(0.5, "#4c1d95");
    gg.addColorStop(1, "#1e1b4b");
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.moveTo(24, headY + 40);
    ctx.bezierCurveTo(23, headY + 11, 73, headY + 11, 72, headY + 40);
    ctx.lineTo(64, headY + 30);
    ctx.lineTo(55, headY + 36);
    ctx.lineTo(48, headY + 28);
    ctx.lineTo(41, headY + 36);
    ctx.lineTo(32, headY + 30);
    ctx.closePath();
    ctx.fill();
    drawGlossBand("#e9d5ff");
    return;
  }

  if (hair === "hair_rainbow") {
    const rg = ctx.createLinearGradient(24, headY + 14, 72, headY + 36);
    rg.addColorStop(0, rainbowStop(tick, 0));
    rg.addColorStop(0.33, rainbowStop(tick, 1));
    rg.addColorStop(0.66, rainbowStop(tick, 2));
    rg.addColorStop(1, rainbowStop(tick, 3));
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(24, headY + 40);
    ctx.bezierCurveTo(23, headY + 11, 73, headY + 11, 72, headY + 40);
    ctx.lineTo(64, headY + 30);
    ctx.lineTo(55, headY + 36);
    ctx.lineTo(48, headY + 28);
    ctx.lineTo(41, headY + 36);
    ctx.lineTo(32, headY + 30);
    ctx.closePath();
    ctx.fill();
    drawGlossBand("rgba(255,255,255,0.75)");
    return;
  }

  // Data-driven Front Hair for the 18 Medieval, Magic & Modern hairstyles
  const frontHairMap = {
    hair_wolf_cut: { top: "#a78bfa", bot: "#312e81", hi: "#ddd6fe", spiky: true },
    hair_pageboy_squire: { top: "#92400e", bot: "#451a03", hi: "#d97706" },
    hair_noble_waves: { top: "#d97706", bot: "#7c2d12", hi: "#fcd34d" },
    hair_bard_feather: { top: "#b45309", bot: "#451a03", hi: "#f59e0b", clip: "#ef4444" },
    hair_shieldmaiden: { top: "#fde047", bot: "#ca8a04", hi: "#ffffff" },
    hair_braids_crown: { top: "#facc15", bot: "#a16207", hi: "#fef9c3", crownBraid: true },
    hair_knight_slick: { top: "#f1f5f9", bot: "#94a3b8", hi: "#ffffff" },
    hair_elven_silver: { top: "#ffffff", bot: "#94a3b8", hi: "#e0f2fe" },
    hair_king_crimson: { top: "#ef4444", bot: "#7f1d1d", hi: "#fca5a5" },
    hair_apprentice_tuft: { top: "#2563eb", bot: "#0f172a", hi: "#60a5fa", spiky: true },
    hair_witch_curls: { top: "#a855f7", bot: "#4c1d95", hi: "#e9d5ff" },
    hair_druid_vines: { top: "#22c55e", bot: "#14532d", hi: "#86efac", clip: "#fde047" },
    hair_frost_crystal: { top: "#bae6fd", bot: "#0284c7", hi: "#ffffff" },
    hair_alchemist_bob: { top: "#f97316", bot: "#9a3412", hi: "#fed7aa", clip: "#22d3ee" },
    hair_flame_gradient: { top: "#fef08a", bot: "#dc2626", hi: "#ffffff", spiky: true },
    hair_archmage_long: { top: "#ffffff", bot: "#c4b5fd", hi: "#ffffff" },
    hair_aurora_veil: { top: "#6ee7b7", bot: "#7c3aed", hi: "#e0f2fe" },
    hair_twin_drills: { top: "#f9a8d4", bot: "#be185d", hi: "#ffffff" }
  };

  const fh = frontHairMap[hair];
  if (fh) {
    const hg = ctx.createLinearGradient(48, headY + 10, 48, headY + 38);
    hg.addColorStop(0, fh.top);
    hg.addColorStop(1, fh.bot);
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(24, headY + 38);
    if (fh.spiky) {
      ctx.lineTo(22, headY + 18);
      ctx.lineTo(35, headY + 12);
      ctx.lineTo(48, headY + 6);
      ctx.lineTo(61, headY + 12);
      ctx.lineTo(74, headY + 18);
      ctx.lineTo(72, headY + 38);
    } else {
      ctx.bezierCurveTo(23, headY + 11, 73, headY + 11, 72, headY + 38);
    }
    ctx.lineTo(64, headY + 29);
    ctx.lineTo(55, headY + 36);
    ctx.lineTo(48, headY + 27);
    ctx.lineTo(41, headY + 36);
    ctx.lineTo(32, headY + 29);
    ctx.closePath();
    ctx.fill();
    drawGlossBand(fh.hi);
    if (fh.crownBraid) {
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(48, headY + 31, 20, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
    if (fh.clip) {
      drawSparkle(ctx, 61, headY + 23, fh.clip, 3);
    }
  }
}

// =========================================================================
// 7. FRONT ACCESSORIES & EMPEROR CROWN
// =========================================================================
function drawFrontAccessories(ctx, { accessory, hasEmperorCrown, headY, bodyY, tick, accStyle = {} }) {
  const accPal = WARDROBE_PALETTES[accStyle?.color] || null;
  if (accessory === "acc_beret") {
    ctx.fillStyle = accPal ? accPal.base : "#dc2626";
    ctx.beginPath();
    ctx.ellipse(46, headY + 17, 17, 7, -0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = accPal ? accPal.hi : "#f87171";
    ctx.fillRect(36, headY + 13, 14, 3);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(44, headY + 9, 3, 4);
    drawPatternOverlay(ctx, 31, headY + 11, 30, 12, accStyle?.pattern, accPal?.accent || "#fde047");
  } else if (accessory === "acc_shades_cyber") {
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(31, headY + 34, 34, 9);
    ctx.fillStyle = accPal ? accPal.hi : "#22d3ee";
    ctx.fillRect(33, headY + 36, 30, 5);
    ctx.fillStyle = accPal ? accPal.accent : "#f472b6";
    ctx.fillRect(35, headY + 37, 14, 2);
  } else if (accessory === "acc_crown_mini") {
    const cy = headY + 10;
    ctx.fillStyle = accPal ? accPal.base : "#f59e0b";
    ctx.beginPath();
    ctx.moveTo(37, cy + 10);
    ctx.lineTo(39, cy + 2);
    ctx.lineTo(44, cy + 6);
    ctx.lineTo(48, cy);
    ctx.lineTo(52, cy + 6);
    ctx.lineTo(57, cy + 2);
    ctx.lineTo(59, cy + 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(46, cy + 5, 4, 4);
  }
  const floatY = Math.sin(tick * 0.25) * 2;

  if (accessory === "acc_cap") {
    // Sculpted 32-bit arcade baseball cap
    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.arc(48, headY + 24, 22, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(48, headY + 24, 12, Math.PI * 1.12, Math.PI * 1.88);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#00f0ff";
    ctx.fillRect(46, headY + 16, 4, 4);
    // Curved brim
    ctx.fillStyle = "#991b1b";
    ctx.beginPath();
    ctx.ellipse(51, headY + 24, 25, 4.5, 0.04, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.ellipse(50, headY + 23, 23, 2.8, 0.04, 0, Math.PI * 2);
    ctx.fill();
  }

  if (accessory === "acc_glasses") {
    // Sleek neon visor shades with diagonal specular reflection
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.roundRect(30, headY + 34, 15, 9, 3);
    ctx.roundRect(51, headY + 34, 15, 9, 3);
    ctx.fill();
    ctx.fillStyle = "#00f0ff";
    ctx.fillRect(45, headY + 37, 6, 2);
    const lg = ctx.createLinearGradient(30, headY + 34, 45, headY + 43);
    lg.addColorStop(0, "#38bdf8");
    lg.addColorStop(1, "#0369a1");
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.roundRect(32, headY + 36, 11, 5, 2);
    ctx.roundRect(53, headY + 36, 11, 5, 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(34, headY + 36, 3, 2);
    ctx.fillRect(55, headY + 36, 3, 2);
  }

  if (accessory === "acc_cat_ears") {
    ctx.strokeStyle = "#ff2a85";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(48, headY + 32, 22, Math.PI * 1.14, Math.PI * 1.86);
    ctx.stroke();
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.translate(48, headY + 14);
      ctx.scale(dir, 1);
      ctx.fillStyle = "#ff2a85";
      ctx.beginPath();
      ctx.moveTo(8, 6); ctx.lineTo(18, -8); ctx.lineTo(22, 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#fbcfe8";
      ctx.beginPath();
      ctx.moveTo(11, 5); ctx.lineTo(17, -3); ctx.lineTo(19, 8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  if (accessory === "acc_headphones") {
    ctx.strokeStyle = "#00f0ff";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(48, headY + 34, 24, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
    for (const [hx, col] of [[22, "#00f0ff"], [68, "#ff2a85"]]) {
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.roundRect(hx, headY + 31, 7, 15, 3);
      ctx.fill();
      ctx.fillStyle = col;
      ctx.fillRect(hx + 2, headY + 34, 3, 9);
    }
  }

  if (accessory === "acc_scarf") {
    const sway = Math.sin(tick * 0.3) * 2.5;
    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.roundRect(33, bodyY + 54, 30, 8, 4);
    ctx.fill();
    ctx.fillStyle = "#fde047";
    ctx.fillRect(38, bodyY + 55, 4, 6);
    ctx.fillRect(46, bodyY + 55, 4, 6);
    ctx.fillRect(54, bodyY + 55, 4, 6);
    // Flowing scarf tail
    ctx.fillStyle = "#b91c1c";
    ctx.beginPath();
    ctx.moveTo(54, bodyY + 60);
    ctx.lineTo(62, bodyY + 60);
    ctx.lineTo(64 + sway, bodyY + 76);
    ctx.lineTo(56 + sway, bodyY + 77);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#fde047";
    ctx.fillRect(56 + Math.round(sway * 0.6), bodyY + 69, 7, 3);
  }

  if (accessory === "acc_flowers") {
    const cols = ["#ff66b2", "#fde047", "#38bdf8", "#c084fc", "#34d399", "#fb7185"];
    ctx.strokeStyle = "#16a34a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(48, headY + 31, 21, Math.PI * 1.16, Math.PI * 1.84);
    ctx.stroke();
    for (let i = 0; i < 6; i += 1) {
      const a = Math.PI * (1.2 + i * 0.12);
      const fx = 48 + Math.cos(a) * 21;
      const fy = headY + 30 + Math.sin(a) * 16;
      ctx.fillStyle = cols[i];
      ctx.beginPath();
      ctx.arc(fx, fy, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(fx - 1, fy - 1, 2, 2);
    }
  }

  if (accessory === "acc_wizard_hat") {
    const wg = ctx.createLinearGradient(48, headY - 6, 48, headY + 24);
    wg.addColorStop(0, "#a855f7");
    wg.addColorStop(0.6, "#6b21a8");
    wg.addColorStop(1, "#3b0764");
    ctx.fillStyle = wg;
    // Wide brim
    ctx.beginPath();
    ctx.ellipse(48, headY + 21, 27, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Pointed curved cone
    ctx.beginPath();
    ctx.moveTo(30, headY + 20);
    ctx.quadraticCurveTo(40, headY + 4, 54, headY - 5);
    ctx.quadraticCurveTo(56, headY + 8, 66, headY + 20);
    ctx.closePath();
    ctx.fill();
    // Gold ribbon band & star
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(33, headY + 16, 30, 4);
    drawSparkle(ctx, 48, headY + 8, "#fde047", 3);
  }

  if (accessory === "acc_halo") {
    const hy = headY + 5 + floatY;
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(48, hy, 15, 4, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "#fef08a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(48, hy, 15, 4, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Emperor Crown (always floats majestically above head if owned)
  if (hasEmperorCrown) {
    const cy = headY + 6 + floatY;
    const cg = ctx.createLinearGradient(34, cy, 62, cy + 14);
    cg.addColorStop(0, "#fef08a");
    cg.addColorStop(0.5, "#f59e0b");
    cg.addColorStop(1, "#fde047");
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.moveTo(34, cy + 13);
    ctx.lineTo(36, cy + 1);
    ctx.lineTo(43, cy + 8);
    ctx.lineTo(48, cy - 2);
    ctx.lineTo(53, cy + 8);
    ctx.lineTo(60, cy + 1);
    ctx.lineTo(62, cy + 13);
    ctx.closePath();
    ctx.fill();
    // Crown gems
    ctx.fillStyle = "#ff2a85"; ctx.fillRect(46, cy + 6, 4, 4);
    ctx.fillStyle = "#00f0ff"; ctx.fillRect(38, cy + 9, 3, 3);
    ctx.fillStyle = "#00f0ff"; ctx.fillRect(55, cy + 9, 3, 3);
  }
}

// =========================================================================
// MAIN 32-BIT FRAME RENDERER (96x128 logical pixels)
// =========================================================================
export function drawStudentFrame(ctx, opts = {}) {
  const {
    gender = "girl",
    hair = "hair_classic",
    head = "head_none",
    torso = "torso_tee_arcade",
    legs = "legs_uniform_shorts",
    shoes = "shoes_school_classic",
    waist = "waist_none",
    outfit = "outfit_uniform",
    gloves = "gloves_none",
    neck = "neck_none",
    eyewear = "eye_none",
    facewear = "face_none",
    rings = "ring_none",
    accessory = "cape_none",
    handheld = "hand_none",
    shoulder = "shoulder_none",
    aura = "aura_none",
    wardrobeStyles = {},
    hasEmperorCrown = false,
    tick = 0,
    action = "idle",
    actionFrame = 0,
    drawShadow = true
  } = opts;

  ctx.clearRect(0, 0, SPRITE_W, SPRITE_H);

  const isJumping = action === "jump" && actionFrame >= 2 && actionFrame <= 15;
  const isWaving = action === "wave";
  let jumpArc = 0;
  if (action === "jump") {
    if (actionFrame < 2) jumpArc = 2;
    else if (actionFrame <= 15) {
      jumpArc = -Math.round(Math.sin(((actionFrame - 2) / 13) * Math.PI) * 14);
    }
  }

  // Smooth 32-bit breathing with subtle delayed head follow-through
  const breathe = Math.round(Math.sin(tick * 0.24) * 1.2);
  const headLag = Math.round(Math.sin((tick - 2) * 0.24) * 1.2);
  const bodyY = (isJumping ? 0 : breathe) + jumpArc;
  const headY = (isJumping ? 0 : headLag) + jumpArc;

  // Natural 3-stage blink (0=open, 1=half, 2=closed)
  const bMod = tick % 68;
  const blinkStage = isJumping ? 0 : bMod === 63 || bMod === 66 ? 1 : bMod === 64 || bMod === 65 ? 2 : 0;

  // Ground contact shadow (drawn directly on destination canvas so it isn't outlined)
  if (drawShadow) {
    const sw = isJumping ? 28 : 42;
    const shadowY = 118 + SPRITE_TOP_PAD;
    ctx.fillStyle = "rgba(4, 8, 24, 0.45)";
    ctx.beginPath();
    ctx.ellipse(48, shadowY, sw * 0.5, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(0, 240, 255, 0.22)";
    ctx.beginPath();
    ctx.ellipse(48, shadowY, sw * 0.36, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const isCustomMix = outfit === "outfit_custom";
  const capeStyle = wardrobeStyles?.cape || wardrobeStyles?.accessory || {};
  const fullOutfitStyle = wardrobeStyles?.full_outfit || wardrobeStyles?.outfit || {};
  const torsoStyle = wardrobeStyles?.torso || wardrobeStyles?.outfit || {};
  const hideHairForHelm =
    head === "head_astronaut_helmet" ||
    head === "head_knight_helm" ||
    head === "head_crusader_helm" ||
    head === "head_cyber_helm";

  // Pre-outline ground magic circles / soft aura glow behind character
  ctx.save();
  ctx.translate(0, SPRITE_TOP_PAD);
  drawAuraLayer(ctx, { aura, bodyY, tick, isJumping, style: wardrobeStyles?.aura, phase: "back" });
  ctx.restore();

  // Render character layers onto offscreen work canvas, then run 32-bit pixel quantization + sel-out outline pass!
  const { canvas: workCanvas, ctx: wctx } = getWorkBuffer();
  wctx.clearRect(0, 0, SPRITE_W, SPRITE_H);
  wctx.save();
  wctx.translate(0, SPRITE_TOP_PAD);

  drawBackExtras(wctx, { outfit, accessory, tick, bodyY, isJumping, accStyle: capeStyle });
  drawCapeBackLayer(wctx, { cape: accessory, fullOutfit: outfit, bodyY, tick, style: capeStyle });
  if (!hideHairForHelm) {
    drawBackHair(wctx, { hair, gender, headY, tick });
  }
  if (isCustomMix) {
    drawCustomLegsLayer(wctx, { legs, gender, bodyY, isJumping, style: wardrobeStyles?.legs });
    drawCustomShoesLayer(wctx, { shoes, bodyY, isJumping, tick, style: wardrobeStyles?.shoes });
  } else {
    drawLegsAndShoes(wctx, { outfit, gender, bodyY, isJumping });
  }
  drawOutfitAndArms(wctx, {
    outfit,
    torso,
    gender,
    bodyY,
    isJumping,
    isWaving,
    tick,
    outfitStyle: fullOutfitStyle,
    torsoStyle
  });
  drawWaistLayer(wctx, { waist, bodyY, isJumping, tick, style: wardrobeStyles?.waist });
  drawGlovesLayer(wctx, { gloves, bodyY, isJumping, isWaving, tick, style: wardrobeStyles?.gloves });
  drawNeckLayer(wctx, { neck, bodyY, tick, style: wardrobeStyles?.neck });
  drawHandheldLayer(wctx, { handheld, bodyY, isJumping, isWaving, tick, style: wardrobeStyles?.handheld });
  drawShoulderBuddyLayer(wctx, { shoulder, bodyY, isJumping, tick, style: wardrobeStyles?.shoulder });
  drawHeadAndFace(wctx, { gender, headY, blinkStage, isJumping, isWaving });
  if (!hideHairForHelm) {
    drawFrontHair(wctx, { hair, gender, headY, tick });
  }
  drawFacewearLayer(wctx, { facewear, headY, tick, style: wardrobeStyles?.facewear });
  drawEyewearLayer(wctx, { eyewear, headY, tick, style: wardrobeStyles?.eyewear });
  drawHeadwearLayer(wctx, { head, headY, tick, style: wardrobeStyles?.head });
  drawFrontAccessories(wctx, { accessory, hasEmperorCrown, headY, bodyY, tick, accStyle: capeStyle });
  wctx.restore();

  quantizeAndOutline(wctx);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(workCanvas, 0, 0);

  // Post-outline luminous 32-bit FX (Auras, Rings, sparkles, music notes, galaxy stars!)
  ctx.save();
  ctx.translate(0, SPRITE_TOP_PAD);
  drawAuraLayer(ctx, { aura, bodyY, tick, isJumping, style: wardrobeStyles?.aura, phase: "front" });
  drawRingFX(ctx, { rings, bodyY, tick, isJumping });
  if (hair === "hair_galaxy" || hair === "hair_archmage_long" || hair === "hair_aurora_veil") {
    if (tick % 10 < 5) drawSparkle(ctx, 36, headY + 21, "#fef08a", 2);
    if (tick % 12 < 6) drawSparkle(ctx, 59, headY + 24, "#67e8f9", 2);
  }
  if (hair === "hair_golden" || hair === "hair_flame_gradient") {
    const sc = hair === "hair_flame_gradient" ? "#f97316" : "#00f0ff";
    if (tick % 6 < 3) {
      drawSparkle(ctx, 22, headY + 14, "#fef08a", 3);
      drawSparkle(ctx, 74, headY + 22, sc, 2);
    } else {
      drawSparkle(ctx, 26, headY + 28, sc, 2);
      drawSparkle(ctx, 72, headY + 10, "#fef08a", 3);
    }
  }
  if (accessory === "acc_headphones" || head === "head_headphones_cat") {
    const ny = headY + 14 - ((tick * 1.5) % 14);
    drawMusicNote(ctx, 74, Math.round(ny), tick % 12 < 6 ? "#00f0ff" : "#fde047");
  }
  if ((accessory === "acc_wings" || accessory === "cape_wings_fairy" || accessory === "cape_wings_angel") && tick % 8 < 4) {
    drawSparkle(ctx, 14, bodyY + 58, "#fef08a", 2);
    drawSparkle(ctx, 82, bodyY + 66, "#67e8f9", 2);
  }
  if (hasEmperorCrown) {
    const off = tick % 10 < 5 ? 0 : 4;
    drawSparkle(ctx, 26 + off, headY + 12, "#fde047", 3);
    drawSparkle(ctx, 70 - off, headY + 8, "#00f0ff", 3);
  }
  if (action === "jump" || action === "sparkle") {
    const spread = Math.min(28, actionFrame * 2.5);
    const colors = ["#fde047", "#00f0ff", "#ff2a85", "#34d399"];
    for (let i = 0; i < 6; i += 1) {
      const ang = (i / 6) * Math.PI * 2 + actionFrame * 0.22;
      const sx = Math.round(48 + Math.cos(ang) * (14 + spread));
      const sy = Math.round(58 + Math.sin(ang) * (14 + spread * 0.8) + jumpArc);
      if (sx > 4 && sx < SPRITE_W - 4 && sy > 4 - SPRITE_TOP_PAD && sy < SPRITE_H - SPRITE_TOP_PAD - 4) {
        drawSparkle(ctx, sx, sy, colors[i % colors.length], actionFrame % 4 < 2 ? 4 : 2);
      }
    }
  }
  ctx.restore();
}

// =========================================================================
// LIVE ANIMATED CANVAS CONTROLLER & PUBLIC API
// =========================================================================
export function createAnimatedStudentCanvas(options = {}) {
  const scale = options.scale || 2;
  const canvas = document.createElement("canvas");
  canvas.width = SPRITE_W;
  canvas.height = SPRITE_H;
  canvas.className = "student-pixel-canvas";
  canvas.style.width = `${SPRITE_W * scale}px`;
  canvas.style.height = `${SPRITE_H * scale}px`;
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", `${options.gender === "boy" ? "Boy" : "Girl"} 32-bit Student Sprite`);

  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  const state = {
    gender: options.gender || "girl",
    hair: options.hair || "hair_classic",
    head: options.head || "head_none",
    torso: options.torso || "torso_tee_arcade",
    legs: options.legs || "legs_uniform_shorts",
    shoes: options.shoes || "shoes_school_classic",
    waist: options.waist || "waist_none",
    outfit: options.outfit || "outfit_uniform",
    gloves: options.gloves || "gloves_none",
    neck: options.neck || "neck_none",
    eyewear: options.eyewear || "eye_none",
    facewear: options.facewear || "face_none",
    rings: options.rings || "ring_none",
    accessory: options.accessory || "cape_none",
    handheld: options.handheld || "hand_none",
    shoulder: options.shoulder || "shoulder_none",
    aura: options.aura || "aura_none",
    wardrobeStyles: options.wardrobeStyles || {},
    hasEmperorCrown: Boolean(options.hasEmperorCrown),
    drawShadow: options.drawShadow !== false,
    tick: Math.floor(Math.random() * 40),
    action: "idle",
    actionFrame: 0
  };

  let lastFrameMs = 0;
  const FRAME_INTERVAL = 82; // ~12 FPS silky 32-bit sprite animation

  function renderNow() {
    drawStudentFrame(ctx, state);
  }

  function loop(ts) {
    if (!canvas.isConnected) return;
    if (ts - lastFrameMs >= FRAME_INTERVAL) {
      lastFrameMs = ts;
      state.tick += 1;
      if (state.action !== "idle") {
        state.actionFrame += 1;
        if (state.action === "jump" && state.actionFrame > 17) {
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
    requestAnimationFrame(loop);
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
  requestAnimationFrame((ts) => {
    lastFrameMs = ts;
    requestAnimationFrame(loop);
  });

  return canvas;
}

export function renderMiniAvatar(gender = "girl", hasCrown = false, look = {}) {
  const full = document.createElement("canvas");
  full.width = SPRITE_W;
  full.height = SPRITE_H;
  const fctx = full.getContext("2d");
  fctx.imageSmoothingEnabled = false;
  drawStudentFrame(fctx, {
    gender,
    hair: look.hair || look.equipped_hair || "hair_classic",
    head: look.head || look.equipped_head || "head_none",
    torso: look.torso || look.equipped_torso || "torso_tee_arcade",
    legs: look.legs || look.equipped_legs || "legs_uniform_shorts",
    shoes: look.shoes || look.equipped_shoes || "shoes_school_classic",
    waist: look.waist || look.equipped_waist || "waist_none",
    outfit: look.outfit || look.equipped_outfit || "outfit_uniform",
    gloves: look.gloves || look.equipped_gloves || "gloves_none",
    neck: look.neck || look.equipped_neck || "neck_none",
    eyewear: look.eyewear || look.equipped_eyewear || "eye_none",
    facewear: look.facewear || look.equipped_facewear || "face_none",
    rings: look.rings || look.equipped_rings || "ring_none",
    accessory: look.accessory || look.equipped_accessory || "cape_none",
    handheld: look.handheld || look.equipped_handheld || "hand_none",
    shoulder: look.shoulder || look.equipped_shoulder || "shoulder_none",
    aura: look.aura || look.equipped_aura || "aura_none",
    wardrobeStyles: look.wardrobe_styles || {},
    hasEmperorCrown: hasCrown,
    tick: 4,
    drawShadow: false
  });

  const mini = document.createElement("canvas");
  mini.width = 68;
  mini.height = 68;
  const mctx = mini.getContext("2d");
  mctx.imageSmoothingEnabled = false;

  const isBoy = gender === "boy";
  const bg = mctx.createRadialGradient(34, 34, 4, 34, 34, 34);
  if (hasCrown) {
    bg.addColorStop(0, "#78350f");
    bg.addColorStop(1, "#271404");
  } else if (isBoy) {
    bg.addColorStop(0, "#0c4a6e");
    bg.addColorStop(1, "#081c36");
  } else {
    bg.addColorStop(0, "#701a75");
    bg.addColorStop(1, "#2a0838");
  }
  mctx.fillStyle = bg;
  mctx.fillRect(0, 0, 68, 68);

  // Crop sculpted head & shoulders from 96x(128+pad)
  mctx.drawImage(full, 14, 4 + SPRITE_TOP_PAD, 68, 68, 0, 0, 68, 68);

  const baseImg = `<img class="mini-avatar-pixel" src="${mini.toDataURL("image/png")}" alt="${isBoy ? "Boy" : "Girl"} 32-bit Avatar" />`;
  const petToken = look.pet || look.equipped_pet || null;
  const parsedPoke = parseEquippedPokemonId(petToken);
  if (!parsedPoke) {
    return baseImg;
  }

  const animSrc = escapeHtmlAttr(parsedPoke.urls.animUrl);
  const fallbackSrc = escapeHtmlAttr(parsedPoke.urls.fallbackPngUrl);
  const petAlt = escapeHtmlAttr(parsedPoke.displayName);
  const shinyStarHtml = parsedPoke.isShiny
    ? `<img class="avatar-pet-shiny-star" src="${getShinyBadgeStarDataUrl()}" alt="Shiny" />`
    : "";

  return `<span class="avatar-portrait-wrap" title="${petAlt}"><img class="mini-avatar-pixel" src="${mini.toDataURL("image/png")}" alt="${isBoy ? "Boy" : "Girl"} 32-bit Avatar" /><span class="avatar-pet-badge${parsedPoke.isShiny ? " is-shiny" : ""}"><span class="avatar-pet-shadow"></span><img class="avatar-pet-img" src="${animSrc}" alt="${petAlt}" onerror="this.onerror=null;this.src='${fallbackSrc}';" />${shinyStarHtml}</span></span>`;
}

export function renderWardrobePreview(item, baseLook = {}) {
  const full = document.createElement("canvas");
  full.width = SPRITE_W;
  full.height = SPRITE_H;
  const ctx = full.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  const slot = item.slot;
  const isCustomPart = slot === "torso" || slot === "legs" || slot === "shoes";
  drawStudentFrame(ctx, {
    gender: baseLook.gender || "girl",
    hair: slot === "hair" ? item.id : (baseLook.hair || "hair_classic"),
    head: slot === "head" ? item.id : (slot === "hair" || slot === "eyewear" || slot === "facewear" ? "head_none" : (baseLook.head || "head_none")),
    torso: slot === "torso" ? item.id : (baseLook.torso || "torso_tee_arcade"),
    legs: slot === "legs" ? item.id : (baseLook.legs || "legs_uniform_shorts"),
    shoes: slot === "shoes" ? item.id : (baseLook.shoes || "shoes_school_classic"),
    waist: slot === "waist" ? item.id : (baseLook.waist || "waist_none"),
    outfit: slot === "full_outfit" || slot === "outfit" ? item.id : (isCustomPart ? "outfit_custom" : (baseLook.outfit || "outfit_uniform")),
    gloves: slot === "gloves" ? item.id : (slot === "rings" ? "gloves_none" : (baseLook.gloves || "gloves_none")),
    neck: slot === "neck" ? item.id : (baseLook.neck || "neck_none"),
    eyewear: slot === "eyewear" ? item.id : (baseLook.eyewear || "eye_none"),
    facewear: slot === "facewear" ? item.id : (baseLook.facewear || "face_none"),
    rings: slot === "rings" ? item.id : (baseLook.rings || "ring_none"),
    accessory: slot === "cape" || slot === "accessory" ? item.id : (baseLook.accessory || "cape_none"),
    handheld: slot === "handheld" ? item.id : (baseLook.handheld || "hand_none"),
    shoulder: slot === "shoulder" ? item.id : (baseLook.shoulder || "shoulder_none"),
    aura: slot === "aura" ? item.id : (baseLook.aura || "aura_none"),
    wardrobeStyles: baseLook.wardrobeStyles || {},
    hasEmperorCrown: false,
    tick: 6,
    drawShadow: slot === "full_outfit" || slot === "outfit" || slot === "aura"
  });

  // Zoomed zone-focused crop so EVERY small item (shoes, rings, gloves, eyewear, facewear, waist, handheld, shoulder, aura) is bold & clear!
  const crops = {
    hair: [14, 0, 68, 68],
    head: [12, 0, 72, 72],
    eyewear: [18, 12, 60, 58],
    facewear: [18, 16, 60, 56],
    neck: [20, 40, 56, 56],
    torso: [12, 40, 72, 72],
    waist: [16, 56, 64, 56],
    legs: [16, 68, 64, 60],
    shoes: [16, 78, 64, 50],
    gloves: [8, 48, 56, 56],
    rings: [4, 52, 54, 54],
    cape: [2, 24, 92, 92],
    handheld: [2, 34, 68, 68],
    shoulder: [26, 20, 66, 64],
    aura: [0, 16, 96, 104]
  };
  const crop = crops[slot];
  if (!crop) {
    return `<img class="wardrobe-preview-img" src="${full.toDataURL("image/png")}" alt="${item.name}" />`;
  }
  const zoom = document.createElement("canvas");
  zoom.width = 96;
  zoom.height = 96;
  const zctx = zoom.getContext("2d");
  zctx.imageSmoothingEnabled = false;
  zctx.drawImage(full, crop[0], crop[1] + SPRITE_TOP_PAD, crop[2], crop[3], 0, 0, 96, 96);
  return `<img class="wardrobe-preview-img zoomed" src="${zoom.toDataURL("image/png")}" alt="${item.name}" />`;
}

export function renderStudentModel(gender = "girl", hasCrown = false, look = {}) {
  const full = document.createElement("canvas");
  full.width = SPRITE_W;
  full.height = SPRITE_H;
  const ctx = full.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  drawStudentFrame(ctx, {
    gender,
    hair: look.hair || look.equipped_hair || "hair_classic",
    head: look.head || look.equipped_head || "head_none",
    torso: look.torso || look.equipped_torso || "torso_tee_arcade",
    legs: look.legs || look.equipped_legs || "legs_uniform_shorts",
    shoes: look.shoes || look.equipped_shoes || "shoes_school_classic",
    waist: look.waist || look.equipped_waist || "waist_none",
    outfit: look.outfit || look.equipped_outfit || "outfit_uniform",
    gloves: look.gloves || look.equipped_gloves || "gloves_none",
    neck: look.neck || look.equipped_neck || "neck_none",
    eyewear: look.eyewear || look.equipped_eyewear || "eye_none",
    facewear: look.facewear || look.equipped_facewear || "face_none",
    rings: look.rings || look.equipped_rings || "ring_none",
    accessory: look.accessory || look.equipped_accessory || "cape_none",
    handheld: look.handheld || look.equipped_handheld || "hand_none",
    shoulder: look.shoulder || look.equipped_shoulder || "shoulder_none",
    aura: look.aura || look.equipped_aura || "aura_none",
    wardrobeStyles: look.wardrobe_styles || {},
    hasEmperorCrown: hasCrown,
    tick: 4
  });
  return `<img class="student-pixel-fallback" src="${full.toDataURL("image/png")}" alt="32-bit Student" />`;
}
