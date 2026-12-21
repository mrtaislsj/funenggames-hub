// Build a Snowman Together - High-DPI Canvas 2D UI Icons & Completed Gallery Thumbnails
// Renders 100% of icons (coin crest, snowflake, ticket seal, sound/mute, mini-activity crests,
// trophy badge, Hub nav snowman icon, and completed gallery diorama cards) via crisp Canvas 2D.
// Strictly ZERO emojis and ZERO SVG anywhere.

import { SNOWMAN_THEME_BY_ID } from "../data/sm-themes.js";
import { fillDitheredBand, SM_PALETTE } from "../engine/sm-palette.js";
import { drawGiantSnowman } from "./sm-snowman-sprites.js";

function prepPixelIcon(canvas, gridW = 16, gridH = 16) {
  if (!canvas) return null;
  canvas.width = gridW;
  canvas.height = gridH;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, gridW, gridH);
  return ctx;
}

function plotGrid(ctx, rows, pal) {
  for (let y = 0; y < rows.length; y += 1) {
    const r = rows[y];
    for (let x = 0; x < r.length; x += 1) {
      const col = pal[r[x]];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

export function paintSnowmanNavIcon(canvas) {
  const ctx = prepPixelIcon(canvas, 24, 24);
  if (!ctx) return;
  const pal = {
    K: SM_PALETTE.inkDeep,
    H: SM_PALETTE.inkViolet,
    R: SM_PALETTE.crimsonHi,
    G: SM_PALETTE.amberBright,
    W: SM_PALETTE.snowCreamHi,
    B: SM_PALETTE.snowBright,
    S: SM_PALETTE.snowMidCool,
    O: SM_PALETTE.carrotOrange
  };
  const grid = [
    "........................",
    "........KKKKKKKK........",
    "........KHHHHHHK........",
    "........KHHHHHHK........",
    "........KRRRRRRK........",
    "......KKKKKKKKKKKK......",
    "........KWWWWWWK........",
    ".......KWWKWWKWWK.......",
    ".......KWWWWOOOOK.......",
    ".......KWBBBBWWWK.......",
    "........KRRRRRRK........",
    ".......KRRRRRRRRK.......",
    "......KWWBBBBWWRRK......",
    ".....KWWWWKWWWWWWRK.....",
    ".....KWWWBBBBWWWWK......",
    ".....KWWWWKWWWWWWK......",
    "......KSBBBBBBBBSK......",
    ".....KWWWWWWWWWWWWK.....",
    "....KWWWWWBBBBWWWWWK....",
    "....KWWWWWWWWWWWWWWK....",
    "....KSSBBBBBBBBBBSSK....",
    ".....KSSSSSSSSSSSSK.....",
    "......KKKKKKKKKKKK......",
    "........................"
  ];
  plotGrid(ctx, grid, pal);
}

export function paintSnowmanUiIcon(canvas, kind = "snowflake") {
  const ctx = prepPixelIcon(canvas, 16, 16);
  if (!ctx) return;

  if (kind === "coin") {
    plotGrid(
      ctx,
      [
        "....KKKKKKKK....",
        "..KKYYYYYYYYKK..",
        ".KYYWWWWYYYYYYK.",
        ".KYWWKKYYYYDDYK.",
        "KYYWKYYYYYYDDYYK",
        "KYYWKYYKKYYDDYYK",
        "KYYWKYKYYKYDDYYK",
        "KYYYYYKYYKYYYYYK",
        "KYYYYYKYYKYYYYYK",
        "KYYYYYYKKYYYYYYK",
        "KYYYDDDDDDDDYYYK",
        ".KYYDDDDDDDDYYK.",
        ".KYYYYYYYYYYYYK.",
        "..KKDDDDDDDDKK..",
        "....KKKKKKKK...."
      ],
      {
        K: SM_PALETTE.inkDeep,
        Y: SM_PALETTE.amberBright,
        W: SM_PALETTE.amberCore,
        D: SM_PALETTE.amberDeep
      }
    );
    return;
  }

  if (kind === "ticket") {
    plotGrid(
      ctx,
      [
        "................",
        ".KKKKKKKKKKKKKK.",
        "KYYYYYYYYYYYYYYK",
        "KYRRRRRRRRRRRRYK",
        ".KRYWWWWWWWWRYK.",
        "..KYWKKKKKKWYK..",
        ".KRYWWWWWWWWRYK.",
        "KYRRRRRRRRRRRRYK",
        "KYYYYYYYYYYYYYYK",
        ".KKKKKKKKKKKKKK.",
        "................"
      ],
      {
        K: SM_PALETTE.inkDeep,
        Y: SM_PALETTE.amberBright,
        R: SM_PALETTE.crimsonCloth,
        W: SM_PALETTE.amberCore
      }
    );
    return;
  }

  if (kind === "sound_on" || kind === "sound_off") {
    const isMuted = kind === "sound_off";
    plotGrid(
      ctx,
      isMuted
        ? [
            ".......KK.......",
            "......KWWK......",
            ".....KWWWK......",
            "..KKKKWWWK..K..K",
            ".KWWWWWWWK...KK.",
            ".KWWWWWWWK...KK.",
            ".KWWWWWWWK..K..K",
            "..KKKKWWWK......",
            ".....KWWWK......",
            "......KWWK......",
            ".......KK......."
          ]
        : [
            ".......KK.......",
            "......KWWK..CC..",
            ".....KWWWK...CC.",
            "..KKKKWWWK.C..C.",
            ".KWWWWWWWK..C.C.",
            ".KWWWWWWWK..C.C.",
            ".KWWWWWWWK.C..C.",
            "..KKKKWWWK...CC.",
            ".....KWWWK..CC..",
            "......KWWK......",
            ".......KK......."
          ],
      {
        K: SM_PALETTE.inkDeep,
        W: SM_PALETTE.snowCreamHi,
        C: isMuted ? SM_PALETTE.crimsonHi : SM_PALETTE.syncCyan
      }
    );
    return;
  }

  if (kind === "trophy") {
    plotGrid(
      ctx,
      [
        "...KKKKKKKKKK...",
        ".KKYYYYYYYYYYKK.",
        "KYKWWYYYYYYYYKYK",
        "KYKWWYYYYYYYYKYK",
        ".KKYYYYYYYYYYKK.",
        "...KYYYYYYYYK...",
        "....KYYYYYYK....",
        ".....KKYYKK.....",
        "......KYYK......",
        ".....KYYYYK.....",
        "...KKDDDDDDKK...",
        "..KDDDDDDDDDDK..",
        "..KKKKKKKKKKKK.."
      ],
      {
        K: SM_PALETTE.inkDeep,
        Y: SM_PALETTE.amberBright,
        W: SM_PALETTE.amberCore,
        D: SM_PALETTE.amberDeep
      }
    );
    return;
  }

  if (kind === "slope_roll") {
    plotGrid(
      ctx,
      [
        ".........KKKK...",
        ".......KKWWWWKK.",
        "......KWWWWWWWWK",
        "......KWWBBBBWWK",
        "......KWBBBBBBWK",
        ".CC....KKBBBBKK.",
        "..CCC....KKKK...",
        "....CCCC........",
        "......CCCCC.....",
        ".........CCCCC..",
        "............CCCC"
      ],
      {
        K: SM_PALETTE.inkDeep,
        W: SM_PALETTE.snowCreamHi,
        B: SM_PALETTE.snowMid,
        C: SM_PALETTE.iceCyan
      }
    );
    return;
  }

  if (kind === "craft_bench") {
    plotGrid(
      ctx,
      [
        ".........KKKK...",
        "........KCCCCK..",
        ".......KCCCCCCK.",
        "......KCCCCCK...",
        ".....KWWKKK.....",
        "....KWWK........",
        "...KWWK.........",
        "..KWWK..........",
        ".KWWK...YYYY....",
        ".KKK...YYYYYY...",
        "......KKKKKKKK.."
      ],
      {
        K: SM_PALETTE.inkDeep,
        C: SM_PALETTE.iceCyan,
        W: SM_PALETTE.woodLight,
        Y: SM_PALETTE.amberBright
      }
    );
    return;
  }

  if (kind === "snow_cannon") {
    plotGrid(
      ctx,
      [
        "...........WW...",
        "..........WWWW..",
        ".......KK..WW...",
        ".....KKBBKK.....",
        "....KBBBBBBK....",
        "...KBBBBBBBBK...",
        "..KBBBBKKKBBK...",
        "..KKKKKYYKKKK...",
        ".....KYYYYK.....",
        "....KYY..YYK....",
        "....KK....KK...."
      ],
      {
        K: SM_PALETTE.inkDeep,
        B: SM_PALETTE.royalHi,
        Y: SM_PALETTE.amberBright,
        W: SM_PALETTE.snowCreamHi
      }
    );
    return;
  }

  // Default: crisp 8-point frost snowflake icon
  plotGrid(
    ctx,
    [
      ".......CC.......",
      "..C...CWWC...C..",
      "...C...WW...C...",
      ".C..C..WW..C..C.",
      "....CC.WW.CC....",
      "...CWWWWWWWWC...",
      ".CCWWWWWWWWWWCC.",
      "CWWWWWWWWWWWWWWC",
      ".CCWWWWWWWWWWCC.",
      "...CWWWWWWWWC...",
      "....CC.WW.CC....",
      ".C..C..WW..C..C.",
      "...C...WW...C...",
      "..C...CWWC...C..",
      ".......CC......."
    ],
    {
      C: SM_PALETTE.iceCyan,
      W: SM_PALETTE.snowCreamHi
    }
  );
}

/**
 * Renders a lightweight 2D Canvas diorama thumbnail for completed snowmen in the Class Gallery.
 */
export function paintGallerySnowmanThumbnail(canvas, themeId = "classic_tophat", roundNumber = 1) {
  if (!canvas) return;
  const w = 132;
  const h = 96;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;

  const theme = SNOWMAN_THEME_BY_ID[themeId] || SNOWMAN_THEME_BY_ID.classic_tophat;
  fillDitheredBand(ctx, 0, 0, w, 34, SM_PALETTE.inkDeep, SM_PALETTE.inkViolet);
  fillDitheredBand(ctx, 0, 34, w, 30, SM_PALETTE.inkViolet, SM_PALETTE.inkSlate);

  // Shimmering aurora ribbon in thumbnail sky
  for (let x = 8; x < w - 8; x += 2) {
    const ay = 16 + Math.round(Math.sin((x + roundNumber * 11) * 0.11) * 5);
    ctx.fillStyle = x % 4 === 0 ? SM_PALETTE.auroraEmerald : theme.glowHex;
    ctx.fillRect(x, ay, 2, 4);
  }

  // Snow plaza floor
  ctx.fillStyle = SM_PALETTE.snowMid;
  ctx.fillRect(0, 64, w, h - 64);
  ctx.fillStyle = SM_PALETTE.snowBright;
  ctx.fillRect(0, 64, w, 4);

  // Full Stage 7 completed snowman
  drawGiantSnowman(ctx, null, {
    cx: w >> 1,
    baseY: 84,
    stageIndex: 7,
    themeId,
    timeSec: roundNumber * 0.4
  });
}
