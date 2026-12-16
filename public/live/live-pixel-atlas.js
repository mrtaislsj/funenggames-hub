// Pre-Baked 32-Bit Arcade Pixel-Art Sprite Sheets, 4x4 Ordered Bayer Dither & Painterly Grain Kit
// Zero per-frame pixel plotting: every sprite frame, 1px dark-ink outline, dither band, and grain tile
// is baked once lazily into offscreen <canvas> atlases and blitted with imageSmoothingEnabled = false.
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this module.

const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5]
];

// Indexed 64-Color Master 32-Bit Arcade Palette (1-char & 2-char token lookup)
const PALETTE_64 = Object.freeze({
  ".": null,
  K: "#090a14", // 1px dark ink outline
  D: "#151829", // deep obsidian shadow
  S: "#252b42", // slate armor dark
  M: "#3d4868", // steel mid
  L: "#6c7ba1", // steel light
  W: "#f8fafc", // specular pure white
  I: "#cbd5e1", // silver highlight
  // Reds / Magma / Crimson
  r: "#4c0519",
  R: "#9f1239",
  C: "#e11d48",
  F: "#fb7185",
  // Oranges / Golds / Fire
  o: "#7c2d12",
  O: "#ea580c",
  A: "#fb923c",
  g: "#78350f",
  G: "#d97706",
  Y: "#facc15",
  y: "#fef08a",
  // Greens / Emerald / Jade
  e: "#064e3b",
  E: "#059669",
  J: "#10b981",
  j: "#6ee7b7",
  // Cyans / Blues / Cobalt
  b: "#172554",
  B: "#1d4ed8",
  U: "#3b82f6",
  c: "#083344",
  T: "#06b6d4",
  t: "#67e8f9",
  // Purples / Amethyst / Void
  p: "#2e1065",
  P: "#6d28d9",
  V: "#a855f7",
  v: "#e9d5ff",
  // Earth / Wood / Flesh / Broth
  w: "#451a03",
  H: "#78350f",
  h: "#b45309",
  n: "#d6a374",
  N: "#fde68a",
  m: "#92400e"
});

const _spriteCache = new Map();
const _ditherBandCache = new Map();
let _grainCanvas = null;

function canUseDomCanvas() {
  return typeof document !== "undefined" && typeof document.createElement === "function";
}

function makeOffscreen(w, h) {
  if (!canUseDomCanvas()) return null;
  const cvs = document.createElement("canvas");
  cvs.width = w;
  cvs.height = h;
  return cvs;
}

/**
 * Bakes a 2D pixel grid (array of strings) and automatically adds a crisp 1px dark-ink (#090a14)
 * outline around any non-transparent pixel that borders transparency, unless `autoOutline` is false.
 */
function bakeGridFrame(rows, { palette = PALETTE_64, autoOutline = true, pixelSize = 1 } = {}) {
  const srcH = rows.length;
  const srcW = rows.reduce((acc, r) => Math.max(acc, r.length), 0);
  const pad = autoOutline ? 1 : 0;
  const w = srcW + pad * 2;
  const h = srcH + pad * 2;
  const cvs = makeOffscreen(w * pixelSize, h * pixelSize);
  if (!cvs) return null;
  const ctx = cvs.getContext("2d");
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;

  const filled = Array.from({ length: h }, () => new Array(w).fill(null));
  for (let y = 0; y < srcH; y += 1) {
    const row = rows[y];
    for (let x = 0; x < row.length; x += 1) {
      const ch = row[x];
      const col = palette[ch] || null;
      if (col) {
        filled[y + pad][x + pad] = col;
      }
    }
  }

  if (autoOutline) {
    const outlineColor = palette.K || "#090a14";
    const outlineMask = [];
    const dirs = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1]
    ];
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        if (filled[y][x]) continue;
        for (const [dx, dy] of dirs) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && nx < w && ny >= 0 && ny < h && filled[ny][nx] && filled[ny][nx] !== outlineColor) {
            outlineMask.push([x, y]);
            break;
          }
        }
      }
    }
    for (const [ox, oy] of outlineMask) {
      filled[oy][ox] = outlineColor;
    }
  }

  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const col = filled[y][x];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(x * pixelSize, y * pixelSize, pixelSize, pixelSize);
    }
  }
  return cvs;
}

/* =========================================================================
   32-BIT SPRITE DEFINITIONS (MULTI-FRAME, 32-64 INDEXED PALETTE)
   ========================================================================= */

const SPRITE_DEFS = {
  // 1. Towering JRPG Obsidian Demon-Dragon Boss (Normal & 50% Phase-Shift)
  jrpg_boss_normal: {
    frames: [
      [
        "..Y..........Y..",
        ".YOY..rRRRr.YOY.",
        ".rOORRDDDDRROOr.",
        "rRRDDDDDDDDDDRRr",
        "RRDDFFDDDDFFDDRR",
        "RDDDFYDDDDYFDDDR",
        "DDDDDDDDDDDDDDDD",
        ".DDDSMMMMMMSDDD.",
        "..DDSMCYYCMSDD..",
        ".rDDSMCYYCMSDDr.",
        "rRDDSMMMMMMSDDRr",
        "RDDSSSSSSSSSSDDR",
        "DD..SS....SS..DD",
        "Y...SS....SS...Y",
        "...YSS....SSY..."
      ],
      [
        ".Y............Y.",
        "YOY...rRRRr..YOY",
        "rOO.RRDDDDDRR.OOr",
        "RRDDDDDDDDDDDDRR",
        "RDDFFDDDDDDFFDDR",
        "DDDFWDDDDDDWFDDD",
        ".DDDDDDDDDDDDDD.",
        ".DDDSMMMMMMSDDD.",
        "rRDDSMCyyCMSDDRr",
        "RRDDSMCYYCMSDDRR",
        "DDDDSMMMMMMSDDDD",
        ".DDDSSSSSSSSDDD.",
        "..DDSS....SSDD..",
        "...YSS....SSY...",
        "..Y.YY....YY.Y.."
      ]
    ]
  },
  jrpg_boss_phase2: {
    frames: [
      [
        "..t..........t..",
        ".tVt..pPPPp.tVt.",
        ".pVVPPDDDDPPVVPp",
        "pPPDDDDDDDDDDPPp",
        "PPDDvvDDDDvvDDPP",
        "PDDDvWDDDDWvDDDP",
        "DDDDDDDDDDDDDDDD",
        ".DDDSLLLLLLSDDD.",
        "..DDSLVttVLSDD..",
        ".pDDSLVYYVLSDDp.",
        "pPDDSLLLLLLSDDPp",
        "PDDSSSSSSSSSSDDP",
        "DD..SS....SS..DD",
        "t...SS....SS...t",
        "...tSS....SSt..."
      ],
      [
        ".t............t.",
        "tVt...pPPPp..tVt",
        "pVV.PPDDDDDPP.VVp",
        "PPDDDDDDDDDDDDPP",
        "PDDvvDDDDDDvvDDP",
        "DDDvWDDDDDDWvDDD",
        ".DDDDDDDDDDDDDD.",
        ".DDDSLLLLLLSDDD.",
        "pPDDSLVWWVLSDDPp",
        "PPDDSLVttVLSDDPP",
        "DDDDSLLLLLLSDDDD",
        ".DDDSSSSSSSSDDD.",
        "..DDSS....SSDD..",
        "...tSS....SSt...",
        "..t.tt....tt.t.."
      ]
    ]
  },

  // 2. Mode B Volcanic Dragon Wyrm (2-frame wing beat + fire maw)
  dragon_wyrm: {
    frames: [
      [
        "....Y......Y......",
        "...rR..rr..Rr.....",
        "..rRRrRRRRrRRr....",
        ".rRRRRDDDDDRRRr...",
        "rRRRDDDDYFDDRRRr..",
        "RRRDDDDDDDDDDRRR..",
        "RR..DDDRRRDDD..RR.",
        "R...DDROAORDD...R.",
        "....DDROYYODD.....",
        "...SDDRRRRRDDS....",
        "..SSDDDDDDDDDSS...",
        "..SS.DD...DD.SS...",
        ".....YY...YY......"
      ],
      [
        "..rR........Rr....",
        ".rRRr..rr..rRRr...",
        "rRRRRrRRRRrRRRRr..",
        "RRRRRRDDDDDRRRRR..",
        ".RRRDDDDWFDDRRR...",
        "..RDDDDDDDDDDRoy..",
        "...DDDDRRRDDDDOYy.",
        "...DDDROAORDDD.y..",
        "...DDDROYYODDD....",
        "..SSDDRRRRRDDSS...",
        "..SSDDDDDDDDDSS...",
        "...S.DD...DD.S....",
        ".....YY...YY......"
      ]
    ]
  },

  // 3. Mode B Runic Obsidian Stone Titan (2-frame earth slam)
  stone_titan: {
    frames: [
      [
        "....SSSSSSSS....",
        "..SSMMMMMMMMSS..",
        ".SMMDDttttDDMMS.",
        ".SMMDDtWWtDDMMS.",
        "SSMMMMMMMMMMMMSS",
        "SMMMSSSSSSSSMMMS",
        "SMMSStTTTTtSMMMS",
        "SMMSStTWWtTSMMMS",
        "SMMMSSSSSSSSMMMS",
        "SSMM..SSSS..MMSS",
        "SSMM..SSSS..MMSS",
        ".YY...SSSS...YY.",
        ".....SS..SS....."
      ],
      [
        "................",
        "....SSSSSSSS....",
        "..SSMMMMMMMMSS..",
        ".SMMDDYYYYDDMMS.",
        "SSMMDDYWWYDDMMSS",
        "SMMMMMMMMMMMMMMS",
        "SMMSStYYYYtSMMMS",
        "SMMSStYWWYtSMMMS",
        "SSMMSSSSSSSSMMSS",
        "YYMM..SSSS..MMYY",
        "......SSSS......",
        ".....SS..SS.....",
        "....SSS..SSS...."
      ]
    ]
  },

  // 4. Class Heroes & Rune Knights (Striker, Medic, Tank, Rune)
  knight_striker: {
    frames: [
      [
        "....RRRR...W",
        "...RCCCCR.WI",
        "...RNNWNR.I.",
        "....RRRR.I..",
        "..SSCCCCSS..",
        "..SSCYCCSSY.",
        "...CCCCCC...",
        "...SS..SS...",
        "..SS....SS.."
      ],
      [
        "....RRRR....",
        "...RCCCCR...",
        "...RNNWNR..W",
        "....RRRR.WII",
        "..SSCCCCSY..",
        "..SSCYCCSS..",
        "...CCCCCC...",
        "..SS....SS..",
        ".SS......SS."
      ]
    ]
  },
  knight_medic: {
    frames: [
      [
        "....EEEE..j.",
        "...EJJJJEjWj",
        "...ENNWNE.j.",
        "....EEEE..H.",
        "..WWJJJJWW..",
        "..WWJWJJWWH.",
        "...EEEEEE.H.",
        "...SS..SS...",
        "..SS....SS.."
      ],
      [
        "....EEEE.jWj",
        "...EJJJJE.j.",
        "...ENNWNE.H.",
        "....EEEE..H.",
        "..WWJJJJWWH.",
        "..WWJWJJWW..",
        "...EEEEEE...",
        "...SS..SS...",
        "..SS....SS.."
      ]
    ]
  },
  knight_tank: {
    frames: [
      [
        "...BBBBBB...",
        "..BUUUUUUB..",
        "..BttWWttB..",
        "...BBBBBB...",
        ".LLUUUUUUtT.",
        ".LLUUtUUUtWT",
        ".LLUUUUUUtT.",
        "...SS..SS...",
        "..SS....SS.."
      ],
      [
        "...BBBBBB...",
        "..BUUUUUUB..",
        "..BttWWttB..",
        "...BBBBBBtT.",
        ".LLUUUUUUtWT",
        ".LLUUtUUUtWT",
        ".LLUUUUUUtT.",
        "...SS..SS...",
        "..SS....SS.."
      ]
    ]
  },
  knight_rune: {
    frames: [
      [
        "....TTTT...t",
        "...TttttT.tW",
        "...TNNWNT.t.",
        "....BBBB.t..",
        "..TTBBBBTT..",
        "..TTBYBBTTY.",
        "...BBBBBB...",
        "...SS..SS...",
        "..SS....SS.."
      ],
      [
        "....TTTT....",
        "...TttttT...",
        "...TNNWNT..t",
        "....BBBB.ttW",
        "..TTBBBBTY..",
        "..TTBYBBTT..",
        "...BBBBBB...",
        "..SS....SS..",
        ".SS......SS."
      ]
    ]
  },

  // 5. Cavern Miner & Rattling Minecart & Crystal Clusters & Treasure Chest
  pixel_miner: {
    frames: [
      [
        "...YYYYYY...",
        "..YYYYYYYW..",
        "...NNNNWN...",
        "..BBBBBBBB.I",
        "..BBYYYYBBWI",
        "...BBBBBB.H.",
        "...SS..SS...",
        "..HH....HH.."
      ],
      [
        "...YYYYYY..W",
        "..YYYYYYYWII",
        "...NNNNWN.H.",
        "..BBBBBBBBH.",
        "..BBYYYYBB..",
        "...BBBBBB...",
        "..SS....SS..",
        ".HH......HH."
      ]
    ]
  },
  minecart: {
    frames: [
      [
        "...tYtVJYJYt....",
        "..YttVVJJYYYt...",
        ".LLLLLLLLLLLLLL.",
        ".SMMMMMMMMMMMMS.",
        "..SHHHHHHHHHHS..",
        "..SMMMMMMMMMMS..",
        "...SSSSSSSSSS...",
        "...ILI....ILI...",
        "...LKL....LKL..."
      ],
      [
        "...YtYJVtYJY....",
        "..tYYVVJJtYYt...",
        ".LLLLLLLLLLLLLL.",
        ".SMMMMMMMMMMMMS.",
        "..SHHHHHHHHHHS..",
        "..SMMMMMMMMMMS..",
        "...SSSSSSSSSS...",
        "...LIL....LIL...",
        "...KLK....KLK..."
      ]
    ]
  },
  treasure_chest: {
    frames: [
      [
        "..YYYYYYYYYYYY..",
        ".YHHHHHHHHHHHHY.",
        ".YHHHHHHHHHHHHY.",
        ".YYYYYYWWYYYYYY.",
        ".YHHHHHYYHHHHHY.",
        ".YHHHHHHHHHHHHY.",
        "..YYYYYYYYYYYY.."
      ],
      [
        "..YYYYYYYYYYYY..",
        ".YHHHHHHHHHHHHY.",
        "..tyYVtJJtVYyt..",
        ".YWYYttYYVVYYWY.",
        ".YYYYYYWWYYYYYY.",
        ".YHHHHHYYHHHHHY.",
        "..YYYYYYYYYYYY.."
      ]
    ]
  },
  crystal_amethyst: {
    frames: [
      [
        ".....v......",
        "....vVv..v..",
        "..v.VVV.vVv.",
        ".vVvVVVvVVV.",
        ".VVVPVVVPVV.",
        ".PVVPPVPPRP.",
        "..PPPPPPPPP."
      ]
    ]
  },
  crystal_emerald: {
    frames: [
      [
        ".....j......",
        "....jJj..j..",
        "..j.JJJ.jJj.",
        ".jJjJJJjJJJ.",
        ".JJJEJJJEJJ.",
        ".EJJEEJEEJE.",
        "..EEEEEEEEE."
      ]
    ]
  },
  crystal_gold: {
    frames: [
      [
        ".....W......",
        "....yYy..y..",
        "..y.YYY.yYy.",
        ".yYyYYYyYYY.",
        ".YYYAYYYGYY.",
        ".GYYGGYGGOG.",
        "..ggggggggg."
      ]
    ]
  },

  // 6. Ramen Rush Bowl & Flying Toppings
  ramen_bowl: {
    frames: [
      [
        "..WWWWWWWWWWWWWW..",
        ".WyyyyYYYYYYyyyyW.",
        ".WBBBBWWWWWWBBBBW.",
        "..WWWWCRRRRCWWWW..",
        "...BBBBWWWWBBBB...",
        "....WWWWWWWWWW....",
        ".....BBBBBBBB....."
      ]
    ]
  },
  topping_chashu: {
    frames: [
      [
        "..hhhhhh..",
        ".hnnnnnnh.",
        "hnnRRRRnnh",
        "hnRnnRRnnh",
        ".hnnnnnnh.",
        "..hhhhhh.."
      ]
    ]
  },
  topping_egg: {
    frames: [
      [
        "..WWWWWW..",
        ".WWWWWWWW.",
        "WWWOYYOWWW",
        "WWWOYYOWWW",
        ".WWWWWWWW.",
        "..WWWWWW.."
      ]
    ]
  },
  topping_scallion: {
    frames: [
      [
        ".jJJj.",
        "jJWWJj",
        "JJeeJJ",
        ".jJJj."
      ]
    ]
  },
  topping_naruto: {
    frames: [
      [
        ".WWWW.",
        "WWFFWW",
        "WFWWFW",
        "WWFFWW",
        ".WWWW."
      ]
    ]
  },

  // 7. Crown Island Climber & Gleaming Golden Crown
  climber_hero: {
    frames: [
      [
        "...TTTT...",
        "..TNNNNT..",
        "..TNNWNT..",
        ".EEJJJJEE.",
        ".EEJYYJEE.",
        "...HHHH...",
        "..SS..SS..",
        "..HH..HH.."
      ],
      [
        "..TT..TTTT",
        "..TNNNNT..",
        "..TNNWNT..",
        "..EEJJJJEE",
        "...EJYYJE.",
        "...HHHH...",
        "..SS..SS..",
        ".HH....HH."
      ]
    ]
  },
  golden_crown: {
    frames: [
      [
        ".W....W....W.",
        "yYy..yYy..yYy",
        "YYYyyYYYyyYYY",
        "YYCYYYJYYYCYY",
        "YYYYYYYYYYYYY",
        ".GGGGGGGGGGG."
      ]
    ]
  },

  // 8. Safari Companion Showdown Expressive 32-Bit Wildlife Companions
  safari_lion: {
    frames: [
      [
        "..oooooooo..",
        ".oOOOOOOOOo.",
        "oOOYYYYYYOOo",
        "oOYKYYYYKYYo",
        "oOYYYOOYYYYo",
        ".oOOOOOOOOo.",
        "..YYYYYYYYoY",
        "..YY....YY.."
      ],
      [
        "..oooooooo..",
        ".oOOOOOOOOo.",
        "oOOYYYYYYOOo",
        "oOYKYYYYKYYo",
        "oOYYYRRYYYYo",
        ".oOOOOOOOOoY",
        ".YYYYYYYYY..",
        ".YY......YY."
      ]
    ]
  },
  safari_falcon: {
    frames: [
      [
        ".TT......TT.",
        "TttT.TT.TttT",
        "TTttTttTttTT",
        ".TTTtKWtTTT.",
        "...TTYYTT...",
        "...TttttT...",
        "....Y..Y...."
      ],
      [
        "............",
        "....TTTT....",
        "..TTtKWtTT..",
        ".TTTtYYtTTT.",
        "TTttTttTttTT",
        "Ttt..TT..ttT",
        "....Y..Y...."
      ]
    ]
  },
  safari_turtle: {
    frames: [
      [
        "...EEEEEE...",
        "..EJJeeJJE..",
        ".EJeeJJeeJE.",
        "EEJJJJJJJJEE",
        "jEEEEEEEEEEW",
        ".jjj....jjKW",
        ".jj......jj."
      ],
      [
        "...EEEEEE...",
        "..EJJeeJJE..",
        ".EJeeJJeeJE.",
        "EEJJJJJJJJEE",
        ".EEEEEEEEEEW",
        "..jj....jjKW",
        "..jj....jj.."
      ]
    ]
  },
  safari_fox: {
    frames: [
      [
        ".O......O...",
        "OAO....OAO..",
        "OAAOOOOAAO..",
        "OAAKWWKAAOWW",
        ".OAAWWAAOOWW",
        "..OOOOOOOOW.",
        "..OO...OO..."
      ],
      [
        ".O......O...",
        "OAO....OAO.W",
        "OAAOOOOAAOWW",
        "OAAKWWKAAOOW",
        ".OAAWWAAOO..",
        ".OOOOOOOO...",
        ".OO.....OO.."
      ]
    ]
  }
};

export function getBakedSpriteFrames(spriteId) {
  if (!canUseDomCanvas()) return null;
  if (_spriteCache.has(spriteId)) {
    return _spriteCache.get(spriteId);
  }
  const def = SPRITE_DEFS[spriteId];
  if (!def) return null;
  const frames = def.frames
    .map((grid) => bakeGridFrame(grid, { autoOutline: def.autoOutline !== false, pixelSize: 1 }))
    .filter(Boolean);
  _spriteCache.set(spriteId, frames);
  return frames;
}

export function prebakeAllPixelSprites() {
  if (!canUseDomCanvas()) return;
  for (const id of Object.keys(SPRITE_DEFS)) {
    getBakedSpriteFrames(id);
  }
  getPainterlyGrainCanvas();
}

/**
 * Draws a pre-baked 32-bit pixel sprite centered horizontally at `cx` and anchored vertically at `cy`
 * (center-mass), scaled crisply with `imageSmoothingEnabled = false`.
 */
export function drawPixelSprite(ctx, spriteId, frameIdx, cx, cy, scale = 2, flipX = false) {
  const frames = getBakedSpriteFrames(spriteId);
  if (!frames || frames.length === 0) return;
  const img = frames[Math.abs(Math.floor(frameIdx)) % frames.length];
  if (!img) return;

  const dw = Math.round(img.width * scale);
  const dh = Math.round(img.height * scale);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(cx), Math.round(cy));
  if (flipX) {
    ctx.scale(-1, 1);
  }
  ctx.drawImage(img, -Math.round(dw * 0.5), -Math.round(dh * 0.5), dw, dh);
  ctx.restore();
}

/**
 * Pre-baked 4x4 Ordered Bayer Dither Horizontal Band Transition between `colorA` and `colorB`.
 * Cached once per color pair and drawn via fast `drawImage` scaling!
 */
export function getBayerDitherBand(colorA, colorB) {
  if (!canUseDomCanvas()) return null;
  const key = `${colorA}|${colorB}`;
  if (_ditherBandCache.has(key)) return _ditherBandCache.get(key);

  const w = 16;
  const h = 32;
  const cvs = makeOffscreen(w, h);
  if (!cvs) return null;
  const ctx = cvs.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  for (let y = 0; y < h; y += 1) {
    const ratio = y / (h - 1); // 0 -> colorA, 1 -> colorB
    const threshold = ratio * 16;
    for (let x = 0; x < w; x += 1) {
      const b = BAYER_4X4[y & 3][x & 3] + 0.5;
      ctx.fillStyle = b < threshold ? colorB : colorA;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  _ditherBandCache.set(key, cvs);
  return cvs;
}

/**
 * Draws a crisp 32-bit stepped sky/cavern/lava backdrop with 4x4 ordered Bayer dithering between palette stops.
 */
export function drawBayerBackdrop(ctx, w, h, paletteColors) {
  if (!Array.isArray(paletteColors) || paletteColors.length === 0) return;
  if (paletteColors.length === 1) {
    ctx.fillStyle = paletteColors[0];
    ctx.fillRect(0, 0, w, h);
    return;
  }
  const bands = paletteColors.length - 1;
  const bandH = Math.ceil(h / bands);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  for (let i = 0; i < bands; i += 1) {
    const strip = getBayerDitherBand(paletteColors[i], paletteColors[i + 1]);
    const y0 = i * bandH;
    const curH = i === bands - 1 ? h - y0 : bandH;
    if (strip) {
      ctx.drawImage(strip, 0, y0, w, curH);
    } else {
      ctx.fillStyle = paletteColors[i];
      ctx.fillRect(0, y0, w, curH);
    }
  }
  ctx.restore();
}

/**
 * Pre-baked 128x128 Painterly Storybook Grain Tile for `painted_epic` scenes.
 */
export function getPainterlyGrainCanvas() {
  if (!canUseDomCanvas()) return null;
  if (_grainCanvas) return _grainCanvas;

  const size = 96;
  const cvs = makeOffscreen(size, size);
  if (!cvs) return null;
  const ctx = cvs.getContext("2d");
  // Deterministic PRNG so texture looks rich & warm without flicker
  let seed = 1337;
  const nextRand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let y = 0; y < size; y += 2) {
    for (let x = 0; x < size; x += 2) {
      const r = nextRand();
      if (r > 0.62) {
        ctx.fillStyle = `rgba(255, 248, 232, ${(r - 0.62) * 0.28})`;
        ctx.fillRect(x, y, 2, 2);
      } else if (r < 0.28) {
        ctx.fillStyle = `rgba(15, 23, 42, ${(0.28 - r) * 0.3})`;
        ctx.fillRect(x, y, 2, 2);
      }
    }
  }
  _grainCanvas = cvs;
  return _grainCanvas;
}

export function drawPainterlyGrainOverlay(ctx, w, h, alpha = 0.14) {
  const grain = getPainterlyGrainCanvas();
  if (!grain) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  const pat = ctx.createPattern(grain, "repeat");
  if (pat) {
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
}
