// Pure Math Tabletop Diorama Maps for DEFEND! (ZERO Three.js, ZERO DOM, ZERO Emojis, ZERO SVG).
// 7 Unique Class Battlefields (3A-4C) + Grand Academy Courtyard (staff), each with:
// - Sculpted multi-tier terrain heightfield & 8-layer splat weights
// - Catmull-Rom road lanes & airborne Saucer Drone path
// - Road choke pads (Brick Walls) & Tower pads (including high-ground tactical pads)
// - 9 Citadel Relic Pedestals ringing the Class Citadel courtyard
// - Deterministic world dressing layout (trees, bamboo, windmills, crystals, ruins, bridges, lanterns)

export const MAP_HALF_X = 17;
export const MAP_HALF_Z = 12;
export const WATER_LEVEL = -0.22;

export const CLASS_TO_MAP_ID = {
  "3A": "river_valley",
  "3B": "ember_pass",
  "3C": "bamboo_grove",
  "3D": "crystal_cavern",
  "4A": "windmill_highlands",
  "4B": "clockwork_ruins",
  "4C": "starlight_ridge",
  staff: "academy_courtyard"
};

function smoothstep(e0, e1, x) {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

function mulberry32(seed) {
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

export function fbm2(x, z, octaves = 3) {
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

function roundedRectSdf(x, z, cx, cz, hw, hd, rr = 0.7) {
  const qx = Math.abs(x - cx) - (hw - rr);
  const qz = Math.abs(z - cz) - (hd - rr);
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - rr;
}

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

function sampleSpline(pts, step = 0.65) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i += 1) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const segLen = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const n = Math.max(3, Math.ceil(segLen / step));
    for (let k = 0; k < n; k += 1) {
      const t = k / n;
      out.push([catmull(p0[0], p1[0], p2[0], p3[0], t), catmull(p0[1], p1[1], p2[1], p3[1], t)]);
    }
  }
  out.push(pts[pts.length - 1].slice());
  return out;
}

function distToPolyline(x, z, pts) {
  let best = 1e9;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const ax = pts[i][0];
    const az = pts[i][1];
    const bx = pts[i + 1][0];
    const bz = pts[i + 1][1];
    const dx = bx - ax;
    const dz = bz - az;
    const len2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / len2));
    const d = Math.hypot(x - (ax + dx * t), z - (az + dz * t));
    if (d < best) best = d;
  }
  return best;
}

function makeRelicPedestals(citadelX, citadelZ) {
  const coords = [
    [citadelX - 2.3, citadelZ - 4.7],
    [citadelX - 0.5, citadelZ - 5.2],
    [citadelX + 1.5, citadelZ - 4.7],
    [citadelX + 2.6, citadelZ - 2.8],
    [citadelX + 2.9, citadelZ],
    [citadelX + 2.6, citadelZ + 2.8],
    [citadelX + 1.5, citadelZ + 4.7],
    [citadelX - 0.5, citadelZ + 5.2],
    [citadelX - 2.3, citadelZ + 4.7]
  ];
  return coords.map(([x, z], idx) => ({
    id: `relic_${idx + 1}`,
    x,
    z,
    kind: "relic",
    label: `Relic Pedestal ${idx + 1}`
  }));
}

const RAW_MAPS = {
  river_valley: {
    id: "river_valley",
    className: "3A",
    name: "Twin-Bridge River Valley",
    theme: "day_meadow",
    bannerColor: "#38bdf8",
    bannerHex: 0x38bdf8,
    skyHex: 0x9cd8ff,
    fogHex: 0xbfe7ff,
    fogDensity: 0.0085,
    sunColor: 0xfff4cf,
    hemiSky: 0xdbeafe,
    hemiGround: 0x2e6437,
    isNight: false,
    hasWater: true,
    hasMagma: false,
    citadel: { x: 12.2, z: 0 },
    spawnGates: [
      { x: -14.2, z: -4.2 },
      { x: -14.2, z: 4.2 }
    ],
    laneControls: [
      [[-14.2, -4.2], [-9.5, -4.2], [-4.5, -4.2], [0, -4.2], [4.5, -4.0], [8.5, -1.8], [12.2, 0]],
      [[-14.2, 4.2], [-9.5, 4.2], [-4.5, 4.2], [0, 4.2], [4.5, 4.0], [8.5, 1.8], [12.2, 0]]
    ],
    riverX: 0,
    riverWidth: 2.3,
    bridges: [
      { x: 0, z: -4.2, len: 4.4, width: 2.3, style: "stone" },
      { x: 0, z: 4.2, len: 4.4, width: 2.3, style: "stone" }
    ],
    plateaus: [
      { x: -6.5, z: -8.6, hw: 3.2, hd: 2.0, h: 1.05 },
      { x: -6.5, z: 8.6, hw: 3.2, hd: 2.0, h: 1.05 },
      { x: 6.2, z: -7.8, hw: 3.0, hd: 2.1, h: 1.1 },
      { x: 6.2, z: 7.8, hw: 3.0, hd: 2.1, h: 1.1 }
    ],
    pads: [
      { id: "pad_1", x: 0, z: -4.2, kind: "road", highGround: false, laneIndex: 0 },
      { id: "pad_2", x: 0, z: 4.2, kind: "road", highGround: false, laneIndex: 1 },
      { id: "pad_3", x: 9.2, z: 0, kind: "road", highGround: false, laneIndex: 0 },
      { id: "pad_4", x: -7.5, z: -1.3, kind: "tower", highGround: false },
      { id: "pad_5", x: -7.5, z: 1.3, kind: "tower", highGround: false },
      { id: "pad_6", x: -3.2, z: -7.4, kind: "tower", highGround: true },
      { id: "pad_7", x: -3.2, z: 7.4, kind: "tower", highGround: true },
      { id: "pad_8", x: 3.4, z: -1.2, kind: "tower", highGround: false },
      { id: "pad_9", x: 3.4, z: 1.2, kind: "tower", highGround: false },
      { id: "pad_10", x: 6.4, z: -6.6, kind: "tower", highGround: true },
      { id: "pad_11", x: 6.4, z: 6.6, kind: "tower", highGround: true }
    ],
    modifier: {
      id: "twin_bridges",
      title: "Twin-Bridge Choke",
      desc: "Arched stone bridges funnel ground robots while Saucer Drones fly over the river."
    },
    dressStyle: "meadow"
  },

  ember_pass: {
    id: "ember_pass",
    className: "3B",
    name: "Mount Ember Pass",
    theme: "volcanic",
    bannerColor: "#f97316",
    bannerHex: 0xf97316,
    skyHex: 0xfdba74,
    fogHex: 0x7c2d12,
    fogDensity: 0.011,
    sunColor: 0xffedd5,
    hemiSky: 0xfed7aa,
    hemiGround: 0x3b1d12,
    isNight: false,
    hasWater: false,
    hasMagma: true,
    citadel: { x: 12.4, z: 0 },
    spawnGates: [{ x: -14.2, z: 0 }],
    laneControls: [
      [[-14.2, 0], [-10.0, -4.6], [-4.5, -5.8], [0, -5.5], [4.5, -4.8], [8.5, -2.0], [12.2, 0]],
      [[-14.2, 0], [-10.0, 4.6], [-4.5, 5.8], [0, 5.5], [4.5, 4.8], [8.5, 2.0], [12.2, 0]]
    ],
    magmaZones: [
      { x: -1.5, z: -1.2, r: 2.0 },
      { x: 2.2, z: 1.4, r: 1.8 },
      { x: -11.5, z: -8.2, r: 1.7 }
    ],
    plateaus: [
      { x: 0, z: 0, hw: 5.2, hd: 3.1, h: 1.65 },
      { x: 5.5, z: -8.5, hw: 3.2, hd: 2.1, h: 1.3 },
      { x: 5.5, z: 8.5, hw: 3.2, hd: 2.1, h: 1.3 }
    ],
    pads: [
      { id: "pad_1", x: -4.5, z: -5.8, kind: "road", highGround: false, laneIndex: 0 },
      { id: "pad_2", x: -4.5, z: 5.8, kind: "road", highGround: false, laneIndex: 1 },
      { id: "pad_3", x: 9.0, z: 0, kind: "road", highGround: false, laneIndex: 0 },
      { id: "pad_4", x: -3.2, z: -1.3, kind: "tower", highGround: true },
      { id: "pad_5", x: -3.2, z: 1.3, kind: "tower", highGround: true },
      { id: "pad_6", x: 0.4, z: -2.0, kind: "tower", highGround: true },
      { id: "pad_7", x: 0.4, z: 2.0, kind: "tower", highGround: true },
      { id: "pad_8", x: 3.4, z: -1.2, kind: "tower", highGround: true },
      { id: "pad_9", x: 3.4, z: 1.2, kind: "tower", highGround: true },
      { id: "pad_10", x: 5.5, z: -8.1, kind: "tower", highGround: true },
      { id: "pad_11", x: 5.5, z: 8.1, kind: "tower", highGround: true }
    ],
    modifier: {
      id: "high_ground_range",
      title: "High-Ground Vantage (+25% Range)",
      desc: "Towers on Mount Ember high-ground ridge pads gain +25% attack range.",
      rangeMult: 1.25
    },
    dressStyle: "volcanic"
  },

  bamboo_grove: {
    id: "bamboo_grove",
    className: "3C",
    name: "Whispering Bamboo Grove",
    theme: "forest",
    bannerColor: "#22c55e",
    bannerHex: 0x22c55e,
    skyHex: 0xbbf7d0,
    fogHex: 0x99f6e4,
    fogDensity: 0.0095,
    sunColor: 0xfef9c3,
    hemiSky: 0xdcfce7,
    hemiGround: 0x1e4620,
    isNight: false,
    hasWater: true,
    hasMagma: false,
    citadel: { x: 12.2, z: 0 },
    spawnGates: [{ x: -14.2, z: 2.5 }],
    laneControls: [
      [[-14.2, 2.5], [-9.5, -4.5], [-4.2, 4.2], [1.0, -4.2], [6.2, 2.8], [12.2, 0]]
    ],
    pools: [
      { x: -9.5, z: 5.8, r: 2.3 },
      { x: 1.5, z: 6.4, r: 2.5 }
    ],
    plateaus: [
      { x: -6.8, z: -8.5, hw: 4.5, hd: 2.0, h: 0.95 },
      { x: 4.5, z: -8.4, hw: 4.2, hd: 2.1, h: 1.25 }
    ],
    pads: [
      { id: "pad_1", x: -9.5, z: -4.5, kind: "road", highGround: false, laneIndex: 0 },
      { id: "pad_2", x: -4.2, z: 4.2, kind: "road", highGround: false, laneIndex: 0 },
      { id: "pad_3", x: 6.2, z: 2.8, kind: "road", highGround: false, laneIndex: 0 },
      { id: "pad_4", x: -10.8, z: -0.8, kind: "tower", highGround: false },
      { id: "pad_5", x: -6.8, z: -0.6, kind: "tower", highGround: false },
      { id: "pad_6", x: -6.8, z: -7.5, kind: "tower", highGround: true },
      { id: "pad_7", x: -1.6, z: 0.2, kind: "tower", highGround: false },
      { id: "pad_8", x: 1.2, z: -0.8, kind: "tower", highGround: false },
      { id: "pad_9", x: 4.2, z: -7.4, kind: "tower", highGround: true },
      { id: "pad_10", x: 4.6, z: -0.5, kind: "tower", highGround: false },
      { id: "pad_11", x: 7.4, z: 6.2, kind: "tower", highGround: false }
    ],
    modifier: {
      id: "bamboo_scout_slow",
      title: "Dense Bamboo (-20% Scout Speed)",
      desc: "Swaying bamboo groves entangle fast Sprocket Scouts, slowing them by 20%.",
      scoutSpeedMult: 0.8
    },
    dressStyle: "bamboo"
  },

  crystal_cavern: {
    id: "crystal_cavern",
    className: "3D",
    name: "Crystal Cavern Terrace",
    theme: "cavern",
    bannerColor: "#2dd4bf",
    bannerHex: 0x2dd4bf,
    skyHex: 0x164e63,
    fogHex: 0x0f172a,
    fogDensity: 0.011,
    sunColor: 0xa5f3fc,
    hemiSky: 0x67e8f9,
    hemiGround: 0x1e293b,
    isNight: true,
    hasWater: true,
    hasMagma: false,
    citadel: { x: 12.2, z: 0 },
    spawnGates: [
      { x: -14.2, z: -4.8 },
      { x: -14.2, z: 4.8 }
    ],
    laneControls: [
      [[-14.2, -4.8], [-8.5, -5.2], [-3.0, -2.5], [2.5, -2.2], [7.8, -1.6], [12.2, 0]],
      [[-14.2, 4.8], [-8.5, 5.2], [-3.0, 2.5], [2.5, 2.2], [7.8, 1.6], [12.2, 0]]
    ],
    pools: [
      { x: -1.5, z: -7.5, r: 2.8 },
      { x: -1.5, z: 7.5, r: 2.8 },
      { x: 4.2, z: 0, r: 1.55 }
    ],
    plateaus: [
      { x: -5.5, z: 0, hw: 2.4, hd: 1.6, h: 1.15 },
      { x: 5.6, z: -7.4, hw: 3.1, hd: 2.0, h: 1.2 },
      { x: 5.6, z: 7.4, hw: 3.1, hd: 2.0, h: 1.2 }
    ],
    pads: [
      { id: "pad_1", x: -8.5, z: -5.2, kind: "road", highGround: false, laneIndex: 0 },
      { id: "pad_2", x: -8.5, z: 5.2, kind: "road", highGround: false, laneIndex: 1 },
      { id: "pad_3", x: 8.6, z: 0, kind: "road", highGround: false, laneIndex: 0 },
      { id: "pad_4", x: -5.5, z: 0, kind: "tower", highGround: true },
      { id: "pad_5", x: -10.5, z: -1.8, kind: "tower", highGround: false },
      { id: "pad_6", x: -10.5, z: 1.8, kind: "tower", highGround: false },
      { id: "pad_7", x: -0.4, z: -4.2, kind: "tower", highGround: false },
      { id: "pad_8", x: -0.4, z: 4.2, kind: "tower", highGround: false },
      { id: "pad_9", x: 1.6, z: 0, kind: "tower", highGround: false },
      { id: "pad_10", x: 5.6, z: -6.8, kind: "tower", highGround: true },
      { id: "pad_11", x: 5.6, z: 6.8, kind: "tower", highGround: true }
    ],
    modifier: {
      id: "crystal_rune_chain",
      title: "Crystal Refraction (+1 Rune Chain)",
      desc: "Luminous crystal pools refract Magic Rune bolts to chain-zap +1 extra nearby robot.",
      extraChain: 1,
      chainMult: 0.65
    },
    dressStyle: "crystal"
  },

  windmill_highlands: {
    id: "windmill_highlands",
    className: "4A",
    name: "Sunlit Windmill Highlands",
    theme: "highlands",
    bannerColor: "#facc15",
    bannerHex: 0xfacc15,
    skyHex: 0xa5e3ff,
    fogHex: 0xdbeafe,
    fogDensity: 0.0075,
    sunColor: 0xfff7d6,
    hemiSky: 0xe0f2fe,
    hemiGround: 0x3b7137,
    isNight: false,
    hasWater: false,
    hasMagma: false,
    citadel: { x: 12.2, z: 0 },
    spawnGates: [{ x: -14.2, z: -3.5 }],
    laneControls: [
      [[-14.2, -3.5], [-9.2, -3.5], [-5.2, 4.0], [0.8, 4.0], [4.8, -3.5], [8.8, -1.5], [12.2, 0]]
    ],
    windmills: [
      { x: -7.5, z: -7.8 },
      { x: 0.5, z: -7.8 },
      { x: 4.2, z: 7.8 }
    ],
    plateaus: [
      { x: -7.5, z: -7.8, hw: 2.8, hd: 2.1, h: 1.1 },
      { x: 0.5, z: -7.8, hw: 2.8, hd: 2.1, h: 1.25 },
      { x: 4.2, z: 7.8, hw: 2.8, hd: 2.1, h: 1.1 }
    ],
    pads: [
      { id: "pad_1", x: -9.2, z: -3.5, kind: "road", highGround: false, laneIndex: 0 },
      { id: "pad_2", x: -2.2, z: 4.0, kind: "road", highGround: false, laneIndex: 0 },
      { id: "pad_3", x: 7.2, z: -2.2, kind: "road", highGround: false, laneIndex: 0 },
      { id: "pad_4", x: -11.0, z: 0.8, kind: "tower", highGround: false },
      { id: "pad_5", x: -5.4, z: -0.2, kind: "tower", highGround: false },
      { id: "pad_6", x: -7.4, z: -5.6, kind: "tower", highGround: true },
      { id: "pad_7", x: -2.2, z: 0.2, kind: "tower", highGround: false },
      { id: "pad_8", x: 0.5, z: -5.5, kind: "tower", highGround: true },
      { id: "pad_9", x: 3.4, z: 0.5, kind: "tower", highGround: false },
      { id: "pad_10", x: 4.2, z: 5.5, kind: "tower", highGround: true },
      { id: "pad_11", x: 7.4, z: 3.2, kind: "tower", highGround: false }
    ],
    modifier: {
      id: "windmill_gust",
      title: "Highland Gale Gusts",
      desc: "Rotating windmills trigger periodic wind gusts every 9s that push invaders backward.",
      intervalSec: 9.0,
      pushbackDist: 1.45
    },
    dressStyle: "windmill"
  },

  clockwork_ruins: {
    id: "clockwork_ruins",
    className: "4B",
    name: "Sunken Clockwork Ruins",
    theme: "ruins",
    bannerColor: "#a855f7",
    bannerHex: 0xa855f7,
    skyHex: 0xc4b5fd,
    fogHex: 0x94a3b8,
    fogDensity: 0.009,
    sunColor: 0xfef3c7,
    hemiSky: 0xddd6fe,
    hemiGround: 0x334155,
    isNight: false,
    hasWater: true,
    hasMagma: false,
    citadel: { x: 12.2, z: 0 },
    spawnGates: [
      { x: -14.2, z: -5.0 },
      { x: -14.2, z: 5.0 }
    ],
    laneControls: [
      [[-14.2, -5.0], [-8.5, -5.0], [-3.0, -3.5], [1.2, 0], [5.8, 0], [12.2, 0]],
      [[-14.2, 5.0], [-8.5, 5.0], [-3.0, 3.5], [1.2, 0], [5.8, 0], [12.2, 0]]
    ],
    moatX: 5.4,
    moatWidth: 3.2,
    bridges: [{ x: 5.4, z: 0, len: 5.0, width: 2.5, style: "drawbridge" }],
    plateaus: [
      { x: -7.5, z: 0, hw: 2.5, hd: 1.9, h: 1.15 },
      { x: 1.5, z: -7.2, hw: 3.0, hd: 2.1, h: 1.15 },
      { x: 1.5, z: 7.2, hw: 3.0, hd: 2.1, h: 1.15 }
    ],
    pads: [
      { id: "pad_1", x: 5.4, z: 0, kind: "road", highGround: false, laneIndex: 0 },
      { id: "pad_2", x: -4.5, z: -4.0, kind: "road", highGround: false, laneIndex: 0 },
      { id: "pad_3", x: -4.5, z: 4.0, kind: "road", highGround: false, laneIndex: 1 },
      { id: "pad_4", x: -7.5, z: 0, kind: "tower", highGround: true },
      { id: "pad_5", x: -10.8, z: -1.8, kind: "tower", highGround: false },
      { id: "pad_6", x: -10.8, z: 1.8, kind: "tower", highGround: false },
      { id: "pad_7", x: -0.6, z: -3.2, kind: "tower", highGround: false },
      { id: "pad_8", x: -0.6, z: 3.2, kind: "tower", highGround: false },
      { id: "pad_9", x: 1.5, z: -6.5, kind: "tower", highGround: true },
      { id: "pad_10", x: 1.5, z: 6.5, kind: "tower", highGround: true },
      { id: "pad_11", x: 8.6, z: -3.0, kind: "tower", highGround: false }
    ],
    modifier: {
      id: "drawbridge_choke",
      title: "Drawbridge Funnel (+20% Choke Splash)",
      desc: "Single drawbridge moat funnels all invaders, boosting Bubble & Acorn splash radius by 20% near the bridge.",
      chokeSplashMult: 1.2
    },
    dressStyle: "ruins"
  },

  starlight_ridge: {
    id: "starlight_ridge",
    className: "4C",
    name: "Starlight Observatory Ridge",
    theme: "starlight",
    bannerColor: "#818cf8",
    bannerHex: 0x818cf8,
    skyHex: 0x1e1b4b,
    fogHex: 0x0f172a,
    fogDensity: 0.0105,
    sunColor: 0xc7d2fe,
    hemiSky: 0x818cf8,
    hemiGround: 0x1e1b4b,
    isNight: true,
    hasWater: false,
    hasMagma: false,
    citadel: { x: 12.2, z: 0 },
    spawnGates: [{ x: -14.2, z: 0 }],
    laneControls: [
      [[-14.2, 0], [-10.0, 0], [-5.2, -5.2], [0.5, -5.2], [5.2, 0], [0.5, 5.2], [-4.5, 5.2], [0, 0]],
      [[-14.2, 0], [-9.2, -4.8], [-3.2, -5.2], [2.5, -3.5], [7.8, -1.2], [12.2, 0]]
    ],
    plateaus: [
      { x: -1.8, z: -0.2, hw: 3.4, hd: 2.3, h: 1.45 },
      { x: 5.5, z: -7.8, hw: 3.0, hd: 2.0, h: 1.3 },
      { x: 5.5, z: 7.8, hw: 3.0, hd: 2.0, h: 1.3 }
    ],
    pads: [
      { id: "pad_1", x: -9.8, z: 0, kind: "road", highGround: false, laneIndex: 0 },
      { id: "pad_2", x: 5.2, z: 0, kind: "road", highGround: false, laneIndex: 0 },
      { id: "pad_3", x: 8.6, z: -0.5, kind: "road", highGround: false, laneIndex: 1 },
      { id: "pad_4", x: -3.0, z: -1.2, kind: "tower", highGround: true },
      { id: "pad_5", x: -3.0, z: 1.2, kind: "tower", highGround: true },
      { id: "pad_6", x: 0.2, z: -1.4, kind: "tower", highGround: true },
      { id: "pad_7", x: 0.2, z: 1.4, kind: "tower", highGround: true },
      { id: "pad_8", x: -6.8, z: -4.2, kind: "tower", highGround: false },
      { id: "pad_9", x: -6.8, z: 4.2, kind: "tower", highGround: false },
      { id: "pad_10", x: 5.5, z: -7.2, kind: "tower", highGround: true },
      { id: "pad_11", x: 5.5, z: 7.2, kind: "tower", highGround: true }
    ],
    modifier: {
      id: "starlight_starfall",
      title: "Observatory Starfall",
      desc: "Every 6.5s, each Magic Rune calls down a glowing 3D starfall blast onto clustered invaders.",
      intervalSec: 6.5,
      baseDamage: 42,
      radius: 2.5
    },
    dressStyle: "starlight"
  },

  academy_courtyard: {
    id: "academy_courtyard",
    className: "staff",
    name: "Grand Academy Courtyard",
    theme: "courtyard",
    bannerColor: "#f43f5e",
    bannerHex: 0xf43f5e,
    skyHex: 0xbae6fd,
    fogHex: 0xe0f2fe,
    fogDensity: 0.0075,
    sunColor: 0xfff4cf,
    hemiSky: 0xe0f2fe,
    hemiGround: 0x365314,
    isNight: false,
    hasWater: true,
    hasMagma: false,
    citadel: { x: 12.2, z: 0 },
    spawnGates: [
      { x: -14.2, z: -4.2 },
      { x: -14.2, z: 4.2 }
    ],
    laneControls: [
      [[-14.2, -4.2], [-8.5, -4.2], [-2.5, -4.2], [2.5, -4.0], [7.8, -1.8], [12.2, 0]],
      [[-14.2, 4.2], [-8.5, 4.2], [-2.5, 4.2], [2.5, 4.0], [7.8, 1.8], [12.2, 0]]
    ],
    riverX: -1.2,
    riverWidth: 2.2,
    bridges: [
      { x: -1.2, z: -4.2, len: 4.2, width: 2.3, style: "stone" },
      { x: -1.2, z: 4.2, len: 4.2, width: 2.3, style: "stone" }
    ],
    plateaus: [
      { x: 3.4, z: 0, hw: 2.6, hd: 2.0, h: 1.4 },
      { x: -6.8, z: -8.2, hw: 3.0, hd: 2.0, h: 1.1 },
      { x: -6.8, z: 8.2, hw: 3.0, hd: 2.0, h: 1.1 }
    ],
    pads: [
      { id: "pad_1", x: -1.2, z: -4.2, kind: "road", highGround: false, laneIndex: 0 },
      { id: "pad_2", x: -1.2, z: 4.2, kind: "road", highGround: false, laneIndex: 1 },
      { id: "pad_3", x: 9.0, z: 0, kind: "road", highGround: false, laneIndex: 0 },
      { id: "pad_4", x: 3.4, z: -1.1, kind: "tower", highGround: true },
      { id: "pad_5", x: 3.4, z: 1.1, kind: "tower", highGround: true },
      { id: "pad_6", x: -6.8, z: -7.5, kind: "tower", highGround: true },
      { id: "pad_7", x: -6.8, z: 7.5, kind: "tower", highGround: true },
      { id: "pad_8", x: -6.5, z: -1.2, kind: "tower", highGround: false },
      { id: "pad_9", x: -6.5, z: 1.2, kind: "tower", highGround: false },
      { id: "pad_10", x: 6.2, z: -5.4, kind: "tower", highGround: false },
      { id: "pad_11", x: 6.2, z: 5.4, kind: "tower", highGround: false }
    ],
    modifier: {
      id: "high_ground_range",
      title: "Academy Bastion (+25% High Ground)",
      desc: "Teacher Sandbox combining Twin River Bridges with +25% range on central bastion pads.",
      rangeMult: 1.25
    },
    dressStyle: "courtyard"
  }
};

// Fix Starlight Ridge lane 0 to cleanly reach Citadel on the winding loop
RAW_MAPS.starlight_ridge.laneControls[0] = [
  [-14.2, 0],
  [-9.8, 0],
  [-5.2, -5.2],
  [1.0, -5.2],
  [5.2, 0],
  [8.6, 0],
  [12.2, 0]
];
RAW_MAPS.starlight_ridge.laneControls[1] = [
  [-14.2, 0],
  [-9.8, 0],
  [-5.2, 5.2],
  [1.0, 5.2],
  [5.2, 0],
  [8.6, 0],
  [12.2, 0]
];

export const DEFEND_MAPS = {};
for (const [id, raw] of Object.entries(RAW_MAPS)) {
  const lanes = raw.laneControls.map((ctrl) => sampleSpline(ctrl, 0.55));
  const airLane = sampleSpline([[-14.4, 0], [-4.5, 0], [4.5, 0], [12.2, 0]], 0.75);
  const relicPedestals = makeRelicPedestals(raw.citadel.x, raw.citadel.z);
  const padsById = Object.fromEntries(raw.pads.map((p) => [p.id, p]));
  const pedestalsById = Object.fromEntries(relicPedestals.map((p) => [p.id, p]));
  DEFEND_MAPS[id] = {
    ...raw,
    lanes,
    airLane,
    relicPedestals,
    padsById,
    pedestalsById
  };
}

export function getMapForClass(className = "4A") {
  const raw = String(className || "").trim();
  const key = raw.toLowerCase() === "staff" ? "staff" : raw.toUpperCase();
  const mapId = CLASS_TO_MAP_ID[key] || "windmill_highlands";
  return DEFEND_MAPS[mapId];
}

export function getMapById(mapId) {
  return DEFEND_MAPS[mapId] || DEFEND_MAPS.windmill_highlands;
}

function isOnBridge(map, x, z) {
  if (!map.bridges) return false;
  for (const b of map.bridges) {
    if (Math.abs(x - b.x) <= b.len * 0.5 + 0.15 && Math.abs(z - b.z) <= b.width * 0.5 + 0.15) {
      return b;
    }
  }
  return false;
}

export function getMapRoadDist(mapId, x, z) {
  const map = getMapById(mapId);
  let d = 1e9;
  for (const lane of map.lanes) {
    const ld = distToPolyline(x, z, lane);
    if (ld < d) d = ld;
  }
  return d;
}

export function getMapHeight(mapId, x, z) {
  const map = getMapById(mapId);
  // Gentle rolling diorama base hills
  let h =
    Math.sin(x * 0.17 + 0.4) * Math.cos(z * 0.19) * 0.16 +
    (fbm2(x * 0.16 + 2.1, z * 0.16 - 1.4, 3) - 0.5) * 0.22;

  // Flatten around Citadel courtyard and spawn gates
  const dCit = Math.hypot(x - map.citadel.x, z - map.citadel.z);
  h *= smoothstep(1.8, 5.4, dCit);

  // Tiered plateaus
  let plateauH = 0;
  for (const pl of map.plateaus || []) {
    const sd = roundedRectSdf(x, z, pl.x, pl.z, pl.hw, pl.hd, 0.7);
    if (sd < 1.8) {
      const w = 1 - smoothstep(-0.22, 0.36, sd);
      plateauH = Math.max(plateauH, pl.h * w);
    }
  }
  h += plateauH;

  // Flatten slightly on road lanes so bots and walls sit crisply
  const roadDist = getMapRoadDist(mapId, x, z);
  if (roadDist < 1.55) {
    const rw = 1 - smoothstep(0.65, 1.55, roadDist);
    h = h * (1 - rw * 0.85);
  }

  // Water basins (river, moat, crystal/bamboo pools)
  let waterDepth = 0;
  if (map.riverX !== undefined) {
    const curveX = map.riverX + Math.sin(z * 0.25) * 0.65;
    const dRiver = Math.abs(x - curveX);
    if (dRiver < map.riverWidth * 0.5 + 1.0) {
      waterDepth = Math.max(waterDepth, (1 - smoothstep(map.riverWidth * 0.28, map.riverWidth * 0.5 + 0.8, dRiver)) * 0.95);
    }
  }
  if (map.moatX !== undefined) {
    const dMoat = Math.abs(x - map.moatX);
    if (dMoat < map.moatWidth * 0.5 + 0.9) {
      waterDepth = Math.max(waterDepth, (1 - smoothstep(map.moatWidth * 0.25, map.moatWidth * 0.5 + 0.85, dMoat)) * 1.0);
    }
  }
  for (const p of map.pools || []) {
    const dp = Math.hypot(x - p.x, z - p.z);
    if (dp < p.r + 0.9) {
      waterDepth = Math.max(waterDepth, (1 - smoothstep(p.r * 0.4, p.r + 0.9, dp)) * 0.88);
    }
  }

  const bridge = isOnBridge(map, x, z);
  if (bridge) {
    const arch = Math.max(0, 1 - Math.pow((x - bridge.x) / (bridge.len * 0.52), 2));
    return Math.max(h, 0.14 + arch * (bridge.style === "drawbridge" ? 0.1 : 0.34));
  }

  if (waterDepth > 0) {
    h -= waterDepth;
  }

  // Magma fissures slightly sunken
  for (const m of map.magmaZones || []) {
    const dm = Math.hypot(x - m.x, z - m.z);
    if (dm < m.r + 0.8) {
      h -= (1 - smoothstep(m.r * 0.45, m.r + 0.8, dm)) * 0.38;
    }
  }

  // Raised lip around build pads so pads never sink
  for (const pad of map.pads) {
    const dp = Math.hypot(x - pad.x, z - pad.z);
    if (dp < 1.15 && !pad.highGround && pad.kind === "tower") {
      const pw = 1 - smoothstep(0.5, 1.15, dp);
      h = Math.max(h, pw * 0.14);
    }
  }

  return h;
}

/**
 * Returns 8-channel splat weights:
 * 0: emerald grass turf, 1: mossy peat, 2: volcanic basalt + magma veins, 3: limestone flagstones + rune mask,
 * 4: cobblestone/dirt road, 5: weathered timber planks, 6: starlit obsidian, 7: triplanar cliff rock.
 */
export function getMapSplatWeights(mapId, x, z) {
  const map = getMapById(mapId);
  const w = [0, 0, 0, 0, 0, 0, 0, 0];
  const h = getMapHeight(mapId, x, z);
  const eps = 0.25;
  const gx = (getMapHeight(mapId, x + eps, z) - getMapHeight(mapId, x - eps, z)) / (2 * eps);
  const gz = (getMapHeight(mapId, x, z + eps) - getMapHeight(mapId, x, z - eps)) / (2 * eps);
  const slope = Math.hypot(gx, gz);
  const roadDist = getMapRoadDist(mapId, x, z);
  const dCit = Math.hypot(x - map.citadel.x, z - map.citadel.z);

  if (map.theme === "volcanic") {
    w[2] = 0.72;
    w[1] = 0.12;
    w[7] = 0.16;
  } else if (map.theme === "forest") {
    w[0] = 0.42;
    w[1] = 0.58;
  } else if (map.theme === "cavern") {
    w[3] = 0.45;
    w[6] = 0.4;
    w[1] = 0.15;
  } else if (map.theme === "starlight") {
    w[6] = 0.68;
    w[3] = 0.32;
  } else if (map.theme === "ruins") {
    w[1] = 0.45;
    w[3] = 0.4;
    w[0] = 0.15;
  } else {
    // day_meadow, highlands, courtyard
    const mossNoise = fbm2(x * 0.22 + 5.1, z * 0.22 - 3.7, 2);
    w[0] = 0.78;
    w[1] = mossNoise * 0.22;
  }

  // Citadel flagstone courtyard
  if (dCit < 5.6) {
    const cw = 1 - smoothstep(3.4, 5.6, dCit);
    w[3] = Math.max(w[3], cw * 1.4);
  }

  // Road surface
  if (roadDist < 1.25) {
    const rw = 1 - smoothstep(0.6, 1.25, roadDist);
    w[4] += rw * 2.2;
  }

  // Bridge timber decking
  if (isOnBridge(map, x, z)) {
    w[5] += 3.0;
  }

  // Steep slopes -> cliff rock
  if (slope > 0.48) {
    w[7] += smoothstep(0.48, 1.15, slope) * 3.5;
  }

  // Submerged riverbed -> mossy peat & stone
  if (h < WATER_LEVEL) {
    w[1] += 1.6;
  }

  let sum = 0;
  for (let i = 0; i < 8; i += 1) sum += w[i];
  if (sum <= 0.0001) return [1, 0, 0, 0, 0, 0, 0, 0];
  for (let i = 0; i < 8; i += 1) w[i] /= sum;
  return w;
}

/**
 * Deterministic prop layout for rich HD-2D tabletop dressing without intersecting roads or pads.
 */
export function generateMapProps(mapId) {
  const map = getMapById(mapId);
  const rand = mulberry32(
    mapId.split("").reduce((acc, ch) => ((acc * 31 + ch.charCodeAt(0)) >>> 0), 1337)
  );

  const isClear = (x, z, minPadDist = 2.0, minRoadDist = 1.65) => {
    if (Math.abs(x) > MAP_HALF_X - 0.9 || Math.abs(z) > MAP_HALF_Z - 0.9) return false;
    if (getMapRoadDist(mapId, x, z) < minRoadDist) return false;
    if (Math.hypot(x - map.citadel.x, z - map.citadel.z) < 5.8) return false;
    for (const p of map.pads) {
      if (Math.hypot(x - p.x, z - p.z) < minPadDist) return false;
    }
    for (const rp of map.relicPedestals) {
      if (Math.hypot(x - rp.x, z - rp.z) < 1.35) return false;
    }
    for (const wm of map.windmills || []) {
      if (Math.hypot(x - wm.x, z - wm.z) < 2.2) return false;
    }
    if (getMapHeight(mapId, x, z) < WATER_LEVEL + 0.05) return false;
    return true;
  };

  const trees = [];
  const bamboos = [];
  const crystals = [];
  const ruins = [];
  const boulders = [];
  const wildflowers = [];
  const pebbles = [];
  const lanterns = [];
  const fences = [];

  const treeTarget = map.dressStyle === "volcanic" || map.dressStyle === "starlight" ? 12 : 24;
  for (let attempt = 0; attempt < 260 && trees.length < treeTarget; attempt += 1) {
    const x = (rand() * 2 - 1) * (MAP_HALF_X - 1.1);
    const z = (rand() * 2 - 1) * (MAP_HALF_Z - 1.1);
    if (!isClear(x, z, 2.05, 1.85)) continue;
    trees.push({ x, z, y: getMapHeight(mapId, x, z), scale: 0.78 + rand() * 0.45, rotY: rand() * Math.PI * 2 });
  }

  if (map.dressStyle === "bamboo" || map.dressStyle === "meadow" || map.dressStyle === "courtyard") {
    const bambooCount = map.dressStyle === "bamboo" ? 42 : 12;
    for (let attempt = 0; attempt < 300 && bamboos.length < bambooCount; attempt += 1) {
      const x = (rand() * 2 - 1) * (MAP_HALF_X - 1.2);
      const z = (rand() * 2 - 1) * (MAP_HALF_Z - 1.2);
      if (!isClear(x, z, 1.55, 1.35)) continue;
      bamboos.push({ x, z, y: getMapHeight(mapId, x, z), scale: 0.85 + rand() * 0.45, rotY: rand() * Math.PI * 2 });
    }
  }

  if (map.dressStyle === "crystal" || map.dressStyle === "starlight") {
    const cryCount = map.dressStyle === "crystal" ? 26 : 14;
    for (let attempt = 0; attempt < 240 && crystals.length < cryCount; attempt += 1) {
      const x = (rand() * 2 - 1) * (MAP_HALF_X - 1.1);
      const z = (rand() * 2 - 1) * (MAP_HALF_Z - 1.1);
      if (!isClear(x, z, 1.65, 1.5)) continue;
      crystals.push({ x, z, y: getMapHeight(mapId, x, z), scale: 0.7 + rand() * 0.65, rotY: rand() * Math.PI * 2 });
    }
  }

  if (map.dressStyle === "ruins" || map.dressStyle === "courtyard" || map.dressStyle === "starlight") {
    const ruinCount = map.dressStyle === "ruins" ? 16 : 6;
    for (let attempt = 0; attempt < 180 && ruins.length < ruinCount; attempt += 1) {
      const x = (rand() * 2 - 1) * (MAP_HALF_X - 1.3);
      const z = (rand() * 2 - 1) * (MAP_HALF_Z - 1.3);
      if (!isClear(x, z, 1.85, 1.7)) continue;
      ruins.push({ x, z, y: getMapHeight(mapId, x, z), scale: 0.8 + rand() * 0.4, rotY: rand() * Math.PI * 2 });
    }
  }

  for (let attempt = 0; attempt < 180 && boulders.length < 22; attempt += 1) {
    const x = (rand() * 2 - 1) * (MAP_HALF_X - 0.8);
    const z = (rand() * 2 - 1) * (MAP_HALF_Z - 0.8);
    if (!isClear(x, z, 1.5, 1.35)) continue;
    boulders.push({ x, z, y: getMapHeight(mapId, x, z), scale: 0.55 + rand() * 0.7, rotY: rand() * Math.PI * 2 });
  }

  for (let attempt = 0; attempt < 360 && wildflowers.length < 75; attempt += 1) {
    const x = (rand() * 2 - 1) * (MAP_HALF_X - 0.6);
    const z = (rand() * 2 - 1) * (MAP_HALF_Z - 0.6);
    if (!isClear(x, z, 1.25, 1.2)) continue;
    wildflowers.push({
      x,
      z,
      y: getMapHeight(mapId, x, z),
      scale: 0.7 + rand() * 0.55,
      rotY: rand() * Math.PI * 2,
      hueIdx: Math.floor(rand() * 4)
    });
  }

  // Scattered kerb pebbles hugging road edges
  for (const lane of map.lanes) {
    for (let i = 1; i < lane.length - 1; i += 2) {
      const [lx, lz] = lane[i];
      const [nx, nz] = lane[Math.min(lane.length - 1, i + 1)];
      const dx = nx - lx;
      const dz = nz - lz;
      const len = Math.hypot(dx, dz) || 1;
      const px = -dz / len;
      const pz = dx / len;
      const side = rand() > 0.5 ? 1 : -1;
      const ox = lx + px * side * (0.98 + rand() * 0.35);
      const oz = lz + pz * side * (0.98 + rand() * 0.35);
      const oy = getMapHeight(mapId, ox, oz);
      if (oy > WATER_LEVEL) {
        pebbles.push({ x: ox, z: oz, y: oy, scale: 0.6 + rand() * 0.6, rotY: rand() * Math.PI * 2 });
      }
    }
  }

  // Stone lanterns along Citadel courtyard & bridges
  for (const g of map.spawnGates) {
    lanterns.push({ x: g.x + 1.1, z: g.z - 1.4, y: getMapHeight(mapId, g.x + 1.1, g.z - 1.4) });
    lanterns.push({ x: g.x + 1.1, z: g.z + 1.4, y: getMapHeight(mapId, g.x + 1.1, g.z + 1.4) });
  }
  lanterns.push({ x: map.citadel.x - 3.6, z: map.citadel.z - 2.2, y: getMapHeight(mapId, map.citadel.x - 3.6, map.citadel.z - 2.2) });
  lanterns.push({ x: map.citadel.x - 3.6, z: map.citadel.z + 2.2, y: getMapHeight(mapId, map.citadel.x - 3.6, map.citadel.z + 2.2) });

  // Perimeter wooden fences along north & south tabletop rim
  for (let fx = -14; fx <= 8; fx += 3.6) {
    for (const fz of [-10.9, 10.9]) {
      if (isClear(fx, fz, 1.4, 1.5)) {
        fences.push({ x: fx, z: fz, y: getMapHeight(mapId, fx, fz), rotY: 0 });
      }
    }
  }

  return {
    trees,
    bamboos,
    crystals,
    ruins,
    boulders,
    wildflowers,
    pebbles,
    lanterns,
    fences
  };
}
