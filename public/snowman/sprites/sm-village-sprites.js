// Build a Snowman Together - Far Alpine Peaks, Frosted Pine Ridges, Living Timber Village & Wildlife
// Covers Depth Layers 1, 2, 4, and 8:
// - Layer 1: Faceted snow-capped alpine peaks with violet-blue shadows, sunlit ridges & ski-lodge windows
// - Layer 2: Layered snow-laden evergreen pine silhouettes tinted with horizon mist
// - Layer 4: Half-timbered alpine cottages, rotating frosted waterwheel, festive bunting, hopping snow-bunnies & robins
// - Layer 8: Foreground framing pine branches & corner lantern silhouette
// Strictly ZERO emojis and ZERO SVG.

import {
  BAYER_4X4,
  createPixelBuffer,
  drawPixelLine,
  SM_PALETTE
} from "../engine/sm-palette.js";

function bakeFrostedPine(heightPx = 38, isForeground = false) {
  const w = Math.max(16, Math.round(heightPx * 0.68));
  const { cvs, ctx } = createPixelBuffer(w, heightPx);
  const cx = w >> 1;

  // Trunk
  ctx.fillStyle = isForeground ? SM_PALETTE.inkDeep : SM_PALETTE.woodDeep;
  ctx.fillRect(cx - 2, heightPx - 7, 4, 7);

  const tiers = 4;
  for (let t = 0; t < tiers; t += 1) {
    const topY = 2 + Math.round((t / tiers) * (heightPx - 14));
    const tierH = Math.round((heightPx - 10) / tiers) + 4;
    const halfSpan = 3 + Math.round(((t + 1) / tiers) * (cx - 2));

    for (let dy = 0; dy < tierH; dy += 1) {
      const span = Math.max(1, Math.round((dy / tierH) * halfSpan));
      const py = topY + dy;
      for (let dx = -span; dx <= span; dx += 1) {
        const px = cx + dx;
        if (isForeground) {
          ctx.fillStyle = dy < 3 && dx < 2 ? SM_PALETTE.snowShadow : SM_PALETTE.inkDeep;
          ctx.fillRect(px, py, 1, 1);
          continue;
        }
        const bayer = BAYER_4X4[((py & 3) << 2) + (px & 3)] / 16;
        // Snow mantle draped over upper boughs
        if (dy < 3 + (bayer > 0.45 ? 2 : 0) && Math.abs(dx) <= span - 1) {
          ctx.fillStyle = dx < 0 ? SM_PALETTE.snowBright : SM_PALETTE.snowMid;
        } else {
          ctx.fillStyle = dx < -1 ? SM_PALETTE.pineMid : dx < 2 ? SM_PALETTE.pineDark : SM_PALETTE.pineShadow;
        }
        ctx.fillRect(px, py, 1, 1);
      }
    }
  }
  return cvs;
}

function bakeAlpineCottage(variant = 0) {
  const w = variant === 0 ? 56 : 48;
  const h = variant === 0 ? 48 : 44;
  const { cvs, ctx } = createPixelBuffer(w, h);
  const cx = w >> 1;
  const roofPeakY = 6;
  const eaveY = 22;

  // Stone chimney
  const chimX = variant === 0 ? cx + 11 : cx - 14;
  ctx.fillStyle = SM_PALETTE.stoneDark;
  ctx.fillRect(chimX, 3, 6, 14);
  ctx.fillStyle = SM_PALETTE.stoneMid;
  ctx.fillRect(chimX + 1, 3, 4, 13);
  ctx.fillStyle = SM_PALETTE.snowCreamHi;
  ctx.fillRect(chimX, 2, 6, 2);

  // Half-timbered plaster & beam walls
  const wallX = 6;
  const wallW = w - 12;
  ctx.fillStyle = SM_PALETTE.stoneShadow;
  ctx.fillRect(wallX, eaveY, wallW, h - eaveY);
  ctx.fillStyle = variant === 0 ? "#d6c8b8" : "#c7d4e6";
  ctx.fillRect(wallX + 2, eaveY + 2, wallW - 4, h - eaveY - 4);

  // Timber framing beams
  ctx.fillStyle = SM_PALETTE.woodDark;
  ctx.fillRect(wallX, eaveY, wallW, 2);
  ctx.fillRect(wallX, eaveY + 12, wallW, 2);
  ctx.fillRect(wallX, eaveY, 2, h - eaveY);
  ctx.fillRect(wallX + wallW - 2, eaveY, 2, h - eaveY);
  ctx.fillRect(cx - 1, eaveY, 2, h - eaveY);

  // Steep snow-laden gable roof
  for (let y = roofPeakY; y <= eaveY; y += 1) {
    const t = (y - roofPeakY) / (eaveY - roofPeakY);
    const half = Math.round(2 + t * (cx - 1));
    ctx.fillStyle = SM_PALETTE.woodDeep;
    ctx.fillRect(cx - half, y + 2, half * 2, 2);
    // Thick sculpted snow blanket
    ctx.fillStyle = SM_PALETTE.snowMid;
    ctx.fillRect(cx - half, y, half * 2, 2);
    ctx.fillStyle = SM_PALETTE.snowCreamHi;
    ctx.fillRect(cx - half, y, Math.max(1, half), 2);
  }

  // Warm glowing mullioned windows
  const winPositions = variant === 0 ? [wallX + 6, wallX + wallW - 14] : [wallX + 5, wallX + wallW - 13];
  for (const wx of winPositions) {
    ctx.fillStyle = SM_PALETTE.woodDeep;
    ctx.fillRect(wx - 1, eaveY + 4, 9, 8);
    ctx.fillStyle = SM_PALETTE.amberMid;
    ctx.fillRect(wx, eaveY + 5, 7, 6);
    ctx.fillStyle = SM_PALETTE.amberCore;
    ctx.fillRect(wx + 1, eaveY + 6, 2, 4);
    // Window crossbars
    ctx.fillStyle = SM_PALETTE.woodDark;
    ctx.fillRect(wx + 3, eaveY + 5, 1, 6);
    ctx.fillRect(wx, eaveY + 8, 7, 1);
    // Snow windowsill
    ctx.fillStyle = SM_PALETTE.snowBright;
    ctx.fillRect(wx - 1, eaveY + 12, 9, 2);
  }

  // Arched oak cottage door
  ctx.fillStyle = SM_PALETTE.woodMid;
  ctx.fillRect(cx - 3, h - 11, 7, 11);
  ctx.fillStyle = SM_PALETTE.amberBright;
  ctx.fillRect(cx + 2, h - 6, 1, 1);

  return { cvs, chimneyOffsetX: chimX + 3, chimneyOffsetY: 2 };
}

export class SnowmanVillageRenderer {
  constructor() {
    this.pineSm = bakeFrostedPine(24, false);
    this.pineMd = bakeFrostedPine(34, false);
    this.pineFg = bakeFrostedPine(56, true);
    this.cottageA = bakeAlpineCottage(0);
    this.cottageB = bakeAlpineCottage(1);
    this.smokeTimer = 0;

    this.bunnies = [
      { x: 112, baseY: 0, dir: 1, phase: 0.2 },
      { x: 306, baseY: 0, dir: -1, phase: 1.9 }
    ];
    this.robins = [
      { x: 184, yOff: -4, dir: 1, phase: 0.7 },
      { x: 392, yOff: -3, dir: -1, phase: 2.3 }
    ];
  }

  drawPeaksAndPines(ctx, w, h, stageIndex) {
    const horizonY = Math.round(h * 0.62);
    const isNight = stageIndex >= 5;
    const isSunset = stageIndex === 3 || stageIndex === 4;

    // Layer 1: Faceted Snow-Capped Alpine Peaks
    const peaks = [
      { cx: Math.round(w * 0.14), topY: Math.round(h * 0.15), baseHalf: Math.round(w * 0.22) },
      { cx: Math.round(w * 0.44), topY: Math.round(h * 0.10), baseHalf: Math.round(w * 0.28) },
      { cx: Math.round(w * 0.79), topY: Math.round(h * 0.13), baseHalf: Math.round(w * 0.26) }
    ];

    const litColor = isNight
      ? SM_PALETTE.snowMidCool
      : isSunset
        ? "#f2c6b6"
        : SM_PALETTE.snowBright;
    const shadeColor = isNight
      ? SM_PALETTE.inkSlate
      : isSunset
        ? "#5d487a"
        : SM_PALETTE.snowDeepShadow;

    for (const pk of peaks) {
      const spanY = horizonY - pk.topY;
      for (let y = pk.topY; y < horizonY; y += 1) {
        const t = (y - pk.topY) / Math.max(1, spanY);
        const halfW = Math.round(t * pk.baseHalf);
        const ridgeShift = Math.round(Math.sin((y - pk.topY) * 0.16) * 4 * t);
        // Sunlit left facet
        ctx.fillStyle = litColor;
        ctx.fillRect(pk.cx - halfW, y, halfW + ridgeShift, 1);
        // Cool violet-blue shadow right facet
        ctx.fillStyle = shadeColor;
        ctx.fillRect(pk.cx + ridgeShift, y, Math.max(1, halfW - ridgeShift), 1);
      }
      // Twinkling distant ski-lodge window lights on mountain flank
      ctx.fillStyle = SM_PALETTE.amberBright;
      ctx.fillRect(pk.cx + 12, pk.topY + Math.round(spanY * 0.62), 2, 1);
      ctx.fillRect(pk.cx + 16, pk.topY + Math.round(spanY * 0.62), 1, 1);
    }

    // Layer 2: Mid-Far Frosted Pine Ridge with Horizon Mist
    ctx.fillStyle = isNight ? SM_PALETTE.inkNight : SM_PALETTE.inkMist;
    ctx.fillRect(0, horizonY - 14, w, 14);
    for (let px = -6; px < w + 12; px += 17) {
      const bob = (px * 7) % 5;
      ctx.drawImage(this.pineSm, px, horizonY - 24 + bob);
    }
  }

  drawLivingVillage(ctx, w, h, timeSec, dt, particles) {
    const horizonY = Math.round(h * 0.62);
    const villageBaseY = horizonY - 4;

    // Background mid pines framing the cottages
    for (const tx of [6, 94, 152, 232, 344, 434]) {
      if (tx < w + 20) {
        ctx.drawImage(this.pineMd, tx, villageBaseY - 32);
      }
    }

    // Timber Alpine Cottages
    const cot1X = Math.round(w * 0.11);
    const cot2X = Math.round(w * 0.58);
    const cot3X = Math.round(w * 0.80);

    ctx.drawImage(this.cottageA.cvs, cot1X, villageBaseY - 46);
    ctx.drawImage(this.cottageB.cvs, cot2X, villageBaseY - 42);
    ctx.drawImage(this.cottageA.cvs, cot3X, villageBaseY - 46);

    // Emit curling chimney smoke puffs periodically
    this.smokeTimer += dt;
    if (this.smokeTimer >= 0.42 && particles) {
      this.smokeTimer = 0;
      particles.spawnChimneySmoke(cot1X + this.cottageA.chimneyOffsetX, villageBaseY - 46 + this.cottageA.chimneyOffsetY);
      particles.spawnChimneySmoke(cot2X + this.cottageB.chimneyOffsetX, villageBaseY - 42 + this.cottageB.chimneyOffsetY);
    }

    // Rotating 8-spoke frosted timber waterwheel attached to right mill cottage
    const wheelCx = cot2X + 52;
    const wheelCy = villageBaseY - 14;
    const r = 10;
    ctx.fillStyle = SM_PALETTE.woodDark;
    for (let deg = 0; deg < 16; deg += 1) {
      const a = (deg / 16) * Math.PI * 2;
      ctx.fillRect(Math.round(wheelCx + Math.cos(a) * r), Math.round(wheelCy + Math.sin(a) * r), 2, 2);
    }
    for (let sp = 0; sp < 4; sp += 1) {
      const ang = timeSec * 1.1 + (sp * Math.PI) / 4;
      const dx = Math.round(Math.cos(ang) * (r - 1));
      const dy = Math.round(Math.sin(ang) * (r - 1));
      drawPixelLine(ctx, wheelCx - dx, wheelCy - dy, wheelCx + dx, wheelCy + dy, SM_PALETTE.woodLight, 1);
    }
    ctx.fillStyle = SM_PALETTE.iceCyan;
    ctx.fillRect(wheelCx - 2, wheelCy + r, 5, 3);

    // Fluttering festive bunting flags strung across the plaza cottages
    const buntStartX = cot1X + 48;
    const buntEndX = cot2X + 6;
    const buntSpan = Math.max(20, buntEndX - buntStartX);
    const flagColors = [SM_PALETTE.crimsonHi, SM_PALETTE.amberBright, SM_PALETTE.auroraEmerald, SM_PALETTE.royalHi];
    for (let fx = 0; fx <= buntSpan; fx += 6) {
      const t = fx / buntSpan;
      const sag = Math.sin(t * Math.PI) * 8 + Math.sin(timeSec * 4 + fx * 0.2) * 1.1;
      const px = buntStartX + fx;
      const py = Math.round(villageBaseY - 32 + sag);
      ctx.fillStyle = SM_PALETTE.ironMid;
      ctx.fillRect(px, py, 6, 1);
      ctx.fillStyle = flagColors[(fx / 6) % flagColors.length | 0];
      ctx.fillRect(px + 1, py + 1, 3, 3);
      ctx.fillRect(px + 2, py + 4, 1, 1);
    }

    // Hopping 4-frame pixel snow-bunnies
    for (const bun of this.bunnies) {
      const cycle = (timeSec * 2.2 + bun.phase) % 2.4;
      const hopping = cycle < 0.7;
      if (hopping) {
        bun.x += bun.dir * 14 * dt;
        if (bun.x < 70) bun.dir = 1;
        if (bun.x > w - 80) bun.dir = -1;
      }
      const hopY = hopping ? -Math.round(Math.sin((cycle / 0.7) * Math.PI) * 5) : 0;
      const bx = Math.round(bun.x);
      const by = villageBaseY - 2 + hopY;
      ctx.fillStyle = SM_PALETTE.snowCreamHi;
      ctx.fillRect(bx - 2, by - 3, 5, 3);
      ctx.fillRect(bx + (bun.dir > 0 ? 1 : -2), by - 6, 2, 3);
      ctx.fillStyle = SM_PALETTE.auroraPink;
      ctx.fillRect(bx + (bun.dir > 0 ? 2 : -2), by - 4, 1, 1);
    }

    // Bobbing red-breasted winter robins perched along the wooden balustrade
    for (const rb of this.robins) {
      const bob = Math.sin(timeSec * 5 + rb.phase) > 0.3 ? -1 : 0;
      const rx = Math.min(w - 24, rb.x);
      const ry = horizonY - 11 + bob;
      ctx.fillStyle = SM_PALETTE.woodMid;
      ctx.fillRect(rx - 2, ry, 4, 3);
      ctx.fillStyle = SM_PALETTE.crimsonHi;
      ctx.fillRect(rx + (rb.dir > 0 ? 0 : -2), ry + 1, 2, 2);
      ctx.fillStyle = SM_PALETTE.amberBright;
      ctx.fillRect(rx + (rb.dir > 0 ? 2 : -3), ry + 1, 1, 1);
    }
  }

  drawForegroundFraming(ctx, w, h) {
    // Layer 8: Darkened snow-laden pine silhouettes framing bottom-left & top-left/right corners
    ctx.drawImage(this.pineFg, -14, h - 50);
    ctx.drawImage(this.pineFg, w - 24, h - 48);

    // Top overhanging frosted pine boughs framing the diorama corners
    ctx.fillStyle = SM_PALETTE.inkDeep;
    ctx.fillRect(0, 0, 34, 7);
    ctx.fillRect(0, 7, 20, 5);
    ctx.fillStyle = SM_PALETTE.snowShadow;
    ctx.fillRect(2, 0, 26, 3);

    ctx.fillStyle = SM_PALETTE.inkDeep;
    ctx.fillRect(w - 36, 0, 36, 7);
    ctx.fillRect(w - 22, 7, 22, 5);
    ctx.fillStyle = SM_PALETTE.snowShadow;
    ctx.fillRect(w - 30, 0, 28, 3);
  }
}
