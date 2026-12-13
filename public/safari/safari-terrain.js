// Safari Zone Terrain Model (pure math - NO three.js import, so Node can verify it).
// Owns: heightfield (rolling hills, basins, Mach ramps, Acro islands, tiered mesas,
// carved stone stairs, 6 one-way Emerald ledges), trail splines, splat weights,
// deterministic prop layout, colliders, and the movement rule evaluator.
// Strictly ZERO emojis and ZERO SVG.

export const WORLD_HALF = 46;
export const WATER_LEVEL = -0.18;
export const PLAYER_RADIUS = 0.34;
export const MAX_WALK_GRADIENT = 1.2;
export const RAIL_RIDE_HEIGHT = 0.72;
export const SPAWN = { x: 0, z: 22 };

export const BIOME_CENTERS = [
  { id: "savanna", x: 0, z: 20, radius: 22 },
  { id: "wetlands", x: -26, z: 8, radius: 20 },
  { id: "crater", x: 26, z: 8, radius: 20 },
  { id: "lagoon", x: -24, z: -22, radius: 21 },
  { id: "ruins", x: 22, z: -24, radius: 21 }
];
export const BIOME_INDEX = { savanna: 0, wetlands: 1, crater: 2, lagoon: 3, ruins: 4 };

export const ACRO_RAILS = [
  { id: "rail_savanna", biome: "savanna", xMin: 9.5, xMax: 15.5, zMin: 18, zMax: 29.1, enclaveCenter: { x: 12.5, z: 33, r: 5.2 } },
  { id: "rail_southwest", biome: "savanna", xMin: -28, xMax: -22, zMin: 25, zMax: 34.8, enclaveCenter: { x: -25, z: 38.2, r: 4.8 } },
  { id: "rail_crater", biome: "crater", xMin: 30, xMax: 36, zMin: -2.8, zMax: 8, enclaveCenter: { x: 33, z: -6.5, r: 5.0 } },
  { id: "rail_ruins", biome: "ruins", xMin: 12, xMax: 18, zMin: -31.6, zMax: -23, enclaveCenter: { x: 15, z: -35.5, r: 5.2 } }
];

export const MACH_SLOPES = [
  { id: "slope_wetlands", biome: "wetlands", xMin: -37, xMax: -30, zMin: 9, zMax: 18, climbDirZ: 1, enclaveCenter: { x: -33.5, z: 23, r: 5.4 } },
  { id: "slope_lagoon", biome: "lagoon", xMin: -36, xMax: -29, zMin: -28, zMax: -19, climbDirZ: -1, enclaveCenter: { x: -32.5, z: -33.5, r: 5.2 } },
  { id: "slope_ruins_apex", biome: "ruins", xMin: 27, xMax: 34, zMin: -30, zMax: -21, climbDirZ: -1, enclaveCenter: { x: 30.5, z: -35, r: 5.5 } }
];

// Cliff-walled sanctuaries reachable ONLY by jumping (Foot/Bike hop or Acro Bike bunny-hop).
export const JUMP_ISLANDS = [
  {
    id: "jump_west_knoll",
    biome: "savanna",
    mode: "jump",
    x: -15,
    z: 19.5,
    r: 3.8,
    h: 0.88,
    label: "HOP CRAG",
    sign: { x: -9.8, z: 17.6, rot: 1.25 },
    stones: [{ x: -10.1, z: 19.5, r: 1.08, h: 0.46 }]
  },
  {
    id: "jump_central_sanctuary",
    biome: "ruins",
    mode: "jump",
    x: 0,
    z: -14.5,
    r: 4.3,
    h: 0.88,
    label: "HOP ISLE",
    sign: { x: 2.0, z: -7.8, rot: 0 },
    stones: [{ x: 0, z: -8.9, r: 1.12, h: 0.46 }]
  },
  {
    id: "jump_acro_spire",
    biome: "crater",
    mode: "acro_jump",
    x: 21.5,
    z: 27.5,
    r: 4.0,
    h: 1.45,
    label: "ACRO HOP",
    sign: { x: 16.6, z: 25.8, rot: -1.35 },
    stones: []
  }
];

export const FEEDER_SPOTS = [
  { id: "feeder_savanna", biome: "savanna", x: -4.5, z: 16.5 },
  { id: "feeder_wetlands", biome: "wetlands", x: -22.5, z: 5.5 },
  { id: "feeder_crater", biome: "crater", x: 22.5, z: 6.5 },
  { id: "feeder_lagoon", biome: "lagoon", x: -19.5, z: -18.5 },
  { id: "feeder_ruins", biome: "ruins", x: 19.5, z: -18.5 }
];

export const ENCOUNTER_PATCHES = [
  { biome: "savanna", x: -7, z: 24, r: 4.6, enclave: false, color: 0x22c55e },
  { biome: "savanna", x: 6.5, z: 16, r: 4.4, enclave: false, color: 0x16a34a },
  { biome: "savanna", x: -1.5, z: 30, r: 4.8, enclave: false, color: 0x22c55e },
  { biome: "savanna", x: 12.5, z: 33, r: 4.4, enclave: true, color: 0x4ade80 },
  { biome: "savanna", x: -25, z: 38.2, r: 4.0, enclave: true, color: 0x4ade80 },
  { biome: "savanna", x: -15, z: 19.5, r: 3.1, enclave: true, color: 0x34d399 },
  { biome: "wetlands", x: -21, z: 12, r: 4.3, enclave: false, color: 0x14b8a6 },
  { biome: "wetlands", x: -30, z: 3, r: 4.5, enclave: false, color: 0x0d9488 },
  { biome: "wetlands", x: -24, z: 16, r: 3.9, enclave: false, color: 0x2dd4bf },
  { biome: "wetlands", x: -33.5, z: 23, r: 4.5, enclave: true, color: 0x5eead4 },
  { biome: "crater", x: 20, z: 12, r: 4.2, enclave: false, color: 0xd97706 },
  { biome: "crater", x: 29, z: 6, r: 4.4, enclave: false, color: 0xea580c },
  { biome: "crater", x: 25, z: 17, r: 4.0, enclave: false, color: 0xf59e0b },
  { biome: "crater", x: 33, z: -6.5, r: 4.2, enclave: true, color: 0xfb923c },
  { biome: "crater", x: 21.5, z: 27.5, r: 3.2, enclave: true, color: 0xfb923c },
  { biome: "lagoon", x: -18, z: -24, r: 4.4, enclave: false, color: 0x06b6d4 },
  { biome: "lagoon", x: -28, z: -16, r: 4.3, enclave: false, color: 0x22d3ee },
  { biome: "lagoon", x: -23, z: -28, r: 4.3, enclave: false, color: 0x38bdf8 },
  { biome: "lagoon", x: -32.5, z: -33.5, r: 4.4, enclave: true, color: 0x67e8f9 },
  { biome: "ruins", x: 16, z: -20, r: 4.2, enclave: false, color: 0x818cf8 },
  { biome: "ruins", x: 25, z: -18, r: 4.3, enclave: false, color: 0xa78bfa },
  { biome: "ruins", x: 22, z: -28, r: 4.2, enclave: false, color: 0x60a5fa },
  { biome: "ruins", x: 15, z: -35.5, r: 4.3, enclave: true, color: 0xc084fc },
  { biome: "ruins", x: 30.5, z: -35, r: 4.5, enclave: true, color: 0xe879f9 },
  { biome: "ruins", x: 0, z: -14.5, r: 3.5, enclave: true, color: 0xa78bfa }
];

/* ------------------------------------------------------------------------- */
/* Weekly single-biome profiles: the WHOLE reserve becomes the active biome.  */
/* ------------------------------------------------------------------------- */

export const BIOME_PROFILES = {
  savanna: { hills: 1.3, basins: [], rim: 0, plateau: 0, water: null },
  wetlands: {
    hills: 0.75,
    basins: [
      { x: -26, z: 8, r: 16, depth: 0.55 },
      { x: 24, z: 6, r: 13, depth: 0.5 },
      { x: -12, z: -28, r: 12, depth: 0.5 },
      { x: 26, z: 30, r: 9, depth: 0.42 }
    ],
    rim: 0,
    plateau: 0,
    water: "pond"
  },
  crater: { hills: 1.0, basins: [], rim: 1.3, plateau: 0, water: null, magma: true },
  lagoon: {
    hills: 0.65,
    basins: [
      { x: -24, z: -22, r: 21, depth: 0.7 },
      { x: -32, z: 14, r: 15, depth: 0.6 },
      { x: 24, z: -6, r: 13, depth: 0.55 },
      { x: 6, z: -38, r: 10, depth: 0.5 }
    ],
    rim: 0,
    plateau: 0,
    water: "ocean"
  },
  ruins: { hills: 0.9, basins: [], rim: 0.5, plateau: 0.55, water: null }
};

let ACTIVE_BIOME = "savanna";
let ACTIVE_PROFILE = BIOME_PROFILES.savanna;
export let MAGMA_POOLS = [];

export function getActiveBiome() {
  return ACTIVE_BIOME;
}

export function getWaterProfile() {
  return ACTIVE_PROFILE.water;
}

// Tiered plateaus (rounded rectangles) with carved stone stairs.
// stairs.side: which edge the staircase descends from; len derived from height.
export const MESAS = [
  { id: "mesa_savanna_west", biome: "savanna", x: -13, z: 35, hw: 5, hd: 3.2, h: 1.2, tier2: null,
    stairs: [{ tier: 1, side: "+x", offset: 0, width: 2.4 }] },
  { id: "mesa_savanna_east", biome: "savanna", x: 28, z: 38, hw: 6, hd: 4, h: 1.0, tier2: { hw: 3, hd: 2, h: 0.8 },
    stairs: [{ tier: 1, side: "-x", offset: 0, width: 2.4 }, { tier: 2, side: "-z", offset: 0, width: 2.0 }] },
  { id: "mesa_wetlands", biome: "wetlands", x: -40, z: -4, hw: 3.5, hd: 4.5, h: 1.0, tier2: null,
    stairs: [{ tier: 1, side: "+x", offset: 0, width: 2.4 }] },
  { id: "mesa_crater", biome: "crater", x: 40, z: 22, hw: 3.5, hd: 3.5, h: 1.4, tier2: null,
    stairs: [{ tier: 1, side: "-x", offset: 0, width: 2.4 }] },
  { id: "mesa_lagoon", biome: "lagoon", x: -10, z: -38, hw: 4, hd: 3, h: 1.1, tier2: null,
    stairs: [{ tier: 1, side: "+z", offset: 0, width: 2.4 }] },
  { id: "mesa_ruins", biome: "ruins", x: 39, z: -17, hw: 3.6, hd: 3.6, h: 1.0, tier2: { hw: 1.5, hd: 1.5, h: 0.9 },
    stairs: [{ tier: 1, side: "-z", offset: 0, width: 2.4 }, { tier: 2, side: "+z", offset: 0, width: 1.8 }] }
];

// 6 one-way Emerald ledges. Upper side is d < 0, the drop side is d > 0 along n.
// The way back up is always around either open end (height fades out there).
export const LEDGE_HEIGHT = 0.6;
export const LEDGES = [
  { id: "ledge_savanna_a", biome: "savanna", ax: -19, az: 27, bx: -12, bz: 27, nx: 0, nz: 1 },
  { id: "ledge_savanna_b", biome: "savanna", ax: -4, az: 41, bx: 3, bz: 41, nx: 0, nz: 1 },
  { id: "ledge_wetlands", biome: "wetlands", ax: -18, az: 0, bx: -11, bz: 0, nx: 0, nz: 1 },
  { id: "ledge_crater", biome: "crater", ax: 14, az: 0, bx: 20, bz: 0, nx: 0, nz: 1 },
  { id: "ledge_lagoon", biome: "lagoon", ax: -8, az: -24, bx: -2, bz: -24, nx: 0, nz: 1 },
  { id: "ledge_ruins", biome: "ruins", ax: 4, az: -30, bx: 10, bz: -30, nx: 0, nz: 1 }
].map((l) => {
  const len = Math.hypot(l.bx - l.ax, l.bz - l.az);
  return { ...l, len, tx: (l.bx - l.ax) / len, tz: (l.bz - l.az) / len };
});

// Trail control polylines (Catmull-Rom sampled below).
const TRAIL_CONTROLS = [
  { id: "trail_main", pts: [[4.5, 36], [3.2, 29], [0.5, 22], [-2.5, 18.5], [-4.5, 16.5]] },
  { id: "trail_spine", pts: [[0.5, 22], [1.2, 14], [0.4, 8], [0, 2], [0, -2]] },
  { id: "trail_west", pts: [[0.4, 8], [-5, 9], [-10, 9], [-14, 8], [-18, 7], [-22.5, 5.5]] },
  { id: "trail_east", pts: [[0.4, 8], [5, 8.4], [10, 8], [14, 7.5], [18, 7], [22.5, 6.5]] },
  { id: "trail_northwest", pts: [[0, -2], [-4, -6], [-8, -10], [-11.5, -13], [-15, -16], [-19.5, -18.5]] },
  { id: "trail_northeast", pts: [[0, -2], [4, -6], [8, -10], [11, -11.5], [14, -13], [19.5, -18.5]] }
];

export const ARCHWAY_SPOTS = [
  { id: "arch_west", trail: "trail_west", x: -14, z: 8, label: "WEST GATE" },
  { id: "arch_east", trail: "trail_east", x: 14, z: 7.5, label: "EAST GATE" },
  { id: "arch_northwest", trail: "trail_northwest", x: -11.5, z: -13, label: "NW GATE" },
  { id: "arch_northeast", trail: "trail_northeast", x: 11, z: -11.5, label: "NE GATE" }
];

/* ------------------------------------------------------------------------- */
/* Math helpers                                                              */
/* ------------------------------------------------------------------------- */

export function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rand() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2(ix, iz) {
  let h = Math.imul(ix | 0, 374761393) + Math.imul(iz | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function valueNoise2(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

export function fbm2(x, z, octaves = 4) {
  let amp = 0.5;
  let freq = 1;
  let sum = 0;
  let norm = 0;
  for (let i = 0; i < octaves; i += 1) {
    sum += valueNoise2(x * freq, z * freq) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.03;
  }
  return sum / norm;
}

function roundedRectSdf(x, z, cx, cz, hw, hd, rr = 0.9) {
  const qx = Math.abs(x - cx) - (hw - rr);
  const qz = Math.abs(z - cz) - (hd - rr);
  const ox = Math.max(qx, 0);
  const oz = Math.max(qz, 0);
  return Math.hypot(ox, oz) + Math.min(Math.max(qx, qz), 0) - rr;
}

function inBox(x, z, b, pad = 0) {
  return x >= b.xMin - pad && x <= b.xMax + pad && z >= b.zMin - pad && z <= b.zMax + pad;
}

function onMachRampDeck(s, x, z, padX = 0.12) {
  if (x < s.xMin - padX || x > s.xMax + padX) return false;
  const zLo = Math.min(s.zMin, s.zMax, s.enclaveCenter.z) - 0.25;
  const zHi = Math.max(s.zMin, s.zMax, s.enclaveCenter.z) + 0.25;
  if (z < zLo || z > zHi) return false;
  return s.climbDirZ > 0 ? z <= s.enclaveCenter.z + 0.4 : z >= s.enclaveCenter.z - 0.4;
}

export function isInsideAcroRail(x, z) {
  for (const r of ACRO_RAILS) if (inBox(x, z, r)) return r;
  return null;
}

/* ------------------------------------------------------------------------- */
/* Biomes                                                                    */
/* ------------------------------------------------------------------------- */

export function getBiomeAtPosition(x, z) {
  return ACTIVE_BIOME;
}

export function getBiomeWeights(x, z) {
  const out = [0, 0, 0, 0, 0];
  out[BIOME_INDEX[ACTIVE_BIOME] ?? 0] = 1;
  return out;
}

export function isInsideBikeEnclave(x, z) {
  for (const r of ACRO_RAILS) {
    if (Math.hypot(x - r.enclaveCenter.x, z - r.enclaveCenter.z) <= r.enclaveCenter.r) {
      return { enclave: true, kind: "acro", biome: r.biome };
    }
  }
  for (const s of MACH_SLOPES) {
    if (Math.hypot(x - s.enclaveCenter.x, z - s.enclaveCenter.z) <= s.enclaveCenter.r) {
      return { enclave: true, kind: "mach", biome: s.biome };
    }
  }
  for (const ji of JUMP_ISLANDS) {
    if (Math.hypot(x - ji.x, z - ji.z) <= ji.r) {
      return { enclave: true, kind: ji.mode, biome: ji.biome };
    }
  }
  return { enclave: false, kind: null, biome: null };
}

export function findJumpZoneAt(x, z, pad = 0.35) {
  for (const ji of JUMP_ISLANDS) {
    if (Math.hypot(x - ji.x, z - ji.z) <= ji.r + pad) {
      return { island: ji, requiredRise: ji.h, isStone: false };
    }
    for (const st of ji.stones) {
      if (Math.hypot(x - st.x, z - st.z) <= st.r + pad) {
        return { island: ji, requiredRise: st.h, isStone: true, stone: st };
      }
    }
  }
  return null;
}

/* ------------------------------------------------------------------------- */
/* Heightfield                                                               */
/* ------------------------------------------------------------------------- */

function getBaseTerrainHeight(x, z) {
  const P = ACTIVE_PROFILE;
  let h =
    (Math.sin(x * 0.085) * Math.cos(z * 0.085) * 0.42 +
      Math.sin(x * 0.19 + z * 0.14) * 0.14 +
      (fbm2(x * 0.11, z * 0.11, 3) - 0.5) * 0.28) *
    P.hills;

  for (const b of P.basins) {
    const d = Math.hypot(x - b.x, z - b.z);
    if (d < b.r) h -= (1 - smoothstep(b.r * 0.25, b.r, d)) * b.depth;
  }
  if (P.rim > 0) {
    const edge = Math.max(Math.abs(x), Math.abs(z));
    h += smoothstep(28, 47, edge) * P.rim;
  }
  if (P.plateau > 0) {
    h += smoothstep(0.45, 0.7, fbm2(x * 0.045 + 3.1, z * 0.045 - 7.7, 3)) * P.plateau;
  }

  // Magma pool bowls
  for (const p of MAGMA_POOLS) {
    const d = Math.hypot(x - p.x, z - p.z);
    if (d < p.r + 1.2) h -= (1 - smoothstep(p.r * 0.55, p.r + 1.2, d)) * 0.32;
  }

  // Mach ramps rise continuously into steep cliff-walled enclave plateaus (+1.85m) with zero top seam.
  for (const s of MACH_SLOPES) {
    const dEnc = Math.hypot(x - s.enclaveCenter.x, z - s.enclaveCenter.z);
    let bump = 0;
    if (dEnc < s.enclaveCenter.r + 0.3) {
      bump = (1 - smoothstep(s.enclaveCenter.r - 0.2, s.enclaveCenter.r + 0.25, dEnc)) * 1.85;
    }
    let ramp = 0;
    const zStart = s.climbDirZ > 0 ? s.zMin : s.zMax;
    const zRim = s.climbDirZ > 0
      ? s.enclaveCenter.z - s.enclaveCenter.r + 0.2
      : s.enclaveCenter.z + s.enclaveCenter.r - 0.2;
    const zLo = Math.min(s.zMin, s.zMax, s.enclaveCenter.z);
    const zHi = Math.max(s.zMin, s.zMax, s.enclaveCenter.z);
    if (x >= s.xMin - 0.48 && x <= s.xMax + 0.48 && z >= zLo && z <= zHi) {
      const span = Math.max(1, Math.abs(zRim - zStart));
      const t = s.climbDirZ > 0 ? (z - zStart) / span : (zStart - z) / span;
      // Keep the entire mud deck between timber boards (-0.12..+0.12) flat side-to-side; drop steeply outside boards
      const xFade =
        x >= s.xMin - 0.12 && x <= s.xMax + 0.12
          ? 1
          : smoothstep(s.xMin - 0.46, s.xMin - 0.12, x) * (1 - smoothstep(s.xMax + 0.12, s.xMax + 0.46, x));
      ramp = Math.max(0, Math.min(1, t)) * 1.85 * xFade;
    }
    h += Math.max(bump, ramp);
  }

  // Acro cliff-walled islands (+1.15m) reachable ONLY via elevated white balance rails.
  for (const r of ACRO_RAILS) {
    const dEnc = Math.hypot(x - r.enclaveCenter.x, z - r.enclaveCenter.z);
    if (dEnc < r.enclaveCenter.r + 0.26) {
      h += (1 - smoothstep(r.enclaveCenter.r - 0.18, r.enclaveCenter.r + 0.22, dEnc)) * 1.15;
    } else if (inBox(x, z, r)) {
      h -= 0.55;
    }
  }
  return h;
}

export function stairBox(mesa, st) {
  const tier = st.tier === 2 && mesa.tier2 ? mesa.tier2 : mesa;
  const baseH = st.tier === 2 && mesa.tier2 ? mesa.h : 0;
  const rise = st.tier === 2 && mesa.tier2 ? mesa.tier2.h : mesa.h;
  const len = st.tier === 2 ? Math.max(1.6, rise * 2.2) : Math.max(2.4, rise * 2.4);
  const inset = 0.35;
  let ox = 0;
  let oz = 0;
  let dirX = 0;
  let dirZ = 0;
  if (st.side === "+x") { ox = mesa.x + tier.hw; oz = mesa.z + st.offset; dirX = 1; }
  if (st.side === "-x") { ox = mesa.x - tier.hw; oz = mesa.z + st.offset; dirX = -1; }
  if (st.side === "+z") { ox = mesa.x + st.offset; oz = mesa.z + tier.hd; dirZ = 1; }
  if (st.side === "-z") { ox = mesa.x + st.offset; oz = mesa.z - tier.hd; dirZ = -1; }
  return {
    topX: ox - dirX * inset,
    topZ: oz - dirZ * inset,
    dirX,
    dirZ,
    len: len + inset,
    halfW: st.width * 0.5,
    baseH,
    topH: baseH + rise,
    steps: Math.max(4, Math.round((len + inset) / 0.42))
  };
}

const STAIR_BOXES = [];
for (const m of MESAS) for (const st of m.stairs) STAIR_BOXES.push({ mesa: m, ...stairBox(m, st) });
export { STAIR_BOXES };

function mesaHeight(x, z) {
  let best = 0;
  for (const m of MESAS) {
    const sd1 = roundedRectSdf(x, z, m.x, m.z, m.hw, m.hd);
    if (sd1 > 4.5) continue;
    let plateau = m.h * (1 - smoothstep(-0.22, 0.24, sd1));
    if (m.tier2) {
      const sd2 = roundedRectSdf(x, z, m.x, m.z, m.tier2.hw, m.tier2.hd, 0.6);
      plateau += m.tier2.h * (1 - smoothstep(-0.2, 0.22, sd2));
    }
    let v = plateau;
    for (const sb of STAIR_BOXES) {
      if (sb.mesa !== m) continue;
      const rx = x - sb.topX;
      const rz = z - sb.topZ;
      const along = rx * sb.dirX + rz * sb.dirZ;
      const lat = Math.abs(rx * -sb.dirZ + rz * sb.dirX);
      if (along < -0.25 || along > sb.len + 0.25 || lat > sb.halfW + 0.38) continue;
      const t = Math.max(0, Math.min(1, 1 - along / sb.len));
      // Keep the entire walkable stair width flat side-to-side; only taper outside the stone cheeks
      const latFade = lat <= sb.halfW ? 1 : 1 - smoothstep(sb.halfW, sb.halfW + 0.38, lat);
      const ramp = (sb.baseH + (sb.topH - sb.baseH) * t) * latFade;
      if (ramp > v) v = ramp;
    }
    if (v > best) best = v;
  }
  return best;
}

export function ledgeLocal(l, x, z) {
  const rx = x - l.ax;
  const rz = z - l.az;
  return { s: rx * l.tx + rz * l.tz, d: rx * l.nx + rz * l.nz };
}

function ledgeHeight(x, z) {
  let add = 0;
  for (const l of LEDGES) {
    const { s, d } = ledgeLocal(l, x, z);
    if (s < -0.2 || s > l.len + 0.2 || d > 0.2 || d < -5.6) continue;
    const endFade = smoothstep(0, 1.5, s) * smoothstep(0, 1.5, l.len - s);
    const back = smoothstep(-5.5, -1.1, d);
    const edge = 1 - smoothstep(-0.12, 0.12, d);
    add = Math.max(add, LEDGE_HEIGHT * endFade * back * edge);
  }
  return add;
}

function jumpIslandHeight(x, z) {
  let add = 0;
  for (const ji of JUMP_ISLANDS) {
    const d = Math.hypot(x - ji.x, z - ji.z);
    if (d < ji.r + 0.3) {
      add = Math.max(add, ji.h * (1 - smoothstep(ji.r - 0.18, ji.r + 0.2, d)));
    }
    for (const st of ji.stones) {
      const ds = Math.hypot(x - st.x, z - st.z);
      if (ds < st.r + 0.24) {
        add = Math.max(add, st.h * (1 - smoothstep(st.r - 0.12, st.r + 0.15, ds)));
      }
    }
  }
  return add;
}

export function getTerrainHeight(x, z) {
  return getBaseTerrainHeight(x, z) + mesaHeight(x, z) + ledgeHeight(x, z) + jumpIslandHeight(x, z);
}

export function getWalkHeight(x, z) {
  return getTerrainHeight(x, z) + (isInsideAcroRail(x, z) ? RAIL_RIDE_HEIGHT : 0);
}

export function getTerrainGradient(x, z, eps = 0.25) {
  const hx = getTerrainHeight(x + eps, z) - getTerrainHeight(x - eps, z);
  const hz = getTerrainHeight(x, z + eps) - getTerrainHeight(x, z - eps);
  return Math.hypot(hx, hz) / (2 * eps);
}

/* ------------------------------------------------------------------------- */
/* Trails                                                                    */
/* ------------------------------------------------------------------------- */

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

export const TRAILS = TRAIL_CONTROLS.map((tc) => {
  const pts = tc.pts;
  const samples = [];
  for (let i = 0; i < pts.length - 1; i += 1) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const segLen = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const n = Math.max(3, Math.ceil(segLen / 0.8));
    for (let k = 0; k < n; k += 1) {
      const t = k / n;
      samples.push([catmull(p0[0], p1[0], p2[0], p3[0], t), catmull(p0[1], p1[1], p2[1], p3[1], t)]);
    }
  }
  samples.push(pts[pts.length - 1].slice());
  return { id: tc.id, samples };
});

const TRAIL_SEGMENTS = [];
for (const tr of TRAILS) {
  for (let i = 0; i < tr.samples.length - 1; i += 1) {
    const a = tr.samples[i];
    const b = tr.samples[i + 1];
    TRAIL_SEGMENTS.push({
      ax: a[0], az: a[1], bx: b[0], bz: b[1],
      minX: Math.min(a[0], b[0]) - 3, maxX: Math.max(a[0], b[0]) + 3,
      minZ: Math.min(a[1], b[1]) - 3, maxZ: Math.max(a[1], b[1]) + 3
    });
  }
}

export function trailDistance(x, z) {
  let best = 99;
  for (const s of TRAIL_SEGMENTS) {
    if (x < s.minX || x > s.maxX || z < s.minZ || z > s.maxZ) continue;
    const vx = s.bx - s.ax;
    const vz = s.bz - s.az;
    const L2 = vx * vx + vz * vz || 1;
    const t = Math.max(0, Math.min(1, ((x - s.ax) * vx + (z - s.az) * vz) / L2));
    const d = Math.hypot(x - (s.ax + vx * t), z - (s.az + vz * t));
    if (d < best) best = d;
  }
  return best;
}

export function trailTangentAt(trailId, x, z) {
  const tr = TRAILS.find((t) => t.id === trailId);
  if (!tr) return { tx: 1, tz: 0 };
  let bestI = 0;
  let bestD = Infinity;
  for (let i = 0; i < tr.samples.length; i += 1) {
    const d = Math.hypot(tr.samples[i][0] - x, tr.samples[i][1] - z);
    if (d < bestD) { bestD = d; bestI = i; }
  }
  const a = tr.samples[Math.max(0, bestI - 1)];
  const b = tr.samples[Math.min(tr.samples.length - 1, bestI + 1)];
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return { tx: (b[0] - a[0]) / L, tz: (b[1] - a[1]) / L };
}

/* ------------------------------------------------------------------------- */
/* Splat weights: 0 savanna turf, 1 peat moss, 2 basalt, 3 white sand,       */
/* 4 limestone flagstone, 5 dirt trail, 6 mud, 7 cliff rock                  */
/* ------------------------------------------------------------------------- */

export const SPLAT_LAYER_COUNT = 8;

export function getSplatWeights(x, z) {
  const bw = getBiomeWeights(x, z);
  const w = [bw[0], bw[1], bw[2], bw[3], bw[4], 0, 0, 0];
  const n = fbm2(x * 0.21 + 11.3, z * 0.21 - 4.7, 3);
  const h = getTerrainHeight(x, z);

  // Secondary ground mixing so one biome never reads as a flat repeated texture.
  const patch = smoothstep(0.48, 0.66, fbm2(x * 0.07 - 5.3, z * 0.07 + 2.9, 4));
  const mixInto = (layer, amt) => {
    if (amt <= 0) return;
    for (let i = 0; i < 8; i += 1) w[i] *= 1 - amt;
    w[layer] += amt;
  };
  if (ACTIVE_BIOME === "savanna") mixInto(5, patch * 0.35);
  if (ACTIVE_BIOME === "wetlands") mixInto(0, patch * 0.55);
  if (ACTIVE_BIOME === "crater") mixInto(7, patch * 0.4);
  if (ACTIVE_BIOME === "lagoon") mixInto(0, smoothstep(0.25, 0.7, h) * patch * 0.6);
  if (ACTIVE_BIOME === "ruins") mixInto(0, patch * 0.5);

  const td = trailDistance(x, z) + (n - 0.5) * 0.7;
  const trailW = 1 - smoothstep(0.85, 1.8, td);
  if (trailW > 0) {
    const ruinsShare = bw[4];
    for (let i = 0; i < 8; i += 1) w[i] *= 1 - trailW;
    w[4] += trailW * ruinsShare;
    w[5] += trailW * (1 - ruinsShare);
  }

  for (const s of MACH_SLOPES) {
    if (inBox(x, z, s, 0.9)) {
      const m = smoothstep(s.xMin - 0.9, s.xMin + 0.5, x) * (1 - smoothstep(s.xMax - 0.5, s.xMax + 0.9, x));
      for (let i = 0; i < 6; i += 1) w[i] *= 1 - m;
      w[6] += m;
    }
  }

  // Wetland mud shorelines around every pond
  if (ACTIVE_BIOME === "wetlands") {
    const shore = smoothstep(WATER_LEVEL - 0.12, WATER_LEVEL + 0.04, h) * (1 - smoothstep(WATER_LEVEL + 0.1, WATER_LEVEL + 0.4, h)) * (0.4 + n * 0.5);
    mixInto(6, shore);
  }
  // Lagoon seabeds & beaches are white sand where low
  if (ACTIVE_BIOME === "lagoon") {
    const sand = 1 - smoothstep(-0.05, 0.3, h);
    for (let i = 0; i < 7; i += 1) if (i !== 3) w[i] *= 1 - sand;
    w[3] += sand;
  }

  const g = getTerrainGradient(x, z, 0.3);
  const cliff = smoothstep(0.7, 1.35, g);
  if (cliff > 0) {
    for (let i = 0; i < 7; i += 1) w[i] *= 1 - cliff;
    w[7] += cliff;
  }

  let sum = 0;
  for (let i = 0; i < 8; i += 1) sum += w[i];
  for (let i = 0; i < 8; i += 1) w[i] /= sum || 1;
  return w;
}

/* ------------------------------------------------------------------------- */
/* Deterministic world layout (props, flora, fences, archways, signposts)   */
/* ------------------------------------------------------------------------- */

function segDist(px, pz, ax, az, bx, bz) {
  const vx = bx - ax;
  const vz = bz - az;
  const L2 = vx * vx + vz * vz || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / L2));
  return Math.hypot(px - (ax + vx * t), pz - (az + vz * t));
}

export function isReserved(x, z, extra = 0) {
  if (Math.hypot(x - SPAWN.x, z - SPAWN.z) < 6 + extra) return true;
  for (const p of ENCOUNTER_PATCHES) if (Math.hypot(x - p.x, z - p.z) < p.r + 0.6 + extra) return true;
  for (const f of FEEDER_SPOTS) if (Math.hypot(x - f.x, z - f.z) < 4.2 + extra) return true;
  for (const r of ACRO_RAILS) {
    if (inBox(x, z, r, 2.2 + extra)) return true;
    if (Math.hypot(x - r.enclaveCenter.x, z - r.enclaveCenter.z) < r.enclaveCenter.r + 1.2 + extra) return true;
  }
  for (const s of MACH_SLOPES) {
    if (inBox(x, z, s, 2.4 + extra)) return true;
    if (Math.hypot(x - s.enclaveCenter.x, z - s.enclaveCenter.z) < s.enclaveCenter.r + 1.4 + extra) return true;
  }
  for (const ji of JUMP_ISLANDS) {
    if (Math.hypot(x - ji.x, z - ji.z) < ji.r + 1.8 + extra) return true;
    for (const st of ji.stones) {
      if (Math.hypot(x - st.x, z - st.z) < st.r + 2.2 + extra) return true;
    }
    if (ji.sign && Math.hypot(x - ji.sign.x, z - ji.sign.z) < 2.0 + extra) return true;
  }
  for (const l of LEDGES) {
    const ext = 3.2;
    if (segDist(x, z, l.ax - l.tx * ext, l.az - l.tz * ext, l.bx + l.tx * ext, l.bz + l.tz * ext) < 2.6 + extra) return true;
  }
  for (const sb of STAIR_BOXES) {
    const cx = sb.topX + sb.dirX * sb.len * 0.5;
    const cz = sb.topZ + sb.dirZ * sb.len * 0.5;
    if (Math.hypot(x - cx, z - cz) < sb.len * 0.5 + sb.halfW + 1.6 + extra) return true;
  }
  for (const a of ARCHWAY_SPOTS) if (Math.hypot(x - a.x, z - a.z) < 4.6 + extra) return true;
  for (const p of MAGMA_POOLS) if (Math.hypot(x - p.x, z - p.z) < p.r + 1.4 + extra) return true;
  if (trailDistance(x, z) < 2.0 + extra) return true;
  return false;
}

function onMesaTop(x, z, margin = 0.9) {
  for (const m of MESAS) {
    if (roundedRectSdf(x, z, m.x, m.z, m.hw, m.hd) < -margin) return m;
  }
  return null;
}

function nearMesaCliff(x, z, band = 1.4) {
  for (const m of MESAS) {
    const sd = roundedRectSdf(x, z, m.x, m.z, m.hw, m.hd);
    if (Math.abs(sd) < band) return true;
    if (m.tier2) {
      const sd2 = roundedRectSdf(x, z, m.x, m.z, m.tier2.hw, m.tier2.hd, 0.6);
      if (Math.abs(sd2) < band) return true;
    }
  }
  return false;
}

const COLLIDER_KINDS = {
  tree: 0.55, cypress: 0.45, spire: 0.6, crystal: 0.42, palm: 0.34, brainCoral: 0.62,
  staghorn: 0.45, column: 0.58, obelisk: 0.55, boulder: 0.72, signpost: 0.18, feeder: 0.75, lavaRim: 0
};

export function generateWorldLayout(seed = 20261212) {
  const rnd = mulberry32(seed);
  const props = [];
  const decor = [];
  const fences = [];
  const archways = [];
  const signposts = [];

  const occupied = [];
  const spaced = (x, z, minD) => {
    for (const o of occupied) if (Math.hypot(o.x - x, o.z - z) < Math.max(minD, o.minD)) return false;
    return true;
  };
  const addProp = (kind, biome, x, z, scale, extra = {}) => {
    const r = (COLLIDER_KINDS[kind] ?? 0) * scale;
    const item = { kind, biome, x, z, rot: rnd() * Math.PI * 2, scale, r, ...extra };
    props.push(item);
    occupied.push({ x, z, minD: Math.max(1.2, r * 2.2) });
    return item;
  };

  const scatter = (kind, _biome, count, { scaleMin = 0.85, scaleMax = 1.25, minD = 2.2, filter = null } = {}) => {
    const biome = ACTIVE_BIOME;
    let placed = 0;
    let tries = 0;
    while (placed < count && tries < count * 60) {
      tries += 1;
      const x = (rnd() * 2 - 1) * (WORLD_HALF - 1.5);
      const z = (rnd() * 2 - 1) * (WORLD_HALF - 1.5);
      if (isReserved(x, z, 0.4)) continue;
      if (onMesaTop(x, z, 0.2) || nearMesaCliff(x, z)) continue;
      if (filter && !filter(x, z)) continue;
      if (!spaced(x, z, minD)) continue;
      addProp(kind, biome, x, z, scaleMin + rnd() * (scaleMax - scaleMin));
      placed += 1;
    }
  };

  const dryLand = (x, z) => getTerrainHeight(x, z) > WATER_LEVEL + 0.12;
  const seaShallow = (x, z) => {
    const h = getTerrainHeight(x, z);
    return h < WATER_LEVEL - 0.04 && h > WATER_LEVEL - 0.45;
  };
  const B = ACTIVE_BIOME;

  // One biome fills the whole reserve: ~3x the old per-biome prop counts.
  if (B === "savanna") {
    scatter("tree", B, 58, { minD: 3.4, scaleMin: 0.9, scaleMax: 1.4 });
    scatter("boulder", B, 24, { minD: 2.6, scaleMin: 0.6, scaleMax: 1.2 });
  } else if (B === "wetlands") {
    scatter("cypress", B, 48, { minD: 2.8, scaleMin: 0.85, scaleMax: 1.35, filter: dryLand });
    scatter("boulder", B, 14, { minD: 2.6, scaleMin: 0.55, scaleMax: 1.0, filter: dryLand });
    scatter("tree", B, 10, { minD: 3.4, scaleMin: 0.8, scaleMax: 1.1, filter: dryLand });
  } else if (B === "crater") {
    scatter("spire", B, 46, { minD: 2.8, scaleMin: 0.7, scaleMax: 1.5 });
    scatter("crystal", B, 30, { minD: 2.4, scaleMin: 0.7, scaleMax: 1.25 });
    scatter("boulder", B, 24, { minD: 2.6, scaleMin: 0.6, scaleMax: 1.15 });
  } else if (B === "lagoon") {
    scatter("palm", B, 40, { minD: 3.0, scaleMin: 0.9, scaleMax: 1.35, filter: dryLand });
    scatter("brainCoral", B, 30, { minD: 2.4, scaleMin: 0.7, scaleMax: 1.3, filter: seaShallow });
    scatter("staghorn", B, 34, { minD: 2.2, scaleMin: 0.7, scaleMax: 1.25, filter: seaShallow });
    scatter("boulder", B, 10, { minD: 2.6, scaleMin: 0.55, scaleMax: 1.0, filter: dryLand });
  } else if (B === "ruins") {
    scatter("column", B, 40, { minD: 3.0, scaleMin: 0.8, scaleMax: 1.3 });
    scatter("obelisk", B, 11, { minD: 6.0, scaleMin: 0.9, scaleMax: 1.15 });
    scatter("boulder", B, 14, { minD: 2.6, scaleMin: 0.55, scaleMax: 1.0 });
    scatter("tree", B, 14, { minD: 3.4, scaleMin: 0.8, scaleMax: 1.15 });
  }

  // Mesa hero props (placed away from stair tops), themed to the active biome
  const heroKind = { savanna: "tree", wetlands: "cypress", crater: "crystal", lagoon: "palm", ruins: "obelisk" }[B] || "tree";
  const mesaHero = {
    mesa_savanna_west: [heroKind, -2.6, -0.8],
    mesa_savanna_east: ["signpost", 0.0, 0.0],
    mesa_wetlands: [heroKind, -1.0, -2.2],
    mesa_crater: [heroKind, 1.0, 1.0],
    mesa_lagoon: [heroKind, -2.0, -0.6],
    mesa_ruins: [heroKind, 0.0, -0.55]
  };
  for (const m of MESAS) {
    const hero = mesaHero[m.id];
    if (!hero) continue;
    const item = addProp(hero[0], B, m.x + hero[1], m.z + hero[2], 1.0, { onMesa: m.id });
    if (hero[0] === "signpost") {
      item.label = "LOOKOUT";
      signposts.push(item);
    }
  }

  // Feeder shrines (colliders) at the original spots
  for (const f of FEEDER_SPOTS) {
    props.push({ kind: "feeder", biome: B, x: f.x, z: f.z, rot: 0, scale: 1, r: COLLIDER_KINDS.feeder, feederId: f.id });
  }

  // Archways + short fence wings
  for (const a0 of ARCHWAY_SPOTS) {
    const a = { ...a0, biome: B };
    const { tx, tz } = trailTangentAt(a.trail, a.x, a.z);
    const lx = -tz;
    const lz = tx;
    const rot = Math.atan2(tx, tz);
    archways.push({ ...a, rot, lx, lz, tx, tz, halfOpen: 1.9 });
    for (const side of [-1, 1]) {
      const px = a.x + lx * 1.9 * side;
      const pz = a.z + lz * 1.9 * side;
      props.push({ kind: "archPost", biome: a.biome, x: px, z: pz, rot, scale: 1, r: 0.32 });
      const segLen = 2.4;
      const cx = a.x + lx * (1.9 + 0.3 + segLen * 0.5) * side;
      const cz = a.z + lz * (1.9 + 0.3 + segLen * 0.5) * side;
      fences.push({ x: cx, z: cz, rot: Math.atan2(lx, lz), len: segLen, biome: a.biome });
    }
    signposts.push({ kind: "signpost", biome: a.biome, x: a.x + lx * 3.2 + tx * 1.4, z: a.z + lz * 3.2 + tz * 1.4, rot, scale: 1, r: 0.18, label: a.label });
  }

  // Junction signposts near spawn, crossroads, and bike/jump sanctuaries
  signposts.push({ kind: "signpost", biome: B, x: 2.6, z: 19.2, rot: 0, scale: 1, r: 0.18, label: "SAFARI" });
  signposts.push({ kind: "signpost", biome: B, x: 2.4, z: 9.8, rot: 0.4, scale: 1, r: 0.18, label: "JUNCTION" });
  signposts.push({ kind: "signpost", biome: B, x: 2.2, z: -0.4, rot: -0.3, scale: 1, r: 0.18, label: "NORTH" });
  signposts.push({ kind: "signpost", biome: B, x: -20.8, z: 24.4, rot: -0.5, scale: 1, r: 0.18, label: "ACRO RAIL" });
  for (const ji of JUMP_ISLANDS) {
    if (ji.sign) {
      signposts.push({ kind: "signpost", biome: B, x: ji.sign.x, z: ji.sign.z, rot: ji.sign.rot || 0, scale: 1, r: 0.18, label: ji.label });
    }
  }
  for (const s of signposts) if (!props.includes(s)) props.push(s);

  // Decor (no colliders): kerbs, pebbles, wildflowers, lotus, reeds, starfish, rubble, ferns
  for (const tr of TRAILS) {
    for (let i = 1; i < tr.samples.length - 1; i += 2) {
      const a = tr.samples[i - 1];
      const b = tr.samples[i + 1];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const tx = (b[0] - a[0]) / L;
      const tz = (b[1] - a[1]) / L;
      for (const side of [-1, 1]) {
        if (rnd() < 0.18) continue;
        const off = 1.62 + rnd() * 0.22;
        const x = tr.samples[i][0] - tz * off * side;
        const z = tr.samples[i][1] + tx * off * side;
        if (isInsideAcroRail(x, z)) continue;
        decor.push({ kind: "kerb", x, z, rot: Math.atan2(tx, tz) + (rnd() - 0.5) * 0.4, scale: 0.75 + rnd() * 0.5 });
      }
      if (rnd() < 0.7) {
        const lat = (rnd() - 0.5) * 2.4;
        decor.push({ kind: "pebble", x: tr.samples[i][0] - tz * lat, z: tr.samples[i][1] + tx * lat, rot: rnd() * 6.28, scale: 0.5 + rnd() * 0.8 });
      }
    }
  }

  const decorScatter = (kind, _biome, count, filter = null, sMin = 0.7, sMax = 1.3) => {
    const biome = ACTIVE_BIOME;
    let placed = 0;
    let tries = 0;
    while (placed < count && tries < count * 25) {
      tries += 1;
      const x = (rnd() * 2 - 1) * (WORLD_HALF - 0.5);
      const z = (rnd() * 2 - 1) * (WORLD_HALF - 0.5);
      if (trailDistance(x, z) < 1.7) continue;
      if (Math.hypot(x - SPAWN.x, z - SPAWN.z) < 2.5) continue;
      if (isInsideAcroRail(x, z)) continue;
      if (nearMesaCliff(x, z, 0.5)) continue;
      if (filter && !filter(x, z)) continue;
      decor.push({ kind, biome, x, z, rot: rnd() * Math.PI * 2, scale: sMin + rnd() * (sMax - sMin), hue: rnd() });
      placed += 1;
    }
  };
  const shoreline = (x, z) => {
    const h = getTerrainHeight(x, z);
    return h < WATER_LEVEL + 0.25 && h > WATER_LEVEL - 0.3;
  };
  if (B === "savanna") {
    decorScatter("flowers", B, 190);
    decorScatter("fern", B, 30);
  } else if (B === "wetlands") {
    decorScatter("reeds", B, 130, shoreline);
    decorScatter("lotus", B, 120, (x, z) => getTerrainHeight(x, z) < WATER_LEVEL - 0.06);
    decorScatter("flowers", B, 50, dryLand);
    decorScatter("fern", B, 60, dryLand);
  } else if (B === "crater") {
    decorScatter("ashRock", B, 110);
  } else if (B === "lagoon") {
    decorScatter("starfish", B, 80, (x, z) => getTerrainHeight(x, z) < WATER_LEVEL + 0.25);
    decorScatter("fern", B, 50, dryLand);
    decorScatter("flowers", B, 30, dryLand);
  } else if (B === "ruins") {
    decorScatter("rubble", B, 100);
    decorScatter("flowers", B, 70);
    decorScatter("fern", B, 30);
  }

  // Border forest wall (outside the walkable bounds, no colliders needed)
  const border = [];
  for (let ring = 0; ring < 3; ring += 1) {
    const inset = WORLD_HALF + 1.4 + ring * 2.4;
    const step = 2.5 + ring * 0.3;
    for (let t = -inset; t <= inset; t += step) {
      const edgePts = [[t, -inset], [t, inset], [-inset, t], [inset, t]];
      for (const [bx, bz] of edgePts) {
        const jx = bx + (rnd() - 0.5) * 1.4;
        const jz = bz + (rnd() - 0.5) * 1.4;
        const biome = B;
        const kind =
          biome === "wetlands" ? (rnd() < 0.8 ? "cypress" : "tree") :
          biome === "crater" ? (rnd() < 0.6 ? "spire" : "boulder") :
          biome === "lagoon" ? (rnd() < 0.7 ? "palm" : "tree") :
          biome === "ruins" ? (rnd() < 0.3 ? "column" : "tree") : "tree";
        border.push({ kind, biome, x: jx, z: jz, rot: rnd() * Math.PI * 2, scale: 1.05 + rnd() * 0.5, r: 0, border: true });
      }
    }
  }

  const colliders = [];
  for (const p of props) if (p.r > 0) colliders.push({ type: "circle", x: p.x, z: p.z, r: p.r });
  for (const f of fences) colliders.push({ type: "box", x: f.x, z: f.z, rot: f.rot, hw: 0.14, hd: f.len * 0.5 });
  for (const mp of MAGMA_POOLS) colliders.push({ type: "circle", x: mp.x, z: mp.z, r: mp.r * 0.92 });

  return { props, decor, fences, archways, signposts, border, colliders, biome: B, magmaPools: MAGMA_POOLS.slice() };
}

/* Switch the whole reserve to one biome. Crater magma pools are placed procedurally
   (seeded) only where they cannot touch trails, patches, rails, ramps, ledges, stairs or feeders. */
export function setActiveBiome(biomeId) {
  ACTIVE_BIOME = BIOME_PROFILES[biomeId] ? biomeId : "savanna";
  ACTIVE_PROFILE = BIOME_PROFILES[ACTIVE_BIOME];
  MAGMA_POOLS = [];
  if (ACTIVE_PROFILE.magma) {
    const rnd = mulberry32(7331);
    const pools = [];
    for (let gx = -40; gx <= 40; gx += 3.2) {
      for (let gz = -40; gz <= 40; gz += 3.2) {
        const x = gx + (rnd() - 0.5) * 2;
        const z = gz + (rnd() - 0.5) * 2;
        const r = 1.3 + rnd() * 0.8;
        if (isReserved(x, z, r + 1.2)) continue;
        if (onMesaTop(x, z, -r - 1.5) || nearMesaCliff(x, z, r + 1.8)) continue;
        if (pools.some((p) => Math.hypot(p.x - x, p.z - z) < 10)) continue;
        pools.push({ id: `magma_${pools.length}`, x, z, r });
      }
    }
    MAGMA_POOLS = pools.slice(0, 10);
  }
  return ACTIVE_BIOME;
}

/* ------------------------------------------------------------------------- */
/* Colliders                                                                 */
/* ------------------------------------------------------------------------- */

export function buildColliderIndex(colliders, cell = 4) {
  const grid = new Map();
  const key = (ix, iz) => `${ix},${iz}`;
  for (const c of colliders) {
    const ext = c.type === "circle" ? c.r : Math.hypot(c.hw, c.hd);
    const x0 = Math.floor((c.x - ext) / cell);
    const x1 = Math.floor((c.x + ext) / cell);
    const z0 = Math.floor((c.z - ext) / cell);
    const z1 = Math.floor((c.z + ext) / cell);
    for (let ix = x0; ix <= x1; ix += 1) {
      for (let iz = z0; iz <= z1; iz += 1) {
        const k = key(ix, iz);
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k).push(c);
      }
    }
  }
  return {
    hits(x, z, r = PLAYER_RADIUS) {
      const list = grid.get(key(Math.floor(x / cell), Math.floor(z / cell)));
      if (!list) return false;
      for (const c of list) {
        if (c.type === "circle") {
          if (Math.hypot(x - c.x, z - c.z) < c.r + r) return true;
        } else {
          const cs = Math.cos(c.rot);
          const sn = Math.sin(c.rot);
          const rx = x - c.x;
          const rz = z - c.z;
          const lx = rx * cs - rz * sn;
          const lz = rx * sn + rz * cs;
          const qx = Math.max(Math.abs(lx) - c.hw, 0);
          const qz = Math.max(Math.abs(lz) - c.hd, 0);
          if (Math.hypot(qx, qz) < r) return true;
        }
      }
      return false;
    }
  };
}

/* ------------------------------------------------------------------------- */
/* Movement rule evaluator (shared by the game and the Node reachability test) */
/* ------------------------------------------------------------------------- */

export function evaluateMove(px, pz, nx, nz, bikeMode, colliderIndex = null, jumpState = null) {
  if (nx < -WORLD_HALF || nx > WORLD_HALF || nz < -WORLD_HALF || nz > WORLD_HALF) {
    return { ok: false, reason: "bounds" };
  }
  for (const r of ACRO_RAILS) {
    if (inBox(nx, nz, r) && bikeMode !== "acro") return { ok: false, reason: "rail" };
    // Enclave cliff perimeter: cannot climb onto an Acro island except via its balance rail on Acro Bike
    const dp = Math.hypot(px - r.enclaveCenter.x, pz - r.enclaveCenter.z);
    const dn = Math.hypot(nx - r.enclaveCenter.x, nz - r.enclaveCenter.z);
    if (dp > r.enclaveCenter.r + 0.02 && dn < dp && dn <= r.enclaveCenter.r + 0.25) {
      if (!inBox(px, pz, r) && !inBox(nx, nz, r)) {
        return { ok: false, reason: "rail" };
      }
      if (bikeMode !== "acro") return { ok: false, reason: "rail" };
    }
  }
  let machRampSafe = false;
  for (const s of MACH_SLOPES) {
    const pOnRamp = onMachRampDeck(s, px, pz, 0.14);
    const nOnRamp = onMachRampDeck(s, nx, nz, 0.14);
    const dp = Math.hypot(px - s.enclaveCenter.x, pz - s.enclaveCenter.z);
    const dn = Math.hypot(nx - s.enclaveCenter.x, nz - s.enclaveCenter.z);
    // Block climbing up the Mach ramp corridor (including its outer side shoulders) without Mach Bike
    if (onMachRampDeck(s, nx, nz, 0.52) && dn > s.enclaveCenter.r - 0.35) {
      const climbingUp = s.climbDirZ > 0 ? nz > pz : nz < pz;
      if (climbingUp && bikeMode !== "mach") return { ok: false, reason: "slope" };
    }
    // Enclave cliff perimeter: cannot climb onto a Mach plateau from outside except up the Mach ramp on Mach Bike
    if (dp > s.enclaveCenter.r + 0.02 && dn < dp && dn <= s.enclaveCenter.r + 0.28) {
      if (!nOnRamp || bikeMode !== "mach") {
        return { ok: false, reason: "slope" };
      }
    }
    // Smooth corridor passage anywhere along the mud ramp deck (up on Mach Bike, or down on any mode)
    if (pOnRamp && nOnRamp) {
      const climbingUp = s.climbDirZ > 0 ? nz > pz : nz < pz;
      if (!climbingUp || bikeMode === "mach") machRampSafe = true;
    }
  }

  // Jump-only sanctuaries & stepping stones: strict perimeter cliff check (prevents diagonal switchbacking)
  let jumpCliffHopDown = false;
  for (const ji of JUMP_ISLANDS) {
    const checkCircle = (cx, cz, cr, rise) => {
      const dp = Math.hypot(px - cx, pz - cz);
      const dn = Math.hypot(nx - cx, nz - cz);
      if (dp > cr + 0.02 && dn < dp && dn <= cr + 0.24) {
        if (jumpState && jumpState.airborne) {
          if (ji.mode === "acro_jump" && bikeMode !== "acro") return { blocked: true, reason: "acro_jump" };
          const requiredY = getBaseTerrainHeight(nx, nz) + rise - 0.12;
          if (jumpState.playerY >= requiredY) return { vaulted: true };
        }
        return { blocked: true, reason: ji.mode === "acro_jump" ? "acro_jump" : "jump" };
      }
      if (dn > dp && dp <= cr + 0.2 && dn > cr - 0.15) {
        return { hopDown: true };
      }
      return null;
    };
    let res = checkCircle(ji.x, ji.z, ji.r, ji.h);
    if (!res) {
      for (const st of ji.stones) {
        res = checkCircle(st.x, st.z, st.r, st.h);
        if (res) break;
      }
    }
    if (res?.blocked) return { ok: false, reason: res.reason };
    if (res?.hopDown) jumpCliffHopDown = true;
    if (res?.vaulted) {
      if (colliderIndex && colliderIndex.hits(nx, nz, PLAYER_RADIUS)) return { ok: false, reason: "collide" };
      return { ok: true, ledgeHop: false };
    }
  }

  let ledgeZone = false;
  let ledgeHop = false;
  for (const l of LEDGES) {
    const P = ledgeLocal(l, px, pz);
    const Q = ledgeLocal(l, nx, nz);
    const bandP = Math.abs(P.d) < 0.6 && P.s > -0.3 && P.s < l.len + 0.3;
    const bandQ = Math.abs(Q.d) < 0.6 && Q.s > -0.3 && Q.s < l.len + 0.3;
    if (!bandP && !bandQ) continue;
    ledgeZone = true;
    if (Q.d < P.d && P.d >= -0.05 && Q.d < 0.3 && Q.s >= -0.05 && Q.s <= l.len + 0.05) {
      return { ok: false, reason: "ledge" };
    }
    if (P.d < 0 && Q.d >= 0 && Q.s >= 0 && Q.s <= l.len) ledgeHop = true;
  }

  if (colliderIndex && colliderIndex.hits(nx, nz, PLAYER_RADIUS)) return { ok: false, reason: "collide" };

  if (!ledgeZone && !isInsideAcroRail(px, pz) && !isInsideAcroRail(nx, nz)) {
    const dist = Math.hypot(nx - px, nz - pz);
    if (dist > 1e-5) {
      const prevH = getWalkHeight(px, pz);
      const nextH = getWalkHeight(nx, nz);
      const dh = nextH - prevH;
      const grad = Math.abs(dh) / dist;
      if (grad > MAX_WALK_GRADIENT) {
        if (machRampSafe) return { ok: true, ledgeHop };
        // 1. Carved stone staircases on Mesas
        let stairSafe = false;
        for (const sb of STAIR_BOXES) {
          const ap = (px - sb.topX) * sb.dirX + (pz - sb.topZ) * sb.dirZ;
          const lp = Math.abs((px - sb.topX) * -sb.dirZ + (pz - sb.topZ) * sb.dirX);
          const an = (nx - sb.topX) * sb.dirX + (nz - sb.topZ) * sb.dirZ;
          const ln = Math.abs((nx - sb.topX) * -sb.dirZ + (nz - sb.topZ) * sb.dirX);
          const pIn = ap >= -0.5 && ap <= sb.len + 0.5 && lp <= sb.halfW + 0.28;
          const nIn = an >= -0.5 && an <= sb.len + 0.5 && ln <= sb.halfW + 0.28;
          if ((pIn && nIn) || (pIn && dh <= 0.28)) {
            stairSafe = true;
            break;
          }
        }
        if (stairSafe) return { ok: true, ledgeHop };

        // 2. Hopping down off a Jump Island or Acro Enclave cliff
        if (jumpCliffHopDown && dh < 0) {
          return { ok: true, ledgeHop: !jumpState?.airborne };
        }
        for (const r of ACRO_RAILS) {
          const dp = Math.hypot(px - r.enclaveCenter.x, pz - r.enclaveCenter.z);
          const dn = Math.hypot(nx - r.enclaveCenter.x, nz - r.enclaveCenter.z);
          if (dn > dp && dp <= r.enclaveCenter.r + 0.25 && dh < 0) {
            return { ok: true, ledgeHop: !jumpState?.airborne };
          }
        }

        return { ok: false, reason: "cliff" };
      }
    }
  }
  return { ok: true, ledgeHop };
}
