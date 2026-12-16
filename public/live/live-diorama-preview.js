// IntersectionObserver-Throttled 16:9 High-DPI Canvas Miniature Diorama Preview Manager
// Animates ONLY cards currently visible in the viewport (rendering a crisp static frame for offscreen cards),
// pauses automatically when document.hidden is true, clamps DPR <= 2 and dt <= 0.05,
// and powers all 17 LIVE Mode Cards + all 5 Multiplayer (Mode B) Preset Cards at effortless 60 FPS on iPad.
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this module.

import {
  drawBayerBackdrop,
  drawPainterlyGrainOverlay,
  drawPixelSprite,
  prebakeAllPixelSprites
} from "./live-pixel-atlas.js";
import { drawProceduralCrest } from "./live-stage.js";

const VIRT_W = 320;
const VIRT_H = 180;
const PIX_W = 160;
const PIX_H = 90;

const PIXEL32_SCENES = new Set([
  "boss_raid",
  "minecart_switchback",
  "lava_shaft",
  "ramen_rush",
  "crown_island",
  "mp_boss_raid",
  "mp_gold_rush"
]);

const PAINTED_SCENES = new Set([
  "classic",
  "trebuchet_siege",
  "dragon_boat",
  "sky_dock_balloon",
  "mp_territory",
  "mp_pet_arena"
]);

function drawMiniGodRays(ctx, w, h, t, color, count = 3) {
  ctx.save();
  for (let i = 0; i < count; i += 1) {
    const bx = w * (0.2 + i * 0.28) + Math.sin(t * 0.7 + i * 1.6) * 12;
    const g = ctx.createLinearGradient(bx, 0, bx + 32, h);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(bx - 12, 0);
    ctx.lineTo(bx + 12, 0);
    ctx.lineTo(bx + 54, h);
    ctx.lineTo(bx - 18, h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawMiniHalo(ctx, x, y, r, color, alpha = 0.45) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = alpha;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMiniMountains(ctx, w, baseY, peakH, seed, color, drift = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-10, baseY + 50);
  for (let i = 0; i <= 10; i += 1) {
    const x = -10 + ((w + 20) / 10) * i + drift;
    const dy = Math.abs(Math.sin(i * 1.4 + seed) * peakH * 0.6 + Math.cos(i * 2.3 + seed) * peakH * 0.4);
    ctx.lineTo(x, baseY - dy);
  }
  ctx.lineTo(w + 15, baseY + 50);
  ctx.closePath();
  ctx.fill();
}

function drawMiniMotes(ctx, w, h, t, color = "#fef08a", count = 8) {
  ctx.save();
  ctx.fillStyle = color;
  for (let i = 0; i < count; i += 1) {
    const x = ((i * 53 + t * (10 + (i % 3) * 5)) % w + w) % w;
    const y = ((i * 37 - t * (12 + (i % 4) * 4)) % h + h) % h;
    ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t * 3 + i);
    ctx.beginPath();
    ctx.arc(x, y, 1.3 + (i % 2) * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Renders an authentic 5-Layer miniature diorama for any of the 17 LIVE modes or 5 Mode B presets.
 */
export function renderDioramaScene(ctx, w, h, sceneId, t) {
  const f2 = Math.floor(t * 4) % 2;

  switch (sceneId) {
    // =======================================================================
    // 17 LIVE ROOM GAME MODES
    // =======================================================================
    case "classic": {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#0b1330");
      g.addColorStop(0.55, "#1e1b4b");
      g.addColorStop(1, "#090d1e");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // Sweeping championship spotlights (Layer 1)
      for (let i = 0; i < 3; i += 1) {
        const sx = w * (0.22 + i * 0.28);
        const sway = Math.sin(t * 1.6 + i * 2.1) * 32;
        const cg = ctx.createLinearGradient(sx, 0, sx + sway, h * 0.88);
        cg.addColorStop(0, i === 1 ? "rgba(250,204,21,0.34)" : "rgba(56,189,248,0.28)");
        cg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.moveTo(sx - 6, 0);
        ctx.lineTo(sx + 6, 0);
        ctx.lineTo(sx + sway + 42, h * 0.9);
        ctx.lineTo(sx + sway - 42, h * 0.9);
        ctx.closePath();
        ctx.fill();
      }
      // Audience silhouettes & stage deck (Layer 2)
      ctx.fillStyle = "#080c1c";
      for (let ax = 12; ax < w; ax += 18) {
        const bob = Math.sin(t * 4 + ax) * 2;
        ctx.beginPath();
        ctx.arc(ax, h - 22 + bob, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#172554";
      ctx.fillRect(28, h - 34, w - 56, 16);
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2;
      ctx.strokeRect(28, h - 34, w - 56, 16);
      // Animated podium risers + crown (Layer 3)
      const heights = [38 + Math.sin(t * 2.2) * 5, 58 + Math.cos(t * 2.5) * 6, 28 + Math.sin(t * 2.8 + 1) * 4];
      const cols = ["#38bdf8", "#facc15", "#f43f5e"];
      [0, 1, 2].forEach((idx) => {
        const bx = w * 0.5 + (idx - 1) * 48 - 17;
        const bh = heights[idx];
        ctx.fillStyle = cols[idx];
        ctx.fillRect(bx, h - 34 - bh, 34, bh);
        ctx.fillStyle = "rgba(255,255,255,0.3)";
        ctx.fillRect(bx + 2, h - 34 - bh, 30, 4);
      });
      drawProceduralCrest(ctx, w * 0.5, h - 108 + Math.sin(t * 3) * 3, 22, "crown", "#facc15", "#fef08a");
      drawMiniHalo(ctx, w * 0.5, h - 98, 42, "#facc15", 0.35);
      drawMiniMotes(ctx, w, h, t, "#fef08a", 10);
      break;
    }

    case "tug_of_war": {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#090814");
      g.addColorStop(0.6, "#1f122b");
      g.addColorStop(1, "#3b0d11");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      drawMiniHalo(ctx, 64, 90, 80, "#ef4444", 0.25);
      drawMiniHalo(ctx, w - 64, 90, 80, "#38bdf8", 0.25);
      drawMiniMountains(ctx, w, 122, 34, 1.2, "#121629");
      // Arena stone ledges + molten center pit
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(0, 132, 118, 48);
      ctx.fillRect(w - 118, 132, 118, 48);
      const lava = ctx.createLinearGradient(118, 144, 118, h);
      lava.addColorStop(0, "#facc15");
      lava.addColorStop(0.4, "#f97316");
      lava.addColorStop(1, "#991b1b");
      ctx.fillStyle = lava;
      ctx.fillRect(118, 148, w - 236, 32);
      // Tension plasma rope + center spark node
      const pull = Math.sin(t * 2.8) * 18;
      ctx.strokeStyle = "#f8fafc";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(34, 114);
      ctx.lineTo(w - 34, 114);
      ctx.stroke();
      drawMiniHalo(ctx, w * 0.5 + pull, 114, 26, "#facc15", 0.7);
      ctx.fillStyle = "#fef08a";
      ctx.beginPath();
      ctx.arc(w * 0.5 + pull, 114, 6, 0, Math.PI * 2);
      ctx.fill();
      // Puller silhouettes
      [52, 82].forEach((px) => {
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(px + pull * 0.25 - 6, 104, 12, 26);
        ctx.fillStyle = "#fde68a";
        ctx.beginPath();
        ctx.arc(px + pull * 0.25 - 2, 98, 5.5, 0, Math.PI * 2);
        ctx.fill();
      });
      [w - 52, w - 82].forEach((px) => {
        ctx.fillStyle = "#38bdf8";
        ctx.fillRect(px + pull * 0.25 - 6, 104, 12, 26);
        ctx.fillStyle = "#fde68a";
        ctx.beginPath();
        ctx.arc(px + pull * 0.25 + 2, 98, 5.5, 0, Math.PI * 2);
        ctx.fill();
      });
      drawMiniMotes(ctx, w, h, t, "#fb923c", 8);
      break;
    }

    case "trebuchet_siege": {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#1e1b4b");
      g.addColorStop(0.5, "#9a3412");
      g.addColorStop(0.82, "#f59e0b");
      g.addColorStop(1, "#14532d");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      drawMiniGodRays(ctx, w, h, t, "rgba(254,240,138,0.16)", 3);
      drawMiniMountains(ctx, w, 134, 32, 2.4, "#431407");
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(0, 138, w, 42);
      // Crenellated stone tower right
      ctx.fillStyle = "#64748b";
      ctx.fillRect(228, 76, 52, 64);
      for (let cx = 226; cx < 282; cx += 14) ctx.fillRect(cx, 68, 9, 10);
      // War banner
      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.moveTo(254, 46);
      ctx.lineTo(276, 52 + Math.sin(t * 6) * 3);
      ctx.lineTo(254, 60);
      ctx.fill();
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(254, 44);
      ctx.lineTo(254, 68);
      ctx.stroke();
      // Articulated Trebuchet left
      ctx.strokeStyle = "#92400e";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(42, 138);
      ctx.lineTo(62, 102);
      ctx.lineTo(82, 138);
      ctx.stroke();
      const armAng = -0.8 + Math.sin(t * 2.4) * 0.55;
      ctx.save();
      ctx.translate(62, 104);
      ctx.rotate(armAng);
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.lineTo(36, 0);
      ctx.stroke();
      ctx.restore();
      // Flaming boulder arc
      const p = (t * 0.65) % 1;
      const bx = 74 + p * 160;
      const by = 96 - Math.sin(p * Math.PI) * 64 + p * 10;
      drawMiniHalo(ctx, bx, by, 20, "#f97316", 0.7);
      ctx.fillStyle = "#fef08a";
      ctx.beginPath();
      ctx.arc(bx, by, 5.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case "dragon_boat": {
      const sky = ctx.createLinearGradient(0, 0, 0, 96);
      sky.addColorStop(0, "#0284c7");
      sky.addColorStop(1, "#bae6fd");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, 96);
      drawMiniMountains(ctx, w, 96, 34, 4.1, "#0f172a");
      const water = ctx.createLinearGradient(0, 92, 0, h);
      water.addColorStop(0, "#0d9488");
      water.addColorStop(1, "#0f172a");
      ctx.fillStyle = water;
      ctx.fillRect(0, 92, w, h - 92);
      // Scrolling caustic waves
      ctx.strokeStyle = "rgba(255,255,255,0.32)";
      ctx.lineWidth = 1.5;
      for (let wy = 104; wy < h; wy += 18) {
        ctx.beginPath();
        for (let wx = 0; wx <= w; wx += 16) {
          const y = wy + Math.sin(wx * 0.08 + t * 5 + wy) * 2.5;
          if (wx === 0) ctx.moveTo(wx, y);
          else ctx.lineTo(wx, y);
        }
        ctx.stroke();
      }
      // Two dragon boats + rowing oars + golden drum ring
      [
        { y: 118, col: "#ef4444", acc: "#facc15", off: Math.sin(t * 2.1) * 12 },
        { y: 148, col: "#10b981", acc: "#fef08a", off: Math.cos(t * 2.1) * 12 }
      ].forEach((b, idx) => {
        const bx = 75 + b.off + idx * 18;
        ctx.fillStyle = b.col;
        ctx.beginPath();
        ctx.moveTo(bx, b.y);
        ctx.lineTo(bx + 126, b.y);
        ctx.lineTo(bx + 110, b.y + 13);
        ctx.lineTo(bx + 14, b.y + 13);
        ctx.closePath();
        ctx.fill();
        // Dragon head prow
        ctx.fillStyle = b.acc;
        ctx.beginPath();
        ctx.moveTo(bx + 122, b.y + 2);
        ctx.lineTo(bx + 138, b.y - 12);
        ctx.lineTo(bx + 114, b.y - 4);
        ctx.closePath();
        ctx.fill();
        // Oars
        ctx.strokeStyle = "#fef3c7";
        ctx.lineWidth = 2;
        const oarSwing = Math.sin(t * 8) * 7;
        for (let ox = 24; ox < 104; ox += 20) {
          ctx.beginPath();
          ctx.moveTo(bx + ox, b.y + 2);
          ctx.lineTo(bx + ox - oarSwing, b.y + 17);
          ctx.stroke();
        }
      });
      // Drum shockwave ring
      const ringR = ((t * 36) % 44) + 6;
      ctx.strokeStyle = `rgba(250,204,21,${1 - ringR / 52})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(95, 114, ringR, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case "gravity_pegboard": {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#090618");
      g.addColorStop(1, "#1e1038");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // Neon cabinet rails
      ctx.strokeStyle = "#ec4899";
      ctx.lineWidth = 3;
      ctx.strokeRect(46, 10, w - 92, h - 20);
      // Bevel-lit pegs
      for (let row = 0; row < 5; row += 1) {
        const cols = row % 2 === 0 ? 6 : 5;
        const startX = row % 2 === 0 ? 78 : 94;
        for (let c = 0; c < cols; c += 1) {
          const px = startX + c * 32;
          const py = 34 + row * 24;
          const lit = Math.sin(t * 5 + row * 2 + c) > 0.65;
          if (lit) drawMiniHalo(ctx, px, py, 12, "#38bdf8", 0.6);
          ctx.fillStyle = lit ? "#ffffff" : "#7dd3fc";
          ctx.beginPath();
          ctx.arc(px, py, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Falling golden 2x orbs
      for (let o = 0; o < 3; o += 1) {
        const prog = ((t * 0.55 + o * 0.33) % 1);
        const ox = w * 0.5 + Math.sin(prog * 11 + o * 2.2) * 52;
        const oy = 18 + prog * 136;
        drawMiniHalo(ctx, ox, oy, 16, o === 0 ? "#facc15" : "#ec4899", 0.75);
        ctx.fillStyle = o === 0 ? "#fef08a" : "#f9a8d4";
        ctx.beginPath();
        ctx.arc(ox, oy, 5.2, 0, Math.PI * 2);
        ctx.fill();
      }
      // Multiplier gates at bottom
      ["1X", "2X", "5X", "2X", "1X"].forEach((lbl, idx) => {
        const gx = 54 + idx * 43;
        ctx.fillStyle = idx === 2 ? "#facc15" : "#38bdf8";
        ctx.fillRect(gx, h - 26, 38, 14);
      });
      break;
    }

    case "reactor_overload": {
      ctx.fillStyle = "#060b19";
      ctx.fillRect(0, 0, w, h);
      // Twin plasma cores
      [
        { x: 82, col: "#f59e0b" },
        { x: w - 82, col: "#06b6d4" }
      ].forEach((core, idx) => {
        drawMiniHalo(ctx, core.x, 94, 56, core.col, 0.55);
        ctx.strokeStyle = core.col;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(core.x, 94, 28, t * 2 * (idx === 0 ? 1 : -1), t * 2 * (idx === 0 ? 1 : -1) + 4.4);
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(core.x, 94, 13 + Math.sin(t * 7 + idx) * 2, 0, Math.PI * 2);
        ctx.fill();
      });
      // Cross-screen plasma arc beam
      ctx.strokeStyle = "#fef08a";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(106, 94);
      for (let s = 1; s < 7; s += 1) {
        const px = 106 + ((w - 212) / 7) * s;
        ctx.lineTo(px, 94 + Math.sin(t * 18 + s * 2.1) * 9);
      }
      ctx.lineTo(w - 106, 94);
      ctx.stroke();
      drawMiniHalo(ctx, w * 0.5, 94, 38, "#38bdf8", 0.5);
      break;
    }

    case "mecha_hangar": {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#090d1a");
      g.addColorStop(1, "#1e293b");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // Gantry girders
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 4;
      ctx.strokeRect(18, 14, w - 36, h - 28);
      // Twin giant mechs facing off
      [
        { x: 88, col: "#f97316", visor: "#fef08a", dir: 1 },
        { x: w - 88, col: "#38bdf8", visor: "#f43f5e", dir: -1 }
      ].forEach((m) => {
        const bob = Math.abs(Math.sin(t * 3)) * 3;
        ctx.fillStyle = m.col;
        ctx.fillRect(m.x - 22, 68 - bob, 44, 46);
        ctx.fillRect(m.x - 14, 46 - bob, 28, 20);
        ctx.fillRect(m.x - 20, 116, 14, 38);
        ctx.fillRect(m.x + 6, 116, 14, 38);
        ctx.fillStyle = m.visor;
        ctx.fillRect(m.x - 10, 52 - bob, 20, 6);
        drawMiniHalo(ctx, m.x, 55 - bob, 24, m.visor, 0.45);
      });
      // Welding sparks clash center
      drawMiniHalo(ctx, w * 0.5, 86, 36, "#facc15", 0.65);
      drawMiniMotes(ctx, w, h, t * 2.4, "#fde047", 12);
      break;
    }

    case "potion_cauldron": {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#140b29");
      g.addColorStop(1, "#2a1245");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // Shelves & glowing glass flasks
      ctx.fillStyle = "#451a03";
      ctx.fillRect(22, 54, w - 44, 6);
      [56, 96, 224, 264].forEach((fx, i) => {
        const col = i % 2 === 0 ? "#34d399" : "#c084fc";
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(fx, 42, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.5)";
        ctx.fillRect(fx - 5, 36, 3, 8);
      });
      // Central brass/iron cauldron + bubbling reagent
      drawMiniHalo(ctx, w * 0.5, 108, 62, "#34d399", 0.5);
      ctx.fillStyle = "#1e293b";
      ctx.beginPath();
      ctx.arc(w * 0.5, 124, 44, 0, Math.PI);
      ctx.fill();
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = "#34d399";
      ctx.beginPath();
      ctx.ellipse(w * 0.5, 122, 40, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      // Rising reagent bubbles
      for (let b = 0; b < 6; b += 1) {
        const bp = ((t * 0.7 + b * 0.17) % 1);
        const bx = w * 0.5 + Math.sin(b * 2.4 + t * 3) * 24;
        const by = 118 - bp * 64;
        ctx.fillStyle = b % 2 === 0 ? "#6ee7b7" : "#e9d5ff";
        ctx.beginPath();
        ctx.arc(bx, by, 4.5 * (1 - bp * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case "boss_raid": {
      drawBayerBackdrop(ctx, w, h, ["#150926", "#2e1065", "#4c0519", "#18181b"]);
      ctx.fillStyle = "#090a14";
      ctx.fillRect(0, h - 22, w, 22);
      drawPixelSprite(ctx, t % 6 > 3 ? "jrpg_boss_phase2" : "jrpg_boss_normal", f2, w * 0.68, h * 0.5, 3.2, false);
      drawPixelSprite(ctx, "knight_striker", f2, w * 0.16, h - 34, 2.2, false);
      drawPixelSprite(ctx, "knight_medic", (f2 + 1) % 2, w * 0.28, h - 34, 2.2, false);
      drawPixelSprite(ctx, "knight_tank", f2, w * 0.4, h - 34, 2.2, false);
      // Coordinated pixel beam strike
      if (Math.sin(t * 3.2) > 0.1) {
        ctx.fillStyle = "#67e8f9";
        ctx.fillRect(Math.round(w * 0.44), Math.round(h * 0.56), Math.round(w * 0.18), 4);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(Math.round(w * 0.44), Math.round(h * 0.56) + 1, Math.round(w * 0.18), 2);
      }
      break;
    }

    case "minecart_switchback": {
      drawBayerBackdrop(ctx, w, h, ["#090d1e", "#1e1b4b", "#312e81", "#1e293b"]);
      // Stalactites
      ctx.fillStyle = "#0f172a";
      for (let sx = 8; sx < w; sx += 22) {
        ctx.beginPath();
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx + 14, 0);
        ctx.lineTo(sx + 7, 14 + (sx % 16));
        ctx.closePath();
        ctx.fill();
      }
      // Crystals
      drawPixelSprite(ctx, "crystal_amethyst", 0, w * 0.24, h - 28, 2, false);
      drawPixelSprite(ctx, "crystal_gold", 0, w * 0.82, h - 34, 2, false);
      // Sloped canyon ramp rail
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, h - 18);
      ctx.lineTo(w * 0.62, h - 26);
      ctx.lineTo(w, h - 46);
      ctx.stroke();
      const cx = ((t * 48) % (w + 40)) - 20;
      const cy = h - 30 - Math.max(0, (cx - w * 0.5) * 0.24);
      drawPixelSprite(ctx, "minecart", f2, cx, cy, 2.2, false);
      break;
    }

    case "lava_shaft": {
      drawBayerBackdrop(ctx, w, h, ["#18181b", "#450a0a", "#991b1b", "#ea580c"]);
      // Steel shaft walls
      ctx.fillStyle = "#27272a";
      ctx.fillRect(0, 0, 26, h);
      ctx.fillRect(w - 26, 0, 26, h);
      // Rising churning pixel magma at bottom
      const lavaY = h - 24 + Math.sin(t * 4) * 3;
      ctx.fillStyle = "#facc15";
      ctx.fillRect(26, Math.round(lavaY), w - 52, 6);
      ctx.fillStyle = "#ea580c";
      ctx.fillRect(26, Math.round(lavaY) + 6, w - 52, 24);
      // Elevator platform + heroes
      const platY = 44 + Math.sin(t * 2) * 6;
      ctx.fillStyle = "#64748b";
      ctx.fillRect(36, Math.round(platY), w - 72, 8);
      drawPixelSprite(ctx, "knight_tank", f2, w * 0.4, platY - 12, 1.9, false);
      drawPixelSprite(ctx, "knight_striker", (f2 + 1) % 2, w * 0.6, platY - 12, 1.9, true);
      break;
    }

    case "ufo_tractor_snap": {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#020617");
      g.addColorStop(0.75, "#0f172a");
      g.addColorStop(1, "#14532d");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      const ufoX = w * 0.5 + Math.sin(t * 1.8) * 28;
      // Volumetric green tractor cone
      const beam = ctx.createLinearGradient(ufoX, 42, ufoX, h);
      beam.addColorStop(0, "rgba(74,222,128,0.5)");
      beam.addColorStop(1, "rgba(74,222,128,0.03)");
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(ufoX - 16, 42);
      ctx.lineTo(ufoX + 16, 42);
      ctx.lineTo(ufoX + 58, h);
      ctx.lineTo(ufoX - 58, h);
      ctx.closePath();
      ctx.fill();
      // Hovering saucer
      drawMiniHalo(ctx, ufoX, 38, 36, "#4ade80", 0.6);
      ctx.fillStyle = "#94a3b8";
      ctx.beginPath();
      ctx.ellipse(ufoX, 40, 34, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(ufoX, 35, 14, Math.PI, 0);
      ctx.fill();
      // Ground turret lasers
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(46, h - 18);
      ctx.lineTo(ufoX - 8, 46);
      ctx.moveTo(w - 46, h - 18);
      ctx.lineTo(ufoX + 8, 46);
      ctx.stroke();
      drawMiniMotes(ctx, w, h, t, "#86efac", 9);
      break;
    }

    case "orbital_meteor": {
      ctx.fillStyle = "#030712";
      ctx.fillRect(0, 0, w, h);
      // Planetary horizon arc
      drawMiniHalo(ctx, w * 0.5, h + 65, 140, "#38bdf8", 0.55);
      ctx.fillStyle = "#0c4a6e";
      ctx.beginPath();
      ctx.arc(w * 0.5, h + 82, 120, Math.PI, 0);
      ctx.fill();
      // Radar reticle + incoming blazing meteors
      for (let m = 0; m < 3; m += 1) {
        const p = ((t * 0.45 + m * 0.31) % 1);
        const mx = 48 + m * 95 + p * 34;
        const my = 18 + p * 92;
        drawMiniHalo(ctx, mx, my, 20, "#f97316", 0.7);
        ctx.fillStyle = "#fb923c";
        ctx.beginPath();
        ctx.arc(mx, my, 7, 0, Math.PI * 2);
        ctx.fill();
        // Hex targeting reticle on middle meteor
        if (m === 1) {
          ctx.strokeStyle = "#10b981";
          ctx.lineWidth = 1.8;
          ctx.strokeRect(mx - 13, my - 13, 26, 26);
          ctx.strokeStyle = "#38bdf8";
          ctx.beginPath();
          ctx.moveTo(w * 0.5, h - 22);
          ctx.lineTo(mx, my);
          ctx.stroke();
        }
      }
      break;
    }

    case "ramen_rush": {
      drawBayerBackdrop(ctx, w, h, ["#1c1917", "#451a03", "#78350f", "#292524"]);
      // Wooden counter
      ctx.fillStyle = "#b45309";
      ctx.fillRect(0, h - 24, w, 24);
      // Warm lanterns
      [36, w - 36].forEach((lx) => {
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(lx - 8, 8, 16, 20);
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(lx - 4, 12, 8, 12);
      });
      // Steaming porcelain ramen bowl + arcing toppings
      drawPixelSprite(ctx, "ramen_bowl", 0, w * 0.5, h - 32, 3.2, false);
      const p = (t * 0.85) % 1;
      const tx = 26 + p * (w * 0.5 - 26);
      const ty = h - 42 - Math.sin(p * Math.PI) * 34;
      drawPixelSprite(ctx, f2 === 0 ? "topping_egg" : "topping_naruto", 0, tx, ty, 2.2, false);
      // Pixel steam curls
      ctx.fillStyle = "rgba(255,255,255,0.65)";
      for (let s = 0; s < 3; s += 1) {
        const sy = h - 48 - ((t * 20 + s * 10) % 26);
        const sx = w * 0.5 + (s - 1) * 14 + Math.sin(t * 4 + s) * 3;
        ctx.fillRect(Math.round(sx), Math.round(sy), 3, 5);
      }
      break;
    }

    case "laser_floor": {
      ctx.fillStyle = "#050816";
      ctx.fillRect(0, 0, w, h);
      // Perspective glowing A/B/C/D vault tiles
      const tileCols = ["#ef4444", "#38bdf8", "#facc15", "#34d399"];
      for (let i = 0; i < 4; i += 1) {
        const x0 = 36 + i * 64;
        ctx.fillStyle = tileCols[i];
        ctx.globalAlpha = 0.25 + (Math.floor(t * 2) % 4 === i ? 0.55 : 0.1);
        ctx.fillRect(x0, 108, 54, 46);
        ctx.globalAlpha = 1;
        ctx.strokeStyle = tileCols[i];
        ctx.lineWidth = 2;
        ctx.strokeRect(x0, 108, 54, 46);
      }
      // Sweeping crimson laser beams
      const ly = 54 + Math.sin(t * 2.6) * 36;
      drawMiniHalo(ctx, w * 0.5, ly, 50, "#ef4444", 0.45);
      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, ly);
      ctx.lineTo(w, ly + 18);
      ctx.moveTo(w, ly - 12);
      ctx.lineTo(0, ly + 24);
      ctx.stroke();
      break;
    }

    case "crown_island": {
      drawBayerBackdrop(ctx, w, h, ["#0284c7", "#38bdf8", "#7dd3fc", "#e0f2fe"]);
      // Floating sky-island cliff ledges
      [
        [24, 66, 52],
        [94, 44, 48],
        [54, 22, 54]
      ].forEach(([lx, ly, lw]) => {
        ctx.fillStyle = "#16a34a";
        ctx.fillRect(lx, ly, lw, 5);
        ctx.fillStyle = "#78350f";
        ctx.fillRect(lx + 4, ly + 5, lw - 8, 10);
      });
      drawPixelSprite(ctx, "golden_crown", 0, 81, 12, 1.8, false);
      drawPixelSprite(ctx, "climber_hero", f2, 50, 54 - Math.abs(Math.sin(t * 3)) * 8, 2.0, false);
      // Grappling hook line
      ctx.strokeStyle = "#fef08a";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(52, 48);
      ctx.lineTo(80, 24);
      ctx.stroke();
      break;
    }

    case "sky_dock_balloon": {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#1e1b4b");
      g.addColorStop(0.48, "#f97316");
      g.addColorStop(0.75, "#fde047");
      g.addColorStop(1, "#1e293b");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // Storm cloud front below
      ctx.fillStyle = "#0f172a";
      for (let cx = 0; cx <= w; cx += 36) {
        ctx.beginPath();
        ctx.arc(cx, h - 6, 26, 0, Math.PI * 2);
        ctx.fill();
      }
      // Hot air balloons climbing
      [
        { x: 88, y: 74 + Math.sin(t * 2) * 8, c: "#ef4444" },
        { x: 164, y: 54 + Math.cos(t * 2.3) * 8, c: "#38bdf8" },
        { x: 236, y: 82 + Math.sin(t * 1.8 + 1) * 7, c: "#10b981" }
      ].forEach((b) => {
        drawMiniHalo(ctx, b.x, b.y + 20, 14, "#facc15", 0.65);
        ctx.fillStyle = b.c;
        ctx.beginPath();
        ctx.arc(b.x, b.y, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(b.x - 3, b.y + 18, 6, 5);
        ctx.fillStyle = "#78350f";
        ctx.fillRect(b.x - 6, b.y + 24, 12, 8);
      });
      break;
    }

    // =======================================================================
    // 5 MULTIPLAYER ROOM (MODE B) DEDICATED QUESTION-FIRST PRESETS
    // =======================================================================
    case "mp_boss_raid": {
      drawBayerBackdrop(ctx, w, h, ["#1c0817", "#450a0a", "#7c2d12", "#18181b"]);
      // Foreground obsidian bridge over lava
      ctx.fillStyle = "#ea580c";
      ctx.fillRect(0, h - 14, w, 14);
      ctx.fillStyle = "#27272a";
      ctx.fillRect(0, h - 22, w, 10);
      // Dual bosses: Volcanic Dragon + Stone Titan
      drawPixelSprite(ctx, "dragon_wyrm", f2, w * 0.62, h * 0.36, 2.2, true);
      drawPixelSprite(ctx, "stone_titan", (f2 + 1) % 2, w * 0.84, h * 0.52, 2.2, false);
      // Teammate pixel-knights lining bridge
      drawPixelSprite(ctx, "knight_rune", f2, w * 0.16, h - 32, 2.0, false);
      drawPixelSprite(ctx, "knight_striker", (f2 + 1) % 2, w * 0.31, h - 32, 2.0, false);
      drawPixelSprite(ctx, "treasure_chest", f2, w * 0.46, h - 29, 1.5, false);
      break;
    }

    case "mp_grand_prix": {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#090420");
      g.addColorStop(0.48, "#3b0764");
      g.addColorStop(0.52, "#ec4899");
      g.addColorStop(1, "#050816");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // Neon perspective skyway track
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.moveTo(w * 0.36, 90);
      ctx.lineTo(w * 0.64, 90);
      ctx.lineTo(w * 0.96, h);
      ctx.lineTo(w * 0.04, h);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#22d3ee";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      // Boost chevrons
      const boostY = 102 + ((t * 95) % 68);
      drawMiniHalo(ctx, w * 0.5, boostY, 22, "#22d3ee", 0.7);
      ctx.fillStyle = "#67e8f9";
      ctx.fillRect(w * 0.5 - 16, boostY, 32, 6);
      // Sleek anti-gravity racing pods
      [
        { x: w * 0.5 + Math.sin(t * 2.5) * 28, y: 148, c: "#f43f5e" },
        { x: w * 0.34, y: 128, c: "#38bdf8" },
        { x: w * 0.68, y: 132, c: "#facc15" }
      ].forEach((pod) => {
        drawMiniHalo(ctx, pod.x, pod.y + 8, 18, "#f97316", 0.75);
        ctx.fillStyle = pod.c;
        ctx.beginPath();
        ctx.moveTo(pod.x, pod.y - 10);
        ctx.lineTo(pod.x + 15, pod.y + 8);
        ctx.lineTo(pod.x - 15, pod.y + 8);
        ctx.closePath();
        ctx.fill();
      });
      break;
    }

    case "mp_gold_rush": {
      drawBayerBackdrop(ctx, w, h, ["#0c0a1d", "#1e1b4b", "#312e81", "#1c1917"]);
      ctx.fillStyle = "#292524";
      ctx.fillRect(0, h - 18, w, 18);
      // Glowing amethyst, emerald & gold crystal veins
      drawPixelSprite(ctx, "crystal_amethyst", 0, w * 0.16, h - 26, 2.1, false);
      drawPixelSprite(ctx, "crystal_gold", 0, w * 0.5, h - 28, 2.4, false);
      drawPixelSprite(ctx, "crystal_emerald", 0, w * 0.85, h - 26, 2.1, false);
      // Swinging pixel miner & gold-laden minecart
      drawPixelSprite(ctx, "pixel_miner", f2, w * 0.34, h - 29, 2.1, false);
      drawPixelSprite(ctx, "minecart", f2, w * 0.68, h - 28, 2.0, false);
      break;
    }

    case "mp_territory": {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#0c4a6e");
      g.addColorStop(0.55, "#fbbf24");
      g.addColorStop(1, "#14532d");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      drawMiniGodRays(ctx, w, h, t, "rgba(254,243,199,0.22)", 3);
      drawMiniMountains(ctx, w, 114, 28, 3.3, "#1e293b");
      // Four rival heraldic banner towers (Crimson, Cobalt, Emerald, Gold)
      const towers = [
        { x: 46, c: "#dc2626" },
        { x: 118, c: "#2563eb" },
        { x: 198, c: "#16a34a" },
        { x: 270, c: "#d97706" }
      ];
      towers.forEach((tw, idx) => {
        ctx.fillStyle = "#475569";
        ctx.fillRect(tw.x - 16, 86, 32, 68);
        ctx.fillRect(tw.x - 18, 80, 9, 8);
        ctx.fillRect(tw.x - 4, 80, 9, 8);
        ctx.fillRect(tw.x + 10, 80, 9, 8);
        // Fluttering silk war banner
        ctx.fillStyle = tw.c;
        ctx.beginPath();
        ctx.moveTo(tw.x, 54);
        ctx.lineTo(tw.x + 20, 60 + Math.sin(t * 5 + idx) * 3);
        ctx.lineTo(tw.x, 68);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#f8fafc";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(tw.x, 52);
        ctx.lineTo(tw.x, 80);
        ctx.stroke();
      });
      // Arcing volley between towers
      const vp = (t * 0.7) % 1;
      const vx = 46 + vp * 152;
      const vy = 84 - Math.sin(vp * Math.PI) * 44;
      drawMiniHalo(ctx, vx, vy, 14, "#facc15", 0.7);
      ctx.fillStyle = "#fef08a";
      ctx.beginPath();
      ctx.arc(vx, vy, 4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case "mp_pet_arena": {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#7c2d12");
      g.addColorStop(0.55, "#f59e0b");
      g.addColorStop(1, "#365314");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      drawMiniGodRays(ctx, w, h, t, "rgba(254,240,138,0.22)", 3);
      // Ancient savanna ruin pillars & stadium arena ring
      ctx.fillStyle = "#44403c";
      ctx.fillRect(28, 62, 16, 74);
      ctx.fillRect(w - 44, 62, 16, 74);
      ctx.fillStyle = "#a16207";
      ctx.beginPath();
      ctx.ellipse(w * 0.5, 144, 118, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#fef08a";
      ctx.lineWidth = 2;
      ctx.stroke();
      // Expressive pixel wildlife companions + elemental harmony beam
      drawPixelSprite(ctx, "safari_lion", f2, 92, 126, 3.0, false);
      drawPixelSprite(ctx, "safari_falcon", f2, w - 92, 118, 3.0, true);
      drawMiniHalo(ctx, w * 0.5, 122, 34, "#38bdf8", 0.75);
      ctx.strokeStyle = "#67e8f9";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(116, 124);
      ctx.lineTo(w - 116, 120);
      ctx.stroke();
      drawMiniMotes(ctx, w, h, t, "#fef08a", 8);
      break;
    }

    default: {
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(0, 0, w, h);
      drawProceduralCrest(ctx, w * 0.5, h * 0.5, 48, "broadcast", "#38bdf8", "#facc15");
      break;
    }
  }
}

export class DioramaPreviewManager {
  constructor() {
    prebakeAllPixelSprites();
    this.items = new Map(); // canvas -> { canvas, ctx, pixCanvas, pixCtx, sceneId, visible }
    this.visibleCount = 0;
    this.rafId = 0;
    this.lastTs = 0;
    this.time = 1.4; // Non-zero hero start so static frames look mid-action
    this.destroyed = false;

    this._tickBound = (now) => this._onFrame(now);
    this._onVisibilityChange = () => {
      if (this.destroyed) return;
      if (typeof document !== "undefined" && document.hidden) {
        this._stopLoop();
      } else if (this.visibleCount > 0) {
        this._startLoop();
      }
    };

    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", this._onVisibilityChange);
    }

    this.observer =
      typeof IntersectionObserver === "function"
        ? new IntersectionObserver(
            (entries) => {
              if (this.destroyed) return;
              for (const entry of entries) {
                const rec = this.items.get(entry.target);
                if (!rec) continue;
                const nextVis = Boolean(entry.isIntersecting);
                if (rec.visible !== nextVis) {
                  rec.visible = nextVis;
                  this.visibleCount += nextVis ? 1 : -1;
                }
              }
              this.visibleCount = Math.max(0, this.visibleCount);
              if (this.visibleCount > 0 && (typeof document === "undefined" || !document.hidden)) {
                this._startLoop();
              } else if (this.visibleCount === 0) {
                this._stopLoop();
              }
            },
            { threshold: 0.05, rootMargin: "24px" }
          )
        : null;
  }

  register(canvas, sceneId) {
    if (!canvas || this.destroyed) return;
    const dpr = Math.min(2, (typeof window !== "undefined" && window.devicePixelRatio) || 1);
    canvas.width = Math.round(VIRT_W * dpr);
    canvas.height = Math.round(VIRT_H * dpr);
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const isPix = PIXEL32_SCENES.has(sceneId);
    let pixCanvas = null;
    let pixCtx = null;
    if (isPix && typeof document !== "undefined") {
      pixCanvas = document.createElement("canvas");
      pixCanvas.width = PIX_W;
      pixCanvas.height = PIX_H;
      pixCtx = pixCanvas.getContext("2d", { alpha: false });
      if (pixCtx) pixCtx.imageSmoothingEnabled = false;
    }

    const rec = {
      canvas,
      ctx,
      dpr,
      isPix,
      isPainted: PAINTED_SCENES.has(sceneId),
      pixCanvas,
      pixCtx,
      sceneId,
      visible: !this.observer
    };
    this.items.set(canvas, rec);

    // Render 1 crisp static hero frame immediately so offscreen cards are never blank
    this._paintRecord(rec, this.time);

    if (this.observer) {
      this.observer.observe(canvas);
    } else {
      this.visibleCount += 1;
      this._startLoop();
    }
  }

  _paintRecord(rec, t) {
    const { ctx, canvas, dpr, isPix, isPainted, pixCanvas, pixCtx, sceneId } = rec;
    if (isPix && pixCtx && pixCanvas) {
      pixCtx.setTransform(1, 0, 0, 1, 0, 0);
      pixCtx.imageSmoothingEnabled = false;
      renderDioramaScene(pixCtx, PIX_W, PIX_H, sceneId, t);

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(pixCanvas, 0, 0, canvas.width, canvas.height);
    } else {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderDioramaScene(ctx, VIRT_W, VIRT_H, sceneId, t);
      if (isPainted) {
        drawPainterlyGrainOverlay(ctx, VIRT_W, VIRT_H, 0.14);
      }
    }

    // Subtle cinematic inner vignette
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const vg = ctx.createLinearGradient(0, canvas.height * 0.65, 0, canvas.height);
    vg.addColorStop(0, "rgba(2,6,23,0)");
    vg.addColorStop(1, "rgba(2,6,23,0.58)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, canvas.height * 0.65, canvas.width, canvas.height * 0.35);
  }

  _startLoop() {
    if (this.rafId || this.destroyed) return;
    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame(this._tickBound);
  }

  _stopLoop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  _onFrame(now) {
    if (this.destroyed) return;
    if ((typeof document !== "undefined" && document.hidden) || this.visibleCount <= 0) {
      this.rafId = 0;
      return;
    }
    const dt = Math.max(0.001, Math.min(0.05, (now - this.lastTs) / 1000));
    this.lastTs = now;
    this.time += dt;

    for (const rec of this.items.values()) {
      if (rec.visible) {
        this._paintRecord(rec, this.time);
      }
    }
    this.rafId = requestAnimationFrame(this._tickBound);
  }

  destroy() {
    this.destroyed = true;
    this._stopLoop();
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", this._onVisibilityChange);
    }
    this.items.clear();
    this.visibleCount = 0;
  }
}
