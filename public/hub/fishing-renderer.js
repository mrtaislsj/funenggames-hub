/**
 * Fishing Zone 32-Bit Canvas Renderer & Living Biome Compositor
 * -------------------------------------------------------------
 * Strict rendering rules:
 * - 100% HTML5 <canvas> gameplay rendering with ctx.imageSmoothingEnabled = false
 * - Zero Unicode emojis and zero SVG elements anywhere
 * - devicePixelRatio strictly capped at 2 for locked 60 FPS on classroom iPads
 * - Offscreen static layer caching per biome (rebuilt only on biome change / image load)
 * - 5 living parallax biomes driven by the 80-node spring-damper wave mesh
 * - Distinct 32-bit sprites for all 3 Mega Store Rod Tiers + articulated 2-arm IK angler
 * - Re-engineered cast visuals: trajectory arc, C-load whip streak, 18-node unfurling wave line,
 *   spool-peel glints, crown splash, and 3 concentric ripples
 * - 100% Canvas HIT! shockwave badge, green-zone tension gauge, 0.35x breach, and catch reveal banner
 */

import { STAGE_W, STAGE_H, clamp, lerp } from "./fishing-physics.js";

function drawPixelLine(ctx, x0, y0, x1, y1, color, size = 1) {
  let ix0 = Math.round(x0);
  let iy0 = Math.round(y0);
  const ix1 = Math.round(x1);
  const iy1 = Math.round(y1);
  const dx = Math.abs(ix1 - ix0);
  const dy = Math.abs(iy1 - iy0);
  const sx = ix0 < ix1 ? 1 : -1;
  const sy = iy0 < iy1 ? 1 : -1;
  let err = dx - dy;
  const offset = size > 1 ? -Math.floor(size / 2) : 0;

  ctx.fillStyle = color;
  let guard = 0;
  while (guard < 600) {
    guard += 1;
    ctx.fillRect(ix0 + offset, iy0 + offset, size, size);
    if (ix0 === ix1 && iy0 === iy1) break;
    const e2 = err * 2;
    if (e2 > -dy) {
      err -= dy;
      ix0 += sx;
    }
    if (e2 < dx) {
      err += dx;
      iy0 += sy;
    }
  }
}

function drawPixelStar(ctx, cx, cy, r, color) {
  const x = Math.round(cx);
  const y = Math.round(cy);
  const rad = Math.max(1, Math.round(r));
  ctx.fillStyle = color;
  ctx.fillRect(x - rad, y, rad * 2 + 1, 1);
  ctx.fillRect(x, y - rad, 1, rad * 2 + 1);
  if (rad >= 2) {
    ctx.fillRect(x - 1, y - 1, 3, 3);
  }
}

function wrapCanvasText(ctx, text, maxWidth) {
  const words = String(text || "").split(/\s+/).filter(Boolean);
  const lines = [];
  let current = "";
  for (let i = 0; i < words.length; i += 1) {
    const candidate = current ? `${current} ${words[i]}` : words[i];
    if (ctx.measureText(candidate).width <= maxWidth || !current) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Paints crisp 32-bit pixel mini-icons onto small HUD/Lobby <canvas> elements
 * so zero Unicode emojis or SVG elements are needed anywhere in the module.
 */
export function paintFishingPixelIcon(cvs, kind = "rod") {
  if (!cvs) return;
  const ctx = cvs.getContext("2d");
  if (!ctx) return;
  const w = cvs.width || 16;
  const h = cvs.height || 16;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, w, h);

  if (kind === "clock") {
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(2, 2, 12, 12);
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(3, 3, 10, 10);
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(4, 4, 8, 8);
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(7, 5, 2, 4);
    ctx.fillRect(7, 8, 4, 2);
  } else if (kind === "fish") {
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(4, 5, 7, 6);
    ctx.fillRect(3, 6, 9, 4);
    ctx.fillRect(11, 5, 3, 2);
    ctx.fillRect(11, 9, 3, 2);
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(5, 7, 1, 1);
  } else if (kind === "sound_on") {
    ctx.fillStyle = "#4ade80";
    ctx.fillRect(2, 6, 3, 4);
    ctx.fillRect(5, 4, 3, 8);
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(10, 5, 1, 6);
    ctx.fillRect(12, 3, 1, 10);
  } else if (kind === "sound_off") {
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(2, 6, 3, 4);
    ctx.fillRect(5, 4, 3, 8);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(10, 5, 4, 2);
    ctx.fillRect(10, 9, 4, 2);
  } else {
    // rod
    drawPixelLine(ctx, 2, 13, 13, 2, "#fbbf24", 2);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(12, 9, 3, 3);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(12, 11, 3, 2);
  }
}

export function createFishingStageRenderer({ onWaterDrip } = {}) {
  const imageCache = new Map();

  // Offscreen static backdrop cache (480x240)
  let staticCacheCanvas = null;
  let staticCacheKey = "";

  // Offscreen integer 32-bit pixel world buffer (480x240)
  let worldBuffer = null;

  // Interactive Canvas hit-box for Result screen "CAST LINE AGAIN" button (in normalized 0..1 coords)
  let resultActionRect = null;

  // Biome ambient entity pools
  let ambientBiomeId = "";
  let driftingMotes = [];
  let floatingPetals = [];
  let egrets = [];
  let caveDrips = [];

  function loadImg(src) {
    if (!src) return null;
    if (imageCache.has(src)) return imageCache.get(src);
    if (typeof Image === "undefined") return null;
    const img = new Image();
    img.src = src;
    imageCache.set(src, img);
    return img;
  }

  function ensureOffscreenCanvases() {
    if (typeof document === "undefined") return false;
    if (!staticCacheCanvas) {
      staticCacheCanvas = document.createElement("canvas");
      staticCacheCanvas.width = STAGE_W;
      staticCacheCanvas.height = STAGE_H;
    }
    if (!worldBuffer) {
      worldBuffer = document.createElement("canvas");
      worldBuffer.width = STAGE_W;
      worldBuffer.height = STAGE_H;
    }
    return true;
  }

  function initBiomeEntities(biome, waterLinePx) {
    ambientBiomeId = biome;
    floatingPetals = [];
    caveDrips = [];

    driftingMotes = Array.from({ length: 22 }, (_, i) => ({
      x: (i / 22) * STAGE_W + Math.random() * 18,
      y: Math.random() * (waterLinePx + 18),
      vx: biome === "sakura" ? -12 - Math.random() * 10 : (Math.random() - 0.35) * 14,
      vy:
        biome === "grotto" || biome === "night_sea"
          ? (Math.random() - 0.5) * 8
          : 9 + Math.random() * 13,
      phase: Math.random() * Math.PI * 2,
      size: i % 3 === 0 ? 3 : 2
    }));

    if (biome === "mangrove") {
      egrets = [
        { x: 140, y: 34, speed: 14, flapPhase: 0, scale: 1 },
        { x: 122, y: 41, speed: 13.5, flapPhase: 1.4, scale: 0.85 },
        { x: 310, y: 28, speed: -11, flapPhase: 2.7, scale: 0.8 }
      ];
    } else {
      egrets = [];
    }

    if (biome === "grotto") {
      const dripXs = [132, 214, 298, 386, 434];
      caveDrips = dripXs.map((dx, idx) => ({
        x: dx,
        startY: 14 + (idx % 3) * 8,
        y: 14 + (idx % 3) * 8,
        vy: 0,
        falling: false,
        cooldown: 0.4 + idx * 0.65
      }));
    }
  }

  /**
   * Builds (or returns cached) offscreen static 32-bit layer for the active biome:
   * backdrop PNG + static underwater stones / distant bridge / mangrove horizon / coral base.
   */
  function getStaticBiomeCanvas(loc) {
    if (!ensureOffscreenCanvases()) return null;
    const bgImg = loc?.image ? loadImg(loc.image) : null;
    const imgReady = Boolean(bgImg && bgImg.complete && bgImg.naturalWidth > 0);
    const key = `${loc?.id || "default"}:${imgReady ? "img1" : "img0"}`;
    if (staticCacheKey === key) return staticCacheCanvas;

    staticCacheKey = key;
    const sctx = staticCacheCanvas.getContext("2d");
    sctx.imageSmoothingEnabled = false;
    sctx.clearRect(0, 0, STAGE_W, STAGE_H);

    const waterY = Math.floor(STAGE_H * (loc?.waterLineY || 0.62));
    const biome = loc?.biome || "creek";

    if (imgReady) {
      sctx.drawImage(bgImg, 0, 0, STAGE_W, STAGE_H);
    } else {
      // Crisp 32-bit procedural fallback palette while PNG loads
      sctx.fillStyle =
        biome === "night_sea"
          ? "#071326"
          : biome === "grotto"
            ? "#130f2e"
            : biome === "mangrove"
              ? "#451a03"
              : biome === "sakura"
                ? "#1e293b"
                : "#064e3b";
      sctx.fillRect(0, 0, STAGE_W, waterY);
      sctx.fillStyle = loc?.waterTint || "#0c2d48";
      sctx.fillRect(0, waterY, STAGE_W, STAGE_H - waterY);
    }

    // Layer static crisp 32-bit biome details onto cached canvas (zero per-frame cost!)
    if (biome === "creek") {
      // Dappled underwater river stones along the emerald streambed
      const stones = [
        [124, waterY + 26, 16, 7],
        [156, waterY + 42, 22, 9],
        [204, waterY + 30, 14, 6],
        [248, waterY + 54, 24, 9],
        [302, waterY + 35, 18, 7],
        [356, waterY + 48, 20, 8],
        [412, waterY + 28, 15, 6]
      ];
      sctx.save();
      sctx.globalAlpha = 0.28;
      stones.forEach(([sx, sy, sw, sh]) => {
        sctx.fillStyle = "#052e16";
        sctx.fillRect(sx, sy, sw, sh);
        sctx.fillStyle = "#34d399";
        sctx.fillRect(sx + 2, sy + 1, sw - 5, 2);
      });
      sctx.restore();
    } else if (biome === "sakura") {
      // Arched red imperial garden bridge silhouette in mid-far distance
      const bx = 286;
      const by = waterY - 12;
      sctx.save();
      sctx.globalAlpha = 0.85;
      for (let dx = -44; dx <= 44; dx += 2) {
        const arch = Math.round(Math.pow(dx / 44, 2) * 11);
        const py = by + arch;
        sctx.fillStyle = "#991b1b";
        sctx.fillRect(bx + dx, py, 2, 5);
        sctx.fillStyle = "#ef4444";
        sctx.fillRect(bx + dx, py - 2, 2, 2);
        if (dx % 10 === 0) {
          sctx.fillStyle = "#7f1d1d";
          sctx.fillRect(bx + dx, py - 6, 2, 5);
          sctx.fillStyle = "#fbbf24";
          sctx.fillRect(bx + dx, py - 7, 2, 1);
        }
      }
      sctx.restore();

      // Static carved stone lantern pedestals on far & near bank
      const lanterns = [
        [168, waterY - 18],
        [392, waterY - 16]
      ];
      lanterns.forEach(([lx, ly]) => {
        sctx.fillStyle = "#334155";
        sctx.fillRect(lx - 4, ly + 8, 9, 10);
        sctx.fillRect(lx - 6, ly, 13, 3);
        sctx.fillStyle = "#475569";
        sctx.fillRect(lx - 4, ly + 3, 9, 6);
        sctx.fillRect(lx - 3, ly - 3, 7, 3);
      });
    } else if (biome === "night_sea") {
      // Distant Sai Kung headland lighthouse tower silhouette
      const lx = 398;
      const ly = waterY - 30;
      sctx.fillStyle = "#0f172a";
      sctx.fillRect(lx - 4, ly + 6, 8, 24);
      sctx.fillStyle = "#e2e8f0";
      sctx.fillRect(lx - 3, ly + 8, 6, 20);
      sctx.fillStyle = "#ef4444";
      sctx.fillRect(lx - 3, ly + 13, 6, 4);
      sctx.fillRect(lx - 3, ly + 21, 6, 4);
      sctx.fillStyle = "#fef08a";
      sctx.fillRect(lx - 3, ly + 3, 6, 5);
    } else if (biome === "grotto") {
      // Hanging ceiling stalactite formations & faceted cave crystals
      const stalactites = [132, 174, 214, 260, 298, 344, 386, 434];
      stalactites.forEach((sx, idx) => {
        const h = 12 + (idx % 3) * 7;
        sctx.fillStyle = "#1e1b4b";
        sctx.fillRect(sx - 4, 0, 8, Math.floor(h * 0.5));
        sctx.fillRect(sx - 2, Math.floor(h * 0.5), 4, Math.floor(h * 0.35));
        sctx.fillRect(sx - 1, Math.floor(h * 0.85), 2, Math.ceil(h * 0.2));
        sctx.fillStyle = idx % 2 === 0 ? "#22d3ee" : "#c084fc";
        sctx.fillRect(sx - 1, Math.floor(h * 0.4), 2, 4);
      });
    }

    return staticCacheCanvas;
  }

  /**
   * Renders the 5 biome-specific living parallax animations & spring-wave water surface.
   */
  function drawLivingBiomeAndWater(pctx, world, waveMesh, loc, dt) {
    const t = world.time;
    const biome = loc?.biome || "creek";
    const waterY = world.waterLinePx;
    const highlight = loc?.waterHighlight || "#7dd3fc";

    if (ambientBiomeId !== biome) {
      initBiomeEntities(biome, waterY);
    }

    // -----------------------------------------------------------------
    // A. BIOME SKY / HORIZON / BANK PARALLAX BEFORE WATER SURFACE
    // -----------------------------------------------------------------
    if (biome === "creek") {
      // Swaying segmented bamboo stalks on left & right creek banks
      const stalks = [
        { x: 18, base: waterY + 12, h: 112, phase: 0.2, dir: 1 },
        { x: 32, base: waterY + 8, h: 96, phase: 1.1, dir: 1 },
        { x: 454, base: waterY + 10, h: 108, phase: 0.7, dir: -1 },
        { x: 468, base: waterY + 16, h: 120, phase: 1.8, dir: -1 }
      ];
      stalks.forEach((st) => {
        const sway = Math.sin(t * 1.7 + st.phase) * 4.5;
        const segs = 6;
        let px = st.x;
        let py = st.base;
        for (let s = 1; s <= segs; s += 1) {
          const u = s / segs;
          const nx = Math.round(st.x + sway * u * u);
          const ny = Math.round(st.base - st.h * u);
          drawPixelLine(pctx, px, py, nx, ny, "#15803d", 3);
          drawPixelLine(pctx, px - 1, py, nx - 1, ny, "#4ade80", 1);
          // Bamboo culm node ring & fluttering leaf cluster
          pctx.fillStyle = "#bbf7d0";
          pctx.fillRect(nx - 2, ny, 4, 1);
          if (s >= 3) {
            const leafSway = Math.round(Math.sin(t * 3.1 + s + st.phase) * 2);
            pctx.fillStyle = "#22c55e";
            pctx.fillRect(nx + st.dir * 2, ny + leafSway, st.dir * 7, 2);
            pctx.fillStyle = "#86efac";
            pctx.fillRect(nx + st.dir * 3, ny + 2 + leafSway, st.dir * 5, 1);
          }
          px = nx;
          py = ny;
        }
      });
    } else if (biome === "sakura") {
      // Warm flickering stone lantern cores + wave-sheared mirror water reflections
      const lanterns = [
        [168, waterY - 18],
        [392, waterY - 16]
      ];
      const flicker = 0.78 + 0.22 * Math.sin(t * 7.5) * Math.cos(t * 11.3);
      lanterns.forEach(([lx, ly]) => {
        pctx.fillStyle = "#fef08a";
        pctx.fillRect(lx - 2, ly + 4, 5, 4);
        pctx.save();
        pctx.globalAlpha = 0.25 * flicker;
        pctx.fillStyle = "#fb923c";
        pctx.fillRect(lx - 7, ly - 1, 15, 14);
        pctx.restore();

        // Reflected lantern shimmer modulated by live spring-wave height!
        const wH = waveMesh.sampleHeight(lx / STAGE_W);
        for (let ry = 0; ry < 18; ry += 2) {
          const shear = Math.round(Math.sin(t * 3.4 + ry * 0.6) * (1.2 + Math.abs(wH) * 0.45));
          pctx.fillStyle = ry % 4 === 0 ? "#fde047" : "#fb7185";
          pctx.globalAlpha = (0.42 - ry * 0.02) * flicker;
          pctx.fillRect(lx - 3 + shear, waterY + 4 + ry, 6 - Math.floor(ry * 0.2), 1);
        }
        pctx.globalAlpha = 1;
      });
    } else if (biome === "mangrove") {
      // Distant white egrets gliding gracefully across the golden horizon
      egrets.forEach((eg) => {
        eg.x += eg.speed * dt;
        eg.flapPhase += 4.2 * dt;
        if (eg.speed > 0 && eg.x > STAGE_W + 24) eg.x = -24;
        if (eg.speed < 0 && eg.x < -24) eg.x = STAGE_W + 24;
        const ex = Math.round(eg.x);
        const ey = Math.round(eg.y + Math.sin(eg.flapPhase) * 1.4);
        const wingY = Math.round(Math.sin(eg.flapPhase) * 3);
        const dir = eg.speed >= 0 ? 1 : -1;
        pctx.fillStyle = "#fffbeb";
        pctx.fillRect(ex - 3, ey, 6, 2);
        pctx.fillRect(ex + dir * 3, ey - 1, 2, 1);
        pctx.fillStyle = "#fde68a";
        pctx.fillRect(ex + dir * 5, ey - 1, 2, 1);
        drawPixelLine(pctx, ex, ey, ex - dir * 2, ey - 2 + wingY, "#ffffff", 1);
        drawPixelLine(pctx, ex + 1, ey, ex + dir * 2, ey - 2 - wingY, "#f1f5f9", 1);
      });

      // Swaying mangrove prop roots arching into the tidal flats
      const rootClusters = [92, 430];
      rootClusters.forEach((rx, idx) => {
        const sway = Math.sin(t * 1.4 + idx) * 1.5;
        for (let r = -2; r <= 2; r += 1) {
          const topX = rx + r * 4 + sway;
          const topY = waterY - 14 + Math.abs(r) * 2;
          const botX = rx + r * 9;
          const botY = waterY + 6;
          drawPixelLine(pctx, topX, topY, botX, botY, "#451a03", 2);
          drawPixelLine(pctx, topX, topY, botX - 1, botY, "#92400e", 1);
        }
      });
    } else if (biome === "night_sea") {
      // Twinkling distant Sai Kung harbor lights
      const lights = [
        [128, waterY - 6, "#fef08a"],
        [156, waterY - 8, "#38bdf8"],
        [198, waterY - 5, "#fb7185"],
        [242, waterY - 7, "#fef08a"],
        [285, waterY - 6, "#4ade80"],
        [334, waterY - 8, "#fde047"]
      ];
      lights.forEach(([hx, hy, col], i) => {
        const twinkle = 0.4 + 0.6 * Math.max(0, Math.sin(t * 3.2 + i * 1.9));
        pctx.globalAlpha = twinkle;
        pctx.fillStyle = col;
        pctx.fillRect(hx, hy, 2, 2);
        // Reflection speck on twilight swell
        pctx.globalAlpha = twinkle * 0.35;
        pctx.fillRect(hx, waterY + 5 + (i % 3) * 3, 2, 1);
      });
      pctx.globalAlpha = 1;

      // Sweeping additive lighthouse searchlight beam (globalCompositeOperation = 'lighter')
      const lx = 398;
      const ly = waterY - 25;
      const sweep = Math.sin(t * 0.62);
      const beamEndX = 210 + sweep * 155;
      const beamEndY = waterY + 14;
      pctx.save();
      pctx.globalCompositeOperation = "lighter";
      const grad = pctx.createLinearGradient(lx, ly, beamEndX, beamEndY);
      grad.addColorStop(0, "rgba(254, 240, 138, 0.34)");
      grad.addColorStop(0.5, "rgba(56, 189, 248, 0.14)");
      grad.addColorStop(1, "rgba(56, 189, 248, 0.0)");
      pctx.fillStyle = grad;
      pctx.beginPath();
      pctx.moveTo(lx, ly);
      pctx.lineTo(beamEndX - 34, beamEndY);
      pctx.lineTo(beamEndX + 34, beamEndY);
      pctx.closePath();
      pctx.fill();
      pctx.restore();
    }

    // -----------------------------------------------------------------
    // B. 80-NODE SPRING-DAMPER WAVE SURFACE & BIOME UNDERWATER FX
    // -----------------------------------------------------------------
    if (biome === "creek") {
      // Clear emerald water caustics shimmering across riverbed
      pctx.save();
      pctx.fillStyle = "#6ee7b7";
      for (let c = 0; c < 18; c += 1) {
        const cx = ((c * 31 + Math.sin(t * 1.5 + c) * 14) % (STAGE_W - 24)) + 12;
        const cy = waterY + 12 + ((c * 17) % Math.max(16, STAGE_H - waterY - 18));
        const wH = waveMesh.sampleHeight(cx / STAGE_W);
        const len = 5 + Math.floor((Math.sin(t * 2.6 + c * 1.3) + 1) * 4);
        pctx.globalAlpha = 0.14 + 0.1 * Math.sin(t * 3.2 + c);
        pctx.fillRect(Math.round(cx + wH * 0.8), Math.round(cy), len, 1);
        pctx.fillRect(Math.round(cx + 2 - wH * 0.5), Math.round(cy + 2), Math.max(2, len - 3), 1);
      }
      pctx.restore();
    } else if (biome === "mangrove") {
      // Golden-hour sunset reflections shimmering across tidal mudflat channels
      pctx.save();
      for (let band = 0; band < 14; band += 1) {
        const by = waterY + 6 + band * 5;
        if (by >= STAGE_H - 4) break;
        const spreadW = 56 - band * 2.4;
        const center = STAGE_W * 0.58;
        const wH = waveMesh.sampleHeight((center + (band % 3) * 12) / STAGE_W);
        const shift = Math.sin(t * 2.4 + band * 0.85) * 6 + wH * 1.6;
        pctx.fillStyle = band % 2 === 0 ? "#fde047" : "#fb923c";
        pctx.globalAlpha = 0.34 - band * 0.018;
        pctx.fillRect(Math.round(center - spreadW * 0.5 + shift), by, Math.max(6, Math.round(spreadW)), 2);
      }
      pctx.restore();
    } else if (biome === "grotto") {
      // Pulsing cyan/violet bioluminescent coral clusters beneath the surface + crystal reflections
      const corals = [
        [138, waterY + 34, "#22d3ee"],
        [206, waterY + 48, "#c084fc"],
        [284, waterY + 38, "#f472b6"],
        [358, waterY + 52, "#22d3ee"],
        [418, waterY + 32, "#a855f7"]
      ];
      corals.forEach(([cx, cy, col], idx) => {
        if (cy >= STAGE_H - 6) return;
        const pulse = 0.35 + 0.35 * Math.sin(t * 2.4 + idx * 1.4);
        const wH = waveMesh.sampleHeight(cx / STAGE_W);
        const rx = Math.round(cx + wH * 0.5);
        pctx.save();
        pctx.globalAlpha = pulse;
        pctx.fillStyle = col;
        pctx.fillRect(rx - 4, cy, 9, 3);
        pctx.fillRect(rx - 6, cy - 3, 3, 4);
        pctx.fillRect(rx - 1, cy - 5, 3, 5);
        pctx.fillRect(rx + 4, cy - 3, 3, 4);
        // Crystal shimmer line right above coral
        pctx.fillStyle = "#e0f2fe";
        pctx.fillRect(rx - 3, waterY + 4 + (idx % 4) * 3, 6, 1);
        pctx.restore();
      });

      // Shimmering stalactite water drips falling and disturbing the real 80-node spring-wave mesh!
      caveDrips.forEach((dr) => {
        if (!dr.falling) {
          dr.cooldown -= dt;
          // Growing droplet glint on stalactite tip
          if (dr.cooldown < 0.35) {
            pctx.fillStyle = "#67e8f9";
            pctx.fillRect(dr.x, dr.startY, 2, 2);
          }
          if (dr.cooldown <= 0) {
            dr.falling = true;
            dr.y = dr.startY;
            dr.vy = 18;
          }
        } else {
          dr.vy += 240 * dt;
          dr.y += dr.vy * dt;
          pctx.fillStyle = "#a5f3fc";
          pctx.fillRect(dr.x, Math.round(dr.y), 1, 3);
          const surfY = waterY + 10 + (dr.x % 22);
          if (dr.y >= surfY) {
            dr.falling = false;
            dr.cooldown = 1.6 + Math.random() * 2.1;
            waveMesh.disturb(dr.x / STAGE_W, 3.8, 2);
            world.ripples.push({ x: dr.x, y: surfY, r: 2, maxR: 16, alpha: 0.7, delay: 0 });
            onWaterDrip?.();
          }
        }
      });
    }

    // 80-Node Spring-Damper Shoreline Crest & Depth Wave Ribbons
    const nCount = waveMesh.nodeCount;
    const stepX = STAGE_W / (nCount - 1);
    for (let i = 0; i < nCount - 1; i += 1) {
      const h0 = waveMesh.heights[i];
      const x0 = Math.round(i * stepX);
      const wSeg = Math.ceil(stepX);
      const wy = Math.round(waterY + h0 * 0.55);

      // Shoreline refraction tint
      pctx.fillStyle = highlight;
      pctx.globalAlpha = clamp(0.22 + Math.abs(h0) * 0.08, 0.16, 0.78);
      pctx.fillRect(x0, wy, wSeg, 1);

      // Mid-water propagated wave crests at 2 depth planes
      const midH = waveMesh.heights[(i + 6) % nCount];
      const deepH = waveMesh.heights[(nCount - 1 - i)];
      if (Math.abs(midH) > 0.45 || (i + Math.floor(t * 4)) % 7 === 0) {
        pctx.globalAlpha = clamp(0.14 + Math.abs(midH) * 0.06, 0.1, 0.55);
        pctx.fillRect(x0, Math.round(waterY + 18 + midH * 0.75), wSeg, 1);
      }
      if (Math.abs(deepH) > 0.55 || (i + Math.floor(t * 3)) % 9 === 0) {
        pctx.globalAlpha = clamp(0.12 + Math.abs(deepH) * 0.06, 0.08, 0.48);
        pctx.fillRect(x0, Math.round(waterY + 42 + deepH * 0.85), wSeg, 1);
      }
    }
    pctx.globalAlpha = 1;

    // -----------------------------------------------------------------
    // C. DRIFTING BIOME PARTICLES & FLOATING SAKURA SURFACE PETALS
    // -----------------------------------------------------------------
    driftingMotes.forEach((m) => {
      m.x += (m.vx + Math.sin(t * 1.6 + m.phase) * 6) * dt;
      m.y += m.vy * dt;

      // Sakura petals land on the spring-wave water and float on the live ripples!
      if (biome === "sakura" && m.y >= waterY + 6 + (Math.abs(Math.floor(m.x)) % 36)) {
        if (floatingPetals.length < 18) {
          floatingPetals.push({
            x: clamp(m.x, 16, STAGE_W - 16),
            baseY: m.y,
            life: 3.5 + Math.random() * 2.5,
            maxLife: 6.0
          });
        }
        m.y = -4;
        m.x = Math.random() * STAGE_W;
      } else if (m.y > STAGE_H - 12 || m.y < -8) {
        m.y = biome === "grotto" ? waterY - 4 : -4;
        m.x = Math.random() * STAGE_W;
      }
      if (m.x < -6) m.x += STAGE_W + 12;
      if (m.x > STAGE_W + 6) m.x -= STAGE_W + 12;

      const px = Math.round(m.x);
      const py = Math.round(m.y);
      if (biome === "sakura") {
        pctx.fillStyle = "#fbcfe8";
        pctx.fillRect(px, py, 3, 2);
        pctx.fillStyle = "#f472b6";
        pctx.fillRect(px, py, 1, 1);
      } else if (biome === "night_sea") {
        pctx.fillStyle = Math.sin(t * 4.2 + m.phase) > 0 ? "#bef264" : "#38bdf8";
        pctx.fillRect(px, py, 2, 2);
      } else if (biome === "grotto") {
        pctx.fillStyle = Math.sin(t * 3.4 + m.phase) > 0 ? "#67e8f9" : "#c084fc";
        pctx.fillRect(px, py, 2, 2);
      } else if (biome === "mangrove") {
        pctx.fillStyle = "#fde047";
        pctx.fillRect(px, py, 2, 2);
      } else {
        // Sunlit emerald & golden creek leaves
        pctx.fillStyle = "#4ade80";
        pctx.fillRect(px, py, 3, 2);
        pctx.fillStyle = "#fef08a";
        pctx.fillRect(px, py, 1, 1);
      }
    });

    if (biome === "sakura") {
      for (let i = floatingPetals.length - 1; i >= 0; i -= 1) {
        const fp = floatingPetals[i];
        fp.life -= dt;
        fp.x -= 3.2 * dt;
        if (fp.life <= 0 || fp.x < 8) {
          floatingPetals.splice(i, 1);
          continue;
        }
        const wH = waveMesh.sampleHeight(fp.x / STAGE_W);
        const px = Math.round(fp.x);
        const py = Math.round(fp.baseY + wH * 0.75);
        pctx.globalAlpha = clamp(fp.life / 1.2, 0, 0.9);
        pctx.fillStyle = "#fbcfe8";
        pctx.fillRect(px, py, 3, 1);
        pctx.fillStyle = "#f472b6";
        pctx.fillRect(px + 1, py + 1, 2, 1);
      }
      pctx.globalAlpha = 1;
    }
  }

  /**
   * Renders an undulating 6-segment pixel fish shadow beneath the water surface.
   */
  function drawUndulatingFishShadow(pctx, shadow, isTarget = false) {
    const segCount = 6;
    const len = shadow.length || 16;
    const angle = shadow.angle !== undefined ? shadow.angle : shadow.dir >= 0 ? 0 : Math.PI;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const nx = -sinA;
    const ny = cosA;

    pctx.save();
    pctx.globalAlpha = shadow.alpha ?? 0.28;

    // Optional rarity aura on Rare/Epic/Mystical target fish shadows
    if (isTarget && shadow.rarityColor && (shadow.length >= 23)) {
      pctx.fillStyle = shadow.rarityColor;
      pctx.globalAlpha = (shadow.alpha ?? 0.4) * 0.45;
      pctx.fillRect(Math.round(shadow.x - len * 0.45), Math.round(shadow.y - 4), Math.round(len * 0.9), 8);
      pctx.globalAlpha = shadow.alpha ?? 0.45;
    }

    pctx.fillStyle = "#020617";
    const segSpacing = len / segCount;
    for (let s = 0; s < segCount; s += 1) {
      const u = s / (segCount - 1); // 0 = nose, 1 = tail
      const along = (0.42 - u) * len;
      const wiggle = Math.sin(shadow.swimPhase - s * 0.85) * (0.6 + u * 2.8);
      const px = Math.round(shadow.x + cosA * along + nx * wiggle);
      const py = Math.round(shadow.y + sinA * along + ny * wiggle);

      // Tapered torpedo silhouette thickness (squashed vertically for perspective)
      const radX = s === 0 ? 2 : s <= 2 ? Math.max(2, Math.round(segSpacing * 0.7)) : s <= 4 ? 2 : 1;
      const radY = s <= 2 ? 2 : 1;
      pctx.fillRect(px - radX, py - radY, radX * 2 + 1, radY * 2 + 1);

      // Forked caudal fin on last segment
      if (s === segCount - 1) {
        const tailX = Math.round(px - cosA * 2.5);
        const tailY = Math.round(py - sinA * 2.5);
        pctx.fillRect(tailX - 1, tailY - 3, 2, 2);
        pctx.fillRect(tailX - 1, tailY + 1, 2, 2);
      }
    }
    pctx.restore();
  }

  /**
   * Draws the articulated 2D pixel angler (idle breathing, wind-swaying jacket & cap,
   * head gaze tracking, and rear + front 2-bone IK arms).
   */
  function drawArticulatedAngler(pctx, angler, phase) {
    const fx = Math.round(angler.feetX);
    const fy = Math.round(angler.feetY);
    const lean = angler.torsoLean;
    const breath = angler.breathOffset;
    const sway = Math.round(angler.windSway);

    const hipX = Math.round(fx + lean * 0.45);
    const hipY = Math.round(fy - 16 + breath * 0.4);
    const chestX = Math.round(hipX + lean * 0.55);
    const chestY = Math.round(hipY - 14 + breath * 0.6);

    // Ground shadow on pier/bank
    pctx.fillStyle = "rgba(2, 6, 23, 0.45)";
    pctx.fillRect(fx - 9, fy - 1, 19, 3);

    // Rear leg & front braced leg + waterproof angler boots
    drawPixelLine(pctx, hipX - 2, hipY, fx - 4, fy - 4, "#1e293b", 3);
    drawPixelLine(pctx, hipX + 2, hipY, fx + 4, fy - 4, "#334155", 3);
    pctx.fillStyle = "#0f172a";
    pctx.fillRect(fx - 6, fy - 4, 5, 4);
    pctx.fillRect(fx + 2, fy - 4, 6, 4);
    pctx.fillStyle = "#f59e0b";
    pctx.fillRect(fx + 3, fy - 4, 4, 1);

    // Rear IK arm (drawn behind torso)
    if (angler.reelArm) {
      const ra = angler.reelArm;
      drawPixelLine(pctx, ra.shoulder.x, ra.shoulder.y, ra.elbow.x, ra.elbow.y, "#0369a1", 3);
      drawPixelLine(pctx, ra.elbow.x, ra.elbow.y, ra.hand.x, ra.hand.y, "#0284c7", 2);
      pctx.fillStyle = "#fed7aa";
      pctx.fillRect(Math.round(ra.hand.x) - 1, Math.round(ra.hand.y) - 1, 3, 3);
    }

    // Wind-swaying expedition jacket tail & fishing vest torso
    pctx.fillStyle = "#0f172a";
    pctx.fillRect(chestX - 6, chestY - 1, 12, 17);
    // Jacket hem flaring in wind behind hips
    pctx.fillStyle = "#0284c7";
    pctx.fillRect(hipX - 6 - Math.max(0, -sway), hipY - 3, 7 + Math.abs(sway), 5);
    pctx.fillStyle = "#0ea5e9";
    pctx.fillRect(chestX - 5, chestY, 10, 14);
    // Tan multi-pocket angler utility vest
    pctx.fillStyle = "#b45309";
    pctx.fillRect(chestX - 4, chestY + 2, 8, 10);
    pctx.fillStyle = "#fbbf24";
    pctx.fillRect(chestX + 1, chestY + 5, 3, 3);

    // Head tracking toward float + wind-swaying expedition angler hat
    const headOffX = Math.round(Math.cos(angler.headAngle) * 1.4);
    const headOffY = Math.round(Math.sin(angler.headAngle) * 1.6);
    const hx = chestX + headOffX;
    const hy = chestY - 7 + headOffY;

    // Face & determined eye
    pctx.fillStyle = "#0f172a";
    pctx.fillRect(hx - 4, hy - 4, 9, 9);
    pctx.fillStyle = "#fed7aa";
    pctx.fillRect(hx - 3, hy - 3, 7, 7);
    pctx.fillStyle = "#0f172a";
    pctx.fillRect(hx + 2, hy - 1 + (angler.headAngle > 0.16 ? 1 : 0), 2, 2);

    // Angler sun-cap + wind-fluttering rear neck ribbon
    pctx.fillStyle = "#0f172a";
    pctx.fillRect(hx - 6, hy - 6, 14, 4);
    pctx.fillStyle = "#1d4ed8";
    pctx.fillRect(hx - 4, hy - 6, 8, 3);
    pctx.fillStyle = "#38bdf8";
    pctx.fillRect(hx - 4, hy - 4, 11, 2);
    // Fluttering cap ribbon tail
    pctx.fillStyle = "#fbbf24";
    pctx.fillRect(hx - 6 - Math.max(0, -sway), hy - 3 + (sway > 0 ? 1 : 0), 3, 2);

    // Note: Front Lead IK Arm is drawn AFTER the rod grip in drawTieredRodAndLine so the hand visibly wraps the fore-grip!
    if (phase === "charging") {
      // Subtle effort glint above shoulder on full charge
      pctx.fillStyle = "#fef08a";
      pctx.fillRect(hx - 7, hy - 8, 2, 2);
    }
  }

  function drawLeadAnglerArm(pctx, angler) {
    if (!angler.leadArm) return;
    const la = angler.leadArm;
    drawPixelLine(pctx, la.shoulder.x, la.shoulder.y, la.elbow.x, la.elbow.y, "#0284c7", 3);
    drawPixelLine(pctx, la.shoulder.x, la.shoulder.y - 1, la.elbow.x, la.elbow.y - 1, "#38bdf8", 1);
    drawPixelLine(pctx, la.elbow.x, la.elbow.y, la.hand.x, la.hand.y, "#0ea5e9", 3);
    pctx.fillStyle = "#0f172a";
    pctx.fillRect(Math.round(la.hand.x) - 2, Math.round(la.hand.y) - 2, 4, 4);
    pctx.fillStyle = "#fed7aa";
    pctx.fillRect(Math.round(la.hand.x) - 1, Math.round(la.hand.y) - 1, 3, 3);
  }

  /**
   * Renders the Tier-Specific 32-Bit Rod (12-node spline), Reel, Line, Trajectory Arc, and Float!
   */
  function drawTieredRodLineAndFloat(pctx, world, rod, loc) {
    const rodTier = rod?.rodTier || 1;
    const rs = world.rodState;
    const t = world.time;
    const phase = world.phase;

    // -----------------------------------------------------------------
    // 1. LIVE CAST TRAJECTORY ARC & WATER TARGET RETICLE (DURING WIND-UP)
    // -----------------------------------------------------------------
    if (phase === "charging" && world.castPlan) {
      const plan = world.castPlan;
      const pts = plan.arcPoints;
      const arcCol = rodTier === 3 ? "#fef08a" : rodTier === 2 ? "#38bdf8" : "#86efac";

      for (let i = 1; i < pts.length; i += 1) {
        // Animated marching pixel dots along ballistic trajectory
        if ((i + Math.floor(t * 14)) % 2 === 0) {
          const px = Math.round(pts[i].x);
          const py = Math.round(pts[i].y);
          pctx.fillStyle = "#0f172a";
          pctx.fillRect(px - 1, py - 1, 4, 4);
          pctx.fillStyle = arcCol;
          pctx.fillRect(px, py, 2, 2);
        }
      }

      // Pulsing landing reticle on the water surface
      const tx = Math.round(plan.landingX);
      const ty = Math.round(plan.landingY);
      const pulseR = 8 + Math.sin(t * 10) * 2.5;
      pctx.save();
      pctx.strokeStyle = arcCol;
      pctx.lineWidth = 1;
      pctx.beginPath();
      pctx.ellipse(tx, ty, pulseR, pulseR * 0.42, 0, 0, Math.PI * 2);
      pctx.stroke();
      pctx.fillStyle = "#ffffff";
      pctx.fillRect(tx - 1, ty - 1, 2, 2);
      pctx.restore();

      // Compact pixel power charge gauge beside the angler
      const gx = Math.round(world.angler.feetX - 20);
      const gy = Math.round(world.angler.feetY - 54);
      const gw = 38;
      const gh = 6;
      pctx.fillStyle = "#020617";
      pctx.fillRect(gx - 1, gy - 1, gw + 2, gh + 2);
      pctx.fillStyle = "#1e293b";
      pctx.fillRect(gx, gy, gw, gh);
      const fillW = Math.round(gw * world.chargePower);
      pctx.fillStyle = world.chargePower > 0.8 ? "#fbbf24" : "#4ade80";
      pctx.fillRect(gx, gy, fillW, gh);
      pctx.fillStyle = "#ffffff";
      pctx.fillRect(gx + Math.max(0, fillW - 1), gy, 1, gh);
    }

    // -----------------------------------------------------------------
    // 2. WHIP SNAP MOTION-BLUR STREAK RIBBON
    // -----------------------------------------------------------------
    if (world.whipTrailPoints.length > 1) {
      const streakCol = rodTier === 3 ? "#fef08a" : rodTier === 2 ? "#7dd3fc" : "#e2e8f0";
      for (let i = 1; i < world.whipTrailPoints.length; i += 1) {
        const p0 = world.whipTrailPoints[i - 1];
        const p1 = world.whipTrailPoints[i];
        pctx.save();
        pctx.globalAlpha = clamp((p1.life / 0.14) * 0.65, 0, 0.7);
        drawPixelLine(pctx, p0.x, p0.y, p1.x, p1.y, streakCol, i === world.whipTrailPoints.length - 1 ? 2 : 1);
        pctx.restore();
      }
    }

    // -----------------------------------------------------------------
    // 3. FISHING LINE (REEL -> 4 GUIDES -> TIP -> 18-NODE DYNAMIC CATENARY/WAVE)
    // -----------------------------------------------------------------
    const lineCol =
      rodTier === 3
        ? "#fdf2f8"
        : rodTier === 2
          ? "#7dd3fc"
          : "#e2e8f0";

    // Thread line along underside guides
    let prevLx = rs.reel.x;
    let prevLy = rs.reel.y - 1;
    rs.guides.forEach((g) => {
      drawPixelLine(pctx, prevLx, prevLy, g.x, g.y, lineCol, 1);
      prevLx = g.x;
      prevLy = g.y;
    });
    drawPixelLine(pctx, prevLx, prevLy, rs.tip.x, rs.tip.y, lineCol, 1);

    // Draw 18-node unfurling aerial wave / floating catenary / vibrating battle line
    const lPts = world.linePoints;
    if (lPts && lPts.length > 1 && !world.breachFish.active) {
      if (rodTier === 3) {
        // Subtle luminescent aura behind Tier 3 Celestial line
        pctx.save();
        pctx.globalAlpha = 0.35;
        for (let i = 1; i < lPts.length; i += 1) {
          drawPixelLine(pctx, lPts[i - 1].x, lPts[i - 1].y + 1, lPts[i].x, lPts[i].y + 1, "#f472b6", 1);
        }
        pctx.restore();
      }
      for (let i = 1; i < lPts.length; i += 1) {
        drawPixelLine(pctx, lPts[i - 1].x, lPts[i - 1].y, lPts[i].x, lPts[i].y, lineCol, 1);
      }
    } else if (world.breachFish.active && lPts.length > 1) {
      // Follow leaping breach fish cleanly!
      for (let i = 1; i < lPts.length; i += 1) {
        drawPixelLine(pctx, lPts[i - 1].x, lPts[i - 1].y, lPts[i].x, lPts[i].y, lineCol, 1);
      }
    }

    // Spool-peel glint flashes at the reel while line shoots out during flying phase
    if (phase === "flying" && Math.floor(t * 30) % 2 === 0) {
      drawPixelStar(pctx, rs.reel.x + 3, rs.reel.y - 2, 2, rodTier === 3 ? "#fef08a" : "#ffffff");
    }

    // -----------------------------------------------------------------
    // 4. TIER-SPECIFIC FLOAT / BOBBER (IN FLIGHT, DANGLING, OR ON WATER)
    // -----------------------------------------------------------------
    if (!world.breachFish.active && phase !== "result") {
      const fx = Math.round(world.floatX);
      const fy = Math.round(world.floatY);
      const inWater =
        phase === "waiting" ||
        phase === "approach" ||
        phase === "nibble" ||
        phase === "dip" ||
        phase === "strike" ||
        phase === "reeling";

      // Water surface bloom / bioluminescent float glow
      if (inWater) {
        pctx.save();
        if (loc?.biome === "night_sea" || loc?.biome === "grotto" || rodTier >= 2) {
          pctx.globalCompositeOperation = "lighter";
        }
        pctx.fillStyle = rodTier === 3 ? "#f472b6" : rodTier === 2 ? "#4ade80" : loc?.bobberGlow || "#fde047";
        pctx.globalAlpha = phase === "strike" || phase === "reeling" ? 0.42 : 0.24;
        pctx.beginPath();
        pctx.ellipse(fx, world.anchorFloatY + 1, 9, 4, 0, 0, Math.PI * 2);
        pctx.fill();
        pctx.restore();
      }

      // Clip bottom of float cleanly beneath water surface when dipping or plunging on HIT!
      pctx.save();
      if (inWater && world.submergeOffset > 1) {
        pctx.globalAlpha = clamp(1 - world.submergeOffset / 18, 0.22, 1);
      }

      if (rodTier === 3) {
        // Tier 3: Celestial Starlight Float with Orbiting Rune-Ring
        pctx.fillStyle = "#0f172a";
        pctx.fillRect(fx - 3, fy - 6, 7, 10);
        pctx.fillStyle = "#fbbf24";
        pctx.fillRect(fx, fy - 9, 1, 3);
        pctx.fillStyle = "#f472b6";
        pctx.fillRect(fx - 2, fy - 5, 5, 7);
        pctx.fillStyle = "#67e8f9";
        pctx.fillRect(fx - 1, fy - 3, 3, 3);
        pctx.fillStyle = "#ffffff";
        pctx.fillRect(fx - 1, fy - 4, 1, 1);

        // Orbiting rune-ring motes circling the enchanted float!
        for (let r = 0; r < 2; r += 1) {
          const ang = t * 4.6 + r * Math.PI;
          const rx = Math.round(fx + Math.cos(ang) * 6.5);
          const ry = Math.round(fy - 2 + Math.sin(ang) * 2.4);
          pctx.fillStyle = r === 0 ? "#fef08a" : "#67e8f9";
          pctx.fillRect(rx, ry, 2, 2);
        }
      } else if (rodTier === 2) {
        // Tier 2: Glowing Neon-Green Tournament Night Iso Float
        pctx.fillStyle = "#0f172a";
        pctx.fillRect(fx - 3, fy - 6, 6, 10);
        pctx.fillStyle = "#bbf7d0";
        pctx.fillRect(fx - 1, fy - 10, 2, 4);
        pctx.fillStyle = "#4ade80";
        pctx.fillRect(fx - 2, fy - 5, 4, 4);
        pctx.fillStyle = "#fb923c";
        pctx.fillRect(fx - 2, fy - 1, 4, 2);
        pctx.fillStyle = "#1e293b";
        pctx.fillRect(fx - 2, fy + 1, 4, 2);
      } else {
        // Tier 1: Traditional Red-and-White Balsa Float
        pctx.fillStyle = "#0f172a";
        pctx.fillRect(fx - 3, fy - 5, 7, 8);
        pctx.fillStyle = "#fde047";
        pctx.fillRect(fx, fy - 8, 1, 3);
        pctx.fillStyle = "#ef4444";
        pctx.fillRect(fx - 2, fy - 4, 5, 3);
        pctx.fillStyle = "#fecaca";
        pctx.fillRect(fx - 2, fy - 4, 2, 1);
        pctx.fillStyle = "#ffffff";
        pctx.fillRect(fx - 2, fy - 1, 5, 3);
      }
      pctx.restore();
    }

    // -----------------------------------------------------------------
    // 5. UNDERSIDE EYE-RING GUIDES & TIER-SPECIFIC REEL + CRANK HANDLE
    // -----------------------------------------------------------------
    rs.guides.forEach((g) => {
      const gx = Math.round(g.x);
      const gy = Math.round(g.y);
      pctx.fillStyle = "#0f172a";
      pctx.fillRect(gx - 1, gy - 1, 3, 3);
      pctx.fillStyle = rodTier === 3 ? "#fef08a" : rodTier === 2 ? "#38bdf8" : "#eab308";
      pctx.fillRect(gx, gy, 1, 1);
    });

    const rx = Math.round(rs.reel.x);
    const ry = Math.round(rs.reel.y);
    pctx.fillStyle = "#0f172a";
    pctx.fillRect(rx - 4, ry - 4, 9, 9);
    if (rodTier === 3) {
      // Dual-orb celestial reel (pearl/gold body + pink & cyan twin orbs)
      pctx.fillStyle = "#fbbf24";
      pctx.fillRect(rx - 3, ry - 3, 7, 7);
      pctx.fillStyle = "#f472b6";
      pctx.fillRect(rx - 2, ry - 2, 2, 3);
      pctx.fillStyle = "#67e8f9";
      pctx.fillRect(rx + 1, ry - 2, 2, 3);
    } else if (rodTier === 2) {
      // Twin-spool gold/silver tournament iso reel
      pctx.fillStyle = "#e2e8f0";
      pctx.fillRect(rx - 3, ry - 3, 7, 6);
      pctx.fillStyle = "#fbbf24";
      pctx.fillRect(rx - 2, ry - 2, 2, 4);
      pctx.fillStyle = "#38bdf8";
      pctx.fillRect(rx + 1, ry - 2, 2, 4);
    } else {
      // Classic brass creek reel
      pctx.fillStyle = "#ca8a04";
      pctx.fillRect(rx - 3, ry - 3, 7, 7);
      pctx.fillStyle = "#fef08a";
      pctx.fillRect(rx - 1, ry - 1, 3, 3);
    }

    // Rotating reel crank arm & knob
    const kx = Math.round(rs.reelKnob.x);
    const ky = Math.round(rs.reelKnob.y);
    drawPixelLine(pctx, rx, ry, kx, ky, "#f8fafc", 1);
    pctx.fillStyle = rodTier === 3 ? "#f472b6" : rodTier === 2 ? "#38bdf8" : "#78350f";
    pctx.fillRect(kx - 1, ky - 1, 3, 3);

    // -----------------------------------------------------------------
    // 6. HANDLE GRIP & 12-NODE ELASTIC ROD SPLINE BLANK
    // -----------------------------------------------------------------
    // Handle (butt -> fore-grip)
    drawPixelLine(pctx, rs.butt.x, rs.butt.y, rs.foreGrip.x, rs.foreGrip.y, "#0f172a", 5);
    const gripCol = rodTier === 3 ? "#6d28d9" : rodTier === 2 ? "#1e293b" : "#b45309";
    const buttCapCol = rodTier === 3 ? "#fbbf24" : rodTier === 2 ? "#38bdf8" : "#eab308";
    drawPixelLine(pctx, rs.butt.x, rs.butt.y, rs.foreGrip.x, rs.foreGrip.y, gripCol, 3);
    pctx.fillStyle = buttCapCol;
    pctx.fillRect(Math.round(rs.butt.x) - 1, Math.round(rs.butt.y) - 1, 3, 3);

    // 12-segment flexible spline (outline pass then crisp tier-styled core pass)
    const verts = rs.blankVertices;
    for (let i = 1; i < verts.length; i += 1) {
      const thick = i <= 4 ? 4 : i <= 9 ? 3 : 2;
      drawPixelLine(pctx, verts[i - 1].x, verts[i - 1].y, verts[i].x, verts[i].y, "#0f172a", thick);
    }

    for (let i = 1; i < verts.length; i += 1) {
      const v0 = verts[i - 1];
      const v1 = verts[i];
      const coreThick = i <= 4 ? 2 : 1;

      let segCol = "#84cc16";
      if (rodTier === 3) {
        // Gleaming pearl-and-gold enchanted blank
        segCol = i % 2 === 0 ? "#fef9c3" : "#fbbf24";
      } else if (rodTier === 2) {
        // Sleek matte-carbon tournament iso blank with white sensitive tip
        segCol = i >= 11 ? "#f8fafc" : i % 2 === 0 ? "#1e293b" : "#334155";
      } else {
        // Warm hand-lacquered bamboo segments
        segCol = i % 2 === 0 ? "#a3e635" : "#d97706";
      }
      drawPixelLine(pctx, v0.x, v0.y, v1.x, v1.y, segCol, coreThick);

      // Decorative wraps at bamboo nodes / carbon guides / celestial runes
      if (i === 3 || i === 6 || i === 9) {
        const wx = Math.round(v1.x);
        const wy = Math.round(v1.y);
        pctx.fillStyle = rodTier === 3 ? "#67e8f9" : rodTier === 2 ? "#38bdf8" : "#dc2626";
        pctx.fillRect(wx - 1, wy - 1, 2, 2);
      }
    }

    // Tier 3 Celestial Starlight Tip Glint!
    if (rodTier === 3) {
      const pulseR = Math.sin(t * 9) > 0 ? 3 : 2;
      drawPixelStar(pctx, rs.tip.x, rs.tip.y, pulseR, "#fef08a");
      pctx.fillStyle = "#ffffff";
      pctx.fillRect(Math.round(rs.tip.x), Math.round(rs.tip.y), 1, 1);
    }

    // Now draw angler's lead arm OVER the fore-grip so fingers wrap naturally around the handle!
    drawLeadAnglerArm(pctx, world.angler);
  }

  /**
   * Renders the leaping pixel fish during the 0.35x Slow-Motion Landing Breach!
   */
  function drawBreachingFish(pctx, world, fishCatalog) {
    if (!world.breachFish.active) return;
    const bf = world.breachFish;
    const bite = world.pendingBite;
    const fishMeta =
      bite?.fish ||
      (bite?.fishId && Array.isArray(fishCatalog)
        ? fishCatalog.find((f) => f.id === bite.fishId)
        : null);
    const img = fishMeta?.image ? loadImg(fishMeta.image) : null;
    const rarityCol = bite?.rarity?.color || "#4ade80";

    pctx.save();
    pctx.translate(Math.round(bf.x), Math.round(bf.y));
    pctx.rotate(bf.angle);

    // Rarity halo behind leaping fish
    pctx.globalAlpha = 0.36;
    pctx.fillStyle = rarityCol;
    pctx.fillRect(-16, -10, 32, 20);
    pctx.globalAlpha = 1;

    if (img && img.complete && img.naturalWidth > 0) {
      pctx.imageSmoothingEnabled = false;
      pctx.drawImage(img, -18, -12, 36, 24);
    } else {
      // Crisp 32-bit pixel trophy fish silhouette + glistening scales
      pctx.fillStyle = "#0f172a";
      pctx.fillRect(-13, -6, 26, 12);
      pctx.fillStyle = rarityCol;
      pctx.fillRect(-11, -5, 21, 10);
      pctx.fillStyle = "#f8fafc";
      pctx.fillRect(-9, 1, 17, 3);
      pctx.fillStyle = rarityCol;
      pctx.fillRect(-16, -6, 4, 4);
      pctx.fillRect(-16, 2, 4, 4);
      pctx.fillStyle = "#0f172a";
      pctx.fillRect(6, -2, 2, 2);
    }
    pctx.restore();
  }

  /**
   * Renders all high-DPI crisp Canvas overlays (Nibble/Dip micro-callouts, HIT! shockwave badge,
   * Green-Zone Tension Battle Gauge, Slow-Mo Breach Banner, and Rarity Catch Reveal Card).
   */
  function drawCanvasHudAndReveals(ctx, W, H, scale, world, rod, lastResult) {
    ctx.imageSmoothingEnabled = false;
    resultActionRect = null;

    const s = (v) => Math.round(v * scale);
    const t = world.time;

    // 1. Subtle 4-Stage Bite Telegraph Callout above float (Nibble / Dip)
    if (world.phase === "nibble" || world.phase === "dip") {
      const bx = s(world.floatX);
      const by = s(world.floatY - 16);
      const label = world.phase === "dip" ? "! !" : "!";
      ctx.save();
      ctx.font = `900 ${s(10)}px "Press Start 2P", monospace`;
      ctx.textAlign = "center";
      ctx.fillStyle = "#020617";
      ctx.fillText(label, bx + s(1), by + s(1));
      ctx.fillStyle = world.phase === "dip" ? "#fbbf24" : "#bae6fd";
      ctx.fillText(label, bx, by);
      ctx.restore();
    }

    // 2. Crisp Canvas HIT! Shockwave Badge
    if (world.hitBadgeTimer > 0) {
      const u = 1 - world.hitBadgeTimer / 0.68; // 0 -> 1
      const cx = s(world.hitBadgeX);
      const cy = s(world.hitBadgeY - u * 8);
      const shockR = s(12 + u * 44);
      const rarityCol = world.pendingBite?.rarity?.color || "#fbbf24";

      ctx.save();
      // Expanding shockwave ring
      ctx.globalAlpha = clamp(1 - u * 1.15, 0, 1);
      ctx.strokeStyle = "#fef08a";
      ctx.lineWidth = Math.max(2, s(2.5 * (1 - u)));
      ctx.beginPath();
      ctx.arc(cx, cy, shockR, 0, Math.PI * 2);
      ctx.stroke();

      // 8 radial pixel burst spikes
      for (let k = 0; k < 8; k += 1) {
        const ang = (k / 8) * Math.PI * 2 + u * 0.4;
        const r0 = s(14 + u * 12);
        const r1 = s(24 + u * 24);
        ctx.strokeStyle = k % 2 === 0 ? "#ffffff" : rarityCol;
        ctx.lineWidth = Math.max(2, s(2));
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
        ctx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
        ctx.stroke();
      }

      // Beveled 32-bit arcade HIT! badge plaque
      const popScale = u < 0.16 ? lerp(0.65, 1.18, u / 0.16) : lerp(1.18, 1.0, clamp((u - 0.16) / 0.3, 0, 1));
      const bw = s(74 * popScale);
      const bh = s(24 * popScale);
      ctx.globalAlpha = clamp((1 - u) * 1.8, 0, 1);
      ctx.fillStyle = "#020617";
      ctx.fillRect(cx - bw / 2 - s(2), cy - bh / 2 - s(2), bw + s(4), bh + s(4));
      ctx.fillStyle = "#dc2626";
      ctx.fillRect(cx - bw / 2, cy - bh / 2, bw, bh);
      ctx.strokeStyle = "#fef08a";
      ctx.lineWidth = Math.max(2, s(2));
      ctx.strokeRect(cx - bw / 2, cy - bh / 2, bw, bh);

      ctx.font = `900 ${s(11 * popScale)}px "Press Start 2P", "Orbitron", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#020617";
      ctx.fillText("HIT!", cx + s(1.5), cy + s(1.5));
      ctx.fillStyle = "#fef08a";
      ctx.fillText("HIT!", cx, cy);
      ctx.restore();
    }

    // 3. High-Tension Green-Zone Battle Gauge (100% Canvas-rendered!)
    if (world.phase === "reeling" && world.pendingBite) {
      const rarity = world.pendingBite.rarity || {};
      const rColor = rarity.color || "#38bdf8";
      const rLabel = String(rarity.label || "FISH").toUpperCase();
      const thrashPct = Math.round((rod?.speedControl || 1.0) * 100);
      const zoneBonus = rod?.zoneBonus || 0;

      const cardW = s(324);
      const cardH = s(58);
      const cardX = Math.round((W - cardW) / 2);
      const cardY = H - cardH - s(8);

      ctx.save();
      // Outer pixel frame
      ctx.fillStyle = "rgba(2, 6, 23, 0.92)";
      ctx.fillRect(cardX, cardY, cardW, cardH);
      const dangerPulse = world.dangerLevel > 0.35 ? 0.5 + 0.5 * Math.sin(t * 20) : 0;
      ctx.strokeStyle =
        world.dangerLevel > 0.65 && dangerPulse > 0.45
          ? "#ef4444"
          : world.inZone
            ? "#4ade80"
            : "#f59e0b";
      ctx.lineWidth = Math.max(2, s(2));
      ctx.strokeRect(cardX, cardY, cardW, cardH);

      // Header row: Rarity + Surge alert + Rod Stats + Catch %
      ctx.textBaseline = "top";
      ctx.font = `900 ${s(8)}px "Orbitron", "Nunito", sans-serif`;
      ctx.textAlign = "left";
      ctx.fillStyle = rColor;
      const surgeTag = world.surgeTimer > 0 ? "  [SURGE!]" : "";
      ctx.fillText(`HOOKED: ${rLabel}${surgeTag}`, cardX + s(10), cardY + s(6));

      ctx.font = `800 ${s(7.5)}px "Nunito", sans-serif`;
      ctx.textAlign = "center";
      ctx.fillStyle = "#94a3b8";
      ctx.fillText(`ZONE +${zoneBonus}%  |  THRASH ${thrashPct}%`, cardX + cardW * 0.54, cardY + s(6.5));

      ctx.font = `900 ${s(9)}px "Orbitron", monospace`;
      ctx.textAlign = "right";
      ctx.fillStyle = world.inZone ? "#4ade80" : "#fca5a5";
      ctx.fillText(`${Math.round(world.catchProgress)}%`, cardX + cardW - s(10), cardY + s(5.5));

      // Tension Track
      const trackX = cardX + s(10);
      const trackY = cardY + s(20);
      const trackW = cardW - s(20);
      const trackH = s(14);
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(trackX, trackY, trackW, trackH);
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = Math.max(1, s(1.5));
      ctx.strokeRect(trackX, trackY, trackW, trackH);

      // Green Zone with Danger-Edge Pulse
      const zLeftFrac = clamp((world.zoneCenter - world.zoneWidth / 2) / 100, 0, 1);
      const zWidthFrac = clamp(world.zoneWidth / 100, 0.05, 1);
      const zx = Math.round(trackX + trackW * zLeftFrac);
      const zw = Math.round(trackW * zWidthFrac);

      ctx.fillStyle = world.inZone ? "rgba(74, 222, 128, 0.72)" : "rgba(34, 197, 94, 0.34)";
      ctx.fillRect(zx, trackY + s(1), zw, trackH - s(2));

      // Pulsing danger edges when tension nears danger limit or during fish surge
      const edgeCol =
        world.dangerLevel > 0.35 && dangerPulse > 0.35
          ? "#fb7185"
          : "#4ade80";
      const edgeW = Math.max(2, s(world.dangerLevel > 0.35 ? 3 : 2));
      ctx.fillStyle = edgeCol;
      ctx.fillRect(zx, trackY + s(1), edgeW, trackH - s(2));
      ctx.fillRect(zx + zw - edgeW, trackY + s(1), edgeW, trackH - s(2));

      // Crisp Pixel Marker Needle
      const mx = Math.round(trackX + trackW * clamp(world.markerPos / 100, 0.02, 0.98));
      ctx.fillStyle = "#020617";
      ctx.fillRect(mx - s(3), trackY - s(1), s(6), trackH + s(2));
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(mx - s(2), trackY, s(4), trackH);

      // Catch Progress Bar
      const progY = cardY + s(38);
      const progH = s(6);
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(trackX, progY, trackW, progH);
      const fillW = Math.round(trackW * clamp(world.catchProgress / 100, 0, 1));
      if (fillW > 0) {
        const grad = ctx.createLinearGradient(trackX, progY, trackX + trackW, progY);
        grad.addColorStop(0, "#38bdf8");
        grad.addColorStop(0.55, "#4ade80");
        grad.addColorStop(1, "#fde047");
        ctx.fillStyle = grad;
        ctx.fillRect(trackX, progY, fillW, progH);
      }

      // Concise Control Hint
      ctx.font = `800 ${s(7)}px "Nunito", sans-serif`;
      ctx.textAlign = "center";
      ctx.fillStyle = "#cbd5e1";
      ctx.fillText(
        world.holdingReel
          ? "REELING IN - RELEASE GENTLY TO DROP NEEDLE"
          : "HOLD REEL / SPACE / TOUCH TO KEEP NEEDLE IN GREEN ZONE",
        cardX + cardW / 2,
        cardY + s(46.5)
      );
      ctx.restore();
    }

    // 4. Slow-Motion 0.35x Breach Callout
    if (world.phase === "breaching") {
      ctx.save();
      ctx.fillStyle = "rgba(2, 6, 23, 0.55)";
      ctx.fillRect(0, 0, W, s(20));
      ctx.fillRect(0, H - s(20), W, s(20));
      ctx.font = `900 ${s(9)}px "Press Start 2P", "Orbitron", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#fef08a";
      ctx.fillText("LANDING CATCH!", W / 2, s(11));
      ctx.restore();
    }

    // 5. Celebratory Canvas Catch Reveal Banner (with Rarity Rays & Mystical Starlight Pillar!)
    if (world.phase === "result" && lastResult) {
      ctx.save();
      ctx.fillStyle = "rgba(2, 6, 23, 0.72)";
      ctx.fillRect(0, 0, W, H);

      const cx = Math.round(W / 2);
      const cy = Math.round(H / 2);

      if (lastResult.escaped) {
        const cw = s(270);
        const ch = s(112);
        const x0 = cx - Math.round(cw / 2);
        const y0 = cy - Math.round(ch / 2);

        ctx.fillStyle = "#0f172a";
        ctx.fillRect(x0, y0, cw, ch);
        ctx.strokeStyle = "#f87171";
        ctx.lineWidth = Math.max(2, s(2));
        ctx.strokeRect(x0, y0, cw, ch);

        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.font = `900 ${s(11)}px "Orbitron", sans-serif`;
        ctx.fillStyle = "#fca5a5";
        ctx.fillText("THE FISH SLIPPED FREE!", cx, y0 + s(16));

        ctx.font = `700 ${s(8.5)}px "Nunito", sans-serif`;
        ctx.fillStyle = "#cbd5e1";
        ctx.fillText("Feather Hold & Release to stay inside the green zone.", cx, y0 + s(40));

        const bw = s(156);
        const bh = s(26);
        const bx = cx - Math.round(bw / 2);
        const by = y0 + ch - bh - s(14);
        ctx.fillStyle = "#16a34a";
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeStyle = "#86efac";
        ctx.strokeRect(bx, by, bw, bh);
        ctx.font = `900 ${s(8.5)}px "Orbitron", sans-serif`;
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#ffffff";
        ctx.fillText("CAST LINE AGAIN", cx, by + bh / 2);

        resultActionRect = {
          x0: bx / W,
          y0: by / H,
          x1: (bx + bw) / W,
          y1: (by + bh) / H
        };
        ctx.restore();
        return;
      }

      const fish = lastResult.fish || {};
      const rarityId = fish.rarity || "common";
      const rColor = fish.rarityColor || "#4ade80";
      const rOrder =
        rarityId === "mystical"
          ? 6
          : rarityId === "epic"
            ? 5
            : rarityId === "rare"
              ? 4
              : rarityId === "uncommon"
                ? 3
                : rarityId === "common"
                  ? 2
                  : 1;

      // Mystical triggers a dramatic vertical Starlight Pillar!
      if (rarityId === "mystical") {
        const pillarW = s(96 + Math.sin(t * 5) * 10);
        const pGrad = ctx.createLinearGradient(cx - pillarW / 2, 0, cx + pillarW / 2, 0);
        pGrad.addColorStop(0, "rgba(251, 113, 133, 0)");
        pGrad.addColorStop(0.3, "rgba(103, 232, 249, 0.25)");
        pGrad.addColorStop(0.5, "rgba(254, 240, 138, 0.45)");
        pGrad.addColorStop(0.7, "rgba(244, 114, 182, 0.25)");
        pGrad.addColorStop(1, "rgba(251, 113, 133, 0)");
        ctx.fillStyle = pGrad;
        ctx.fillRect(cx - pillarW / 2, 0, pillarW, H);
      }

      // Rarity-scaled rotating light rays behind catch banner
      const rayCount = rOrder >= 6 ? 16 : rOrder >= 5 ? 12 : rOrder >= 4 ? 8 : rOrder >= 3 ? 6 : 4;
      const rayRadius = s(130 + rOrder * 14);
      ctx.save();
      ctx.translate(cx, cy - s(8));
      ctx.rotate(t * 0.45);
      for (let r = 0; r < rayCount; r += 1) {
        const a0 = (r / rayCount) * Math.PI * 2;
        const a1 = a0 + (Math.PI / rayCount) * 0.55;
        ctx.fillStyle = r % 2 === 0 ? rColor : "#fef08a";
        ctx.globalAlpha = 0.14 + rOrder * 0.025;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a0) * rayRadius, Math.sin(a0) * rayRadius);
        ctx.lineTo(Math.cos(a1) * rayRadius, Math.sin(a1) * rayRadius);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Celebration particle burst (especially vivid on Rare / Epic / Mystical)
      world.celebrationParticles.forEach((cp) => {
        ctx.globalAlpha = clamp(cp.life / cp.maxLife, 0, 1);
        ctx.fillStyle = cp.color;
        ctx.fillRect(s(cp.x), s(cp.y), s(cp.size), s(cp.size));
      });
      ctx.globalAlpha = 1;

      // Beveled 32-Bit Catch Card
      const cw = s(306);
      const ch = s(178);
      const x0 = cx - Math.round(cw / 2);
      const y0 = cy - Math.round(ch / 2);

      ctx.fillStyle = "rgba(15, 23, 42, 0.96)";
      ctx.fillRect(x0, y0, cw, ch);
      ctx.strokeStyle = rColor;
      ctx.lineWidth = Math.max(2, s(2.5));
      ctx.strokeRect(x0, y0, cw, ch);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
      ctx.lineWidth = Math.max(1, s(1));
      ctx.strokeRect(x0 + s(3), y0 + s(3), cw - s(6), ch - s(6));

      // Top Badges Row (Rarity + NEW SPECIES + NEW RECORD)
      const badges = [
        { text: String(fish.rarityLabel || rarityId).toUpperCase(), fg: rColor, border: rColor }
      ];
      if (lastResult.isNewSpecies) {
        badges.push({ text: "NEW SPECIES!", fg: "#fde047", border: "#f59e0b" });
      }
      if (lastResult.isNewRecord) {
        badges.push({ text: "NEW RECORD!", fg: "#67e8f9", border: "#38bdf8" });
      }

      ctx.font = `900 ${s(7.5)}px "Orbitron", sans-serif`;
      const padX = s(7);
      const gap = s(6);
      const badgeWidths = badges.map((b) => Math.ceil(ctx.measureText(b.text).width) + padX * 2);
      const totalBadgeW = badgeWidths.reduce((a, b) => a + b, 0) + gap * (badges.length - 1);
      let curBx = cx - Math.round(totalBadgeW / 2);
      const badgeY = y0 + s(10);
      const badgeH = s(15);

      badges.forEach((b, idx) => {
        const bw = badgeWidths[idx];
        ctx.fillStyle = "rgba(2, 6, 23, 0.85)";
        ctx.fillRect(curBx, badgeY, bw, badgeH);
        ctx.strokeStyle = b.border;
        ctx.lineWidth = Math.max(1, s(1));
        ctx.strokeRect(curBx, badgeY, bw, badgeH);
        ctx.fillStyle = b.fg;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(b.text, curBx + bw / 2, badgeY + badgeH / 2 + s(0.5));
        curBx += bw + gap;
      });

      // Caught Fish 32-Bit Sprite
      const spriteImg = fish.image ? loadImg(fish.image) : null;
      const spW = s(88);
      const spH = s(56);
      const spX = cx - Math.round(spW / 2);
      const spY = y0 + s(30);
      if (spriteImg && spriteImg.complete && spriteImg.naturalWidth > 0) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(spriteImg, spX, spY, spW, spH);
      } else {
        ctx.fillStyle = rColor;
        ctx.fillRect(cx - s(22), spY + s(18), s(44), s(18));
      }

      // Species Name & Length / Location Meta
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.font = `900 ${s(11.5)}px "Orbitron", "Fredoka", sans-serif`;
      ctx.fillStyle = "#f8fafc";
      ctx.fillText(String(fish.name || "Mystery Catch"), cx, y0 + s(89));

      ctx.font = `800 ${s(8)}px "Nunito", sans-serif`;
      ctx.fillStyle = "#7dd3fc";
      ctx.fillText(
        `LENGTH: ${fish.lengthCm ?? "--"} CM   |   SPOT: ${String(fish.locationName || "").toUpperCase()}`,
        cx,
        y0 + s(105)
      );

      // Wrapped Species Fun Fact (up to 2 concise lines)
      ctx.font = `700 ${s(7.5)}px "Nunito", sans-serif`;
      ctx.fillStyle = "#cbd5e1";
      const factLines = wrapCanvasText(ctx, fish.fact || "", cw - s(26)).slice(0, 2);
      factLines.forEach((ln, idx) => {
        ctx.fillText(ln, cx, y0 + s(118 + idx * 10));
      });

      // Interactive Canvas Button: [ CAST LINE AGAIN ]
      const btnW = s(168);
      const btnH = s(24);
      const btnX = cx - Math.round(btnW / 2);
      const btnY = y0 + ch - btnH - s(9);
      ctx.fillStyle = "#16a34a";
      ctx.fillRect(btnX, btnY, btnW, btnH);
      ctx.strokeStyle = "#86efac";
      ctx.lineWidth = Math.max(1, s(1.5));
      ctx.strokeRect(btnX, btnY, btnW, btnH);

      ctx.font = `900 ${s(8)}px "Orbitron", sans-serif`;
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#ffffff";
      ctx.fillText("CAST LINE AGAIN [SPACE]", cx, btnY + btnH / 2 + s(0.5));

      resultActionRect = {
        x0: btnX / W,
        y0: btnY / H,
        x1: (btnX + btnW) / W,
        y1: (btnY + btnH) / H
      };
      ctx.restore();
    }
  }

  /**
   * Main per-frame stage render entry point.
   */
  function renderStageFrame({ canvas, world, waveMesh, location, rod, fishCatalog, lastResult, dt }) {
    if (!canvas || !ensureOffscreenCanvases()) return;

    // Strictly cap devicePixelRatio at 2 for locked 60 FPS on classroom iPads
    const dpr = Math.min(typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1, 2);
    const targetW = Math.round(STAGE_W * dpr);
    const targetH = Math.round(STAGE_H * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    // 1. Render 32-bit pixel world into integer 480x240 buffer
    const pctx = worldBuffer.getContext("2d");
    pctx.imageSmoothingEnabled = false;
    pctx.clearRect(0, 0, STAGE_W, STAGE_H);

    pctx.save();
    pctx.translate(world.cameraOffsetX, world.cameraOffsetY);

    // 1a. Blit cached static biome backdrop layer
    const staticBg = getStaticBiomeCanvas(location);
    if (staticBg) {
      pctx.drawImage(staticBg, 0, 0, STAGE_W, STAGE_H);
    }

    // 1b. Living biome parallax, caustics, lanterns, egrets, searchlight, drips & 80-node spring-wave water
    drawLivingBiomeAndWater(pctx, world, waveMesh, location, dt);

    // 1c. Undulating multi-segment underwater fish shadows
    world.ambientShadows.forEach((sh) => drawUndulatingFishShadow(pctx, sh, false));
    if (world.targetShadow && !world.breachFish.active) {
      drawUndulatingFishShadow(pctx, world.targetShadow, true);
    }

    // 1d. Expanding concentric surface ripples
    world.ripples.forEach((rp) => {
      if (rp.delay > 0) return;
      pctx.save();
      pctx.strokeStyle = location?.waterHighlight || "#bae6fd";
      pctx.globalAlpha = clamp(rp.alpha * 0.8, 0, 0.9);
      pctx.lineWidth = 1;
      pctx.beginPath();
      pctx.ellipse(Math.round(rp.x), Math.round(rp.y), rp.r, rp.r * 0.42, 0, 0, Math.PI * 2);
      pctx.stroke();
      pctx.restore();
    });

    // 1e. Articulated 2D Angler + 12-Node Tiered Rod + Dynamic Line + Float
    drawArticulatedAngler(pctx, world.angler, world.phase);
    drawTieredRodLineAndFloat(pctx, world, rod, location);

    // 1f. Leaping fish sprite during 0.35x Slow-Motion Breach
    drawBreachingFish(pctx, world, fishCatalog);

    // 1g. Crown splash water droplets & Tier 3 star-spark cast particles
    world.droplets.forEach((d) => {
      pctx.globalAlpha = clamp(d.life / d.maxLife, 0, 1);
      pctx.fillStyle = d.color;
      pctx.fillRect(Math.round(d.x), Math.round(d.y), d.size, d.size);
    });
    world.starSparks.forEach((sp) => {
      pctx.globalAlpha = clamp(sp.life / sp.maxLife, 0, 1);
      drawPixelStar(pctx, sp.x, sp.y, sp.size, sp.color);
    });
    pctx.globalAlpha = 1;

    pctx.restore();

    // 2. Nearest-neighbor blit onto DPR-capped display canvas + crisp Canvas HUD/Gauges/Reveals
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, targetW, targetH);
    ctx.drawImage(worldBuffer, 0, 0, targetW, targetH);

    drawCanvasHudAndReveals(ctx, targetW, targetH, dpr, world, rod, lastResult);
  }

  function preloadCatalogSprites(fishingData) {
    if (!fishingData) return;
    (fishingData.locations || []).forEach((l) => loadImg(l.image));
    (fishingData.fishCatalog || []).forEach((f) => {
      if (f.locationId === fishingData.activeSession?.locationId) {
        loadImg(f.image);
      }
    });
  }

  function hitTestResultAction(normX, normY) {
    if (!resultActionRect) return false;
    return (
      normX >= resultActionRect.x0 &&
      normX <= resultActionRect.x1 &&
      normY >= resultActionRect.y0 &&
      normY <= resultActionRect.y1
    );
  }

  return {
    renderStageFrame,
    preloadCatalogSprites,
    hitTestResultAction,
    invalidateStaticCache() {
      staticCacheKey = "";
    }
  };
}
