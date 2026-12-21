// Build a Snowman Together - 56-Colour Hue-Shifted Alpine Palette & Integer Pixel Helpers
// Zero flat #000000 or #FFFFFF shading: shadows shift toward cool indigo-violet,
// midtones traverse slate-cerulean frost, and highlights warm toward cream-ivory & lantern gold.
// Strictly ZERO emojis and ZERO SVG.

export const SM_PALETTE = Object.freeze({
  // 1-6: Deep Twilight & Indigo Shadow Ramp (Never #000000)
  inkDeep: "#11172b",
  inkNight: "#18213d",
  inkViolet: "#232d52",
  inkSlate: "#2f3d69",
  inkMist: "#3e5185",
  inkHorizon: "#536ba3",

  // 7-14: Morning & Sunset Sky Ramp
  skyCobaltTop: "#1f3c78",
  skyCobaltMid: "#3362ad",
  skyCobaltLow: "#5d93d4",
  skyMorningGlow: "#9bc7f0",
  skySunsetTop: "#2c2454",
  skySunsetViolet: "#5e366e",
  skySunsetRose: "#b85678",
  skySunsetGold: "#eba065",

  // 15-22: Hue-Shifted Snow & Ice Ramp (Cool Blue-Violet Shadow -> Warm Ivory Frost Highlight)
  snowDeepShadow: "#465b8c",
  snowShadow: "#627cb0",
  snowMidCool: "#86a3d1",
  snowMid: "#aec8eb",
  snowLight: "#cfe2f7",
  snowBright: "#e4f0fc",
  snowCreamHi: "#f3f8fe",
  iceCyan: "#7be0f2",

  // 23-30: Alpine Stone & Cobblestone Ramp
  stoneDark: "#27304a",
  stoneShadow: "#3b4769",
  stoneMid: "#55648a",
  stoneLight: "#7889b0",
  stoneRim: "#9fb0d4",
  ironDark: "#1d2438",
  ironMid: "#364261",
  ironSpec: "#6c7da3",

  // 31-37: Cedar Timber, Scaffolding & Birch Bark Ramp
  woodDeep: "#381d17",
  woodDark: "#542c1e",
  woodMid: "#7a4329",
  woodWarm: "#a35e36",
  woodLight: "#c9824b",
  woodTan: "#e3ab74",
  carrotOrange: "#eb6b26",
  carrotHi: "#ffa047",

  // 38-44: Frosted Pine & Evergreen Ramp
  pineShadow: "#162b38",
  pineDark: "#1e404a",
  pineMid: "#2b5c5e",
  pineLight: "#417d73",
  pineFrost: "#7bb0a8",
  hollyGreen: "#2d7a4d",
  hollyBerry: "#d63a49",

  // 45-51: Warm Lantern, Bonfire & Fairy-Light Ramp
  emberCrimson: "#9e2a2b",
  emberOrange: "#d95b26",
  amberDeep: "#d9822b",
  amberMid: "#f2ad42",
  amberBright: "#ffd166",
  amberCore: "#ffedb3",
  brassGold: "#d49b38",

  // 52-58: Starlight Aurora, Festive Fabrics & Co-Op Sync Ramp
  auroraTeal: "#188c8a",
  auroraEmerald: "#3be3b0",
  auroraMint: "#8cffdb",
  auroraMagenta: "#9c388c",
  auroraPink: "#e066b5",
  syncCyan: "#3de8ff",
  crimsonCloth: "#c43548",
  crimsonHi: "#eb5e70",
  royalCloth: "#266ec2",
  royalHi: "#54a2eb",
  plumCloth: "#683ca8",
  plumHi: "#9b6ee0"
});

// Classic 4x4 Bayer ordered dithering threshold matrix (0..15)
export const BAYER_4X4 = Object.freeze([
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5
]);

export function createPixelBuffer(w, h) {
  const cvs = document.createElement("canvas");
  cvs.width = Math.max(1, w | 0);
  cvs.height = Math.max(1, h | 0);
  const ctx = cvs.getContext("2d", { alpha: true });
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
  }
  return { cvs, ctx };
}

/**
 * Draws a Bayer-dithered vertical gradient band between two hex colours at 1x1 pixel precision.
 */
export function fillDitheredBand(ctx, x0, y0, w, h, topHex, botHex) {
  const hSafe = Math.max(1, h | 0);
  for (let dy = 0; dy < hSafe; dy += 1) {
    const t = dy / hSafe;
    const threshold = t * 16;
    const py = (y0 + dy) | 0;
    const bayerRow = (py & 3) << 2;
    for (let dx = 0; dx < w; dx += 1) {
      const px = (x0 + dx) | 0;
      const bVal = BAYER_4X4[bayerRow + (px & 3)];
      ctx.fillStyle = threshold > bVal + 0.5 ? botHex : topHex;
      ctx.fillRect(px, py, 1, 1);
    }
  }
}

/**
 * Draws a pixel-shaded sphere (snowball, puff, boulder, lantern globe) using
 * 4-5 hue-shifted colour bands + Bayer dithered transitions + optional rim light.
 */
export function drawShadedPixelSphere(ctx, cx, cy, r, ramp, rimHex = null) {
  const rInt = Math.max(1, Math.round(r));
  const rSq = r * r;
  const lightX = -0.38;
  const lightY = -0.46;

  for (let dy = -rInt; dy <= rInt; dy += 1) {
    for (let dx = -rInt; dx <= rInt; dx += 1) {
      const dSq = dx * dx + dy * dy;
      if (dSq > rSq) continue;

      const nx = dx / r;
      const ny = dy / r;
      const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
      // Directional light dot product mapped to 0..1
      const lambert = Math.max(0, Math.min(1, nx * lightX + ny * lightY + nz * 0.8 + 0.16));
      const px = (cx + dx) | 0;
      const py = (cy + dy) | 0;
      const bayer = BAYER_4X4[((py & 3) << 2) + (px & 3)] / 16;

      // Optional warm bottom-right lantern bounce rim
      if (rimHex && nx > 0.45 && ny > 0.15 && nz < 0.52 && bayer > 0.35) {
        ctx.fillStyle = rimHex;
        ctx.fillRect(px, py, 1, 1);
        continue;
      }

      const scaled = lambert * (ramp.length - 1);
      const loIdx = Math.max(0, Math.min(ramp.length - 1, Math.floor(scaled)));
      const hiIdx = Math.min(ramp.length - 1, loIdx + 1);
      const frac = scaled - loIdx;
      ctx.fillStyle = frac > bayer ? ramp[hiIdx] : ramp[loIdx];
      ctx.fillRect(px, py, 1, 1);
    }
  }
}

/**
 * Draws a crisp integer pixel line (Bresenham) with zero anti-aliasing blur.
 */
export function drawPixelLine(ctx, x0, y0, x1, y1, hex, thickness = 1) {
  let ax = x0 | 0;
  let ay = y0 | 0;
  const bx = x1 | 0;
  const by = y1 | 0;
  const dx = Math.abs(bx - ax);
  const dy = -Math.abs(by - ay);
  const sx = ax < bx ? 1 : -1;
  const sy = ay < by ? 1 : -1;
  let err = dx + dy;
  const sz = Math.max(1, thickness | 0);
  ctx.fillStyle = hex;

  for (let guard = 0; guard < 1024; guard += 1) {
    ctx.fillRect(ax, ay, sz, sz);
    if (ax === bx && ay === by) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      ax += sx;
    }
    if (e2 <= dx) {
      err += dx;
      ay += sy;
    }
  }
}

/**
 * Draws a pixel oval / contact shadow with ordered Bayer dithered edge.
 */
export function drawDitheredOval(ctx, cx, cy, rx, ry, innerHex, outerHex = null) {
  const rxI = Math.max(1, Math.round(rx));
  const ryI = Math.max(1, Math.round(ry));
  for (let dy = -ryI; dy <= ryI; dy += 1) {
    for (let dx = -rxI; dx <= rxI; dx += 1) {
      const norm = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
      if (norm > 1) continue;
      const px = (cx + dx) | 0;
      const py = (cy + dy) | 0;
      const bayer = BAYER_4X4[((py & 3) << 2) + (px & 3)] / 16;
      if (norm > 0.68) {
        if (bayer > (1 - norm) * 3.1) {
          if (outerHex) {
            ctx.fillStyle = outerHex;
            ctx.fillRect(px, py, 1, 1);
          }
          continue;
        }
      }
      ctx.fillStyle = innerHex;
      ctx.fillRect(px, py, 1, 1);
    }
  }
}
