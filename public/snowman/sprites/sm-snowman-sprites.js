// Build a Snowman Together - Multi-Frame 32-Bit Giant Snowman Renderer
// All 7 Progressive Stages + 4 Themes (classic_tophat, alpine_skier, starlight_wizard, samoyed_snowpup):
// - Hue-shifted dithered snow spheres (cool violet-blue shadow -> cerulean -> warm cream frost + amber bounce rim)
// - Pine timber scaffolding & ladders during Stages 2-4
// - Blinking/winking coal eyes, carved carrot nose, textured waving birch arms
// - 6-frame wind-fluttered woven scarf, signature hats, Stage 6-7 glowing fairy lights
// - 12-frame Stage 7 joyful celebration dance + floating starlight crown!
// Strictly ZERO emojis and ZERO SVG.

import { SNOWMAN_THEME_BY_ID } from "../data/sm-themes.js";
import {
  drawDitheredOval,
  drawPixelLine,
  drawShadedPixelSphere,
  SM_PALETTE
} from "../engine/sm-palette.js";

const SNOW_SPHERE_RAMP = [
  SM_PALETTE.snowDeepShadow,
  SM_PALETTE.snowShadow,
  SM_PALETTE.snowMidCool,
  SM_PALETTE.snowLight,
  SM_PALETTE.snowBright,
  SM_PALETTE.snowCreamHi
];

function drawPineScaffolding(ctx, cx, baseY, maxTopY) {
  const leftPost = cx - 35;
  const rightPost = cx + 33;

  // Rear diagonal cross-braces
  drawPixelLine(ctx, leftPost + 2, baseY - 2, rightPost, maxTopY + 6, SM_PALETTE.woodDeep, 1);
  drawPixelLine(ctx, rightPost, baseY - 2, leftPost + 2, maxTopY + 6, SM_PALETTE.woodDeep, 1);

  // Vertical pine scaffold uprights
  for (const px of [leftPost, rightPost]) {
    ctx.fillStyle = SM_PALETTE.woodDeep;
    ctx.fillRect(px, maxTopY, 4, baseY - maxTopY);
    ctx.fillStyle = SM_PALETTE.woodWarm;
    ctx.fillRect(px + 1, maxTopY, 2, baseY - maxTopY);
    ctx.fillStyle = SM_PALETTE.snowBright;
    ctx.fillRect(px, maxTopY - 1, 4, 2);
  }

  // Horizontal plank decks
  const platformCount = Math.max(1, Math.floor((baseY - maxTopY) / 26));
  for (let p = 1; p <= platformCount; p += 1) {
    const py = baseY - p * 24;
    if (py < maxTopY + 2) break;
    ctx.fillStyle = SM_PALETTE.woodDark;
    ctx.fillRect(leftPost - 3, py, rightPost - leftPost + 10, 3);
    ctx.fillStyle = SM_PALETTE.woodLight;
    ctx.fillRect(leftPost - 3, py, rightPost - leftPost + 10, 1);
  }

  // Climbing builder ladder on left upright
  const ladX = leftPost - 7;
  ctx.fillStyle = SM_PALETTE.woodMid;
  ctx.fillRect(ladX, maxTopY + 6, 2, baseY - maxTopY - 6);
  ctx.fillRect(ladX + 6, maxTopY + 6, 2, baseY - maxTopY - 6);
  for (let ry = baseY - 6; ry > maxTopY + 8; ry -= 6) {
    ctx.fillStyle = SM_PALETTE.woodTan;
    ctx.fillRect(ladX + 1, ry, 6, 1);
  }
}

function drawBirchArms(ctx, midX, midY, stageIndex, danceFrame, timeSec) {
  const isDancing = stageIndex >= 7;
  const leftWave = isDancing
    ? Math.sin((danceFrame / 12) * Math.PI * 2) * 10
    : Math.sin(timeSec * 2.2) * 2.5;
  const rightWave = isDancing
    ? -Math.sin((danceFrame / 12) * Math.PI * 2) * 11
    : Math.cos(timeSec * 2.0) * 3;

  const lx0 = midX - 18;
  const ly0 = midY - 3;
  const lx1 = lx0 - 18;
  const ly1 = Math.round(ly0 - 11 + leftWave);

  const rx0 = midX + 18;
  const ry0 = midY - 3;
  const rx1 = rx0 + 19;
  const ry1 = Math.round(ry0 - 13 + rightWave);

  // Textured birch limbs + twig fingers
  drawPixelLine(ctx, lx0, ly0, lx1, ly1, SM_PALETTE.woodDark, 2);
  drawPixelLine(ctx, lx0, ly0 - 1, lx1, ly1 - 1, SM_PALETTE.woodLight, 1);
  drawPixelLine(ctx, lx1, ly1, lx1 - 5, ly1 - 4, SM_PALETTE.woodWarm, 1);
  drawPixelLine(ctx, lx1, ly1, lx1 - 6, ly1 + 2, SM_PALETTE.woodWarm, 1);

  drawPixelLine(ctx, rx0, ry0, rx1, ry1, SM_PALETTE.woodDark, 2);
  drawPixelLine(ctx, rx0, ry0 - 1, rx1, ry1 - 1, SM_PALETTE.woodLight, 1);
  drawPixelLine(ctx, rx1, ry1, rx1 + 5, ry1 - 5, SM_PALETTE.woodWarm, 1);
  drawPixelLine(ctx, rx1, ry1, rx1 + 6, ry1 + 2, SM_PALETTE.woodWarm, 1);

  return { leftTip: { x: lx1, y: ly1 }, rightTip: { x: rx1, y: ry1 } };
}

function drawFlutteringScarf(ctx, neckX, neckY, theme, scarfFrame) {
  const primary = theme.scarfPrimary || SM_PALETTE.crimsonCloth;
  const accent = theme.scarfAccent || SM_PALETTE.amberBright;

  // Snug woven collar wrap with plaid stripes
  ctx.fillStyle = SM_PALETTE.inkNight;
  ctx.fillRect(neckX - 14, neckY - 2, 28, 7);
  ctx.fillStyle = primary;
  ctx.fillRect(neckX - 13, neckY - 1, 26, 5);
  for (let sx = neckX - 11; sx <= neckX + 10; sx += 5) {
    ctx.fillStyle = accent;
    ctx.fillRect(sx, neckY - 1, 2, 5);
  }

  // Wind-animated fluttering tail (6 distinct frames)
  const tailOffsets = [
    [0, 1, 2, 4],
    [1, 2, 4, 6],
    [1, 3, 5, 5],
    [0, 2, 3, 3],
    [-1, 0, 2, 3],
    [0, 1, 3, 5]
  ][scarfFrame % 6];

  const knotX = neckX + 7;
  const knotY = neckY + 2;
  ctx.fillStyle = primary;
  ctx.fillRect(knotX - 2, knotY - 1, 6, 5);

  for (let seg = 0; seg < 4; seg += 1) {
    const tx = knotX + 2 + seg * 3 + tailOffsets[seg];
    const ty = knotY + 2 + seg * 3 - (seg >= 2 ? 1 : 0);
    ctx.fillStyle = seg % 2 === 0 ? primary : accent;
    ctx.fillRect(tx, ty, 5, 4);
  }
}

function drawThemeHeadgear(ctx, bloomCtx, headX, headY, headR, themeId, theme, stageIndex, danceFrame, timeSec) {
  const tipOffset = stageIndex >= 7 && (danceFrame === 3 || danceFrame === 4) ? -3 : 0;
  const hatTilt = stageIndex >= 7 ? Math.round(Math.sin((danceFrame / 12) * Math.PI * 2) * 2) : 0;
  const hx = headX + hatTilt;
  const hy = headY - headR + 2 + tipOffset;

  if (themeId === "alpine_skier") {
    // Knitted cobalt ski beanie + ribbed cuff + fluffy pom-pom
    ctx.fillStyle = theme.hatPrimary;
    ctx.fillRect(hx - 13, hy - 8, 26, 8);
    ctx.fillRect(hx - 10, hy - 13, 20, 6);
    ctx.fillStyle = theme.hatBand;
    ctx.fillRect(hx - 14, hy - 3, 28, 4);
    for (let rx = hx - 12; rx <= hx + 11; rx += 4) {
      ctx.fillStyle = theme.scarfAccent;
      ctx.fillRect(rx, hy - 6, 2, 2);
    }
    // Fluffy cream pom-pom
    drawShadedPixelSphere(ctx, hx, hy - 15, 4, SNOW_SPHERE_RAMP);
    // Cobalt ski goggles resting on brow
    ctx.fillStyle = SM_PALETTE.ironDark;
    ctx.fillRect(headX - 11, headY - 8, 22, 5);
    ctx.fillStyle = SM_PALETTE.iceCyan;
    ctx.fillRect(headX - 9, headY - 7, 7, 3);
    ctx.fillRect(headX + 2, headY - 7, 7, 3);
    ctx.fillStyle = SM_PALETTE.snowCreamHi;
    ctx.fillRect(headX - 8, headY - 7, 2, 1);
    ctx.fillRect(headX + 3, headY - 7, 2, 1);
    return;
  }

  if (themeId === "starlight_wizard") {
    // Wide curved wizard brim + tall pointed indigo spire + golden buckle + orbiting frost runes
    ctx.fillStyle = SM_PALETTE.inkDeep;
    ctx.fillRect(hx - 18, hy - 1, 36, 4);
    ctx.fillStyle = theme.hatPrimary;
    ctx.fillRect(hx - 17, hy - 2, 34, 3);
    for (let row = 0; row < 18; row += 1) {
      const half = Math.max(2, Math.round(11 * (1 - row / 19)));
      const bend = row > 11 ? Math.round((row - 11) * 0.7) : 0;
      ctx.fillStyle = row % 4 === 0 ? SM_PALETTE.plumHi : theme.hatPrimary;
      ctx.fillRect(hx - half + bend, hy - 3 - row, half * 2, 1);
    }
    ctx.fillStyle = theme.hatBand;
    ctx.fillRect(hx - 11, hy - 4, 22, 3);
    ctx.fillStyle = SM_PALETTE.amberCore;
    ctx.fillRect(hx - 2, hy - 5, 4, 4);

    // Orbiting frost rune crystals
    for (let r = 0; r < 3; r += 1) {
      const ang = timeSec * 2.1 + (r * Math.PI * 2) / 3;
      const rx = Math.round(hx + Math.cos(ang) * 20);
      const ry = Math.round(hy - 9 + Math.sin(ang) * 5);
      ctx.fillStyle = SM_PALETTE.syncCyan;
      ctx.fillRect(rx, ry - 1, 2, 3);
      ctx.fillRect(rx - 1, ry, 4, 1);
      if (bloomCtx) {
        bloomCtx.fillStyle = SM_PALETTE.syncCyan;
        bloomCtx.fillRect(rx >> 2, ry >> 2, 1, 1);
      }
    }
    return;
  }

  if (themeId === "samoyed_snowpup") {
    // Fluffy Samoyed puppy ears + berry winter beret
    drawShadedPixelSphere(ctx, headX - 11, headY - 10, 5, SNOW_SPHERE_RAMP);
    drawShadedPixelSphere(ctx, headX + 11, headY - 10, 5, SNOW_SPHERE_RAMP);
    ctx.fillStyle = SM_PALETTE.auroraPink;
    ctx.fillRect(headX - 12, headY - 10, 3, 3);
    ctx.fillRect(headX + 10, headY - 10, 3, 3);
    // Cozy berry tartan cap perched between ears
    ctx.fillStyle = theme.scarfPrimary;
    ctx.fillRect(hx - 9, hy - 6, 18, 6);
    ctx.fillStyle = theme.scarfAccent;
    ctx.fillRect(hx - 7, hy - 4, 14, 2);
    ctx.fillStyle = SM_PALETTE.snowCreamHi;
    ctx.fillRect(hx - 2, hy - 9, 4, 3);
    return;
  }

  // Default: Classic Silk Stovepipe Top Hat with crimson ribbon & holly sprig
  ctx.fillStyle = SM_PALETTE.inkDeep;
  ctx.fillRect(hx - 16, hy - 1, 32, 4);
  ctx.fillStyle = theme.hatPrimary;
  ctx.fillRect(hx - 15, hy - 2, 30, 3);
  ctx.fillRect(hx - 10, hy - 17, 20, 15);
  // Silk sheen stripe on left side of cylinder
  ctx.fillStyle = SM_PALETTE.inkMist;
  ctx.fillRect(hx - 7, hy - 16, 3, 13);
  // Crimson ribbon band + brass buckle
  ctx.fillStyle = theme.hatBand;
  ctx.fillRect(hx - 10, hy - 5, 20, 3);
  ctx.fillStyle = SM_PALETTE.amberBright;
  ctx.fillRect(hx - 2, hy - 6, 4, 4);
  ctx.fillStyle = theme.hatPrimary;
  ctx.fillRect(hx - 1, hy - 5, 2, 2);
  // Holly leaves & red berry tucked into hatband
  ctx.fillStyle = SM_PALETTE.hollyGreen;
  ctx.fillRect(hx + 6, hy - 7, 4, 3);
  ctx.fillStyle = SM_PALETTE.hollyBerry;
  ctx.fillRect(hx + 6, hy - 5, 2, 2);
  // Thin snow crust on top crown
  ctx.fillStyle = SM_PALETTE.snowBright;
  ctx.fillRect(hx - 9, hy - 18, 13, 1);
}

export function drawGiantSnowman(ctx, bloomCtx, opts) {
  const {
    cx,
    baseY,
    stageIndex = 1,
    themeId = "classic_tophat",
    timeSec = 0,
    buildPulse = 0
  } = opts;

  const theme = SNOWMAN_THEME_BY_ID[themeId] || SNOWMAN_THEME_BY_ID.classic_tophat;
  const st = Math.max(1, Math.min(7, stageIndex | 0));

  // 12-frame joyful dance during Stage 7 (100% Grand Starlight Awakening)
  const danceFrame = st >= 7 ? Math.floor(timeSec * 8) % 12 : 0;
  const danceBounceY =
    st >= 7 ? -Math.abs(Math.round(Math.sin((danceFrame / 6) * Math.PI) * 5)) : 0;
  const danceSwayX =
    st >= 7 ? Math.round(Math.sin((danceFrame / 12) * Math.PI * 2) * 3) : 0;
  const pulseLift = buildPulse > 0 ? -Math.round(Math.sin(buildPulse * Math.PI) * 3) : 0;

  const scarfFrame = Math.floor(timeSec * 6.5) % 6;
  const isBlinking = (timeSec % 4.4) > 4.22;

  // Stage 2-4 Wooden Pine Scaffolding wrapping the construction site
  if (st >= 2 && st <= 4) {
    const scafTop = st === 2 ? baseY - 52 : st === 3 ? baseY - 76 : baseY - 82;
    drawPineScaffolding(ctx, cx, baseY + 2, scafTop);
  }

  // Sculpted snow plinth ring around base
  drawDitheredOval(ctx, cx, baseY + 2, 31, 8, SM_PALETTE.snowMid, SM_PALETTE.snowShadow);

  // TIER 1: Rolled Snow Base Sphere (Stages 1..7)
  const baseR = 23;
  const baseCy = baseY - baseR + 4 + Math.round(danceBounceY * 0.4) + pulseLift;
  drawShadedPixelSphere(ctx, cx, baseCy, baseR, SNOW_SPHERE_RAMP, SM_PALETTE.amberMid);

  if (st === 1) {
    // Stage 1 wooden shovel & snow-pack markers leaning beside foundation
    drawPixelLine(ctx, cx + 26, baseY + 1, cx + 20, baseY - 22, SM_PALETTE.woodWarm, 2);
    ctx.fillStyle = SM_PALETTE.ironMid;
    ctx.fillRect(cx + 24, baseY - 4, 6, 6);
    return { headX: cx, headY: baseCy - 12 };
  }

  // TIER 2: Belly Sphere (Stages 2..7)
  const midR = 17;
  const midCx = cx + Math.round(danceSwayX * 0.6);
  const midCy = baseCy - baseR - midR + 8 + Math.round(danceBounceY * 0.75);
  drawShadedPixelSphere(ctx, midCx, midCy, midR, SNOW_SPHERE_RAMP, SM_PALETTE.amberMid);

  // Stage 4..7 Waving Birch Branch Arms (drawn around mid-tier)
  let armTips = null;
  if (st >= 4) {
    armTips = drawBirchArms(ctx, midCx, midCy, st, danceFrame, timeSec);
    if (themeId === "alpine_skier" && st >= 5 && armTips) {
      // Twin birch ski poles
      drawPixelLine(ctx, armTips.leftTip.x, armTips.leftTip.y, armTips.leftTip.x - 4, baseY + 2, SM_PALETTE.ironSpec, 1);
      drawPixelLine(ctx, armTips.rightTip.x, armTips.rightTip.y, armTips.rightTip.x + 4, baseY + 2, SM_PALETTE.ironSpec, 1);
    } else if (themeId === "samoyed_snowpup" && st >= 5 && armTips) {
      // Cheerful berry paw mittens on branch tips
      drawShadedPixelSphere(ctx, armTips.leftTip.x, armTips.leftTip.y, 4, [theme.scarfPrimary, SM_PALETTE.crimsonHi, theme.scarfAccent]);
      drawShadedPixelSphere(ctx, armTips.rightTip.x, armTips.rightTip.y, 4, [theme.scarfPrimary, SM_PALETTE.crimsonHi, theme.scarfAccent]);
    }
  }

  // Stage 3..7 Chiseled Coal Belly Buttons
  if (st >= 3) {
    for (const by of [midCy - 5, midCy + 2, baseCy - 6]) {
      ctx.fillStyle = SM_PALETTE.inkDeep;
      ctx.fillRect(midCx - 2, by - 1, 4, 4);
      ctx.fillStyle = SM_PALETTE.stoneLight;
      ctx.fillRect(midCx - 1, by - 1, 1, 1);
    }
  }

  if (st === 2) {
    return { headX: midCx, headY: midCy - 10 };
  }

  // TIER 3: Sculpted Head Sphere (Stages 3..7)
  const headR = 13;
  const headCx = cx + danceSwayX;
  const headCy = midCy - midR - headR + 7 + danceBounceY;
  drawShadedPixelSphere(ctx, headCx, headCy, headR, SNOW_SPHERE_RAMP, SM_PALETTE.amberMid);

  // Stage 3..7 Coal Eyes & Cheerful Smile
  if (st >= 7 && (danceFrame % 6 < 3)) {
    // Joyful happy eye crescents during celebration dance
    ctx.fillStyle = SM_PALETTE.inkDeep;
    ctx.fillRect(headCx - 6, headCy - 4, 3, 1);
    ctx.fillRect(headCx - 7, headCy - 3, 1, 1);
    ctx.fillRect(headCx + 3, headCy - 4, 3, 1);
    ctx.fillRect(headCx + 6, headCy - 3, 1, 1);
  } else if (isBlinking) {
    ctx.fillStyle = SM_PALETTE.inkDeep;
    ctx.fillRect(headCx - 6, headCy - 3, 3, 1);
    ctx.fillRect(headCx + 3, headCy - 3, 3, 1);
  } else {
    ctx.fillStyle = SM_PALETTE.inkDeep;
    ctx.fillRect(headCx - 6, headCy - 4, 3, 3);
    ctx.fillRect(headCx + 3, headCy - 4, 3, 3);
    ctx.fillStyle = SM_PALETTE.snowCreamHi;
    ctx.fillRect(headCx - 5, headCy - 4, 1, 1);
    ctx.fillRect(headCx + 4, headCy - 4, 1, 1);
  }

  // Rosy frost cheeks & coal pebble grin
  if (st >= 4) {
    ctx.fillStyle = SM_PALETTE.crimsonHi;
    ctx.fillRect(headCx - 9, headCy, 2, 2);
    ctx.fillRect(headCx + 7, headCy, 2, 2);

    // Carved carrot nose pointing slightly forward-right
    ctx.fillStyle = SM_PALETTE.carrotOrange;
    ctx.fillRect(headCx - 1, headCy - 1, 8, 3);
    ctx.fillStyle = SM_PALETTE.carrotHi;
    ctx.fillRect(headCx, headCy - 1, 6, 1);
    ctx.fillStyle = SM_PALETTE.emberOrange;
    ctx.fillRect(headCx + 7, headCy, 2, 1);
  }

  // Coal smile dots
  for (const [sx, sy] of [[-5, 4], [-2, 6], [1, 6], [4, 4]]) {
    ctx.fillStyle = SM_PALETTE.inkDeep;
    ctx.fillRect(headCx + sx, headCy + sy, 2, 2);
  }

  // Stage 5..7 Woven Fluttering Scarf & Signature Theme Hat
  if (st >= 5) {
    drawFlutteringScarf(ctx, headCx, headCy + headR - 3, theme, scarfFrame);
    drawThemeHeadgear(ctx, bloomCtx, headCx, headCy, headR, themeId, theme, st, danceFrame, timeSec);
  }

  // Stage 6..7 Glowing Fairy-Light Garland Draped Across Belly & Base
  if (st >= 6) {
    const bulbColors = [
      SM_PALETTE.amberCore,
      SM_PALETTE.auroraEmerald,
      SM_PALETTE.crimsonHi,
      SM_PALETTE.syncCyan
    ];
    for (let b = 0; b < 7; b += 1) {
      const t = b / 6;
      const bx = Math.round(cx - 18 + t * 36);
      const by = Math.round(baseCy - 12 + Math.sin(t * Math.PI) * 9);
      const col = bulbColors[(b + Math.floor(timeSec * 4)) % bulbColors.length];
      ctx.fillStyle = SM_PALETTE.ironDark;
      ctx.fillRect(bx, by - 1, 2, 1);
      ctx.fillStyle = col;
      ctx.fillRect(bx, by, 2, 2);
      if (bloomCtx) {
        bloomCtx.fillStyle = col;
        bloomCtx.fillRect(bx >> 2, by >> 2, 1, 1);
      }
    }
  }

  // Stage 7 Floating Starlight Awakening Crown above the hat!
  if (st >= 7) {
    const crownY = headCy - headR - 22 + Math.round(Math.sin(timeSec * 4) * 2);
    ctx.fillStyle = SM_PALETTE.amberBright;
    ctx.fillRect(headCx - 5, crownY, 11, 2);
    ctx.fillRect(headCx - 4, crownY - 3, 2, 3);
    ctx.fillRect(headCx - 1, crownY - 5, 3, 5);
    ctx.fillRect(headCx + 3, crownY - 3, 2, 3);
    ctx.fillStyle = SM_PALETTE.amberCore;
    ctx.fillRect(headCx, crownY - 4, 1, 3);
    if (bloomCtx) {
      bloomCtx.fillStyle = SM_PALETTE.amberCore;
      bloomCtx.fillRect(headCx >> 2, (crownY - 2) >> 2, 2, 2);
    }
  }

  return { headX: headCx, headY: headCy, midX: midCx, midY: midCy };
}
