// Build a Snowman Together - Seamless 16x16 & 32x32 Midground Plaza Tilesets & Props
// Pre-baked into offscreen integer pixel atlases once on mount:
// - Blue-shadowed snowdrifts, swept winter cobblestones, carved timber rails
// - Wrought-iron gas streetlamps, steaming hot-cocoa stall, stone bonfire brazier, frozen fountain pond
// Strictly ZERO emojis and ZERO SVG.

import {
  BAYER_4X4,
  createPixelBuffer,
  drawDitheredOval,
  drawPixelLine,
  drawShadedPixelSphere,
  SM_PALETTE
} from "../engine/sm-palette.js";

function bakeSnowTile16(variant = 0) {
  const { cvs, ctx } = createPixelBuffer(16, 16);
  for (let y = 0; y < 16; y += 1) {
    for (let x = 0; x < 16; x += 1) {
      const wave = Math.sin((x + variant * 5) * 0.42) * 2.1 + Math.cos((y + variant * 3) * 0.48) * 1.6;
      const bayer = BAYER_4X4[((y & 3) << 2) + (x & 3)] / 16;
      let col = SM_PALETTE.snowLight;
      if (wave + bayer > 1.8) col = SM_PALETTE.snowCreamHi;
      else if (wave + bayer > 0.6) col = SM_PALETTE.snowBright;
      else if (wave + bayer < -0.9) col = SM_PALETTE.snowMidCool;
      else if (wave + bayer < -0.1) col = SM_PALETTE.snowMid;
      ctx.fillStyle = col;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  return cvs;
}

function bakeCobbleTile16(variant = 0) {
  const { cvs, ctx } = createPixelBuffer(16, 16);
  // Snow-packed mortar bed
  ctx.fillStyle = SM_PALETTE.snowShadow;
  ctx.fillRect(0, 0, 16, 16);

  const stones =
    variant === 0
      ? [
          { x: 1, y: 1, w: 6, h: 4 },
          { x: 8, y: 1, w: 7, h: 4 },
          { x: 0, y: 6, w: 4, h: 4 },
          { x: 5, y: 6, w: 6, h: 4 },
          { x: 12, y: 6, w: 4, h: 4 },
          { x: 1, y: 11, w: 7, h: 4 },
          { x: 9, y: 11, w: 6, h: 4 }
        ]
      : [
          { x: 0, y: 1, w: 5, h: 4 },
          { x: 6, y: 1, w: 5, h: 4 },
          { x: 12, y: 1, w: 4, h: 4 },
          { x: 2, y: 6, w: 6, h: 4 },
          { x: 9, y: 6, w: 6, h: 4 },
          { x: 0, y: 11, w: 6, h: 4 },
          { x: 7, y: 11, w: 8, h: 4 }
        ];

  for (let i = 0; i < stones.length; i += 1) {
    const s = stones[i];
    ctx.fillStyle = SM_PALETTE.stoneDark;
    ctx.fillRect(s.x, s.y + 1, s.w, s.h);
    ctx.fillStyle = i % 2 === 0 ? SM_PALETTE.stoneMid : SM_PALETTE.stoneShadow;
    ctx.fillRect(s.x, s.y, s.w, s.h - 1);
    // Top frost highlight edge
    ctx.fillStyle = i % 3 === 0 ? SM_PALETTE.snowMid : SM_PALETTE.stoneLight;
    ctx.fillRect(s.x + 1, s.y, Math.max(1, s.w - 2), 1);
  }
  return cvs;
}

function bakeTimberRailTile32() {
  const { cvs, ctx } = createPixelBuffer(32, 20);
  // Posts at x=2 and x=18
  for (const px of [1, 17]) {
    ctx.fillStyle = SM_PALETTE.woodDeep;
    ctx.fillRect(px, 3, 5, 16);
    ctx.fillStyle = SM_PALETTE.woodMid;
    ctx.fillRect(px + 1, 3, 3, 15);
    ctx.fillStyle = SM_PALETTE.woodLight;
    ctx.fillRect(px + 1, 4, 1, 13);
    // Snow cap on post
    ctx.fillStyle = SM_PALETTE.snowMid;
    ctx.fillRect(px, 2, 5, 2);
    ctx.fillStyle = SM_PALETTE.snowCreamHi;
    ctx.fillRect(px + 1, 1, 3, 2);
  }
  // Upper & lower horizontal carved beams
  for (const ry of [6, 13]) {
    ctx.fillStyle = SM_PALETTE.woodDark;
    ctx.fillRect(0, ry, 32, 3);
    ctx.fillStyle = SM_PALETTE.woodWarm;
    ctx.fillRect(0, ry, 32, 2);
  }
  // Snow resting along upper rail
  ctx.fillStyle = SM_PALETTE.snowBright;
  ctx.fillRect(6, 5, 11, 1);
  ctx.fillRect(22, 5, 9, 1);
  return cvs;
}

function bakeStreetlampSprite() {
  const { cvs, ctx } = createPixelBuffer(24, 72);
  // Stone plinth base
  ctx.fillStyle = SM_PALETTE.stoneDark;
  ctx.fillRect(7, 64, 10, 8);
  ctx.fillStyle = SM_PALETTE.stoneMid;
  ctx.fillRect(8, 62, 8, 9);
  ctx.fillStyle = SM_PALETTE.snowBright;
  ctx.fillRect(7, 61, 10, 2);

  // Fluted wrought-iron column
  ctx.fillStyle = SM_PALETTE.ironDark;
  ctx.fillRect(10, 22, 4, 40);
  ctx.fillStyle = SM_PALETTE.ironMid;
  ctx.fillRect(11, 22, 2, 40);
  ctx.fillStyle = SM_PALETTE.ironSpec;
  ctx.fillRect(11, 26, 1, 32);

  // Decorative cross-arm (for wreath / hanging sign)
  ctx.fillStyle = SM_PALETTE.ironDark;
  ctx.fillRect(6, 24, 12, 2);
  ctx.fillStyle = SM_PALETTE.hollyGreen;
  ctx.fillRect(7, 26, 3, 3);
  ctx.fillRect(14, 26, 3, 3);
  ctx.fillStyle = SM_PALETTE.hollyBerry;
  ctx.fillRect(8, 27, 1, 1);
  ctx.fillRect(15, 27, 1, 1);

  // Mullioned glass gas-lantern head
  ctx.fillStyle = SM_PALETTE.ironDark;
  ctx.fillRect(7, 9, 10, 13);
  ctx.fillStyle = SM_PALETTE.amberMid;
  ctx.fillRect(8, 11, 8, 9);
  ctx.fillStyle = SM_PALETTE.amberCore;
  ctx.fillRect(10, 12, 4, 7);
  // Iron mullions
  ctx.fillStyle = SM_PALETTE.ironDark;
  ctx.fillRect(11, 10, 2, 11);
  // Lantern roof + snow tuft
  ctx.fillStyle = SM_PALETTE.ironMid;
  ctx.fillRect(6, 8, 12, 2);
  ctx.fillRect(9, 6, 6, 2);
  ctx.fillStyle = SM_PALETTE.snowCreamHi;
  ctx.fillRect(7, 6, 7, 2);
  return cvs;
}

function bakeHotCocoaStall() {
  const { cvs, ctx } = createPixelBuffer(76, 60);
  // Timber booth counter & back wall
  ctx.fillStyle = SM_PALETTE.woodDeep;
  ctx.fillRect(8, 16, 60, 42);
  ctx.fillStyle = SM_PALETTE.woodDark;
  ctx.fillRect(10, 18, 56, 18);
  // Warm glowing interior shelf
  ctx.fillStyle = SM_PALETTE.amberDeep;
  ctx.fillRect(13, 20, 50, 14);
  ctx.fillStyle = SM_PALETTE.amberBright;
  ctx.fillRect(16, 22, 44, 10);

  // Copper cocoa urn & porcelain mugs on counter
  ctx.fillStyle = SM_PALETTE.emberOrange;
  ctx.fillRect(22, 25, 8, 9);
  ctx.fillStyle = SM_PALETTE.amberCore;
  ctx.fillRect(24, 26, 3, 6);
  // Mugs
  for (const mx of [36, 43, 50]) {
    ctx.fillStyle = SM_PALETTE.crimsonCloth;
    ctx.fillRect(mx, 30, 4, 4);
    ctx.fillStyle = SM_PALETTE.snowCreamHi;
    ctx.fillRect(mx + 1, 29, 2, 1);
  }

  // Front panelled counter with vertical planks
  ctx.fillStyle = SM_PALETTE.woodMid;
  ctx.fillRect(7, 36, 62, 21);
  for (let px = 11; px < 66; px += 6) {
    ctx.fillStyle = SM_PALETTE.woodDark;
    ctx.fillRect(px, 37, 1, 19);
    ctx.fillStyle = SM_PALETTE.woodLight;
    ctx.fillRect(px + 1, 37, 2, 18);
  }
  // Snow-dusted counter ledge
  ctx.fillStyle = SM_PALETTE.woodTan;
  ctx.fillRect(6, 34, 64, 3);
  ctx.fillStyle = SM_PALETTE.snowBright;
  ctx.fillRect(6, 56, 64, 3);

  // Striped crimson & cream scalloped market awning
  for (let i = 0; i < 10; i += 1) {
    const sx = 4 + i * 7;
    const isRed = i % 2 === 0;
    ctx.fillStyle = isRed ? SM_PALETTE.crimsonCloth : SM_PALETTE.snowBright;
    ctx.fillRect(sx, 7, 7, 10);
    ctx.fillStyle = isRed ? SM_PALETTE.crimsonHi : SM_PALETTE.snowCreamHi;
    ctx.fillRect(sx + 1, 5, 5, 3);
    // Scallop fringe
    ctx.fillStyle = isRed ? SM_PALETTE.emberCrimson : SM_PALETTE.snowMid;
    ctx.fillRect(sx + 1, 17, 5, 2);
  }

  // Snow blanket atop stall roof
  ctx.fillStyle = SM_PALETTE.snowMid;
  ctx.fillRect(5, 3, 66, 3);
  ctx.fillStyle = SM_PALETTE.snowCreamHi;
  ctx.fillRect(7, 1, 62, 3);

  // Holly garland along counter front
  for (let gx = 12; gx <= 60; gx += 8) {
    ctx.fillStyle = SM_PALETTE.hollyGreen;
    ctx.fillRect(gx, 38, 6, 3);
    ctx.fillStyle = SM_PALETTE.hollyBerry;
    ctx.fillRect(gx + 2, 39, 2, 2);
  }
  return cvs;
}

function bakeBonfireBrazier() {
  const { cvs, ctx } = createPixelBuffer(32, 28);
  drawDitheredOval(ctx, 16, 23, 14, 4, SM_PALETTE.stoneDark, SM_PALETTE.snowShadow);
  // Circular stone ring
  const ringRamp = [SM_PALETTE.stoneDark, SM_PALETTE.stoneShadow, SM_PALETTE.stoneMid, SM_PALETTE.stoneLight];
  for (const sx of [5, 9, 14, 19, 24]) {
    drawShadedPixelSphere(ctx, sx, 21, 3, ringRamp);
  }
  // Crossed firewood logs
  drawPixelLine(ctx, 8, 20, 23, 14, SM_PALETTE.woodDark, 2);
  drawPixelLine(ctx, 23, 20, 9, 14, SM_PALETTE.woodMid, 2);
  return cvs;
}

export class SnowmanPlazaTileset {
  constructor() {
    this.snowA = bakeSnowTile16(0);
    this.snowB = bakeSnowTile16(1);
    this.cobbleA = bakeCobbleTile16(0);
    this.cobbleB = bakeCobbleTile16(1);
    this.rail = bakeTimberRailTile32();
    this.streetlamp = bakeStreetlampSprite();
    this.cocoaStall = bakeHotCocoaStall();
    this.bonfire = bakeBonfireBrazier();
  }

  /**
   * Renders Layer 5 (Midground Snow-Covered Plaza, Frozen Fountain Basin, Cocoa Stall, Lamps, Bonfire)
   * and returns exact world coordinates for lamps, bonfire, fountain pond, and snowman anchor.
   */
  drawPlaza(ctx, w, h, timeSec, stageIndex) {
    const horizonY = Math.round(h * 0.62);
    const cobbleTopY = horizonY + 14;
    const pondCenterX = Math.round(w * 0.72);
    const pondCenterY = cobbleTopY + Math.round((h - cobbleTopY) * 0.44);
    const pondRx = Math.round(w * 0.16);
    const pondRy = Math.max(15, Math.round(h * 0.065));

    // 1. Seamless snowdrift apron behind the cobble square
    for (let y = horizonY - 4; y < cobbleTopY + 6; y += 16) {
      for (let x = 0; x < w; x += 16) {
        const tile = ((x >> 4) + (y >> 4)) % 2 === 0 ? this.snowA : this.snowB;
        ctx.drawImage(tile, x, y);
      }
    }

    // 2. Seamless swept cobblestone plaza floor
    for (let y = cobbleTopY; y < h; y += 16) {
      for (let x = 0; x < w; x += 16) {
        const tile = ((x >> 4) + (y >> 4)) % 2 === 0 ? this.cobbleA : this.cobbleB;
        ctx.drawImage(tile, x, y);
      }
    }

    // Soft sculpted snowdrifts hugging left/right borders of plaza
    drawDitheredOval(ctx, 26, cobbleTopY + 6, 48, 10, SM_PALETTE.snowBright, SM_PALETTE.snowMid);
    drawDitheredOval(ctx, w - 30, cobbleTopY + 8, 54, 11, SM_PALETTE.snowBright, SM_PALETTE.snowMid);

    // 3. Carved wooden balustrade rail along plaza promenade edge
    for (let x = -8; x < w + 16; x += 32) {
      // Leave central promenade archway open
      if (x > w * 0.28 && x < w * 0.44) continue;
      ctx.drawImage(this.rail, x, horizonY - 9);
    }

    // 4. Frozen octagonal stone fountain basin (surface for Layer 6 scanline ice reflections!)
    drawDitheredOval(ctx, pondCenterX, pondCenterY + 2, pondRx + 7, pondRy + 5, SM_PALETTE.stoneDark, SM_PALETTE.snowShadow);
    drawDitheredOval(ctx, pondCenterX, pondCenterY, pondRx + 5, pondRy + 3, SM_PALETTE.stoneMid, SM_PALETTE.stoneLight);
    drawDitheredOval(ctx, pondCenterX, pondCenterY, pondRx, pondRy, SM_PALETTE.inkSlate, SM_PALETTE.snowDeepShadow);
    // Frosted glaze sheen across ice pond
    ctx.fillStyle = SM_PALETTE.snowMidCool;
    ctx.fillRect(pondCenterX - pondRx + 8, pondCenterY - 2, pondRx - 10, 1);
    ctx.fillRect(pondCenterX - 4, pondCenterY + 4, pondRx - 14, 1);

    // 5. Steaming Hot-Cocoa Timber Stall on left side of plaza
    const stallX = 14;
    const stallY = horizonY - 38;
    ctx.drawImage(this.cocoaStall, stallX, stallY);
    // Animated cocoa steam curls from copper kettle
    for (let s = 0; s < 4; s += 1) {
      const phase = (timeSec * 1.6 + s * 0.55) % 2.2;
      const sx = stallX + 25 + Math.round(Math.sin(timeSec * 3 + s) * 2);
      const sy = stallY + 23 - Math.round(phase * 7);
      if (phase < 1.8) {
        ctx.fillStyle = phase < 0.9 ? SM_PALETTE.snowCreamHi : SM_PALETTE.snowMid;
        ctx.fillRect(sx, sy, 2, 1);
      }
    }

    // 6. Wrought-iron gas streetlamps across promenade
    const lampCoords = [
      { x: Math.round(w * 0.23), y: horizonY - 54 },
      { x: Math.round(w * 0.54), y: horizonY - 54 },
      { x: Math.round(w * 0.88), y: horizonY - 50 }
    ];
    for (const lp of lampCoords) {
      ctx.drawImage(this.streetlamp, lp.x - 12, lp.y);
    }

    // 7. Crackling stone bonfire brazier with multi-frame pixel flames
    const fireX = Math.round(w * 0.55);
    const fireY = cobbleTopY + 14;
    ctx.drawImage(this.bonfire, fireX - 16, fireY - 14);
    const flicker = Math.sin(timeSec * 13) * 2;
    ctx.fillStyle = SM_PALETTE.emberOrange;
    ctx.fillRect(fireX - 6, fireY - 10, 12, 6);
    ctx.fillStyle = SM_PALETTE.amberBright;
    ctx.fillRect(fireX - 4, fireY - 13 + Math.round(flicker * 0.5), 8, 7);
    ctx.fillStyle = SM_PALETTE.amberCore;
    ctx.fillRect(fireX - 2, fireY - 11, 4, 5);

    // Stage 6-7 Plaza Ice Lanterns ringing the snowman pedestal
    const smCenterX = Math.round(w * 0.34);
    const smBaseY = cobbleTopY + Math.round((h - cobbleTopY) * 0.56);
    const iceLanterns = [];
    if (stageIndex >= 6) {
      for (let i = 0; i < 4; i += 1) {
        const ang = -0.2 + (i / 3) * (Math.PI + 0.4);
        const lx = Math.round(smCenterX + Math.cos(ang) * 56);
        const ly = Math.round(smBaseY + Math.sin(ang) * 16 - 4);
        iceLanterns.push({ x: lx, y: ly });
        ctx.fillStyle = SM_PALETTE.snowShadow;
        ctx.fillRect(lx - 3, ly - 5, 6, 7);
        ctx.fillStyle = SM_PALETTE.iceCyan;
        ctx.fillRect(lx - 2, ly - 4, 4, 5);
        ctx.fillStyle = SM_PALETTE.amberCore;
        ctx.fillRect(lx - 1, ly - 3, 2, 3);
      }
    }

    return {
      horizonY,
      cobbleTopY,
      snowmanX: smCenterX,
      snowmanBaseY: smBaseY,
      pond: { cx: pondCenterX, cy: pondCenterY, rx: pondRx, ry: pondRy },
      lamps: lampCoords.map((l) => ({ x: l.x, y: l.y + 14 })),
      cocoaLight: { x: stallX + 36, y: stallY + 26 },
      bonfire: { x: fireX, y: fireY - 8 },
      iceLanterns
    };
  }
}
