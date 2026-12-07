// Authentic 16-Bit GBA Pokemon Emerald Pixel-Art Engine
// Renders 240x120 pixel-dithered arenas, jagged grass/stone platforms, multi-tone front/back sprites, & move VFX

const FRONT_TEMPLATES = {
  // Serpentine dragon / sea serpent (Rayquaza, Milotic, Gyarados, Kingdra) - matches screenshot VOLTCOIL
  serpent: [
    ".......KKK................",
    "......KAAAK...............",
    ".....KAAAAAK..............",
    "....KABLLLAAK.............",
    "...KABLLLLLAAK............",
    "...KABLLWWLAAK............",
    "...KBBLLKWLAAK............",
    "...KBBLLLLBBAK............",
    "....KBBBBBBBKK............",
    "....KBBKEKBBK.............",
    "....KBKEEEBBK.............",
    ".....KBBBBBBK...KK........",
    "......KKKKKKK..KAK........",
    ".......KBBBK..KAK.........",
    ".....KKKBBBKKKAK..........",
    "...KKBBLBBBBLBBKK.........",
    "..KBBLLLBBBLBBLLBK........",
    ".KBBLALLBBBLBBLALBK.......",
    ".KBBLALLBBBLBBLALBK.......",
    "..KBLLLLBBBLBBLLBK........",
    "...KKLLLBBBLLLKK..........",
    ".....KKBBBBBKK............",
    ".......KKKKK.............."
  ],
  // Bipedal leafy/agile reptile (Sceptile, Breloom)
  sceptile: [
    "....KKK..........KKK......",
    "...KLLLK........KLLLK.....",
    "..KLLLLLK......KLLLLLK....",
    "..KLLBBBKK....KKBBBLLK....",
    "...KBBBBBBKKKKBBBBBBK.....",
    "....KBBBBLLLLLLBBBBK......",
    "....KBBBLLWWLLWWBBBK......",
    "....KBBBLLKWLLKWBBBK......",
    ".....KBBBBBBBBBBBBK.......",
    "......KKBBBBBBBBKK........",
    ".....KAAABBBBBBAAAK.......",
    "....KAAAABBBBBBAAAAK......",
    "...KLLKKBBBBBBBBKKLLK.....",
    "..KLLLK.KBBBBBBK.KLLLK....",
    "..KLLK..KBBBBBBK..KLLK....",
    "...KK...KSSBBSSK...KK.....",
    ".......KSSK..KSSK.........",
    "......KSSK....KSSK........",
    ".....KBBK......KBBK.......",
    "....KBBBK......KBBBK......",
    "...KKKKK........KKKKK....."
  ],
  // Blazing martial avian (Blaziken)
  blaziken: [
    ".....KK..........KK.......",
    "....KAAK........KAAK......",
    "...KAAAAK......KAAAAK.....",
    "....KAAAAKKKKKKAAAAK......",
    ".....KBBBBLLLLBBBBK.......",
    ".....KBBBLLWWLLBBBK.......",
    ".....KBBBLLKWLLBBBK.......",
    "......KBBBBBBBBBBK........",
    ".....KAAAAKKKKAAAAK.......",
    "....KAAAAABBBBAAAAAK......",
    "...KLLK.KBBBBBBK.KLLK.....",
    "..KAAK..KBBBBBBK..KAAK....",
    "..KAAK..KSSBBSSK..KAAK....",
    "...KK...KSSK..KSSK..KK....",
    ".......KSSK....KSSK.......",
    "......KAAK......KAAK......",
    ".....KAAAK......KAAAK.....",
    "....KKKKK........KKKKK...."
  ],
  // Amphibious finned bruiser (Swampert, Sealeo)
  swampert: [
    "..........KKKK............",
    ".........KSSSSK...........",
    "........KSSBBSSK..........",
    "....KK..KBBBBBBK..KK......",
    "...KAAKKBBBBBBBBKKAAK.....",
    "..KAAAAKBBWWBBWWKAAAAK....",
    "..KAAAAKBBKWBBKWKAAAAK....",
    "...KAAKKBBBBBBBBKKAAK.....",
    "....KK.KBBBBBBBBK.KK......",
    ".....KKBBBBLLLLBBBBKK.....",
    "...KKBBBBLLLLLLLLBBBBKK...",
    "..KBBBBBBLLLLLLLLBBBBBBK..",
    "..KBBSSBBLLLLLLLLBBSSBBK..",
    "..KSSK..KBBBBBBBBK..KSSK..",
    "...KK...KSSK..KSSK...KK...",
    ".......KBBBK..KBBBK.......",
    "......KKKKK....KKKKK......"
  ],
  // 4-legged steel supercomputer (Metagross)
  metagross: [
    "........KKKKKKKK..........",
    "......KKBBBBBBBBKK........",
    "....KKBBLLLLLLLLBBKK......",
    "...KBBLLAAKKKKAAALLBBK....",
    "..KBBLLAAAKKKKAAALLBBK....",
    "..KBBLAAAAKKKKAAAALBBK....",
    "..KBBLLAAAKKKKAAALLBBK....",
    "...KBBLLAAKKKKAAALLBBK....",
    "..KKBBBBBBBBBBBBBBBBBBKK..",
    ".KSSK.KKBBBBBBBBBBKK.KSSK.",
    "KSSK....KKKKKKKKKK....KSSK",
    "KSSK...KSSK....KSSK...KSSK",
    "KBBK..KBBK......KBBK..KBBK",
    "KKKK..KKKK......KKKK..KKKK"
  ],
  // Winged dragon (Salamence, Flygon)
  dragon_wing: [
    "..KKKK..............KKKK..",
    ".KAAAAKK..........KKAAAAK.",
    "KAAAAAAAK..KKKK..KAAAAAAAK",
    "KAAALAAAK.KBBBBK.KAAALAAAK",
    ".KAAAAAK.KBBLLBBK.KAAAAAK.",
    "..KKKKK..KBLWWLBK..KKKKK..",
    "........KKBLKWLBKK........",
    "......KKBBBBBBBBBBKK......",
    ".....KBBBBLLLLLLBBBBK.....",
    "....KBBBBLLLLLLLLBBBBK....",
    "...KSSK.KBBBBBBBBK.KSSK...",
    "..KSSK..KSSBBBBSSK..KSSK..",
    "........KSSK..KSSK........",
    ".......KBBBK..KBBBK.......",
    "......KKKKK....KKKKK......"
  ],
  // Graceful psychic/humanoid (Gardevoir, Shiftry, Banette, Sableye, Cacturne)
  gardevoir: [
    ".........KKKKKK...........",
    ".......KKAAAAAAKK.........",
    "......KAAAAAAAAAK.........",
    ".....KAAABBBBBBAAAK.......",
    ".....KAABBLWWLBBAAK.......",
    ".....KAABBLKWLBAAK........",
    "......KKBBBBBBBBKK........",
    ".......KBBAAABBK..........",
    ".....KKBBBBBBBBBBKK.......",
    "....KBBK.KBBBBK.KBBK......",
    "...KBBK..KBBBBK..KBBK.....",
    "........KBBBBBBK..........",
    ".......KBBLLLLBBK.........",
    "......KBBBLLLLBBBK........",
    ".....KBBBBLLLLBBBBK.......",
    "....KBBBBBBBBBBBBBBK......",
    "...KKKKKKKKKKKKKKKKKK....."
  ],
  // Fierce quadruped beast (Manectric, Absol, Mightyena)
  quad_beast: [
    "................KKK.......",
    "...............KAAAK......",
    ".............KKAAAAK......",
    "...........KKBBBBBBK......",
    "..........KBBBLLWWBK......",
    ".........KBBBBLLKWBK......",
    ".......KKAAAAABBBBBK......",
    ".....KKAAAAAAABBBBKK......",
    "...KKBBBBLLLLBBBBKK.......",
    "..KBBBBBBLLLLBBBBK........",
    ".KSSKBBBBBBBBBBBBK........",
    "KSSK.KSSK....KSSK.........",
    ".....KBBK....KBBK.........",
    "....KKKKK....KKKKK........"
  ],
  // Heavy armored kaiju (Aggron, Groudon, Crawdaunt)
  armor_kaiju: [
    ".......KKKK..KKKK.........",
    "......KAAAAKKAAAAK........",
    ".....KBBBBBBBBBBBBK.......",
    "....KBBBLLWWBBWWLLBK......",
    "....KBBBLLKWBBKWLLBK......",
    "...KKBBBBBBBBBBBBBBKK.....",
    "..KAAAABBBBLLLLBBBBAAAK...",
    ".KAAAAKBBBBLLLLBBBBKAAAAK.",
    ".KSSSK.KBBBBBBBBBBK.KSSSK.",
    "..KKK..KSSBBBBBBSSK..KKK..",
    "......KSSSK....KSSSK......",
    ".....KBBBBK....KBBBBK.....",
    "....KKKKKK......KKKKKK...."
  ],
  // Heavy round bruiser (Hariyama, Walrein, Dusclops, Ludicolo)
  sumo_heavy: [
    "........KKKKKKKK..........",
    "......KKBBBBBBBBKK........",
    ".....KBBBLLWWLLBBBK.......",
    ".....KBBBLLKWLLBBBK.......",
    "....KKBBBBBBBBBBBBKK......",
    "..KKAAAABBBBLLLLBBBBAAAKK.",
    ".KAAAAABBBBBLLLLBBBBBAAAAK",
    ".KAAAAKBBBBBBBBBBBBBBKAAAAK",
    "..KKKK.KSSBBBBBBBBSSK.KKKK",
    "......KSSSK......KSSSK....",
    ".....KBBBBK......KBBBBK...",
    "....KKKKKK........KKKKKK.."
  ],
  // Cloud-winged dragon bird (Altaria)
  cloud_bird: [
    "..........KK..KK..........",
    ".........KLLKKLLK.........",
    "..........KBBBBK..........",
    ".........KBBWWBBK.........",
    ".........KBBKWBBK.........",
    "....KKKKKKBBBBBBKKKKKK....",
    "..KKAAAAAABBBBBBAAAAAAKK..",
    ".KAAAAAAAAABBBBAAAAAAAAAK.",
    "KAAAAAAAAAAAAAAAAAAAAAAAAK",
    ".KAAAAAAAKBBBBBBKAAAAAAAK.",
    "..KKKKKK..KSSBBSSK.KKKKKK.",
    "..........KAAKKAAK........",
    ".........KKKK..KKKK......."
  ],
  // Giant ocean leviathan (Kyogre, Wailord)
  leviathan: [
    ".......KKKKKKKKKKKK.......",
    ".....KKBBBBLLLLBBBBKK.....",
    "...KKBBBBLLLLLLLLBBBBKK...",
    ".KKBBBBBBWWBBBBBBWWBBBBKK.",
    "KBBBBBBBBKWBBBBBBKWBBBBBBK",
    "KAAAAAAAAAAAAAAAAAAAAAAAAK",
    ".KAAAAAAAAAAAAAAAAAAAAAAK.",
    "..KKAAAAKKKKKKKKKKAAAAKK..",
    "....KKKK..........KKKK...."
  ],
  // Bat wings (Crobat)
  bat_wings: [
    "KKKK..................KKKK",
    "KAAAK......KKKK......KAAAK",
    "KAAAAKK..KKBBBBKK..KKAAAAK",
    ".KAAAAAKKBBBLLBBBKKAAAAAK.",
    "..KAAAAKBBLLWWLLBBKAAAAK..",
    "...KKKK.KBBLKWLBK.KKKK....",
    "........KBBBBBBBBK........",
    "......KKKSSBBBBSSKKK......",
    "....KKAAAAK....KAAAAKK....",
    "...KAAAAKK......KKAAAAK...",
    "...KKKKK..........KKKKK..."
  ],
  // Floating orb/idol/jelly (Claydol, Glalie, Shelgon, Misdreavus, Tentacruel)
  round_idol: [
    ".......KKKKKKKKKK.........",
    ".....KKBBBBLLLLBBKK.......",
    "....KBBBBLLLLLLLLBBK......",
    "...KBBAAABBBBBBBBAAAK.....",
    "...KBBAWWBBBBBBBBWWAK.....",
    "...KBBAKWBBBBBBBBKWAK.....",
    "....KBBBBBBBBBBBBBBK......",
    ".....KKBBBBBBBBBBKK.......",
    "....KAAKKSSBBBBSSKKAAK....",
    "...KAAK.KSSK..KSSK.KAAK...",
    "..KKKK..KKKK..KKKK..KKKK.."
  ]
};

// Authentic 3/4 Back-Sprite Templates (Player Bottom-Left Platform - matches screenshot TIDALON)
const BACK_TEMPLATES = {
  serpent: [
    "........KK................",
    ".......KAAK...............",
    "......KAAAAK..............",
    ".....KABBBBAAK............",
    "....KABBBBBBBAAK..........",
    "...KABBBBBBBBBAAK.........",
    "...KBBBBBBBBBBBK..........",
    "....KBBBBBBBBKK...........",
    ".....KBBBBBBK....KK.......",
    "....KKBBBBBBKK..KAK.......",
    "..KKBBBBLLLLBBKKAK........",
    ".KBBBBBBLLLLBBBBK.........",
    "KBBBBBBBLLLLBBBBK.........",
    "KBBBBBBBBBBBBBBBK.........",
    ".KSSBBBBBBBBBBSSK.........",
    "..KKSSSSSSSSSSKK..........",
    "....KKKKKKKKKK............"
  ],
  lizard_back: [
    ".........K................",
    "........KAK...............",
    ".......KAAAK..............",
    "......KAAAAAK.............",
    ".....KAAAAAK..............",
    "....KAAAAAK...K...........",
    "...KAAAAAK...KAK..........",
    "..KAAAAAK...KAAAK.........",
    ".KAAAAAK....KAAAK.........",
    "KBBBBBK....KBBBBK.........",
    ".KBBBBK....KBBBBK.........",
    "..KBBBBKKKKBBBBK..........",
    "...KBBBBBBBBBBK...........",
    "...KBBBBBBBBBBK...........",
    "...KBBBBBBBBBBKK..........",
    "...KBBBBBBBBBKAAK.........",
    "....KBBBBBBBBKAAAK........",
    "....KBBBBBBBBKAAAK........",
    ".....KBBBBBBBKAAK.........",
    "......KBBBBBBKK...........",
    ".......KKKKKK............."
  ],
  bulky_back: [
    "........KKKKKKKK..........",
    "......KKBBBBBBBBKK........",
    "....KKBBBBLLLLBBBBKK......",
    "...KBBBBBBLLLLBBBBBBK.....",
    "..KAAAABBBBBBBBBBBBAAAK...",
    ".KAAAAABBBBBBBBBBBBAAAAK..",
    ".KAAAAKBBBBBBBBBBBBKAAAAK.",
    "..KKKK.KBBBBBBBBBBK.KKKK..",
    "......KSSBBBBBBBBSSK......",
    ".....KSSSSBBBBBBSSSSK.....",
    "....KKKKKKKKKKKKKKKKKK...."
  ],
  winged_back: [
    ".KKKKK..............KKKKK.",
    "KAAAAAK....KKKK....KAAAAAK",
    "KAAAAAK..KKBBBBKK..KAAAAAK",
    ".KAAAAKKBBBBBBBBBBKKAAAAK.",
    "..KAAAKBBBBLLLLBBBBKAAAK..",
    "...KKK.KBBBLLLLBBBK.KKK...",
    ".......KBBBBBBBBBBK.......",
    "......KSSBBBBBBBBSSK......",
    ".....KSSSSBBBBBBSSSSK.....",
    "....KKKKKKKKKKKKKKKKKK...."
  ]
};

class GBAPixelEngine {
  constructor() {
    this.bgCtx = document.getElementById("bg-canvas").getContext("2d");
    this.spCtx = document.getElementById("sprite-canvas").getContext("2d");
    this.vfxCtx = document.getElementById("vfx-canvas").getContext("2d");
    this.W = 240;
    this.H = 120;
    [this.bgCtx, this.spCtx, this.vfxCtx].forEach((c) => {
      c.imageSmoothingEnabled = false;
    });

    this.spriteCache = new Map();
    this.arenaTheme = "dark";
    this.playerMon = null;
    this.enemyMon = null;
    this.playerSlideX = 0;
    this.enemySlideX = 0;
    this.playerBlink = 0;
    this.enemyBlink = 0;
    this.enemySink = 0;
    this.playerSink = 0;
    this.tick = 0;

    this.startIdleLoop();
  }

  // Compiles a crisp pixel-art canvas for any Pokémon (front or back, normal or shiny)
  getSpeciesCanvas(speciesKey, isBack = false, isShiny = false) {
    const key = `${speciesKey}_${isBack ? "B" : "F"}_${isShiny ? "S" : "N"}`;
    if (this.spriteCache.has(key)) return this.spriteCache.get(key);

    const sp = SPECIES_DB[speciesKey] || SPECIES_DB.sceptile;
    let matrix;
    if (isBack) {
      if (sp.tpl === "serpent" || sp.tpl === "leviathan") matrix = BACK_TEMPLATES.serpent;
      else if (sp.tpl === "dragon_wing" || sp.tpl === "cloud_bird" || sp.tpl === "bat_wings") matrix = BACK_TEMPLATES.winged_back;
      else if (sp.tpl === "sumo_heavy" || sp.tpl === "armor_kaiju" || sp.tpl === "metagross") matrix = BACK_TEMPLATES.bulky_back;
      else matrix = BACK_TEMPLATES.lizard_back;
    } else {
      matrix = FRONT_TEMPLATES[sp.tpl] || FRONT_TEMPLATES.sceptile;
    }

    const h = matrix.length;
    const w = matrix[0].length;
    const off = document.createElement("canvas");
    off.width = w;
    off.height = h;
    const ctx = off.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    const pal = {
      K: "#18201c",
      B: isShiny ? this.shiftHex(sp.B) : sp.B,
      L: isShiny ? this.shiftHex(sp.L) : sp.L,
      S: isShiny ? this.shiftHex(sp.S) : sp.S,
      A: isShiny ? this.shiftHex(sp.A) : sp.A,
      E: sp.E,
      W: "#ffffff"
    };

    for (let r = 0; r < h; r++) {
      const row = matrix[r];
      for (let c = 0; c < row.length; c++) {
        const ch = row[c];
        if (ch !== "." && pal[ch]) {
          ctx.fillStyle = pal[ch];
          ctx.fillRect(c, r, 1, 1);
        }
      }
    }

    this.spriteCache.set(key, off);
    return off;
  }

  // Draws pixel-art Boss Portrait for Sidney, Phoebe, Glacia, Drake, Wallace
  drawBossPortrait(canvas, bossName, accentColor) {
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 48, 48);

    // Background aura
    ctx.fillStyle = "#122b23";
    ctx.fillRect(0, 0, 48, 48);
    ctx.fillStyle = accentColor;
    ctx.fillRect(4, 4, 40, 4);
    ctx.fillRect(4, 40, 40, 4);

    // Pixel Trainer Silhouette + Cape/Hair + Eyes
    ctx.fillStyle = "#181c24";
    ctx.fillRect(12, 26, 24, 22); // Shoulders/Cloak
    ctx.fillStyle = accentColor;
    ctx.fillRect(14, 28, 20, 18); // Coat
    ctx.fillStyle = "#f2c6a0";
    ctx.fillRect(17, 13, 14, 13); // Face
    // Hair
    ctx.fillStyle = bossName === "WALLACE" ? "#38b6ff" : bossName === "GLACIA" ? "#e0f2fe" : bossName === "SIDNEY" ? "#e11d48" : "#334155";
    ctx.fillRect(15, 9, 18, 6);
    ctx.fillRect(15, 13, 3, 8);
    ctx.fillRect(30, 13, 3, 8);
    // Sharp Anime Eyes
    ctx.fillStyle = "#111";
    ctx.fillRect(19, 18, 3, 2);
    ctx.fillRect(26, 18, 3, 2);
  }

  setArenaTheme(theme) {
    this.arenaTheme = theme;
  }

  setCombatants(playerMon, enemyMon) {
    this.playerMon = playerMon;
    this.enemyMon = enemyMon;
    this.enemySink = 0;
    this.playerSink = 0;
    this.playerSlideX = -80;
    this.enemySlideX = 80;
  }

  // Draws authentic pixel-art arena background + jagged-rim platforms (zero smooth vector ovals!)
  drawBackground() {
    const ctx = this.bgCtx;
    const W = this.W;
    const H = this.H;

    const themes = {
      // Chamber 1 (Sidney): Rich emerald-twilight grass & forest matching screenshot!
      dark: {
        skyTop: "#7cc4f8", skyBot: "#a8dcff",
        treeFar: "#78b878", treeNear: "#4c9454",
        groundMain: "#84cc6c", groundStripe: "#74bc5c",
        platRim: "#44a868", platInner: "#64cc84", platDirt: "#9c6c3c", platShadow: "#5c9c4c"
      },
      // Chamber 2 (Phoebe): Indigo spirit shrine
      ghost: {
        skyTop: "#242048", skyBot: "#3c3470",
        treeFar: "#383064", treeNear: "#28224c",
        groundMain: "#383868", groundStripe: "#2c2c58",
        platRim: "#5c549c", platInner: "#7870bc", platDirt: "#242044", platShadow: "#222248"
      },
      // Chamber 3 (Glacia): Glacial crystal cavern
      ice: {
        skyTop: "#4898d8", skyBot: "#98d8ff",
        treeFar: "#78c0f0", treeNear: "#58a8e0",
        groundMain: "#9ce0ff", groundStripe: "#84ccf0",
        platRim: "#ffffff", platInner: "#bceaff", platDirt: "#4c94c4", platShadow: "#68b4dc"
      },
      // Chamber 4 (Drake): Volcanic dragon pit
      dragon: {
        skyTop: "#4c181c", skyBot: "#842828",
        treeFar: "#642020", treeNear: "#481414",
        groundMain: "#5c2420", groundStripe: "#481a18",
        platRim: "#d85838", platInner: "#8c382c", platDirt: "#301010", platShadow: "#381212"
      },
      // Chamber 5 (Wallace): Hoenn Champion Waterfall Hall
      water: {
        skyTop: "#2878b8", skyBot: "#58b0e8",
        treeFar: "#4898d8", treeNear: "#2c78b8",
        groundMain: "#3898d8", groundStripe: "#2884c4",
        platRim: "#78e0f8", platInner: "#a8f0ff", platDirt: "#1c5c94", platShadow: "#1e6ca8"
      }
    };

    const t = themes[this.arenaTheme] || themes.dark;

    // Sky bands
    ctx.fillStyle = t.skyTop;
    ctx.fillRect(0, 0, W, 34);
    ctx.fillStyle = t.skyBot;
    ctx.fillRect(0, 34, W, 24);

    // Pixelated distant treeline / pillars
    ctx.fillStyle = t.treeFar;
    for (let x = 0; x < W; x += 6) {
      const h = 12 + ((x * 7) % 9);
      ctx.fillRect(x, 54 - h, 6, h);
    }
    ctx.fillStyle = t.treeNear;
    for (let x = 0; x < W; x += 5) {
      const h = 8 + ((x * 11) % 8);
      ctx.fillRect(x, 56 - h, 5, h);
    }

    // Animated waterfall cascades in Wallace's Champion Hall!
    if (this.arenaTheme === "water") {
      ctx.fillStyle = "#b8f0ff";
      const shift = Math.floor(this.tick * 0.6) % 8;
      for (let wx = 28; wx < W; wx += 64) {
        ctx.fillRect(wx, 12, 16, 44);
        ctx.fillStyle = "#ffffff";
        for (let wy = 12 + shift; wy < 54; wy += 8) {
          ctx.fillRect(wx + 3, wy, 10, 2);
        }
        ctx.fillStyle = "#b8f0ff";
      }
    }

    // Ground with classic GBA horizontal pixel-dither bands
    ctx.fillStyle = t.groundMain;
    ctx.fillRect(0, 56, W, H - 56);
    ctx.fillStyle = t.groundStripe;
    for (let y = 62; y < H; y += 10) {
      ctx.fillRect(0, y, W, 3);
    }

    // Pixel-Rasterized Jagged-Rim Battle Platforms (No smooth ellipses!)
    this.drawPixelPlatform(ctx, 174, 58, 52, 14, t);
    this.drawPixelPlatform(ctx, 64, 98, 68, 18, t);
  }

  drawPixelPlatform(ctx, cx, cy, rx, ry, t) {
    for (let dy = -ry - 3; dy <= ry + 4; dy++) {
      for (let dx = -rx - 2; dx <= rx + 2; dx++) {
        const nx = dx / rx;
        const ny = dy / ry;
        const dist = nx * nx + ny * ny;

        // Cast shadow slightly below
        const sDist = ((dx - 2) / rx) ** 2 + ((dy - 3) / ry) ** 2;
        if (sDist <= 1.02 && dist > 1.0) {
          ctx.fillStyle = t.platShadow;
          ctx.fillRect(cx + dx, cy + dy, 1, 1);
        }

        // Jagged pixel grass/stone tufts along rim
        const jag = ((Math.abs(dx * 3 + dy) % 5) === 0 && dy < 2) ? -2 : 0;
        if (dist <= 1.0 && dy + jag >= -ry) {
          if (dy > ry * 0.45) {
            ctx.fillStyle = t.platDirt;
          } else if (dist > 0.72) {
            ctx.fillStyle = t.platRim;
          } else {
            ctx.fillStyle = t.platInner;
          }
          ctx.fillRect(cx + dx, cy + dy, 1, 1);
        }
      }
    }
  }

  drawSprites() {
    const ctx = this.spCtx;
    ctx.clearRect(0, 0, this.W, this.H);

    // Enemy Sprite (Top-Right Platform)
    if (this.enemyMon) {
      const spCan = this.getSpeciesCanvas(this.enemyMon.species, false, this.enemyMon.isShiny);
      const scale = 2;
      const drawW = spCan.width * scale;
      const drawH = spCan.height * scale;
      const bob = Math.round(Math.sin(this.tick * 0.08) * 1.2);
      const ex = Math.round(174 - drawW / 2 + this.enemySlideX);
      const ey = Math.round(56 - drawH + bob + this.enemySink);
      const clipH = Math.max(0, drawH - this.enemySink);

      if (clipH > 0 && this.enemyBlink % 2 === 0) {
        ctx.drawImage(
          spCan,
          0, 0, spCan.width, Math.floor(clipH / scale),
          ex, ey, drawW, clipH
        );
      }
    }

    // Player Back-Sprite (Bottom-Left Platform)
    if (this.playerMon) {
      const spCan = this.getSpeciesCanvas(this.playerMon.species, true, this.playerMon.isShiny);
      const scale = 3;
      const drawW = spCan.width * scale;
      const drawH = spCan.height * scale;
      const bob = Math.round(Math.sin(this.tick * 0.1 + 1.5) * 1);
      const px = Math.round(62 - drawW / 2 + this.playerSlideX);
      const py = Math.round(118 - drawH + bob + this.playerSink);
      const clipH = Math.max(0, drawH - this.playerSink);

      if (clipH > 0 && this.playerBlink % 2 === 0) {
        ctx.drawImage(
          spCan,
          0, 0, spCan.width, Math.floor(clipH / scale),
          px, py, drawW, clipH
        );
      }
    }
  }

  // Multi-frame GBA Elemental Attack VFX (Player -> Enemy OR Enemy -> Player)
  playMoveAnimation(vfxType, isPlayerAttacking, onImpact, onComplete) {
    const ctx = this.vfxCtx;
    const startX = isPlayerAttacking ? 72 : 172;
    const startY = isPlayerAttacking ? 82 : 42;
    const endX = isPlayerAttacking ? 172 : 66;
    const endY = isPlayerAttacking ? 42 : 84;

    const totalFrames = 34;
    let frame = 0;
    let impacted = false;

    const step = () => {
      ctx.clearRect(0, 0, this.W, this.H);
      const t = frame / totalFrames;

      // Lunge forward
      if (t < 0.25) {
        const lunge = Math.round(Math.sin((t / 0.25) * Math.PI) * 14);
        if (isPlayerAttacking) this.playerSlideX = lunge;
        else this.enemySlideX = -lunge;
      }

      // Draw pixel-art elemental VFX
      const curX = Math.round(startX + (endX - startX) * Math.min(1, t * 1.5));
      const curY = Math.round(startY + (endY - startY) * Math.min(1, t * 1.5));

      this.renderElementalPixels(ctx, vfxType, startX, startY, endX, endY, curX, curY, t);

      if (t >= 0.5 && !impacted) {
        impacted = true;
        if (isPlayerAttacking) this.enemyBlink = 14;
        else this.playerBlink = 14;
        if (onImpact) onImpact();
      }

      frame++;
      if (frame <= totalFrames) {
        requestAnimationFrame(step);
      } else {
        ctx.clearRect(0, 0, this.W, this.H);
        if (onComplete) onComplete();
      }
    };

    requestAnimationFrame(step);
  }

  renderElementalPixels(ctx, vfxType, sx, sy, ex, ey, cx, cy, t) {
    if (vfxType === "leaf" || vfxType === "slash" || vfxType === "claw") {
      // Sweeping GBA Crescent Slash Wave (exact match to screenshot!)
      const colMain = vfxType === "leaf" ? "#48e888" : vfxType === "claw" ? "#f85848" : "#ffffff";
      const colGlow = vfxType === "leaf" ? "#a8ffd0" : vfxType === "claw" ? "#ffb878" : "#a8d8ff";
      const p = Math.min(1, t * 1.8);
      for (let i = -14; i <= 14; i++) {
        const arcX = Math.round(sx + (ex - sx) * p + Math.cos(i * 0.1) * 12);
        const arcY = Math.round(sy + (ey - sy) * p + i);
        ctx.fillStyle = colMain;
        ctx.fillRect(arcX, arcY, 5, 2);
        ctx.fillStyle = colGlow;
        ctx.fillRect(arcX + 2, arcY, 2, 2);
      }
    } else if (vfxType === "electric") {
      // Jagged Pixel Thunderbolt from top of screen onto target
      if (t > 0.25 && t < 0.8) {
        ctx.fillStyle = "#f8e838";
        let bx = ex;
        for (let y = 0; y <= ey; y += 4) {
          bx = ex + ((y % 8 === 0) ? -4 : 4);
          ctx.fillRect(bx, y, 4, 4);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(bx + 1, y, 2, 4);
          ctx.fillStyle = "#f8e838";
        }
      }
    } else if (vfxType === "fire") {
      // Pixel Fireball Stream
      for (let i = 0; i < 10; i++) {
        const ft = Math.max(0, Math.min(1, t * 1.6 - i * 0.05));
        const fx = Math.round(sx + (ex - sx) * ft + Math.sin(i + t * 12) * 5);
        const fy = Math.round(sy + (ey - sy) * ft + Math.cos(i + t * 10) * 4);
        ctx.fillStyle = i % 2 === 0 ? "#f85828" : "#f8d838";
        ctx.fillRect(fx - 3, fy - 3, 6, 6);
      }
    } else if (vfxType === "water" || vfxType === "ice") {
      // Pixel Tidal Wave / Frost Beam
      const c1 = vfxType === "water" ? "#3898f8" : "#78e8ff";
      const c2 = "#ffffff";
      for (let i = 0; i < 12; i++) {
        const wt = Math.max(0, Math.min(1, t * 1.5 - i * 0.04));
        const wx = Math.round(sx + (ex - sx) * wt);
        const wy = Math.round(sy + (ey - sy) * wt + ((i % 3) - 1) * 4);
        ctx.fillStyle = c1;
        ctx.fillRect(wx - 4, wy - 4, 8, 8);
        ctx.fillStyle = c2;
        ctx.fillRect(wx - 2, wy - 2, 4, 4);
      }
    } else {
      // Energy Sphere / Meteor / Shadow Ball
      const col = vfxType === "ghost" || vfxType === "psychic" ? "#a858f8" : "#f8b838";
      ctx.fillStyle = col;
      ctx.fillRect(cx - 8, cy - 8, 16, 16);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(cx - 4, cy - 4, 8, 8);
    }
  }

  animateFaint(isEnemy, onComplete) {
    let step = 0;
    const run = () => {
      step += 4;
      if (isEnemy) this.enemySink = step;
      else this.playerSink = step;

      if (step < 44) {
        requestAnimationFrame(run);
      } else if (onComplete) {
        onComplete();
      }
    };
    requestAnimationFrame(run);
  }

  startIdleLoop() {
    const loop = () => {
      this.tick++;
      this.playerSlideX *= 0.8;
      this.enemySlideX *= 0.8;
      if (this.playerBlink > 0) this.playerBlink--;
      if (this.enemyBlink > 0) this.enemyBlink--;

      this.drawBackground();
      this.drawSprites();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  shiftHex(hex) {
    const n = parseInt(hex.slice(1), 16);
    const r = (n >> 16) & 255;
    const g = (n >> 8) & 255;
    const b = n & 255;
    return `rgb(${b},${r},${g})`;
  }
}