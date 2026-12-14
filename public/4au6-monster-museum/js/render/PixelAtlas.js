// Monster Museum: Fossil Restorers -- Procedural 16-Bit Pixel Art Atlas & Diorama Layer Renderer
// Zero SVGs, zero external raster images, strictly printable ASCII.

function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  return { c, ctx };
}

function px(ctx, x, y, color, w = 1, h = 1) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

function compileMatrix(rows, palette, scale = 1) {
  const h = rows.length;
  const w = rows[0].length;
  const { c, ctx } = makeCanvas(w * scale, h * scale);
  for (let y = 0; y < h; y++) {
    const row = rows[y];
    for (let x = 0; x < w; x++) {
      const ch = row[x];
      if (ch === "." || ch === " ") continue;
      const col = palette[ch];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  }
  return c;
}

const ICON_PAL = {
  K: "#1b1412",
  B: "#d4a24c",
  Y: "#ffe38f",
  D: "#8a5a26",
  W: "#f5ebd6",
  S: "#b8aa91",
  C: "#5ef2ff",
  E: "#38c994",
  R: "#d94e67",
  P: "#f28ad8",
  G: "#9e6b43",
  M: "#fff7e0"
};

const ICON_MATRICES = {
  trowel: [
    "...........KK...",
    "..........KYYK..",
    ".........KYYBK..",
    "........KYYBK...",
    ".......KBBKK....",
    "......KGGK......",
    ".....KSSK.......",
    "....KSWSK.......",
    "...KSWWSK.......",
    "..KSWWWSK.......",
    ".KSWWWWSK.......",
    ".KSSSSSK........",
    "..KKKKK.........",
    "................"
  ],
  loupe: [
    "....KKKKK.......",
    "..KKCCCCCKE.....",
    ".KCWWWWCCCK.....",
    "KCWCCCKCCCBK....",
    "KCCCCCKCCCBK....",
    "KCCCCCKCCCBK....",
    ".KCCCCCCCBBK....",
    "..KKCCCCCBBK....",
    "....KKKKKBBBK...",
    "........KBBDDK..",
    ".........KBBDDK.",
    "..........KDDK..",
    "...........KK..."
  ],
  fossil_slab: [
    "..KKKKKKKKKKK...",
    ".KSSSSSSSSSSSK..",
    "KSWWWWSSSWWWSSK.",
    "KSWKKWSSSWKKWSK.",
    "KSWSSWWWWSSWSSK.",
    "KSSSWWKKWWSSSSK.",
    "KSWWWWWWWWWWSSK.",
    "KSWSSWKKWSSWSSK.",
    "KSWWSSSSSSSWWSK.",
    ".KSSSDDDDDSSSK..",
    "..KKKKKKKKKKK..."
  ],
  crown: [
    ".K....KK....K...",
    "KYK..KYYK..KYK..",
    "KYBK.KYYK.KBYK..",
    "KYYBKYYYYKBYYK..",
    "KYYYYRYYRYYYYK..",
    "KBBBBBBBBBBBBK..",
    "KYYYYYYYYYYYYK..",
    ".KKKKKKKKKKKK..."
  ],
  coin: [
    "...KKKKKK...",
    "..KYYYYYYK..",
    ".KYYBBBBYYK.",
    "KYBYYMMYYBYK",
    "KYBYMYYMYBYK",
    "KYBYMYYMYBYK",
    "KYBYYMMYYBYK",
    ".KYYBBBBYYK.",
    "..KBBBBBBK..",
    "...KKKKKK..."
  ],
  bond_shield: [
    "..KKKKKKKK...",
    ".KEEEEEEEKK..",
    "KEWWWWWWEEK..",
    "KEWCCCCCCEK..",
    "KEWCYYYYCEK..",
    "KEWCCCCCCEK..",
    ".KEEEEEEEKK..",
    "..KEEEEEEK...",
    "...KEEEEK....",
    "....KKKK....."
  ],
  map: [
    ".KKKK..KKKK..",
    "KWWWWKKSSSSK.",
    "KWRWWKKSSCCK.",
    "KWWRRKKSSCCK.",
    "KWWWWKKSSSSK.",
    "KWGGWKKSSGGK.",
    "KWWWWKKSSSSK.",
    ".KKKK..KKKK.."
  ],
  music_on: [
    ".....KKKKKKK.",
    "....KYYYYYYYK",
    "....KYKKKKKYK",
    "....KYK...KYK",
    "..KKKYK.KKKYK",
    ".KYYYYK.KYYYK",
    ".KYYYYK.KYYYK",
    "..KKKK...KKKK"
  ],
  music_off: [
    ".....KKKKKKK.",
    "....KSSSSSSSK",
    "....KSKKKKKSK",
    "..KKKSK...KSK",
    ".KRRKSK.KKKSK",
    "..KRRRK.KSSSK",
    "...KRRKKKSSSK",
    "..KKKRRKKKKKK"
  ],
  speaker_on: [
    "....KK..K....",
    "...KWK...K...",
    ".KKWWK.K..K..",
    "KWWWWK..K..K.",
    "KWWWWK..K..K.",
    ".KKWWK.K..K..",
    "...KWK...K...",
    "....KK..K...."
  ],
  speaker_off: [
    "....KK.......",
    "...KWK.K...K.",
    ".KKWWK..K.K..",
    "KWWWWK...K...",
    "KWWWWK..K.K..",
    ".KKWWK.K...K.",
    "...KWK.......",
    "....KK......."
  ],
  glue_bottle: [
    "....KKKK.....",
    "...KRRRRK....",
    "....KWWK.....",
    "..KKWWWWKK...",
    ".KWWWWWWWWK..",
    ".KWWSSSSWWK..",
    ".KWWRRRRWWK..",
    ".KWWWWWWWWK..",
    ".KSSSSSSSSK..",
    "..KKKKKKKK..."
  ],
  plaster_roll: [
    "..KKKKKKKK...",
    ".KWWWWWWWWK..",
    "KWWSSSSSSWWK.",
    "KWWSWWWWWSWK.",
    "KWWSSSSSSWWK.",
    ".KSSSSSSSSK..",
    "..KKKKKKKK..."
  ]
};

export class PixelAtlas {
  constructor() {
    this.icons = {};
    this.goofySprites = {};
    this.avatarSprites = {};
    this.donorSprites = {};
    this.actorSprites = {};
    this.exhibitLayers = {};
    this._buildAll();
  }

  _buildAll() {
    for (const [key, mat] of Object.entries(ICON_MATRICES)) {
      this.icons[key] = compileMatrix(mat, ICON_PAL, 2);
    }
    this._buildGoofyParts();
    this._buildAvatars();
    this._buildDonors();
    this._buildActors();
  }

  getIcon(key) {
    return this.icons[key] || this.icons.fossil_slab;
  }

  mountIcon(container, key, pxSize = 22) {
    if (!container) return;
    container.innerHTML = "";
    const src = this.getIcon(key);
    const canvas = document.createElement("canvas");
    canvas.width = src.width;
    canvas.height = src.height;
    canvas.style.width = `${pxSize}px`;
    canvas.style.height = `${Math.round((pxSize * src.height) / src.width)}px`;
    canvas.style.imageRendering = "pixelated";
    canvas.getContext("2d").drawImage(src, 0, 0);
    container.appendChild(canvas);
  }

  _buildGoofyParts() {
    const p = {
      K: "#1c1512",
      Y: "#ffd93b",
      A: "#f2a922",
      O: "#ff7226",
      W: "#fff9eb",
      G: "#e7dec4", // cream museum glue
      C: "#b9c4cf",
      S: "#7c8896",
      D: "#49535e",
      R: "#e6485e",
      B: "#3e8ef7",
      E: "#48d693",
      T: "#82e8ff"
    };

    this.goofySprites.rubber_duck_skull = compileMatrix([
      "....KKKKKK......",
      "...KYYYYYYK.....",
      "..KYYKYYYYYK....",
      "..KYYYYYYYYKK...",
      "..KYYYYYYOOOOOK.",
      "...KYYYYYOOOOOK.",
      "....KYYYYKKKK...",
      "...KGGWGGGGK....",
      "....KGG..GG....."
    ], p, 2);

    this.goofySprites.toaster_ribcage = compileMatrix([
      "..KK......KK....",
      ".KGGK....KGGK...",
      ".KKKKKKKKKKKK...",
      "KCCCCCCCCCCCCK..",
      "KCWWWWCCCCSSCK..",
      "KCCWWCCCCCSRRK..",
      "KCCCCCCCCCSSCK..",
      "KSSSSSSSSSSSSK..",
      ".KKGGKGGKKGGK..."
    ], p, 2);

    this.goofySprites.banana_pelvis = compileMatrix([
      "........KKKK....",
      "......KKYYYYK...",
      "....KKYYYYAAK...",
      "..KKYYYYAAAK....",
      ".KYYYYAAAKK.....",
      ".KYYAAAKK.......",
      "..KKKKGGK.......",
      ".....KGG........"
    ], p, 2);

    this.goofySprites.teapot_tail = compileMatrix([
      ".....KKKK.......",
      "....KBBBBK......",
      "..KKBBBBBBKK....",
      ".KBBWBBBBBBBK...",
      "KKBBWWBBBBBBKK..",
      "K.KBBBBBBBBK.K..",
      "K..KTTTTTTK..K..",
      ".KK.KGGGGK.KK..."
    ], p, 2);

    this.goofySprites.traffic_cone_horn = compileMatrix([
      "......KK........",
      ".....KOOK.......",
      "....KWWWWK......",
      "....KOOOOK......",
      "...KOWWWWOK.....",
      "..KOOOOOOOOK....",
      ".KGGGGGGGGGGK...",
      "..KKKKKKKKKK...."
    ], p, 2);

    this.goofySprites.alarm_clock_spine = compileMatrix([
      ".KKK......KKK...",
      "KAAAK....KAAAK..",
      ".KKRRRRRRRRKK...",
      "..KRWWWWWWWRK...",
      "..KRWKWKWKWRK...",
      "..KRWWWKWWWRK...",
      "..KRRRRRRRRRK...",
      "...KGGKKGGGK...."
    ], p, 2);

    this.goofySprites.rainboot_foot = compileMatrix([
      "....KKKKKK......",
      "...KYYYYYYK.....",
      "...KYWYYYYK.....",
      "...KYYYYYYK.....",
      "...KYYYYYYKKK...",
      "..KYYYYYYYYYYK..",
      "..KAAAAAAAAOAK..",
      "..KGGGGGGGGGGK.."
    ], p, 2);

    this.goofySprites.umbrella_wing = compileMatrix([
      ".....KKKKK......",
      "...KKRWWWRKK....",
      "..KRRWWRWWRRK...",
      ".KRWRRWWWRRWRK..",
      ".KKKKKKKKKKKKK..",
      "......KYK.......",
      "......KYK.......",
      ".....KGGK......."
    ], p, 2);
  }

  _buildAvatars() {
    const avatars = [
      { id: "diggs", coat: "#8c5230", hat: "#c9974c", trim: "#f2c15a", hair: "#472c1e" },
      { id: "amber", coat: "#3b5b7a", hat: "#e8b954", trim: "#ff7eb6", hair: "#6b2d3b" },
      { id: "brass", coat: "#5a3222", hat: "#d4a24c", trim: "#5ef2ff", hair: "#3d3530" },
      { id: "pip", coat: "#2f6b47", hat: "#a3683b", trim: "#6bf29c", hair: "#9e532b" },
      { id: "quartz", coat: "#4b2c63", hat: "#8ce8ff", trim: "#c58aff", hair: "#272338" },
      { id: "kai", coat: "#782431", hat: "#2b2433", trim: "#ff8c5a", hair: "#1a171c" }
    ];

    for (const av of avatars) {
      const pal = {
        K: "#16110f",
        H: av.hat,
        T: av.trim,
        C: av.coat,
        R: av.hair,
        S: "#f4ccb0",
        E: "#1e2029",
        W: "#fff8eb",
        B: "#3a2820"
      };
      this.avatarSprites[av.id] = compileMatrix([
        "....KKKKKK......",
        "...KHHHHHHK.....",
        "..KTTTTTTTTK....",
        "..KRRRRRRRRK....",
        "..KRSSSSSSRK....",
        "..KSESSSSESSK...",
        "...KSSSSSSK.....",
        "..KKCCCCCCKK....",
        ".KCCCTTTTCCCK...",
        ".KCCCCCCCCCCK...",
        ".KSKCCCCCCKSK...",
        "..K.KBBBBK.K....",
        "....KB..BK......",
        "...KKK..KKK....."
      ], pal, 2);
    }
  }

  _buildDonors() {
    const donors = [
      { id: "aurelia", coat: "#8d1f4d", accent: "#ffd86b", hat: "#3b152b" },
      { id: "clocksworth", coat: "#265578", accent: "#5ef2ff", hat: "#1e2736" },
      { id: "baroness", coat: "#5b3275", accent: "#ff9be0", hat: "#391e4f" },
      { id: "trilobite", coat: "#1b5944", accent: "#ffe680", hat: "#193328" }
    ];
    for (const d of donors) {
      const pal = {
        K: "#16110f",
        H: d.hat,
        A: d.accent,
        C: d.coat,
        S: "#f7d4bc",
        W: "#fff8eb",
        G: "#ffd257"
      };
      this.donorSprites[d.id] = compileMatrix([
        "....KKKKKK......",
        "...KHHHHHHK.....",
        "...KHHHHHHK.....",
        "..KAAAAAAAAK....",
        "...KSSSSSSK.....",
        "...KSKSKASK.....",
        "...KSSSSSSK.....",
        "..KKCCCCCCKK....",
        ".KCCAGGGACCK....",
        ".KCCGGGGGCCK....",
        ".KSKCCCCCCKSK...",
        "..K.KCCCCK.K....",
        "....KK..KK......"
      ], pal, 2);
    }
  }

  _buildActors() {
    // Baron Von Bone (Rival Fossil Bandit)
    this.actorSprites.bandit = compileMatrix([
      "....KKKKKK......",
      "...KDDDDDDK.....",
      "..KRRRRRRRRK....",
      "...KSSSSSSK.....",
      "..KKKWKKWKKK....",
      "...KSSSSSSK.....",
      "..KKDDDDDDKK....",
      ".KDDWDDDDWDDK...",
      ".KDRDDDDDDRDK...",
      ".KSDDDDDDDDSK...",
      "..K.KDDDDK.K....",
      "....KK..KK......"
    ], {
      K: "#120c10",
      D: "#2c2233",
      R: "#d94e67",
      S: "#f2cfb5",
      W: "#fff8eb"
    }, 2);

    // Royal Museum Critic (monocle & clipboard)
    this.actorSprites.critic = compileMatrix([
      "....KKKKKK......",
      "...KPPPPPPK.....",
      "..KGGGGGGGGK....",
      "...KSSSSSSK.....",
      "...KSKSCCSK.....",
      "...KSSSSSSK.....",
      "..KKPPPPPPKK....",
      ".KPPWWPPWWPPK...",
      ".KPPGGGGGGPPK...",
      ".KSPPRRRRPPK....",
      "..K.KPPPPK.K....",
      "....KK..KK......"
    ], {
      K: "#16110f",
      P: "#4c2666",
      G: "#ffd257",
      S: "#f7d4bc",
      C: "#5ef2ff",
      W: "#fff8eb",
      R: "#d94e67"
    }, 2);

    // Glowing Amber Surge Crystal
    this.actorSprites.amber_crystal = compileMatrix([
      "......KK........",
      ".....KYYK.......",
      "....KYMMYK......",
      "...KYMOOYYK.....",
      "..KYMOOOOYYK....",
      "..KYOOOOOOYK....",
      "...KOOYYOOK.....",
      "....KOOOOOK.....",
      ".....KOOK.......",
      "......KK........"
    ], {
      K: "#3b1c0a",
      Y: "#ffe38f",
      M: "#fff9e0",
      O: "#ff9e2c"
    }, 2);

    // 3 Museum Visitors (Schoolkid, Photographer, Tourist)
    const visitors = [
      { id: "visitor_0", hat: "#3b82f6", shirt: "#e64c66", trim: "#ffe38f" },
      { id: "visitor_1", hat: "#2f855a", shirt: "#d4a24c", trim: "#5ef2ff" },
      { id: "visitor_2", hat: "#805ad5", shirt: "#319795", trim: "#ff9be0" }
    ];
    for (const v of visitors) {
      this.actorSprites[v.id] = compileMatrix([
        "....KKKKKK......",
        "...KHHHHHHK.....",
        "...KSSSSSSK.....",
        "...KSKSKSKK.....",
        "...KSSSSSSK.....",
        "..KKCCCCCCKK....",
        ".KCCCTTTTCCK....",
        ".KSKCCCCCCKSK...",
        "..K.KCCCCK.K....",
        "....KK..KK......"
      ], {
        K: "#16110f",
        H: v.hat,
        S: "#f4d0b6",
        C: v.shirt,
        T: v.trim
      }, 2);
    }
  }

  getActor(id) {
    return this.actorSprites[id] || this.actorSprites.visitor_0;
  }

  getAvatar(id) {
    return this.avatarSprites[id] || this.avatarSprites.diggs;
  }

  getDonor(id) {
    return this.donorSprites[id] || this.donorSprites.aurelia;
  }

  getGoofyPart(id) {
    return this.goofySprites[id] || this.goofySprites.rubber_duck_skull;
  }

  /**
   * Draw an exhibit diorama directly onto a target 2D canvas context centered at (cx, cy).
   * @param {CanvasRenderingContext2D} ctx
   * @param {string} exhibitId
   * @param {number} cx
   * @param {number} cy
   * @param {object} opts { scale, layerStates (array of 'none'|'gold'|'plaster'), t, goofyParts, completed }
   */
  drawExhibit(ctx, exhibitId, cx, cy, opts = {}) {
    const s = opts.scale || 2;
    const t = opts.t || 0;
    const states = opts.layerStates || [];
    const completed = Boolean(opts.completed);
    const goofy = Array.isArray(opts.goofyParts) ? opts.goofyParts : [];

    ctx.save();
    ctx.translate(Math.round(cx), Math.round(cy));
    if (completed) {
      const bob = Math.round(Math.sin(t * 2.6) * 2 * (s / 2));
      ctx.translate(0, bob);
    }

    if (exhibitId === "clockwork_trex") {
      this._drawClockworkTrex(ctx, s, states, t, completed);
    } else if (exhibitId === "crystal_trilobite") {
      this._drawCrystalTrilobite(ctx, s, states, t, completed);
    } else if (exhibitId === "samurai_armor") {
      this._drawSamuraiArmor(ctx, s, states, t, completed);
    } else {
      this._drawAmberPlesiosaur(ctx, s, states, t, completed);
    }

    // Draw glued goofy mismatched parts onto skeleton slots in Multiplayer
    if (goofy.length > 0) {
      this._drawGluedGoofyParts(ctx, s, goofy, t);
    }

    ctx.restore();
  }

  _layerStyle(state) {
    if (state === "plaster") {
      return { bone: "#c9bba3", hi: "#e6dcc8", dark: "#8c7f68", brass: "#998c78", accent: "#a89b87", isPlaster: true, unlocked: true };
    }
    if (state === "gold") {
      return { bone: "#efe2c1", hi: "#fff7e0", dark: "#9e8864", brass: "#d9a243", accent: "#5ef2ff", isPlaster: false, unlocked: true };
    }
    return { bone: "rgba(92,110,130,0.22)", hi: "rgba(130,170,195,0.26)", dark: "rgba(50,65,80,0.22)", brass: "rgba(92,110,130,0.22)", accent: "rgba(94,242,255,0.22)", isPlaster: false, unlocked: false };
  }

  _drawPlasterTape(ctx, x, y, s) {
    px(ctx, x - 3 * s, y - 1 * s, "#f0e7d5", 6 * s, 2 * s);
    px(ctx, x - 1 * s, y - 3 * s, "#e3d6be", 2 * s, 6 * s);
    px(ctx, x - 2 * s, y - 1 * s, "#b8a78c", 1 * s, 1 * s);
    px(ctx, x + 1 * s, y, "#b8a78c", 1 * s, 1 * s);
  }

  _drawClockworkTrex(ctx, s, states, t, completed) {
    // Layer 0: Brass Hind Talons & Legs
    const l0 = this._layerStyle(states[0]);
    px(ctx, -10 * s, 14 * s, l0.brass, 6 * s, 3 * s);
    px(ctx, 2 * s, 14 * s, l0.brass, 6 * s, 3 * s);
    px(ctx, -8 * s, 5 * s, l0.bone, 4 * s, 9 * s);
    px(ctx, 3 * s, 5 * s, l0.bone, 4 * s, 9 * s);
    if (l0.isPlaster) this._drawPlasterTape(ctx, -6 * s, 10 * s, s);

    // Layer 1: Articulated Tail Gear
    const l1 = this._layerStyle(states[1]);
    const tailWiggle = completed ? Math.round(Math.sin(t * 4) * 1.5 * s) : 0;
    px(ctx, -20 * s, (1 * s) + tailWiggle, l1.bone, 12 * s, 4 * s);
    px(ctx, -26 * s, (-1 * s) + tailWiggle, l1.brass, 7 * s, 3 * s);
    px(ctx, -12 * s, 2 * s, l1.brass, 4 * s, 4 * s);
    if (l1.isPlaster) this._drawPlasterTape(ctx, -18 * s, 2 * s, s);

    // Layer 2: Pendulum Ribcage
    const l2 = this._layerStyle(states[2]);
    px(ctx, -9 * s, -4 * s, l2.bone, 16 * s, 10 * s);
    px(ctx, -6 * s, -2 * s, l2.dark, 10 * s, 6 * s);
    // Spinning brass gear inside ribcage
    const gearAngle = completed ? t * 3.5 : 0;
    const gx = -1 * s + Math.round(Math.cos(gearAngle) * s);
    const gy = 1 * s + Math.round(Math.sin(gearAngle) * s);
    px(ctx, -4 * s, -1 * s, l2.brass, 6 * s, 5 * s);
    px(ctx, gx - 1 * s, gy - 1 * s, l2.hi, 2 * s, 2 * s);
    if (l2.isPlaster) this._drawPlasterTape(ctx, -1 * s, 1 * s, s);

    // Layer 3: Spring-Loaded Forelimbs
    const l3 = this._layerStyle(states[3]);
    px(ctx, 7 * s, 0, l3.brass, 6 * s, 3 * s);
    px(ctx, 11 * s, 2 * s, l3.bone, 3 * s, 4 * s);
    if (l3.isPlaster) this._drawPlasterTape(ctx, 10 * s, 2 * s, s);

    // Layer 4: Jawbone & Chomp Pistons
    const l4 = this._layerStyle(states[4]);
    const jawDrop = completed ? Math.abs(Math.round(Math.sin(t * 3.2) * 2 * s)) : 0;
    px(ctx, 3 * s, -14 * s, l4.bone, 16 * s, 7 * s);
    px(ctx, 5 * s, (-6 * s) + jawDrop, l4.bone, 13 * s, 3 * s);
    // Teeth
    for (let tx = 7; tx <= 16; tx += 3) {
      px(ctx, tx * s, -7 * s, l4.hi, 2 * s, 2 * s);
    }
    if (l4.isPlaster) this._drawPlasterTape(ctx, 11 * s, -11 * s, s);

    // Layer 5: Emerald Optical Crown & Steam Puff
    const l5 = this._layerStyle(states[5]);
    px(ctx, 5 * s, -16 * s, l5.brass, 7 * s, 3 * s);
    px(ctx, 7 * s, -12 * s, l5.accent, 3 * s, 3 * s);
    if (completed) {
      const puffY = -20 * s - Math.round(((t * 10) % 10) * (s * 0.5));
      px(ctx, 20 * s, puffY, "rgba(220,250,255,0.7)", 3 * s, 3 * s);
      px(ctx, 23 * s, puffY - 2 * s, "rgba(220,250,255,0.45)", 2 * s, 2 * s);
    }
  }

  _drawCrystalTrilobite(ctx, s, states, t, completed) {
    const pulse = completed ? 0.65 + 0.35 * Math.sin(t * 4) : 0.4;
    // Layer 0: Limestone Grotto Plinth
    const l0 = this._layerStyle(states[0]);
    px(ctx, -18 * s, 12 * s, l0.dark, 36 * s, 5 * s);
    px(ctx, -16 * s, 10 * s, l0.bone, 32 * s, 3 * s);

    // Layer 1: Segmented Mineral Legs
    const l1 = this._layerStyle(states[1]);
    for (let lx = -14; lx <= 12; lx += 5) {
      const step = completed ? Math.round(Math.sin(t * 5 + lx) * s) : 0;
      px(ctx, lx * s, (7 * s) + step, l1.brass, 2 * s, 4 * s);
    }

    // Layer 2: Obsidian Lower Carapace
    const l2 = this._layerStyle(states[2]);
    px(ctx, -16 * s, 1 * s, l2.unlocked ? "#3b2c5c" : l2.dark, 32 * s, 7 * s);
    px(ctx, -19 * s, 3 * s, l2.unlocked ? "#4d3a78" : l2.dark, 38 * s, 4 * s);
    if (l2.isPlaster) this._drawPlasterTape(ctx, -8 * s, 4 * s, s);

    // Layer 3: Amethyst Dorsal Ridges
    const l3 = this._layerStyle(states[3]);
    const crystCol = l3.unlocked ? (l3.isPlaster ? l3.bone : "#b86bff") : l3.bone;
    const crystHi = l3.unlocked ? (l3.isPlaster ? l3.hi : "#edd1ff") : l3.hi;
    px(ctx, -12 * s, -5 * s, crystCol, 22 * s, 7 * s);
    px(ctx, -9 * s, -9 * s, crystCol, 5 * s, 5 * s);
    px(ctx, -2 * s, -11 * s, crystHi, 5 * s, 7 * s);
    px(ctx, 5 * s, -8 * s, crystCol, 5 * s, 5 * s);
    if (l3.isPlaster) this._drawPlasterTape(ctx, 0, -5 * s, s);

    // Layer 4: Turquoise Cephalon Shield
    const l4 = this._layerStyle(states[4]);
    const headCol = l4.unlocked ? (l4.isPlaster ? l4.bone : "#36d9d1") : l4.bone;
    px(ctx, 8 * s, -4 * s, headCol, 11 * s, 9 * s);
    px(ctx, 13 * s, -2 * s, l4.unlocked ? "#ffffff" : l4.hi, 3 * s, 3 * s);
    if (l4.isPlaster) this._drawPlasterTape(ctx, 13 * s, 1 * s, s);

    // Layer 5: Bioluminescent Antennae
    const l5 = this._layerStyle(states[5]);
    const sway = completed ? Math.round(Math.sin(t * 4.5) * 1.5 * s) : 0;
    const antCol = l5.unlocked ? (l5.isPlaster ? l5.bone : "#75fff7") : l5.accent;
    px(ctx, 18 * s, -4 * s, antCol, 6 * s, 2 * s);
    px(ctx, 23 * s, (-7 * s) + sway, antCol, 4 * s, 2 * s);
    px(ctx, 17 * s, 2 * s, antCol, 6 * s, 2 * s);
    if (completed) {
      ctx.fillStyle = `rgba(180, 120, 255, ${0.25 * pulse})`;
      ctx.fillRect(-16 * s, -13 * s, 36 * s, 22 * s);
    }
  }

  _drawSamuraiArmor(ctx, s, states, t, completed) {
    // Layer 0: Cedar Armor Stand
    const l0 = this._layerStyle(states[0]);
    px(ctx, -14 * s, 13 * s, l0.unlocked ? "#5c3420" : l0.dark, 28 * s, 4 * s);
    px(ctx, -2 * s, -12 * s, l0.unlocked ? "#784428" : l0.dark, 4 * s, 26 * s);

    // Layer 1: Iron Greaves & Kusazuri
    const l1 = this._layerStyle(states[1]);
    px(ctx, -9 * s, 5 * s, l1.unlocked ? "#2e3545" : l1.dark, 18 * s, 8 * s);
    px(ctx, -7 * s, 7 * s, l1.brass, 14 * s, 2 * s);
    if (l1.isPlaster) this._drawPlasterTape(ctx, 0, 8 * s, s);

    // Layer 2: Crimson Lacquer Cuirass
    const l2 = this._layerStyle(states[2]);
    const red = l2.unlocked ? (l2.isPlaster ? l2.bone : "#b8283c") : l2.bone;
    px(ctx, -8 * s, -5 * s, red, 16 * s, 11 * s);
    px(ctx, -6 * s, -3 * s, l2.brass, 12 * s, 2 * s);
    px(ctx, -6 * s, 1 * s, l2.brass, 12 * s, 2 * s);
    if (l2.isPlaster) this._drawPlasterTape(ctx, 0, -1 * s, s);

    // Layer 3: Pauldrons & Katana Mount
    const l3 = this._layerStyle(states[3]);
    px(ctx, -15 * s, -6 * s, l3.unlocked ? "#9e2032" : l3.dark, 7 * s, 7 * s);
    px(ctx, 8 * s, -6 * s, l3.unlocked ? "#9e2032" : l3.dark, 7 * s, 7 * s);
    px(ctx, -18 * s, 1 * s, l3.hi, 24 * s, 2 * s);
    if (completed) {
      const glint = Math.round(((t * 18) % 22) - 18) * s;
      px(ctx, glint, 1 * s, "#ffffff", 3 * s, 2 * s);
    }

    // Layer 4: Mempo Mask & Kabuto
    const l4 = this._layerStyle(states[4]);
    px(ctx, -7 * s, -15 * s, l4.unlocked ? "#252938" : l4.dark, 14 * s, 9 * s);
    px(ctx, -10 * s, -10 * s, l4.unlocked ? "#3c4359" : l4.dark, 20 * s, 4 * s);
    px(ctx, -3 * s, -9 * s, l4.accent, 6 * s, 2 * s);
    if (l4.isPlaster) this._drawPlasterTape(ctx, 0, -13 * s, s);

    // Layer 5: Golden Dragon Crest
    const l5 = this._layerStyle(states[5]);
    const gold = l5.unlocked ? (l5.isPlaster ? l5.bone : "#ffd257") : l5.brass;
    px(ctx, -10 * s, -20 * s, gold, 4 * s, 6 * s);
    px(ctx, 6 * s, -20 * s, gold, 4 * s, 6 * s);
    px(ctx, -2 * s, -21 * s, gold, 4 * s, 6 * s);
    if (completed) {
      const wispY = -12 * s + Math.round(Math.sin(t * 3.5) * 3 * s);
      px(ctx, -20 * s, wispY, "#ff9e5e", 3 * s, 3 * s);
      px(ctx, 18 * s, wispY - 2 * s, "#ff9e5e", 3 * s, 3 * s);
    }
  }

  _drawAmberPlesiosaur(ctx, s, states, t, completed) {
    // Layer 0: Marble Star Plinth
    const l0 = this._layerStyle(states[0]);
    px(ctx, -18 * s, 13 * s, l0.bone, 36 * s, 4 * s);
    px(ctx, -14 * s, 10 * s, l0.brass, 28 * s, 3 * s);

    // Layer 1: Rear Paddle Fins
    const l1 = this._layerStyle(states[1]);
    const finWave = completed ? Math.round(Math.sin(t * 3.6) * 2 * s) : 0;
    px(ctx, -18 * s, 4 * s + finWave, l1.bone, 9 * s, 4 * s);
    px(ctx, -22 * s, 7 * s + finWave, l1.hi, 6 * s, 3 * s);

    // Layer 2: Brass Celestial Orrery Ring
    const l2 = this._layerStyle(states[2]);
    if (l2.unlocked) {
      ctx.strokeStyle = l2.isPlaster ? l2.bone : "#d4a24c";
      ctx.lineWidth = Math.max(1, s);
      ctx.beginPath();
      ctx.ellipse(0, -1 * s, 21 * s, 11 * s, completed ? Math.sin(t) * 0.12 : 0, 0, Math.PI * 2);
      ctx.stroke();
      const orbX = Math.round(Math.cos(t * 2) * 21 * s);
      const orbY = Math.round(-1 * s + Math.sin(t * 2) * 11 * s);
      px(ctx, orbX - 2 * s, orbY - 2 * s, "#5ef2ff", 4 * s, 4 * s);
    }

    // Layer 3: Articulated Spine Arch
    const l3 = this._layerStyle(states[3]);
    px(ctx, -11 * s, -2 * s, l3.bone, 18 * s, 8 * s);
    px(ctx, -8 * s, -5 * s, l3.hi, 12 * s, 3 * s);
    if (l3.isPlaster) this._drawPlasterTape(ctx, -2 * s, 1 * s, s);

    // Layer 4: Front Hydro-Flippers
    const l4 = this._layerStyle(states[4]);
    px(ctx, 2 * s, 5 * s - finWave, l4.bone, 8 * s, 4 * s);
    px(ctx, 5 * s, 8 * s - finWave, l4.hi, 6 * s, 3 * s);

    // Layer 5: Swan-Neck & Dragon Skull
    const l5 = this._layerStyle(states[5]);
    px(ctx, 6 * s, -13 * s, l5.bone, 4 * s, 12 * s);
    px(ctx, 9 * s, -17 * s, l5.bone, 11 * s, 5 * s);
    px(ctx, 14 * s, -16 * s, l5.accent, 3 * s, 2 * s);
    if (l5.isPlaster) this._drawPlasterTape(ctx, 8 * s, -11 * s, s);

    // Layer 6: Solar Amber Heart-Core
    const l6 = this._layerStyle(states[6]);
    const core = l6.unlocked ? (l6.isPlaster ? l6.bone : "#ffb733") : l6.brass;
    px(ctx, -4 * s, -1 * s, core, 6 * s, 6 * s);
    px(ctx, -2 * s, 1 * s, l6.unlocked ? "#fff8d6" : l6.hi, 2 * s, 2 * s);
  }

  _drawGluedGoofyParts(ctx, s, goofyIds, t) {
    const slotOffsets = {
      head: { x: 12 * s, y: -18 * s },
      torso: { x: -2 * s, y: -2 * s },
      hip: { x: -12 * s, y: 5 * s },
      tail: { x: -23 * s, y: -3 * s },
      crest: { x: 8 * s, y: -24 * s },
      back: { x: -6 * s, y: -12 * s },
      foot: { x: -8 * s, y: 12 * s },
      wing: { x: 2 * s, y: -12 * s }
    };
    const slotOrder = ["head", "torso", "hip", "tail", "crest", "back", "foot", "wing"];
    const maxDraw = Math.min(goofyIds.length, 6);
    for (let i = 0; i < maxDraw; i++) {
      const id = goofyIds[i];
      const spr = this.getGoofyPart(id);
      const slot = slotOrder[i % slotOrder.length];
      const pos = slotOffsets[slot] || { x: 0, y: 0 };
      const wobble = Math.sin(t * 6 + i * 1.4) * 0.08;
      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.rotate(wobble);
      const drawW = Math.round((spr.width * s) / 2.2);
      const drawH = Math.round((spr.height * s) / 2.2);
      ctx.drawImage(spr, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();
    }
  }
}
