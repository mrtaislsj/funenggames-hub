/**
 * Class Pet Sanctuary — 60 FPS 32-Bit Retina Canvas Renderer & Pixel Icon Atlas
 * -----------------------------------------------------------------------------
 * Strict visual & iPad performance discipline:
 * - Zero Unicode emojis and zero SVG elements anywhere
 * - devicePixelRatio strictly capped at 2 (960x540 backing store for 480x270 16:9 stage)
 * - Offscreen static backdrop cache (1 drawImage blit per frame for 960x540 32-bit habitat PNGs)
 * - Fixed-size preallocated object pools (zero per-frame array allocations or GC pauses)
 * - 6-pose 32-bit volumetric sprite-sheet animation + damped harmonic spring squash/stretch
 * - Per-stage anatomical sockets for costumes (flapping Rayquaza wings, Mach-diamond jetpack,
 *   eye-locked aviator shades with glint sweep, HK Red Minibus SHEK LEI plaque)
 * - Living habitat passes: swimming reef sharks & clownfish, patrolling UFO saucers,
 *   choreographed HK Disneyland fireworks, sunny fairy lights & paper plane, rainy puddle ripples
 */

export const STAGE_W = 480;
export const STAGE_H = 270;

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;

// Per-stage anatomical sockets (in 160x160 sprite-local coordinates relative to center (80, 80))
const STAGE_SOCKETS = {
  1: { eyeY: -2, eyeScale: 0.92, headTopY: -44, backY: 6, backScale: 0.88, handX: 44, handY: 14, mouthY: 6 },
  2: { eyeY: 11, eyeScale: 0.95, headTopY: -36, backY: 14, backScale: 0.92, handX: 50, handY: 18, mouthY: 22 },
  3: { eyeY: 0, eyeScale: 0.86, headTopY: -46, backY: 18, backScale: 0.96, handX: -48, handY: 18, mouthY: 11 },
  4: { eyeY: -11, eyeScale: 0.9, headTopY: -48, backY: 14, backScale: 1.02, handX: 48, handY: 18, mouthY: 2 },
  5: { eyeY: -14, eyeScale: 0.86, headTopY: -48, backY: 12, backScale: 1.06, handX: 48, handY: 14, mouthY: -3 }
};

// ---------------------------------------------------------------------------
// Cached 32-Bit Mini-Icon Atlas Painter (Zero Unicode Emojis, Zero SVG)
// ---------------------------------------------------------------------------
const iconBitmapCache = new Map();

function drawIconGrid(ctx, grid, palette) {
  for (let y = 0; y < grid.length; y += 1) {
    const row = grid[y];
    for (let x = 0; x < row.length; x += 1) {
      const ch = row[x];
      if (ch === "." || !palette[ch]) continue;
      ctx.fillStyle = palette[ch];
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

const ICON_SPECS = {
  paw: {
    pal: { K: "#0f172a", C: "#0284c7", L: "#38bdf8", W: "#e0f2fe", G: "#fbbf24" },
    grid: [
      "....KK....KK....",
      "...KLLK..KLLK...",
      "...KLWK..KLWK...",
      ".KK.KK....KK.KK.",
      "KLLK........KLLK",
      "KLWK..KKKK..KLWK",
      ".KK..KLLLLK..KK.",
      "....KLLWWLLK....",
      "...KLLWWWWLLK...",
      "...KLLGGGGLLK...",
      "...KCCCCCCCCK...",
      "....KKKKKKKK...."
    ]
  },
  trophy: {
    pal: { K: "#451a03", D: "#b45309", G: "#f59e0b", Y: "#fde047", W: "#fef9c3", R: "#ef4444" },
    grid: [
      "..KKKKKKKKKKKK..",
      ".KYYYYGGGGDDDDK.",
      "KYGKYYGGGGDDKGDK",
      "KYGKYWGGGGDDKGDK",
      ".KYGKYRRRRDDGDK.",
      "..KKKKYGGGKKKK..",
      ".....KYGGDK.....",
      "......KYDK......",
      ".....KYYYYK.....",
      "...KKGGGGGGKK...",
      "..KYYYYGGGGDDK..",
      "..KKKKKKKKKKKK.."
    ]
  },
  crown: {
    pal: { K: "#451a03", D: "#b45309", G: "#f59e0b", Y: "#fde047", R: "#fb7185", C: "#38bdf8" },
    grid: [
      ".......KK.......",
      ".KK...KYYK...KK.",
      "KYYK..KYYK..KYYK",
      "KYGK.KYYYYK.KGYK",
      ".KYGKKYGGYKKGDK.",
      ".KYYYYGGGGDDDDK.",
      ".KYRYYGCCGDDCDK.",
      ".KYYYYGGGGDDDDK.",
      "..KGGGGGGGGDDK..",
      "..KKKKKKKKKKKK.."
    ]
  },
  star: {
    pal: { K: "#78350f", D: "#d97706", G: "#fbbf24", Y: "#fef08a", W: "#ffffff" },
    grid: [
      ".......KK.......",
      "......KYYK......",
      ".....KYWWYK.....",
      ".KKKKKYGGYKKKKK.",
      "KYYYYYGGGGDDDDDK",
      ".KYYYYGGGGDDDDK.",
      "..KYYYGGGGDDDK..",
      "...KYYGGGGDDK...",
      "..KYYGGGGGGDDK..",
      ".KYYGKKKKKKGDDK.",
      ".KYKK......KKDK.",
      "..KK........KK.."
    ]
  },
  sparkle: {
    pal: { C: "#38bdf8", Y: "#fde047", W: "#ffffff", P: "#f472b6" },
    grid: [
      ".......YY.......",
      ".......WW.......",
      "..CC..YWWY..PP..",
      "..CC..YWWY..PP..",
      "......YWWY......",
      "YYWWWWWWWWWWWWYY",
      "YYWWWWWWWWWWWWYY",
      "......YWWY......",
      "..PP..YWWY..CC..",
      "..PP..YWWY..CC..",
      ".......WW.......",
      ".......YY......."
    ]
  },
  coin: {
    pal: { K: "#451a03", D: "#b45309", G: "#f59e0b", Y: "#fde047", W: "#ffffff" },
    grid: [
      "....KKKKKKKK....",
      "..KKYYYYGGGGKK..",
      ".KYYWWWWGGGGDDK.",
      ".KYWKKKKYGGGDDK.",
      "KYWKYYYYGGGGDDDK",
      "KYWKYGGGDDDDDDDK",
      "KYWKYGGGDDDDDDDK",
      "KYWKYYYYGGGGDDDK",
      ".KYGKKKKGGGGDDK.",
      ".KYYGGGGGGGGDDK.",
      "..KKGGGGDDDDKK..",
      "....KKKKKKKK...."
    ]
  },
  piggy: {
    pal: { K: "#500724", D: "#db2777", P: "#f472b6", L: "#fbcfe8", W: "#ffffff", Y: "#fde047" },
    grid: [
      "......YYYY......",
      "..KK..KKKK..KK..",
      ".KPPKKLLLLKKPPK.",
      ".KLLLLPPPPPPDDK.",
      "KLLLWWPPPPPPDDDK",
      "KKKLKKPPPPPPDDDK",
      "KPPKPPPPPPPPDDKK",
      "KPPKPPPPPPPPDDK.",
      ".KPPPPPPPPPPDDK.",
      "..KKPPKKKKDDKK..",
      "...KPPK..KDDK...",
      "...KKKK..KKKK..."
    ]
  },
  hunger: {
    pal: { K: "#451a03", S: "#fde68a", Y: "#facc15", G: "#eab308", O: "#f97316" },
    grid: [
      "...........KK...",
      ".........KKOOK..",
      "........KYYYYYK.",
      ".......KYYGGGYYK",
      ".....KKOOKGGGGK.",
      "....KYYYYYKKKK..",
      "...KYYGGGYYK....",
      "..KKOOKGGGGK....",
      ".KYYYYYKKKK.....",
      ".KGGGGK.........",
      "KSKKKK..........",
      "KK.............."
    ]
  },
  happiness: {
    pal: { K: "#4c0519", D: "#e11d48", R: "#fb7185", L: "#fda4af", W: "#ffffff" },
    grid: [
      "..KKKK....KKKK..",
      ".KLLLLK..KRRRRK.",
      "KLWWLLLKRRRRDDDK",
      "KLWLLLLKRRRRDDDK",
      "KLLLLLLRRRRDDDDK",
      ".KLLLLRRRRDDDDK.",
      "..KLLRRRRDDDDK..",
      "...KLRRRDDDDK...",
      "....KRRDDDDK....",
      ".....KRDDDK.....",
      "......KDDK......",
      ".......KK......."
    ]
  },
  energy: {
    pal: { K: "#451a03", C: "#38bdf8", Y: "#fde047", G: "#f59e0b", W: "#ffffff" },
    grid: [
      ".......KKKKKK...",
      "......KYYYYGK...",
      ".....KYWWYGK....",
      "....KYWWYGK.....",
      "...KYYYYGGGGKK..",
      "..KYYYYYYYYGGK..",
      "...KKKKKYWWGK...",
      "......KYWWGK....",
      ".....KYYYGK.....",
      "....KYYGK.......",
      "...KYGK.........",
      "...KK..........."
    ]
  },
  sleepy: {
    pal: { K: "#1e1b4b", B: "#60a5fa", C: "#bae6fd", Y: "#fde047" },
    grid: [
      "....KKKKK...YYY.",
      "..KKYYYYYKK...Y.",
      ".KYYYKKKYYK..YYY",
      "KYYYKKKK........",
      "KYYYK...........",
      "KYYYK.....CCC...",
      "KYYYKKKK....C...",
      ".KYYYKKKYYK.CCC.",
      "..KKYYYYYKK.....",
      "....KKKKK......."
    ]
  },
  lonely: {
    pal: { K: "#451a03", R: "#ef4444", Y: "#facc15", W: "#ffffff", O: "#f97316" },
    grid: [
      "....KKRKRKK.....",
      "...KRRRRRRRK....",
      "...KYYYYYYYK....",
      "..KYWWKYWWKYKK..",
      "..KYWKKYWKKOOK..",
      "..KYYYYYYYKOOK..",
      "...KYYYYYYYKK...",
      "....KYYYYYK.....",
      "...KYYYYYYYK....",
      "...KGGGGGGGK....",
      "....KKKKKKK....."
    ]
  },
  speech: {
    pal: { K: "#0c4a6e", B: "#0284c7", C: "#7dd3fc", W: "#f0f9ff", Y: "#fde047" },
    grid: [
      "..KKKKKKKKKKKK..",
      ".KCCCCCCCCCCCCK.",
      "KCWWWWWWWWWWWWBK",
      "KCWWYYWWYYWWYYBK",
      "KCWWWWWWWWWWWWBK",
      "KCWWBBBBBBBBWWBK",
      "KCWWWWWWWWWWWWBK",
      ".KBBBBBBBBBBBBK.",
      "..KKKWWKKKKKKKK.",
      "...KWWBK........",
      "..KWBKK.........",
      "..KKK..........."
    ]
  },
  book: {
    pal: { K: "#1e1b4b", B: "#2563eb", C: "#60a5fa", W: "#f8fafc", Y: "#fbbf24" },
    grid: [
      ".KKKKKK..KKKKKK.",
      "KCCCCCCKKCCCCCCK",
      "KCWWWWCKKCWWWWBK",
      "KCWBBWCKKCWYYWBK",
      "KCWWWWCKKCWYYWBK",
      "KCWBBWCKKCWWWWBK",
      "KCWWWWCKKCWBBWBK",
      "KCWWWWCKKCWWWWBK",
      "KBBBBBBKKBBBBBBK",
      ".KKKKKKYYKKKKKK.",
      ".......YY......."
    ]
  },
  pantry: {
    pal: { K: "#0f172a", S: "#94a3b8", L: "#e2e8f0", W: "#ffffff", G: "#fbbf24" },
    grid: [
      "......KKKK......",
      "......KGGK......",
      "....KKKKKKKK....",
      "..KKLLLLSSSSKK..",
      ".KLLWWLLLLSSSSK.",
      ".KLLWLLLLLSSSSK.",
      "KLLLLLLLLLSSSSSK",
      "KKKKKKKKKKKKKKKK",
      "GGGGGGGGGGGGGGGG",
      ".KKKKKKKKKKKKKK."
    ]
  },
  habitat: {
    pal: { K: "#1e1b4b", B: "#38bdf8", P: "#c084fc", G: "#fbbf24", W: "#f8fafc" },
    grid: [
      "..KK...KK...KK..",
      ".KGGK.KGGK.KGGK.",
      ".KPPK.KPPK.KPPK.",
      ".KPPKKKPPKKKPPK.",
      ".KWWWWWWWWWWWWK.",
      ".KWWBBWWWWBBWWK.",
      ".KWWWWWWWWWWWWK.",
      ".KWWWWGGGGWWWWK.",
      ".KWWWWGGGGWWWWK.",
      "KKKKKKKKKKKKKKKK"
    ]
  },
  costume: {
    pal: { K: "#020617", G: "#fbbf24", B: "#1e293b", C: "#7dd3fc", W: "#ffffff" },
    grid: [
      "................",
      "KKKKKKKKKKKKKKKK",
      "GGGGKKKKKKKKGGGG",
      ".KBBCCBKGGKBBCCK",
      ".KBWCBBK..KBWCBB",
      ".KBBBBBK..KBBBBB",
      "..KKKKK....KKKKK",
      "................"
    ]
  },
  rival: {
    pal: { K: "#1e1b4b", S: "#cbd5e1", W: "#ffffff", R: "#f43f5e", G: "#fbbf24" },
    grid: [
      ".KK..........KK.",
      "KWWK........KSSK",
      ".KWWK......KSSK.",
      "..KWWK....KSSK..",
      "...KWWK..KSSK...",
      "....KWWKKSSK....",
      "....KSSKKWWK....",
      "...KGGK..KGGK...",
      "..KRRGK..KGRRK..",
      ".KRRK......KRRK.",
      ".KK..........KK."
    ]
  },
  sound_on: {
    pal: { K: "#052e16", G: "#4ade80", L: "#bbf7d0", C: "#38bdf8" },
    grid: [
      ".......KK...CC..",
      "......KGLK...CC.",
      ".....KGGLK....CC",
      ".KKKKKGGLK.CC.CC",
      "KLLLLGGGLK..C.CC",
      "KGGGGGGGLK..C.CC",
      "KGGGGGGGLK..C.CC",
      ".KKKKKGGLK.CC.CC",
      ".....KGGLK....CC",
      "......KGLK...CC.",
      ".......KK...CC.."
    ]
  },
  sound_off: {
    pal: { K: "#1e293b", S: "#94a3b8", L: "#cbd5e1", R: "#fb7185" },
    grid: [
      ".......KK.......",
      "......KSLK......",
      ".....KSSLK.RR..R",
      ".KKKKKSSLK..RRR.",
      "KLLLLSSSLK...R..",
      "KSSSSSSSLK..RRR.",
      "KSSSSSSSLK.RR..R",
      ".KKKKKSSLK......",
      ".....KSSLK......",
      "......KSLK......",
      ".......KK......."
    ]
  },
  wrench: {
    pal: { K: "#2e1065", P: "#a855f7", L: "#e9d5ff", S: "#cbd5e1" },
    grid: [
      "........KKKK....",
      ".......KLLLLK...",
      "......KLLKKK....",
      "......KLLK..KK..",
      ".....KLLPPKKLLK.",
      "....KPPPPPPPLLK.",
      "...KPPPPPKKKK...",
      "..KPPPPK........",
      ".KPPSSK.........",
      "KPSSSK..........",
      ".KKKK..........."
    ]
  },
  pencil: {
    pal: { K: "#451a03", P: "#f472b6", S: "#e2e8f0", Y: "#facc15", T: "#fed7aa", D: "#0f172a" },
    grid: [
      "..........KKK...",
      ".........KPPPK..",
      "........KSSSSPK.",
      ".......KYYYYSSK.",
      "......KYYYYYYK..",
      ".....KYYYYYYK...",
      "....KYYYYYYK....",
      "...KYYYYYYK.....",
      "..KTTTTYYK......",
      ".KDDTTTTK.......",
      "KDDKKKK........."
    ]
  },
  reset: {
    pal: { C: "#38bdf8", P: "#fb7185", W: "#e0f2fe" },
    grid: [
      "....CCCCCC..C...",
      "..CCWWWWWWCCC...",
      ".CCWCCCCCCWCCC..",
      ".CCW.......CCC..",
      "................",
      "..PPP.......PPP.",
      "..PPPWPPPPPPWPP.",
      "...PPPWWWWWWPP..",
      "...P..PPPPPP...."
    ]
  },
  check: {
    pal: { K: "#052e16", D: "#16a34a", G: "#4ade80", W: "#dcfce7" },
    grid: [
      "............KK..",
      "...........KGGK.",
      "..........KGWWGK",
      ".........KGWWGDK",
      "..KK....KGWWGDK.",
      ".KGGK..KGWWGDK..",
      "KGWWGKKGWWGDK...",
      ".KGWWGGWWGDK....",
      "..KGWWWWGDK.....",
      "...KGGGGDK......",
      "....KKKKK......."
    ]
  },
  lock: {
    pal: { K: "#451a03", S: "#cbd5e1", W: "#ffffff", G: "#f59e0b", Y: "#fde047" },
    grid: [
      "....KKKKKKKK....",
      "...KSSWWWWSSK...",
      "..KSWWKKKKWWSK..",
      "..KSWK....KWSK..",
      "..KSWK....KWSK..",
      ".KKKKKKKKKKKKKK.",
      ".KYYYYGGGGGGGGK.",
      ".KYYYYGKKGGGDGK.",
      ".KYYYYGKKGGGDGK.",
      ".KYYYYGGGGGGDGK.",
      "..KKKKKKKKKKKK.."
    ]
  }
};

function getCachedIconCanvas(kind) {
  const key = ICON_SPECS[kind] ? kind : "sparkle";
  if (iconBitmapCache.has(key)) return iconBitmapCache.get(key);
  if (typeof document === "undefined") return null;
  const spec = ICON_SPECS[key];
  const gw = spec.grid[0].length;
  const gh = spec.grid.length;
  const off = document.createElement("canvas");
  off.width = 16;
  off.height = 16;
  const octx = off.getContext("2d");
  octx.imageSmoothingEnabled = false;
  octx.save();
  octx.translate(Math.floor((16 - gw) / 2), Math.floor((16 - gh) / 2));
  drawIconGrid(octx, spec.grid, spec.pal);
  octx.restore();
  iconBitmapCache.set(key, off);
  return off;
}

export function paintPetPixelIcon(cvs, kind = "sparkle") {
  if (!cvs) return;
  const ctx = cvs.getContext("2d");
  if (!ctx) return;
  const src = getCachedIconCanvas(kind);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, cvs.width, cvs.height);
  if (src) {
    ctx.drawImage(src, 0, 0, cvs.width, cvs.height);
  }
}

export function paintAllPetIconsIn(root) {
  if (!root) return;
  root.querySelectorAll("canvas[data-pet-icon]").forEach((cvs) => {
    paintPetPixelIcon(cvs, cvs.dataset.petIcon);
  });
}

// ---------------------------------------------------------------------------
// High-End 60 FPS Sanctuary Stage Renderer
// ---------------------------------------------------------------------------
export function createClassPetStageRenderer({ onFireworkBurst } = {}) {
  const imgCache = new Map();

  // Offscreen Retina static habitat cache (960 x 540)
  let staticCanvas = null;
  let staticKey = "";

  // Natural blink state machine
  let nextBlinkAt = 2.2;
  let blinkEndAt = 0;
  let pendingDoubleBlink = false;

  // Damped harmonic spring-damper physics for tactile hops & squashes
  let springPos = 0;
  let springVel = 0;
  let hopY = 0;
  let hopVy = 0;
  let pointerTargetLean = 0;
  let currentLean = 0;

  // Preallocated Zero-GC FX Particle Pool (96 slots)
  const MAX_PARTICLES = 96;
  const fxPool = Array.from({ length: MAX_PARTICLES }, () => ({
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    gravity: 0,
    life: 0,
    maxLife: 1,
    size: 4,
    kind: "sparkle",
    color: "#fde047",
    rot: 0,
    vrot: 0
  }));

  // Expanding shockwave / puddle ripple pool (14 slots)
  const ringPool = Array.from({ length: 14 }, () => ({
    active: false,
    x: 0,
    y: 0,
    r: 4,
    maxR: 64,
    aspectY: 0.35,
    life: 0,
    maxLife: 0.7,
    color: "#fde047",
    width: 2
  }));

  // Habitat ambient motes (28 slots)
  const ambientMotes = Array.from({ length: 28 }, (_, i) => ({
    x: 18 + ((i * 61) % (STAGE_W - 36)),
    y: 16 + ((i * 41) % (STAGE_H - 46)),
    vx: (i % 2 === 0 ? 1 : -1) * (7 + (i % 5) * 3),
    vy: -9 - (i % 4) * 4,
    phase: i * 0.77,
    size: i % 3 === 0 ? 2.6 : 1.8,
    color: i % 3 === 0 ? "#fef08a" : i % 3 === 1 ? "#7dd3fc" : "#f9a8d4"
  }));

  // Deep-Sea Shark Tank Marine Life Pool
  const oceanSwimmers = [
    { kind: "shark", x: 110, y: 68, dir: 1, speed: 24, scale: 0.92, phase: 0.2 },
    { kind: "shark", x: 370, y: 98, dir: -1, speed: 18, scale: 0.72, phase: 2.1 },
    { kind: "clown", x: 75, y: 132, dir: 1, speed: 31, scale: 0.95, phase: 0.8 },
    { kind: "clown", x: 96, y: 144, dir: 1, speed: 29, scale: 0.82, phase: 1.6 },
    { kind: "clown", x: 392, y: 122, dir: -1, speed: 27, scale: 0.88, phase: 3.3 }
  ];

  // UFO Space Station Patrolling Saucers
  const ufoPatrols = [
    { x: 90, y: 62, dir: 1, speed: 26, scale: 0.88, phase: 0 },
    { x: 380, y: 46, dir: -1, speed: 19, scale: 0.65, phase: 1.9 }
  ];

  // HK Disneyland Castle Fireworks Pool (3 rockets + 72 sparks)
  let nextFireworkAt = 0.6;
  const fwRockets = Array.from({ length: 3 }, () => ({
    active: false,
    x: 0,
    y: 0,
    vy: 0,
    targetY: 50,
    color: "#fde047"
  }));
  const fwSparks = Array.from({ length: 72 }, () => ({
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    life: 0,
    maxLife: 1,
    color: "#fde047"
  }));

  function loadImg(src) {
    if (!src) return null;
    if (imgCache.has(src)) return imgCache.get(src);
    if (typeof Image === "undefined") return null;
    const img = new Image();
    img.decoding = "async";
    img.src = src;
    imgCache.set(src, img);
    return img;
  }

  function spawnRing(x, y, maxR, color = "#fde047", aspectY = 0.35, maxLife = 0.65, width = 2) {
    for (let i = 0; i < ringPool.length; i += 1) {
      const r = ringPool[i];
      if (!r.active) {
        r.active = true;
        r.x = x;
        r.y = y;
        r.r = 4;
        r.maxR = maxR;
        r.aspectY = aspectY;
        r.life = maxLife;
        r.maxLife = maxLife;
        r.color = color;
        r.width = width;
        return;
      }
    }
  }

  function spawnParticles(kind = "sparkle", count = 18, cx = 240, cy = 152) {
    const palettes = {
      droplet: ["#38bdf8", "#7dd3fc", "#e0f2fe", "#22d3ee"],
      boba: ["#f59e0b", "#451a03", "#fde047", "#38bdf8"],
      heart: ["#fb7185", "#f472b6", "#fda4af", "#ffe4e6"],
      crumb: ["#facc15", "#fb923c", "#fde68a", "#f59e0b"],
      sparkle: ["#fde047", "#38bdf8", "#c084fc", "#4ade80", "#f472b6"],
      gold: ["#fef08a", "#fde047", "#fbbf24", "#ffffff"],
      note: ["#f472b6", "#38bdf8", "#fde047", "#a855f7"]
    };
    const cols = palettes[kind] || palettes.sparkle;
    let spawned = 0;
    for (let i = 0; i < fxPool.length && spawned < count; i += 1) {
      const pt = fxPool[i];
      if (pt.active) continue;
      const ang = Math.random() * Math.PI * 2;
      const spd = 34 + Math.random() * 96;
      pt.active = true;
      pt.x = cx + (Math.random() - 0.5) * 38;
      pt.y = cy + (Math.random() - 0.5) * 28;
      pt.vx = Math.cos(ang) * spd;
      pt.vy = Math.sin(ang) * spd - (kind === "heart" ? 48 : 34);
      pt.gravity = kind === "crumb" || kind === "droplet" || kind === "boba" ? 195 : kind === "heart" ? -24 : 38;
      pt.maxLife = 0.7 + Math.random() * 0.65;
      pt.life = pt.maxLife;
      pt.size = 3 + Math.random() * 2.5;
      pt.kind = kind;
      pt.color = cols[spawned % cols.length];
      pt.rot = Math.random() * Math.PI * 2;
      pt.vrot = (Math.random() - 0.5) * 6;
      spawned += 1;
    }
  }

  function impulseHop(upVelocity = -165, squashImpulse = -0.18) {
    hopVy = upVelocity;
    springVel += squashImpulse * 18;
    spawnRing(STAGE_W * 0.5, 224, 46, "rgba(254, 240, 138, 0.7)", 0.25, 0.45, 2);
  }

  function setPointerFocus(normX) {
    pointerTargetLean = clamp((normX - 0.5) * 0.16, -0.09, 0.09);
  }

  function clearPointerFocus() {
    pointerTargetLean = 0;
  }

  function getStaticBackdrop(habSpec, isSoggy, targetW, targetH) {
    if (typeof document === "undefined") return null;
    if (!staticCanvas) {
      staticCanvas = document.createElement("canvas");
    }
    if (staticCanvas.width !== targetW || staticCanvas.height !== targetH) {
      staticCanvas.width = targetW;
      staticCanvas.height = targetH;
      staticKey = "";
    }
    const bgSrc = isSoggy && habSpec?.soggyImage ? habSpec.soggyImage : habSpec?.image;
    const bgImg = loadImg(bgSrc);
    const ready = Boolean(bgImg && bgImg.complete && bgImg.naturalWidth > 0);
    const key = `${habSpec?.id || "box_fort"}:${isSoggy ? "1" : "0"}:${ready ? "r" : "p"}:${targetW}x${targetH}`;
    if (staticKey === key) return staticCanvas;

    staticKey = key;
    const sctx = staticCanvas.getContext("2d");
    sctx.clearRect(0, 0, targetW, targetH);
    if (ready) {
      sctx.imageSmoothingEnabled = true;
      sctx.imageSmoothingQuality = "high";
      sctx.drawImage(bgImg, 0, 0, targetW, targetH);
      // Subtle floor vignette for crisp pet contrast
      const grad = sctx.createLinearGradient(0, targetH * 0.65, 0, targetH);
      grad.addColorStop(0, "rgba(2, 6, 23, 0)");
      grad.addColorStop(1, "rgba(2, 6, 23, 0.28)");
      sctx.fillStyle = grad;
      sctx.fillRect(0, targetH * 0.65, targetW, targetH * 0.35);
    } else {
      const g = sctx.createLinearGradient(0, 0, 0, targetH);
      g.addColorStop(0, "#0f172a");
      g.addColorStop(1, "#1e293b");
      sctx.fillStyle = g;
      sctx.fillRect(0, 0, targetW, targetH);
    }
    return staticCanvas;
  }

  // -------------------------------------------------------------------------
  // Habitat-Specific 60 FPS Living Midground Passes
  // -------------------------------------------------------------------------
  function drawLivingHabitatMidground(ctx, habitatId, isSoggy, tSec, dt) {
    if (habitatId === "shark_tank") {
      // Volumetric swaying ocean caustic shafts
      ctx.save();
      for (let i = 0; i < 4; i += 1) {
        const bx = 85 + i * 105 + Math.sin(tSec * 0.7 + i * 1.4) * 18;
        const alpha = 0.05 + 0.03 * Math.sin(tSec * 1.3 + i);
        ctx.fillStyle = `rgba(125, 211, 252, ${alpha})`;
        ctx.beginPath();
        ctx.moveTo(bx - 16, 0);
        ctx.lineTo(bx + 18, 0);
        ctx.lineTo(bx + 46, STAGE_H * 0.78);
        ctx.lineTo(bx - 32, STAGE_H * 0.78);
        ctx.closePath();
        ctx.fill();
      }

      // Articulated Swimming Reef Sharks & Striped Clownfish!
      for (const sw of oceanSwimmers) {
        sw.x += sw.dir * sw.speed * dt;
        if (sw.dir > 0 && sw.x > STAGE_W + 46) sw.dir = -1;
        if (sw.dir < 0 && sw.x < -46) sw.dir = 1;
        const wy = sw.y + Math.sin(tSec * 2.1 + sw.phase) * 5;
        const tailSwing = Math.sin(tSec * (sw.kind === "shark" ? 5.2 : 9.5) + sw.phase) * 5;

        ctx.save();
        ctx.translate(sw.x, wy);
        ctx.scale(sw.dir * sw.scale, sw.scale);

        if (sw.kind === "shark") {
          // Sleek 32-bit oceanarium reef shark silhouette + counter-shaded belly
          ctx.fillStyle = "rgba(30, 58, 95, 0.78)";
          ctx.beginPath();
          ctx.ellipse(0, 0, 24, 7.5, 0, 0, Math.PI * 2);
          ctx.fill();
          // Dorsal fin
          ctx.beginPath();
          ctx.moveTo(-2, -6);
          ctx.lineTo(5, -17);
          ctx.lineTo(10, -5);
          ctx.closePath();
          ctx.fill();
          // Articulated caudal tail fin
          ctx.beginPath();
          ctx.moveTo(-22, 0);
          ctx.lineTo(-34, -10 + tailSwing * 0.5);
          ctx.lineTo(-29, 0);
          ctx.lineTo(-33, 9 + tailSwing * 0.5);
          ctx.closePath();
          ctx.fill();
          // Pale counter-shaded belly highlight
          ctx.fillStyle = "rgba(186, 230, 253, 0.42)";
          ctx.beginPath();
          ctx.ellipse(3, 3.5, 16, 3.2, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Vibrant orange & white striped clownfish!
          ctx.fillStyle = "#f97316";
          ctx.beginPath();
          ctx.ellipse(0, 0, 9.5, 5.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(-8, 0);
          ctx.lineTo(-14, -4.5 + tailSwing * 0.35);
          ctx.lineTo(-14, 4.5 + tailSwing * 0.35);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(-2, -4.5, 2.6, 9);
          ctx.fillRect(3.5, -4, 2.2, 8);
          ctx.fillStyle = "#0f172a";
          ctx.fillRect(6.5, -1.5, 1.8, 1.8);
        }
        ctx.restore();
      }

      // Rising pearlescent bubble streams
      ambientMotes.forEach((m, idx) => {
        m.y -= (18 + (idx % 5) * 5) * dt;
        m.x += Math.sin(tSec * 2.4 + m.phase) * 11 * dt;
        if (m.y < 16) {
          m.y = STAGE_H - 36;
          m.x = 26 + ((idx * 59) % (STAGE_W - 52));
        }
        const r = 2.0 + (idx % 3) * 1.1;
        ctx.strokeStyle = "rgba(186, 230, 253, 0.68)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(m.x, m.y, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
        ctx.fillRect(m.x - r * 0.45, m.y - r * 0.45, 1.3, 1.3);
      });
      ctx.restore();
      return;
    }

    if (habitatId === "ufo_station") {
      ctx.save();
      // Patrolling Chrome Mini-UFO Saucers outside panoramic observation window!
      for (const u of ufoPatrols) {
        u.x += u.dir * u.speed * dt;
        if (u.dir > 0 && u.x > STAGE_W - 60) u.dir = -1;
        if (u.dir < 0 && u.x < 60) u.dir = 1;
        const uy = u.y + Math.sin(tSec * 2.6 + u.phase) * 6;

        ctx.save();
        ctx.translate(u.x, uy);
        ctx.scale(u.scale, u.scale);
        // Soft cyan tractor-beam shimmer
        ctx.fillStyle = `rgba(34, 211, 238, ${0.12 + 0.06 * Math.sin(tSec * 5 + u.phase)})`;
        ctx.beginPath();
        ctx.moveTo(-7, 4);
        ctx.lineTo(7, 4);
        ctx.lineTo(16, 28);
        ctx.lineTo(-16, 28);
        ctx.closePath();
        ctx.fill();
        // Glass dome
        ctx.fillStyle = "#67e8f9";
        ctx.beginPath();
        ctx.arc(0, -2, 7.5, Math.PI, 0);
        ctx.fill();
        // Metallic saucer disc
        ctx.fillStyle = "#cbd5e1";
        ctx.beginPath();
        ctx.ellipse(0, 1, 16, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
        // Running lights
        for (let lx = -10; lx <= 10; lx += 5) {
          ctx.fillStyle = ((Math.floor(tSec * 8) + lx) & 1) === 0 ? "#fde047" : "#f472b6";
          ctx.fillRect(lx - 1, 0, 2.2, 2.2);
        }
        ctx.restore();
      }

      // Animated holographic stage floor ring beneath the pet
      const pulse = 0.35 + 0.25 * Math.sin(tSec * 3.4);
      ctx.strokeStyle = `rgba(34, 211, 238, ${pulse})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(STAGE_W * 0.5, 226, 62 + Math.sin(tSec * 2) * 3, 13, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (habitatId === "hk_disneyland") {
      ctx.save();
      // Sweeping royal castle searchlights in twilight sky!
      for (const s of [-1, 1]) {
        const bx = STAGE_W * 0.5 + s * 86;
        const sway = Math.sin(tSec * 0.85 + (s > 0 ? 1.2 : 0)) * 0.36;
        ctx.save();
        ctx.translate(bx, 175);
        ctx.rotate(s * 0.22 + sway);
        const beamGrad = ctx.createLinearGradient(0, 0, 0, -175);
        beamGrad.addColorStop(0, "rgba(254, 240, 138, 0.16)");
        beamGrad.addColorStop(1, "rgba(254, 240, 138, 0)");
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(-5, 0);
        ctx.lineTo(5, 0);
        ctx.lineTo(26, -175);
        ctx.lineTo(-26, -175);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Live Choreographed 32-Bit Disneyland Fireworks!
      nextFireworkAt -= dt;
      if (nextFireworkAt <= 0) {
        nextFireworkAt = 1.35 + Math.random() * 1.4;
        const cols = ["#fde047", "#f472b6", "#38bdf8", "#c084fc", "#4ade80"];
        for (const rk of fwRockets) {
          if (!rk.active) {
            rk.active = true;
            rk.x = 76 + Math.random() * (STAGE_W - 152);
            rk.y = 148;
            rk.vy = -125 - Math.random() * 35;
            rk.targetY = 34 + Math.random() * 52;
            rk.color = cols[Math.floor(Math.random() * cols.length)];
            break;
          }
        }
      }

      for (const rk of fwRockets) {
        if (!rk.active) continue;
        rk.y += rk.vy * dt;
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(rk.x - 1.2, rk.y, 2.4, 6);
        if (rk.y <= rk.targetY) {
          rk.active = false;
          onFireworkBurst?.(((rk.x / STAGE_W) - 0.5) * 1.1);
          let spawned = 0;
          for (let i = 0; i < fwSparks.length && spawned < 22; i += 1) {
            const sp = fwSparks[i];
            if (sp.active) continue;
            const ang = (spawned / 22) * Math.PI * 2 + Math.random() * 0.15;
            const spd = 28 + Math.random() * 44;
            sp.active = true;
            sp.x = rk.x;
            sp.y = rk.y;
            sp.vx = Math.cos(ang) * spd;
            sp.vy = Math.sin(ang) * spd;
            sp.maxLife = 0.85 + Math.random() * 0.4;
            sp.life = sp.maxLife;
            sp.color = spawned % 3 === 0 ? "#ffffff" : rk.color;
            spawned += 1;
          }
        }
      }

      for (const sp of fwSparks) {
        if (!sp.active) continue;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy += 46 * dt;
        sp.vx *= 0.985;
        sp.life -= dt;
        if (sp.life <= 0) {
          sp.active = false;
          continue;
        }
        ctx.globalAlpha = clamp(sp.life / sp.maxLife, 0, 1);
        ctx.fillStyle = sp.color;
        ctx.fillRect(sp.x - 1.3, sp.y - 1.3, 2.6, 2.6);
      }
      ctx.globalAlpha = 1;
      ctx.restore();
      return;
    }

    // Cardboard Box Fort (Sunny vs Soggy Rainstorm!)
    if (isSoggy) {
      ctx.save();
      ambientMotes.forEach((m, idx) => {
        m.y += (165 + (idx % 4) * 22) * dt;
        m.x -= 28 * dt;
        if (m.y > 236) {
          if (idx % 4 === 0) {
            spawnRing(m.x, 236, 15, "rgba(147, 197, 253, 0.48)", 0.28, 0.5, 1.2);
          }
          m.y = -8;
          m.x = (idx * 43 + Math.random() * 35) % (STAGE_W + 40);
        }
        ctx.strokeStyle = "rgba(147, 197, 253, 0.42)";
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(m.x + 2.2, m.y - 9);
        ctx.stroke();
      });
      ctx.restore();
    } else {
      // Sunny Cardboard Fort: warm floating sunbeam dust motes + gliding paper airplane!
      ctx.save();
      ambientMotes.forEach((m) => {
        m.x += (m.vx * 0.45 + Math.sin(tSec * 1.3 + m.phase) * 5) * dt;
        m.y += m.vy * 0.35 * dt;
        if (m.y < 18) {
          m.y = 220;
          m.x = 30 + Math.random() * (STAGE_W - 60);
        }
        if (m.x < 10) m.x = STAGE_W - 12;
        if (m.x > STAGE_W - 10) m.x = 12;
        ctx.globalAlpha = 0.22 + 0.35 * (Math.sin(tSec * 2.6 + m.phase) * 0.5 + 0.5);
        ctx.fillStyle = m.color;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.size * 0.65, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      // Charming paper airplane gliding across upper classroom every 10s
      const planeCycle = (tSec % 11) / 11;
      if (planeCycle < 0.55) {
        const px = -24 + (planeCycle / 0.55) * (STAGE_W + 48);
        const py = 54 + Math.sin(planeCycle * Math.PI * 3) * 11;
        const tilt = Math.cos(planeCycle * Math.PI * 3) * 0.14;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(tilt);
        ctx.fillStyle = "#f8fafc";
        ctx.beginPath();
        ctx.moveTo(11, 0);
        ctx.lineTo(-9, -5);
        ctx.lineTo(-5, 0);
        ctx.lineTo(-9, 5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#cbd5e1";
        ctx.beginPath();
        ctx.moveTo(11, 0);
        ctx.lineTo(-5, 0);
        ctx.lineTo(-7, 3.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
  }

  // -------------------------------------------------------------------------
  // Main 60 FPS Frame Render Entry
  // -------------------------------------------------------------------------
  function renderFrame(cvs, state, tSec, dt) {
    if (!cvs || !state?.petData?.pet) return;

    // 1. Cap DPR at 2 and scale cleanly up to 1280x720 HD on the expanded stage (locked 60 FPS iPad discipline)
    const dpr = Math.min(2, (typeof window !== "undefined" ? window.devicePixelRatio : 1) || 1);
    const cssW = Math.max(STAGE_W, Math.min(960, cvs.clientWidth || 720));
    const renderScale = Math.min(8 / 3, Math.max(dpr, (cssW * dpr) / STAGE_W));
    const targetW = Math.round(STAGE_W * renderScale);
    const targetH = Math.round(STAGE_H * renderScale);
    if (cvs.width !== targetW || cvs.height !== targetH) {
      cvs.width = targetW;
      cvs.height = targetH;
    }

    const ctx = cvs.getContext("2d");
    if (!ctx) return;

    const { petData, reactionKind, reactionUntilMs, activeAction } = state;
    const pet = petData.pet;
    const now = Date.now();
    const isReacting = now < reactionUntilMs;
    const stageNum = pet.stage?.stage || 1;
    const sockets = STAGE_SOCKETS[stageNum] || STAGE_SOCKETS[2];

    // 2. Blit cached 32-bit Retina Habitat Backdrop in 1 single drawImage call!
    const habSpec = (petData.habitats || []).find((h) => h.id === pet.equippedHabitat) || petData.habitats?.[0];
    const backdrop = getStaticBackdrop(habSpec, pet.isSoggy, targetW, targetH);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, targetW, targetH);
    if (backdrop) {
      ctx.drawImage(backdrop, 0, 0);
    }

    // Scale coordinate space to logical 480x270 while drawing at crisp Retina sub-pixel fidelity
    ctx.save();
    ctx.scale(renderScale, renderScale);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    // 3. Habitat Living Midground Pass
    drawLivingHabitatMidground(ctx, pet.equippedHabitat, pet.isSoggy, tSec, dt);

    // 4. Spring-Damper Physics & Blink State Machine Update
    // Spring solver: F = -k*x - c*v
    const springForce = -240 * springPos - 15 * springVel;
    springVel += springForce * dt;
    springPos = clamp(springPos + springVel * dt, -0.26, 0.26);

    if (hopY < 0 || hopVy !== 0) {
      hopVy += 760 * dt;
      hopY += hopVy * dt;
      if (hopY >= 0) {
        hopY = 0;
        if (hopVy > 65) {
          // Cushioned landing squash!
          springVel += (hopVy / 220) * 3.8;
          spawnRing(STAGE_W * 0.5, 226, 38, "rgba(255, 255, 255, 0.42)", 0.24, 0.35, 1.5);
        }
        hopVy = 0;
      }
    }

    currentLean = lerp(currentLean, pointerTargetLean, Math.min(1, dt * 10));

    if (tSec >= nextBlinkAt) {
      blinkEndAt = tSec + 0.13;
      if (pendingDoubleBlink) {
        pendingDoubleBlink = false;
        nextBlinkAt = tSec + 2.8 + Math.random() * 2.1;
      } else if (Math.random() < 0.24) {
        pendingDoubleBlink = true;
        nextBlinkAt = tSec + 0.26;
      } else {
        nextBlinkAt = tSec + 2.6 + Math.random() * 2.2;
      }
    }

    // 5. Determine Active 6-Pose Sprite-Sheet Frame (0..5) & Secondary Motion
    const costumeSpec = (petData.costumes || []).find((c) => c.id === pet.equippedCostume);
    const isHovering = Boolean(costumeSpec?.hovers || stageNum >= 4);
    const vitals = pet.vitals || {};
    const minVital = Math.min(vitals.hunger ?? 80, vitals.happiness ?? 80, vitals.energy ?? 80);

    let poseIdx = Math.sin(tSec * 3.1) > 0.2 ? 1 : 0; // Breathing & wing/leaf sway cycle
    if (tSec < blinkEndAt) poseIdx = 2;
    if (minVital < 40 && !isReacting && !activeAction) poseIdx = 5; // Sleepy / low-vital droop

    let bobY = Math.sin(tSec * (isHovering ? 3.6 : 2.7)) * (isHovering ? 6.5 : 3.0);
    const hoverLift = costumeSpec?.hovers ? -18 : stageNum >= 4 ? -8 : 0;
    let offsetX = 0;
    let scaleX = 1 + springPos;
    let scaleY = 1 - springPos * 0.92;
    let rot = currentLean;

    if (stageNum === 1) {
      // Mystery Egg heartbeat rock (intensifies as progressPct nears evolution!)
      const hatchExcitement = 1 + (pet.stage?.progressPct || 0) / 100;
      rot += Math.sin(tSec * (isReacting ? 15 : 3.2)) * (isReacting ? 0.14 : 0.038 * hatchExcitement);
    }

    if (activeAction) {
      const p = clamp((now - activeAction.startedMs) / activeAction.durationMs, 0, 1);
      if (activeAction.mode === "eat" || activeAction.mode === "drink") {
        if (p < 0.44) {
          // Anticipation open mouth ready to catch snack/stream!
          poseIdx = 4;
          bobY -= Math.sin((p / 0.44) * Math.PI) * 10;
        } else if (p < 0.88) {
          // Rhythmically chomp & chew!
          const chewCycle = Math.sin(tSec * 22);
          poseIdx = chewCycle > 0.15 ? 3 : 4;
          scaleX *= 1 + chewCycle * 0.065;
          scaleY *= 1 - chewCycle * 0.06;
        } else {
          poseIdx = 3;
        }
      } else if (activeAction.mode === "play") {
        poseIdx = 3;
        bobY -= Math.abs(Math.sin(p * Math.PI * 5)) * 24;
        offsetX = Math.sin(p * Math.PI * 4) * 34;
        rot += Math.cos(p * Math.PI * 4) * 0.14;
      } else if (activeAction.mode === "pet") {
        poseIdx = 3;
        const rub = Math.sin(p * Math.PI * 6);
        scaleX *= 1.06 + Math.abs(rub) * 0.025;
        scaleY *= 0.94 - Math.abs(rub) * 0.02;
        rot += rub * 0.055;
      }
    } else if (isReacting) {
      poseIdx = 3;
      if (reactionKind === "evolve" || reactionKind === "donate") {
        bobY -= Math.abs(Math.sin(tSec * 10)) * 14;
      }
    } else if (pet.mood?.id === "ecstatic") {
      if (Math.sin(tSec * 1.4) > 0.35) poseIdx = 3;
    }

    const drawX = STAGE_W * 0.5 + offsetX;
    const groundY = 228;
    const drawY = 166 + bobY + hoverLift + hopY;
    const spriteSize = 132;
    const unitScale = spriteSize / 160;

    // 6. Expanding Ground / Shockwave Rings (behind & beneath pet)
    for (const rg of ringPool) {
      if (!rg.active) continue;
      rg.life -= dt;
      if (rg.life <= 0) {
        rg.active = false;
        continue;
      }
      const prog = 1 - rg.life / rg.maxLife;
      const rad = lerp(6, rg.maxR, prog);
      ctx.save();
      ctx.globalAlpha = 1 - prog;
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = rg.width;
      ctx.beginPath();
      ctx.ellipse(rg.x, rg.y, rad, rad * rg.aspectY, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Contact Ground Shadow (scales dynamically with hop & hover altitude!)
    const altitude = clamp((166 - drawY) / 70, 0, 1);
    const shadowRx = lerp(44, 24, altitude) * scaleX;
    ctx.fillStyle = `rgba(2, 6, 23, ${lerp(0.46, 0.22, altitude)})`;
    ctx.beginPath();
    ctx.ellipse(drawX, groundY, shadowRx, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Evolution Ceremony Light Pillar Backdrop
    if (isReacting && reactionKind === "evolve") {
      const evP = clamp((reactionUntilMs - now) / 2800, 0, 1);
      ctx.save();
      const pillarGrad = ctx.createLinearGradient(drawX, 0, drawX, groundY);
      pillarGrad.addColorStop(0, "rgba(254, 240, 138, 0)");
      pillarGrad.addColorStop(0.5, `rgba(253, 224, 71, ${0.38 * evP})`);
      pillarGrad.addColorStop(1, `rgba(56, 189, 248, ${0.45 * evP})`);
      ctx.fillStyle = pillarGrad;
      ctx.fillRect(drawX - 48 * evP, 8, 96 * evP, groundY - 4);
      ctx.restore();
    }

    // Shiny Rayquaza Emerald Dragon Aura Ring behind pet
    if (costumeSpec?.hasAura) {
      const auraPulse = 0.24 + 0.12 * Math.sin(tSec * 4.5);
      const auraGrad = ctx.createRadialGradient(drawX, drawY, 12, drawX, drawY, 74);
      auraGrad.addColorStop(0, `rgba(16, 185, 129, ${auraPulse + 0.14})`);
      auraGrad.addColorStop(0.65, `rgba(250, 204, 21, ${auraPulse * 0.55})`);
      auraGrad.addColorStop(1, "rgba(16, 185, 129, 0)");
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(drawX, drawY, 74, 0, Math.PI * 2);
      ctx.fill();
    }

    // 7. Articulated Back Costumes + 6-Pose Pet Sprite + Front Costumes
    const costumeImg = costumeSpec?.image ? loadImg(costumeSpec.image) : null;
    const costumeReady = Boolean(costumeImg && costumeImg.complete && costumeImg.naturalWidth > 0);

    ctx.save();
    ctx.translate(drawX, drawY);
    ctx.rotate(rot);
    ctx.scale(scaleX, scaleY);

    // A) BACK LAYER COSTUMES (Articulated Flapping Rayquaza Wings OR Mach-Diamond Rocket Jetpack!)
    if (pet.equippedCostume === "rayquaza_wings" && costumeReady) {
      const flapAmp = poseIdx === 3 ? 0.34 : 0.18;
      const flapAngle = Math.sin(tSec * (poseIdx === 3 ? 11 : 5.2)) * flapAmp;
      const bw = spriteSize * sockets.backScale * 1.16;
      const by = sockets.backY * unitScale;
      const halfSrcW = costumeImg.naturalWidth * 0.5;
      const srcH = costumeImg.naturalHeight;

      // Left Dragon Wing hinged at left shoulder
      ctx.save();
      ctx.translate(-8, by);
      ctx.rotate(-flapAngle);
      ctx.drawImage(costumeImg, 0, 0, halfSrcW, srcH, -bw * 0.5 + 8, -bw * 0.5, bw * 0.5, bw);
      ctx.restore();

      // Right Dragon Wing hinged at right shoulder
      ctx.save();
      ctx.translate(8, by);
      ctx.rotate(flapAngle);
      ctx.drawImage(costumeImg, halfSrcW, 0, halfSrcW, srcH, -8, -bw * 0.5, bw * 0.5, bw);
      ctx.restore();
    } else if (pet.equippedCostume === "rocket_jetpack" && costumeReady) {
      const jSize = spriteSize * sockets.backScale;
      const jy = sockets.backY * unitScale;
      ctx.drawImage(costumeImg, -jSize * 0.5, jy - jSize * 0.5, jSize, jSize);

      // Twin Live Mach-Diamond Plasma Thruster Flames!
      const nozzleOffset = 40 * (jSize / 160);
      const nozzleY = jy + 36 * (jSize / 160);
      for (const s of [-1, 1]) {
        const nx = s * nozzleOffset;
        const flicker = 16 + Math.sin(tSec * 38 + s) * 5;
        // Outer orange-crimson plume
        ctx.fillStyle = "rgba(249, 115, 22, 0.88)";
        ctx.beginPath();
        ctx.moveTo(nx - 6.5, nozzleY);
        ctx.lineTo(nx + 6.5, nozzleY);
        ctx.lineTo(nx, nozzleY + flicker + 7);
        ctx.closePath();
        ctx.fill();
        // Inner white-hot cyan-gold Mach core
        ctx.fillStyle = "#fef9c3";
        ctx.beginPath();
        ctx.moveTo(nx - 3.5, nozzleY);
        ctx.lineTo(nx + 3.5, nozzleY);
        ctx.lineTo(nx, nozzleY + flicker * 0.65);
        ctx.closePath();
        ctx.fill();
      }
    }

    // B) MAIN 32-BIT 6-POSE PET SPRITE SHEET (or fallback single sprite while loading)
    const sheetSrc = pet.stage?.spriteSheet;
    const sheetImg = sheetSrc ? loadImg(sheetSrc) : null;
    if (sheetImg && sheetImg.complete && sheetImg.naturalWidth >= 960) {
      const frameW = sheetImg.naturalWidth / 6;
      const frameH = sheetImg.naturalHeight;
      ctx.drawImage(
        sheetImg,
        poseIdx * frameW,
        0,
        frameW,
        frameH,
        -spriteSize * 0.5,
        -spriteSize * 0.5,
        spriteSize,
        spriteSize
      );
    } else {
      const fallbackSrc = poseIdx === 3 ? pet.stage?.happySprite : pet.stage?.idleSprite;
      const petImg = loadImg(fallbackSrc);
      if (petImg && petImg.complete && petImg.naturalWidth > 0) {
        ctx.drawImage(petImg, -spriteSize * 0.5, -spriteSize * 0.5, spriteSize, spriteSize);
      }
    }

    // Cute translucent sleeping bubble when sleepy (poseIdx === 5)
    if (poseIdx === 5) {
      const bubR = 5.5 + Math.sin(tSec * 2.6) * 2.2;
      const bx = 22;
      const by = sockets.eyeY * unitScale + 2;
      ctx.fillStyle = "rgba(186, 230, 253, 0.42)";
      ctx.strokeStyle = "rgba(224, 242, 254, 0.85)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(bx, by, bubR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // C) FRONT LAYER COSTUMES (Eye-Socket Aviator Shades OR Held HK Red Minibus Sign!)
    if (pet.equippedCostume === "pixel_sunglasses" && costumeReady) {
      const sgSize = spriteSize * sockets.eyeScale;
      const ey = sockets.eyeY * unitScale;
      ctx.drawImage(costumeImg, -sgSize * 0.5, ey - sgSize * 0.5, sgSize, sgSize);

      // Periodic cool lens sheen glint sweep across the shades
      const sweep = (tSec * 0.65) % 2.4;
      if (sweep < 0.45) {
        const gx = lerp(-24, 24, sweep / 0.45) * sockets.eyeScale;
        ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
        ctx.fillRect(gx - 2, ey - 5, 3.5, 9);
      }
    } else if (pet.equippedCostume === "minibus_sign" && costumeReady) {
      const signSize = 72;
      const hx = sockets.handX * unitScale;
      const hy = sockets.handY * unitScale;
      const sway = Math.sin(tSec * 3.4) * 0.08;
      ctx.save();
      ctx.translate(hx, hy);
      ctx.rotate(sway);
      ctx.drawImage(costumeImg, -signSize * 0.5, -signSize * 0.5, signSize, signSize);
      // Crisp high-DPI HK Red-Top Minibus typography on the acrylic plaque
      ctx.textAlign = "center";
      ctx.fillStyle = "#fef08a";
      ctx.font = "900 5.5px system-ui, sans-serif";
      ctx.fillText("PUBLIC LIGHT BUS", 0, -9);
      ctx.fillStyle = "#dc2626";
      ctx.font = "900 7.5px system-ui, sans-serif";
      ctx.fillText("SHEK LEI", 0, 1.5);
      ctx.fillStyle = "#1d4ed8";
      ctx.font = "800 6.5px system-ui, sans-serif";
      ctx.fillText("\u7D42\u9EDE\u7AD9", 0, 10);
      ctx.restore();
    }

    ctx.restore();

    // 8. Choreographed Care Action Prop Animations (Drink Pour, Progressive Eat Bites, Rubber Chicken Bounce, Head Pat!)
    if (activeAction) {
      const p = clamp((now - activeAction.startedMs) / activeAction.durationMs, 0, 1);
      const propImg = loadImg(activeAction.itemImg);
      const propReady = Boolean(propImg && propImg.complete && propImg.naturalWidth > 0);
      const mouthWorldX = drawX;
      const mouthWorldY = drawY + sockets.mouthY * unitScale;

      if (propReady && activeAction.mode === "drink") {
        // Cup arcs in, tips 42 deg to pour sparkling liquid stream into pet's open mouth!
        const reach = clamp(p / 0.3, 0, 1);
        const fade = p > 0.82 ? 1 - (p - 0.82) / 0.18 : 1;
        const cx = lerp(drawX - 110, mouthWorldX - 36, reach);
        const cy = lerp(drawY + 12, mouthWorldY - 26, reach) - Math.sin(reach * Math.PI) * 24;
        const tilt = reach * 0.72;

        if (p > 0.26 && p < 0.8) {
          // Animated liquid / boba stream pouring into mouth!
          const isBoba = activeAction.itemId === "bubble_tea";
          ctx.strokeStyle = isBoba ? "#d97706" : "#38bdf8";
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(cx + 16, cy + 4);
          ctx.quadraticCurveTo(mouthWorldX - 8, cy + 8, mouthWorldX, mouthWorldY + 2);
          ctx.stroke();
          if (isBoba) {
            const bobaT = (tSec * 4.5) % 1;
            const bx = lerp(cx + 16, mouthWorldX, bobaT);
            const by = lerp(cy + 4, mouthWorldY + 2, bobaT * bobaT);
            ctx.fillStyle = "#1c1917";
            ctx.beginPath();
            ctx.arc(bx, by, 3, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        ctx.save();
        ctx.globalAlpha = fade;
        ctx.translate(cx, cy);
        ctx.rotate(tilt);
        ctx.drawImage(propImg, -26, -26, 52, 52);
        ctx.restore();
      } else if (propReady && activeAction.mode === "eat") {
        // Snack arcs into mouth and shrinks across 3 distinct chomp bites!
        const arcT = clamp(p / 0.36, 0, 1);
        const ix = lerp(drawX - 108, mouthWorldX - 10, arcT);
        const iy = lerp(drawY + 6, mouthWorldY, arcT) - Math.sin(arcT * Math.PI) * 46;
        let biteScale = 1;
        if (p > 0.42 && p <= 0.58) biteScale = 0.72;
        else if (p > 0.58 && p <= 0.74) biteScale = 0.42;
        else if (p > 0.74) biteScale = Math.max(0, 0.42 * (1 - (p - 0.74) / 0.18));

        if (biteScale > 0.04) {
          const sz = 54 * biteScale;
          ctx.save();
          ctx.translate(ix, iy);
          ctx.rotate((1 - arcT) * -0.4);
          ctx.drawImage(propImg, -sz * 0.5, -sz * 0.5, sz, sz);
          ctx.restore();
        }
      } else if (propReady && activeAction.mode === "play") {
        // Screaming Rubber Chicken bounces wildly with comic honk shockwave arcs!
        const ix = drawX + Math.cos(p * Math.PI * 4) * 74;
        const bounce = Math.abs(Math.sin(p * Math.PI * 5));
        const iy = drawY - 12 - bounce * 52;
        const spin = Math.sin(p * Math.PI * 8) * 0.35;

        ctx.save();
        ctx.translate(ix, iy);
        ctx.rotate(spin);
        ctx.drawImage(propImg, -27, -27, 54, 54);
        if (bounce > 0.65) {
          ctx.strokeStyle = "#fde047";
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(0, -6, 26 + bounce * 8, -0.7, 0.7);
          ctx.stroke();
        }
        ctx.restore();
      } else if (propReady && activeAction.mode === "pet") {
        // Cozy gloved hand rubs gently across the pet's exact head crown socket!
        const enter = clamp(p / 0.18, 0, 1);
        const exit = p > 0.84 ? 1 - (p - 0.84) / 0.16 : 1;
        const hx = drawX + Math.sin(p * Math.PI * 6) * 22;
        const hy = drawY + sockets.headTopY * unitScale - 6 + Math.abs(Math.cos(p * Math.PI * 6)) * 6 - (1 - enter) * 24;
        ctx.save();
        ctx.globalAlpha = enter * exit;
        ctx.translate(hx, hy);
        ctx.rotate(Math.sin(p * Math.PI * 6) * 0.14);
        ctx.drawImage(propImg, -28, -26, 56, 56);
        ctx.restore();
      }
    }

    // 9. Zero-GC 32-Bit Reaction Particle Render Pass (Hearts, Star Sparkles, Water Droplets, Crumbs, Musical Notes)
    for (const pt of fxPool) {
      if (!pt.active) continue;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += pt.gravity * dt;
      pt.rot += pt.vrot * dt;
      pt.life -= dt;
      if (pt.life <= 0) {
        pt.active = false;
        continue;
      }

      const alpha = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(pt.x, pt.y);
      ctx.fillStyle = pt.color;

      if (pt.kind === "heart") {
        const s = pt.size * 0.85;
        ctx.beginPath();
        ctx.moveTo(0, s * 1.1);
        ctx.bezierCurveTo(-s * 1.5, -s * 0.2, -s * 0.9, -s * 1.5, 0, -s * 0.5);
        ctx.bezierCurveTo(s * 0.9, -s * 1.5, s * 1.5, -s * 0.2, 0, s * 1.1);
        ctx.fill();
      } else if (pt.kind === "droplet") {
        const s = pt.size * 0.75;
        ctx.beginPath();
        ctx.moveTo(0, -s * 1.4);
        ctx.quadraticCurveTo(s * 1.1, s * 0.4, 0, s * 1.1);
        ctx.quadraticCurveTo(-s * 1.1, s * 0.4, 0, -s * 1.4);
        ctx.fill();
      } else if (pt.kind === "note") {
        ctx.fillRect(-2, -4, 1.5, 7);
        ctx.fillRect(-2, -4, 5, 2);
        ctx.beginPath();
        ctx.arc(-3, 3, 2.2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // 4-point 32-bit starlight sparkle / golden crumb
        ctx.rotate(pt.rot);
        const s = pt.size;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.35, -s * 0.35);
        ctx.lineTo(s, 0);
        ctx.lineTo(s * 0.35, s * 0.35);
        ctx.lineTo(0, s);
        ctx.lineTo(-s * 0.35, s * 0.35);
        ctx.lineTo(-s, 0);
        ctx.lineTo(-s * 0.35, -s * 0.35);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  return {
    loadImg,
    spawnParticles,
    spawnRing,
    impulseHop,
    setPointerFocus,
    clearPointerFocus,
    renderFrame
  };
}
