// Mode 46: Bluff & Bounty — CSS 3D Flipping Parchment Dossier Cards & Crimson Wax Seals
// Primary Engine: ENGINE_F_CSS3D_HYBRID (CSS 3D `preserve-3d` Dossier Cards + Canvas VFX)
// Fallback / Preview: ENGINE_E_CANVAS_ART (PAPERCRAFT_SHADOWTHEATER)
// Readability Surface: warm-parchment
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import { triggerMaterialFoley } from "../../audio/foley-synth.js?v=3";
import {
  drawCutPaperLayer,
  drawDiegeticBar,
  drawForegroundFrame,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  drawTexturedBevelPanel
} from "../../live-stage.js?v=7";

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const BOOK_COLS = ["#6e2430", "#2d4a52", "#8c5a2c", "#3b2a4a", "#a3463e", "#4a5a32", "#7a4a24"];
const TABLE_TOP = 178;

function buildShelf(x0, x1, seed) {
  const rnd = seededRand(seed);
  const books = [];
  for (let shelf = 0; shelf < 4; shelf += 1) {
    const baseY = 80 + shelf * 42;
    let x = x0 + 4;
    while (x < x1 - 8 && books.length < 80) {
      const w = 4 + Math.floor(rnd() * 5);
      const h = 24 + Math.floor(rnd() * 13);
      const gap = rnd() < 0.12 ? 5 : 0.6;
      books.push({
        x,
        y: baseY - h,
        w,
        h,
        col: BOOK_COLS[Math.floor(rnd() * BOOK_COLS.length)],
        band: rnd() < 0.55,
        lean: rnd() < 0.08 ? 0.12 : 0
      });
      x += w + gap;
    }
  }
  return books;
}

export function createMode() {
  let cssDossiers = null;
  let flipPulse = 0;

  // Pre-computed study geometry
  const shelfL = buildShelf(30, 124, 17);
  const shelfR = buildShelf(356, 450, 41);
  const coast = [];
  {
    const rnd = seededRand(7);
    for (let i = 0; i <= 18; i += 1) {
      const a = (i / 18) * Math.PI * 2;
      const rr = 1 + (rnd() - 0.5) * 0.45;
      coast.push([206 + Math.cos(a) * 34 * rr, 76 + Math.sin(a) * 18 * rr]);
    }
  }
  const isle = [[288, 64], [304, 58], [318, 66], [312, 80], [294, 82], [284, 74]];
  const pins = [[196, 66, "#c94a38"], [232, 84, "#c94a38"], [302, 70, "#e8b44c"], [262, 58, "#2d7a78"]];
  const motes = [];
  {
    const rnd = seededRand(99);
    for (let i = 0; i < 22; i += 1) {
      motes.push({ sx: rnd() - 0.5, sp: 8 + rnd() * 14, ph: rnd() * 10, r: 0.6 + rnd() * 0.9 });
    }
  }
  const cardX = [86, 188, 290, 392];

  function lampSwing(time) {
    return Math.sin(time * 0.9) * 0.2 + Math.sin(time * 2.3) * 0.03;
  }
  function lampPos(time) {
    const a = lampSwing(time);
    return [240 + Math.sin(a) * 38, 6 + Math.cos(a) * 38];
  }
  function candleFlicker(time, k) {
    return 0.75 + Math.sin(time * 11 + k * 2.1) * 0.12 + Math.sin(time * 23 + k) * 0.08;
  }

  function drawShelf(ctx, x0, x1, books) {
    drawTexturedBevelPanel(ctx, x0, 38, x1 - x0, 172, { baseColor: "#3a2218", textureId: "oak_wood", textureAlpha: 0.4, radius: 3, rivets: false });
    ctx.fillStyle = "#1e1216";
    ctx.fillRect(x0 + 4, 42, x1 - x0 - 8, 164);
    for (let i = 0; i < books.length; i += 1) {
      const b = books[i];
      ctx.save();
      if (b.lean) {
        ctx.translate(b.x, b.y + b.h);
        ctx.rotate(b.lean);
        ctx.translate(-b.x, -(b.y + b.h));
      }
      ctx.fillStyle = b.col;
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.fillStyle = "rgba(253, 246, 226, 0.14)";
      ctx.fillRect(b.x, b.y, 1, b.h);
      ctx.fillStyle = "rgba(20, 10, 16, 0.35)";
      ctx.fillRect(b.x + b.w - 1, b.y, 1, b.h);
      if (b.band) {
        ctx.fillStyle = "#c9963a";
        ctx.fillRect(b.x, b.y + 4, b.w, 1.4);
        ctx.fillRect(b.x, b.y + b.h - 6, b.w, 1.4);
      }
      ctx.restore();
    }
    ctx.fillStyle = "#5c3824";
    for (let s = 0; s < 4; s += 1) {
      const sy = 80 + s * 42;
      ctx.fillRect(x0 + 2, sy, x1 - x0 - 4, 4);
      ctx.fillStyle = "rgba(232, 180, 76, 0.22)";
      ctx.fillRect(x0 + 2, sy, x1 - x0 - 4, 1);
      ctx.fillStyle = "#5c3824";
    }
  }

  return {
    id: "bluff_bounty",
    name: "Bluff & Bounty",
    engine: "ENGINE_F_CSS3D_HYBRID",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "PAPERCRAFT_SHADOWTHEATER",
    readabilitySurface: "warm-parchment",
    primary: "#c94a38",
    accent: "#e8b44c",

    setupCss3D(domCtx) {
      const cards = [];
      const seals = [];
      for (let i = 0; i < 4; i += 1) {
        const leftPct = 17 + i * 22;
        const card = domCtx.createPlane({
          width: "16%",
          height: "38%",
          left: `${leftPct - 8}%`,
          top: "29%",
          tint: "#efe0c4",
          textureId: "washi_cardstock",
          border: "2px solid rgba(232, 180, 76, 0.9)"
        });
        const seal = domCtx.createPlane({
          width: "30px",
          height: "30px",
          left: `${leftPct}%`,
          top: "52%",
          tint: "#b82d38",
          textureId: "washi_cardstock",
          border: "2px solid rgba(232, 180, 76, 0.95)"
        });
        seal.style.marginLeft = "-15px";
        seal.style.marginTop = "-15px";
        seal.style.borderRadius = "50%";
        cards.push(card);
        seals.push(seal);
      }
      cssDossiers = { cards, seals };
    },

    onEventCss3D(ev) {
      if (ev.type === "wax_seal_truth" || ev.type === "dossier_filed") {
        flipPulse = 1.0;
      }
    },

    updateCss3D({ dt, time }) {
      if (flipPulse > 0) flipPulse = Math.max(0, flipPulse - dt * 1.4);
      if (!cssDossiers) return;

      cssDossiers.cards.forEach((card, idx) => {
        const hoverY = Math.sin(time * 2.2 + idx * 0.8) * 6;
        // Staggered hinge flip with a small overshoot as each dossier settles
        const local = Math.max(0, Math.min(1, flipPulse * 1.3 - idx * 0.1));
        const settle = local > 0 ? local * 180 + Math.sin(local * Math.PI) * 14 : 0;
        const rotY = Math.sin(time * 1.4 + idx) * 14 + settle;
        card.style.transform = `translateY(${hoverY.toFixed(1)}px) translateZ(24px) rotateY(${rotY.toFixed(1)}deg)`;
        cssDossiers.seals[idx].style.transform = `translateY(${hoverY.toFixed(1)}px) translateZ(34px) rotateY(${rotY.toFixed(1)}deg)`;
      });
    },

    onEvent(ev, stage) {
      if (ev.type === "dossier_filed" || ev.type === "wax_seal_truth" || ev.type === "cloche_lifted") {
        triggerMaterialFoley("silver_cloche");
        if (ev.pick === "pepper_trap") stage?.audio?.play?.("pepper_sizzle");
        else if (ev.pick === "golden_feast") stage?.audio?.play?.("feast_chime");
      } else if (ev.type === "tea_kettle_poured") {
        stage?.audio?.play?.("feast_chime");
      } else if (ev.type === "bluff_steal") {
        stage?.audio?.play?.("gavel_slam");
      }
    },
    step({ dt, vfx, H }) {
      if (Math.random() < dt * 5) vfx.spawnAmbientEmber(90 + Math.random() * 300, H - 30, { color: "#e8b44c" });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "PAPERCRAFT_SHADOWTHEATER", ["#1f1424", "#452436", "#8c4d3b"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      drawTexturedBevelPanel(ctx, 20, 28, W - 40, 186, { baseColor: "#4a2c20", textureId: "oak_wood", radius: 6 });
    },
    renderLayer2({ ctx, time, isPreview }) {
      // Detective study: bookshelves flanking a pinned bounty map wall
      drawShelf(ctx, 30, 124, shelfL);
      drawShelf(ctx, 356, 450, shelfR);

      drawTexturedBevelPanel(ctx, 138, 42, 204, 76, { baseColor: "#d9c194", litColor: "#efe0c4", textureId: "watercolor_paper", textureAlpha: 0.5, radius: 2, rivets: false });
      ctx.save();
      ctx.fillStyle = "rgba(45, 122, 120, 0.22)";
      ctx.fillRect(142, 46, 196, 68);
      ctx.fillStyle = "#c9a86c";
      ctx.strokeStyle = "#6e4a2c";
      ctx.lineWidth = 0.8;
      for (const poly of [coast, isle]) {
        ctx.beginPath();
        ctx.moveTo(poly[0][0], poly[0][1]);
        for (let i = 1; i < poly.length; i += 1) ctx.lineTo(poly[i][0], poly[i][1]);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      // Dashed smuggler route and compass rose
      ctx.setLineDash([3, 2]);
      ctx.strokeStyle = "rgba(140, 40, 44, 0.8)";
      ctx.beginPath();
      ctx.moveTo(196, 66);
      ctx.quadraticCurveTo(250, 100, 302, 70);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = "#6e4a2c";
      ctx.beginPath();
      ctx.moveTo(326, 92);
      ctx.lineTo(326, 108);
      ctx.moveTo(318, 100);
      ctx.lineTo(334, 100);
      ctx.stroke();
      ctx.fillStyle = "#8c2c30";
      ctx.beginPath();
      ctx.moveTo(326, 90);
      ctx.lineTo(328.5, 100);
      ctx.lineTo(323.5, 100);
      ctx.closePath();
      ctx.fill();

      // Red investigation string between pins (gently sagging)
      const sag = isPreview ? 0 : Math.sin(time * 1.2) * 1.2;
      ctx.strokeStyle = "rgba(184, 45, 56, 0.85)";
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(pins[0][0], pins[0][1]);
      for (let i = 1; i < pins.length; i += 1) {
        const mx = (pins[i - 1][0] + pins[i][0]) * 0.5;
        const my = (pins[i - 1][1] + pins[i][1]) * 0.5 + 4 + sag;
        ctx.quadraticCurveTo(mx, my, pins[i][0], pins[i][1]);
      }
      ctx.stroke();
      for (let i = 0; i < pins.length; i += 1) {
        ctx.fillStyle = "rgba(24, 14, 20, 0.35)";
        ctx.beginPath();
        ctx.arc(pins[i][0] + 1, pins[i][1] + 1.5, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pins[i][2];
        ctx.beginPath();
        ctx.arc(pins[i][0], pins[i][1], 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(253, 246, 226, 0.7)";
        ctx.fillRect(pins[i][0] - 0.8, pins[i][1] - 1, 0.9, 0.9);
      }

      // Wanted portrait frames (pure silhouettes, no lettering)
      for (const [fx, tilt] of [[146, -0.06], [314, 0.05]]) {
        ctx.save();
        ctx.translate(fx + 11, 62);
        ctx.rotate(tilt);
        ctx.fillStyle = "#efe0c4";
        ctx.fillRect(-11, -14, 22, 28);
        ctx.strokeStyle = "#8c5a2c";
        ctx.lineWidth = 1;
        ctx.strokeRect(-11, -14, 22, 28);
        ctx.fillStyle = "#3b242c";
        ctx.beginPath();
        ctx.arc(0, -3, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-9, 12);
        ctx.quadraticCurveTo(0, 0, 9, 12);
        ctx.fill();
        ctx.fillStyle = "#3b242c";
        ctx.fillRect(-6, -9, 12, 2);
        ctx.fillStyle = "#b82d38";
        ctx.beginPath();
        ctx.arc(0, -13, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    },
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 0, 240, H, 60, 250, "#faeed7", 0.18);
    },
    renderLayer4({ ctx, glowCtx, time, isPreview }) {
      // Shelf-top candles with flickering flames and curling smoke
      const candles = [[44, 0], [108, 1], [372, 2], [436, 3]];
      for (let i = 0; i < candles.length; i += 1) {
        const [cx, k] = candles[i];
        const fl = candleFlicker(time, k);
        ctx.fillStyle = "#e6d2a8";
        ctx.fillRect(cx - 2.5, 30, 5, 9);
        ctx.fillStyle = "rgba(140, 90, 44, 0.45)";
        ctx.fillRect(cx + 1, 30, 1.5, 9);
        ctx.fillStyle = "#8c5a2c";
        ctx.fillRect(cx - 4, 38, 8, 2);
        const lean = Math.sin(time * 3 + k) * 0.8;
        ctx.fillStyle = "#f2b866";
        ctx.beginPath();
        ctx.moveTo(cx - 1.8, 30);
        ctx.quadraticCurveTo(cx + lean, 30 - 7 * fl, cx + lean * 1.4, 30 - 8 * fl);
        ctx.quadraticCurveTo(cx + lean, 30 - 4 * fl, cx + 1.8, 30);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#fdf6e2";
        ctx.beginPath();
        ctx.ellipse(cx + lean * 0.4, 28, 0.8, 1.8 * fl, 0, 0, Math.PI * 2);
        ctx.fill();
        if (glowCtx) {
          glowCtx.fillStyle = `rgba(242, 184, 102, ${(0.32 * fl).toFixed(3)})`;
          glowCtx.beginPath();
          glowCtx.arc(cx, 27, 9 + fl * 4, 0, Math.PI * 2);
          glowCtx.fill();
        }
        if (!isPreview) {
          ctx.strokeStyle = "rgba(214, 196, 170, 0.16)";
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(cx + lean * 1.4, 21);
          for (let s = 1; s <= 4; s += 1) {
            ctx.lineTo(cx + Math.sin(time * 1.6 + s * 1.3 + k) * (1.5 + s), 21 - s * 4);
          }
          ctx.stroke();
        }
      }

      // Swaying brass oil lamp on a chain
      const [lx, ly] = lampPos(time);
      ctx.strokeStyle = "#6e4a2c";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(240, 0);
      ctx.lineTo(lx, ly - 6);
      ctx.stroke();
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(-lampSwing(time));
      ctx.fillStyle = "#8c6428";
      ctx.beginPath();
      ctx.moveTo(-4, -6);
      ctx.lineTo(4, -6);
      ctx.lineTo(12, 3);
      ctx.lineTo(-12, 3);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#e8b44c";
      ctx.fillRect(-12, 2, 24, 1.4);
      ctx.fillStyle = "rgba(250, 238, 215, 0.85)";
      ctx.beginPath();
      ctx.ellipse(0, 6, 6, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      if (glowCtx) {
        glowCtx.fillStyle = "rgba(250, 226, 170, 0.4)";
        glowCtx.beginPath();
        glowCtx.arc(lx, ly + 6, 18, 0, Math.PI * 2);
        glowCtx.fill();
      }

      // Dust motes drifting up through the lamp light
      const count = isPreview ? 8 : motes.length;
      for (let i = 0; i < count; i += 1) {
        const m = motes[i];
        const life = ((time * m.sp + m.ph * 17) % 170) / 170;
        const my = 206 - life * 170;
        const spread = 20 + (my / 210) * 120;
        const mx = lx + m.sx * spread * 2 + Math.sin(time * 0.8 + m.ph) * 6;
        const a = Math.sin(life * Math.PI) * (0.35 + 0.25 * Math.sin(time * 3 + m.ph));
        ctx.fillStyle = `rgba(250, 230, 180, ${Math.max(0, a).toFixed(3)})`;
        ctx.fillRect(mx, my, m.r, m.r);
      }
    },
    renderLayer5({ ctx, W, H, time }) {
      // Green baize dossier table with brass trim
      const top = TABLE_TOP;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(34, top);
      ctx.lineTo(W - 34, top);
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      const felt = ctx.createLinearGradient(0, top, 0, H);
      felt.addColorStop(0, "#2f4a3a");
      felt.addColorStop(0.5, "#23392f");
      felt.addColorStop(1, "#162620");
      ctx.fillStyle = felt;
      ctx.fill();
      ctx.clip();
      // Felt nap and lamp pool
      ctx.strokeStyle = "rgba(120, 170, 140, 0.06)";
      ctx.lineWidth = 1;
      for (let y = top + 4; y < H; y += 5) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y + 2);
        ctx.stroke();
      }
      const [lx] = lampPos(time);
      const pool = ctx.createRadialGradient(lx, top + 22, 4, lx, top + 22, 150);
      pool.addColorStop(0, "rgba(250, 226, 170, 0.18)");
      pool.addColorStop(1, "rgba(250, 226, 170, 0)");
      ctx.fillStyle = pool;
      ctx.fillRect(0, top, W, H - top);
      ctx.restore();

      // Brass rail with rim highlight and corner caps
      ctx.strokeStyle = "#8c6428";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, H - 1);
      ctx.lineTo(34, top);
      ctx.lineTo(W - 34, top);
      ctx.lineTo(W, H - 1);
      ctx.stroke();
      ctx.strokeStyle = "#f2cf7a";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(34, top - 1.5);
      ctx.lineTo(W - 34, top - 1.5);
      ctx.stroke();
      for (const cx of [34, W - 34]) {
        ctx.fillStyle = "#c9963a";
        ctx.beginPath();
        ctx.arc(cx, top, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fdf6e2";
        ctx.fillRect(cx - 1.5, top - 2.5, 1.4, 1.4);
      }

      // Bounty coin stacks
      for (const [sx, n] of [[52, 5], [64, 3], [418, 6], [430, 4]]) {
        for (let c = 0; c < n; c += 1) {
          const cy = 214 - c * 2.4;
          ctx.fillStyle = "#a87a2e";
          ctx.beginPath();
          ctx.ellipse(sx, cy + 1, 6, 2.4, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = c === n - 1 ? "#f2cf7a" : "#e8b44c";
          ctx.beginPath();
          ctx.ellipse(sx, cy, 6, 2.2, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Inkwell with quill
      ctx.fillStyle = "#1e1a2c";
      ctx.beginPath();
      ctx.ellipse(70, 230, 7, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(64, 222, 12, 8);
      ctx.fillStyle = "#c9963a";
      ctx.fillRect(66, 220, 8, 2);
      ctx.strokeStyle = "#efe0c4";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(71, 221);
      ctx.lineTo(84, 198);
      ctx.stroke();
      ctx.fillStyle = "#efe0c4";
      ctx.beginPath();
      ctx.moveTo(84, 198);
      ctx.quadraticCurveTo(90, 204, 78, 212);
      ctx.quadraticCurveTo(80, 204, 84, 198);
      ctx.fill();

      // Magnifying glass
      ctx.strokeStyle = "#5c3824";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(412, 228);
      ctx.lineTo(424, 236);
      ctx.stroke();
      ctx.strokeStyle = "#c9963a";
      ctx.lineWidth = 1.6;
      ctx.fillStyle = "rgba(190, 220, 214, 0.25)";
      ctx.beginPath();
      ctx.ellipse(404, 222, 9, 6, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "rgba(253, 246, 226, 0.5)";
      ctx.fillRect(399, 219, 3, 1);

      // Wax stick and stamped seal blots
      ctx.fillStyle = "#b82d38";
      ctx.save();
      ctx.translate(140, 226);
      ctx.rotate(-0.25);
      ctx.fillRect(-12, -2, 24, 4);
      ctx.fillStyle = "#e05a50";
      ctx.fillRect(-12, -2, 24, 1);
      ctx.restore();
      ctx.fillStyle = "#a3242e";
      ctx.beginPath();
      ctx.ellipse(344, 226, 6, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#e8b44c";
      ctx.lineWidth = 0.6;
      ctx.stroke();
    },
    renderLayer6({ ctx, time, H, isPreview, drawScanlineReflection }) {
      const top = TABLE_TOP;
      const [lx] = lampPos(time);

      // Varnished table-edge mirror of the hovering dossiers
      if (!isPreview && typeof drawScanlineReflection === "function") {
        drawScanlineReflection(top + 2, Math.min(34, H - top - 2), 0.18, 0.7, (r) => {
          for (let i = 0; i < 4; i += 1) {
            const cx = cardX[i];
            const cy = 128 + Math.sin(time * 2.2 + i) * 3;
            r.fillStyle = "#efe0c4";
            r.fillRect(cx - 38, cy - 48, 76, 96);
            r.fillStyle = "#b82d38";
            r.beginPath();
            r.arc(cx, cy + 16, 11, 0, Math.PI * 2);
            r.fill();
          }
        });
      }

      // Cast shadows from the swinging lamp, skewed away from the light
      ctx.save();
      ctx.fillStyle = "rgba(14, 20, 18, 0.32)";
      for (let i = 0; i < 4; i += 1) {
        const cx = cardX[i];
        const lift = Math.sin(time * 2.2 + i) * 3;
        const off = (cx - lx) * 0.14;
        const len = 14 + lift;
        ctx.beginPath();
        ctx.moveTo(cx - 36 + off * 0.3, top + 3);
        ctx.lineTo(cx + 36 + off * 0.3, top + 3);
        ctx.lineTo(cx + 30 + off * 1.6, top + 3 + len);
        ctx.lineTo(cx - 30 + off * 1.6, top + 3 + len);
        ctx.closePath();
        ctx.fill();
      }
      // Contact shadows under coin stacks, inkwell, magnifier
      ctx.fillStyle = "rgba(14, 20, 18, 0.4)";
      for (const [sx, sy, rx] of [[54, 217.5, 8], [66, 217.5, 7], [420, 217.5, 8], [432, 217.5, 7], [72, 233, 9], [406, 231, 9]]) {
        ctx.beginPath();
        ctx.ellipse(sx + (sx - lx) * 0.02, sy, rx, 2.4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      for (let i = 0; i < 4; i += 1) {
        const cx = 86 + i * 102;
        const cy = 128 + Math.sin(time * 2.2 + i) * 3;
        drawCutPaperLayer(
          ctx,
          [[cx - 38, cy - 48], [cx + 38, cy - 48], [cx + 38, cy + 48], [cx - 38, cy + 48]],
          { fill: "#efe0c4", creaseSplit: false, elevation: 5, foilEdge: true }
        );
        ctx.fillStyle = "#b82d38";
        ctx.beginPath();
        ctx.arc(cx, cy + 16, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#e8b44c";
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.fillStyle = "#3b242c";
        ctx.fillRect(cx - 24, cy - 28, 48, 3);
        ctx.fillRect(cx - 24, cy - 18, 38, 3);
        ctx.fillRect(cx - 24, cy - 8, 42, 3);
      }

      const pool = Number(modeState.bounty_pool) || 150;
      drawDiegeticBar(ctx, glowCtx, {
        x: 96,
        y: 242,
        w: 288,
        h: 13,
        ratio: Math.min(1, pool / 300),
        colorA: "#c94a38",
        colorB: "#e8b44c",
        label: "BLUFFER BOUNTY POT",
        valueText: `${pool} COINS`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#1a1020", 0.22);
      addLight(240, 128, 150, "#faeed7", 0.8, 0.04);
    }
  };
}
