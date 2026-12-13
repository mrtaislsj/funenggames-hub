// Weight-Driven Procedural Animation State Machine for DEFEND! miniatures.
// States: idle -> move -> attack (wind-up -> strike -> follow-through -> recovery) -> hit -> die, blended with
// smooth weights so poses never pop. Zero per-frame allocations.
// - Idle: chest breathing, head scanning, horse ear flicks + tail swish, saucer banking, mandible twitches
// - Locomotion: asymmetric heel-to-toe stride with hip/shoulder counter-rotation, 4-beat equine gallop / trot /
//   walk, distance-locked siege wheel rolling, alternating-tripod insect scuttle, hydraulic mech stomp
// - Secondary motion: damped springs on capes, plumes, rider posting and tails
// - Attacks: telegraphed keyframed combos with glowing weapon trails, bow draw + string vibration,
//   siege recoil (wheels roll backward on the blast), rotary cannon spin-up
// - Hit: directional knockback flinch + brief emissive flash (shared material swap, no material clones)
// - Death: stagger -> drop weapon -> topple inside ground halo -> shrink & sink fade out
// Strictly ZERO Emojis and ZERO SVG.

import { getHitFlashMaterial } from "./defend-materials.js";
import { BASE_H, setBowString } from "./defend-models-troops.js";

const PI = Math.PI;
const TAU = PI * 2;
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (x) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
const mix = (a, b, w) => a + (b - a) * w;
const frac = (x) => x - Math.floor(x);
const approach = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt));

// Flat keyframe arrays [k0, v0, k1, v1, ...] sampled with smoothstep easing.
function kf(keys, k) {
  if (k <= keys[0]) return keys[1];
  for (let i = 2; i < keys.length; i += 2) {
    if (k <= keys[i]) {
      const k0 = keys[i - 2];
      const v0 = keys[i - 1];
      const u = smooth((k - k0) / Math.max(1e-6, keys[i] - k0));
      return v0 + (keys[i + 1] - v0) * u;
    }
  }
  return keys[keys.length - 1];
}

function spring(s, target, dt, k = 70, d = 10) {
  s.v += (target - s.x) * k * dt - s.v * d * dt;
  s.x += s.v * dt;
  return s.x;
}

export function createAnimState(seed = 0) {
  return {
    seed: ((Math.abs(seed) % 997) + 1) * 0.0131,
    moveW: 0,
    atkW: 0,
    idleW: 1,
    gallopW: 0,
    phase: 0,
    qphase: 0,
    dist: 0,
    atkActive: false,
    atkPost: 0,
    postDur: 0.5,
    k: -1,
    kk: 1,
    combo: 0,
    hitT: -1,
    hitEnv: 0,
    flashT: 0,
    vib: 0,
    prevRecoil: 0,
    spinV: 0,
    bank: 0,
    pitch: 0,
    bridge: 0,
    lastPelvisY: 0,
    pelvisVel: 0,
    cape0: { x: 0.3, v: 0 },
    cape1: { x: 0.1, v: 0 },
    plume: { x: 0, v: 0 },
    rider: { x: 0, v: 0 },
    dieT: -1,
    dieDur: 1,
    rootScale0: 1,
    rootY0: 0
  };
}

/* ------------------------------------------------------------------------- */
/* Keyframed attack combos (k: 0-0.28 wind-up, 0.28-0.52 strike,              */
/* 0.52-0.75 follow-through, 0.75-1 recovery; k=0 and k=1 equal guard)        */
/* ------------------------------------------------------------------------- */

const GUARD = {
  slash: { R: [-0.35, -0.1, -0.75, 1.6], L: [-0.45, 0.15, -0.85] },
  slash2h: { R: [-0.6, 0.3, -0.95, 1.5], L: [-0.7, -0.25, -0.9] },
  thrust: { R: [-0.25, -0.05, -1.15, 1.45], L: [-0.85, -0.2, -0.4] },
  lance: { R: [-0.45, -0.12, -1.05, 0], L: [-0.45, 0.15, -0.85] },
  bow: { R: [0.05, -0.1, -0.3, 0], L: [-0.35, 0.1, -0.35] },
  crossbow: { R: [-0.55, 0.15, -1.0, 0], L: [-0.75, -0.35, -0.85] },
  gun: { R: [-0.55, 0.15, -1.0, 0], L: [-0.75, -0.35, -0.85] },
  javelin: { R: [-0.5, -0.2, -1.5, 1.2], L: [-0.45, 0.15, -0.85] },
  sling: { R: [0.15, -0.15, -0.2, 0], L: [0.1, 0.1, -0.3] },
  crank: { R: [-0.3, -0.1, -0.9, 1.4], L: [0.05, 0.1, -0.3] },
  smash: { R: [-0.25, -0.2, -0.5, 0], L: [-0.25, 0.2, -0.5] }
};

const ATK = {
  slash: {
    shRx: [0, -0.35, 0.28, -2.5, 0.4, 0.35, 0.52, 0.6, 0.75, 0.3, 1, -0.35],
    shRz: [0, -0.1, 0.28, -0.35, 0.4, 0.15, 0.52, 0.25, 0.75, 0.0, 1, -0.1],
    elRx: [0, -0.75, 0.28, -1.3, 0.4, -0.15, 0.52, -0.1, 0.75, -0.45, 1, -0.75],
    wrRx: [0, 1.6, 0.28, 1.0, 0.4, 0.7, 0.52, 0.7, 0.75, 1.2, 1, 1.6],
    spY: [0, 0, 0.28, -0.5, 0.4, 0.35, 0.52, 0.5, 0.75, 0.18, 1, 0],
    spX: [0, 0, 0.28, -0.12, 0.4, 0.2, 0.52, 0.26, 0.75, 0.1, 1, 0],
    bodyZ: [0, 0, 0.28, -0.03, 0.4, 0.07, 0.52, 0.08, 0.75, 0.03, 1, 0],
    trail: [0, 0, 0.3, 0, 0.36, 1, 0.58, 1, 0.72, 0, 1, 0]
  },
  bash: {
    shLx: [0, -0.45, 0.28, -0.15, 0.4, -1.45, 0.52, -1.5, 0.75, -0.8, 1, -0.45],
    elLx: [0, -0.85, 0.28, -1.6, 0.4, -0.15, 0.52, -0.1, 0.75, -0.6, 1, -0.85],
    spY: [0, 0, 0.28, 0.45, 0.4, -0.35, 0.52, -0.4, 0.75, -0.12, 1, 0],
    spX: [0, 0, 0.28, -0.05, 0.4, 0.18, 0.52, 0.2, 0.75, 0.06, 1, 0],
    bodyZ: [0, 0, 0.28, -0.04, 0.4, 0.1, 0.52, 0.1, 0.75, 0.04, 1, 0]
  },
  thrust: {
    shRx: [0, -0.25, 0.28, 0.25, 0.4, -1.35, 0.52, -1.45, 0.75, -0.8, 1, -0.25],
    elRx: [0, -1.15, 0.28, -1.7, 0.4, -0.1, 0.52, 0.0, 0.75, -0.6, 1, -1.15],
    wrRx: [0, 1.45, 0.28, 1.6, 0.4, 1.5, 1, 1.45],
    spY: [0, 0, 0.28, -0.4, 0.4, 0.25, 0.52, 0.3, 0.75, 0.1, 1, 0],
    spX: [0, 0, 0.28, -0.08, 0.4, 0.18, 0.52, 0.2, 1, 0],
    bodyZ: [0, 0, 0.28, -0.05, 0.4, 0.12, 0.52, 0.12, 0.75, 0.04, 1, 0],
    trail: [0, 0, 0.32, 0, 0.38, 0.8, 0.55, 0.8, 0.7, 0, 1, 0]
  },
  lance: {
    shRx: [0, -0.45, 0.28, -0.2, 0.4, -0.85, 0.52, -0.9, 0.75, -0.6, 1, -0.45],
    elRx: [0, -1.05, 0.28, -1.35, 0.4, -0.55, 0.52, -0.5, 0.75, -0.8, 1, -1.05],
    spX: [0, 0, 0.28, -0.15, 0.4, 0.3, 0.52, 0.32, 0.75, 0.1, 1, 0],
    spY: [0, 0, 0.28, -0.2, 0.4, 0.1, 1, 0],
    trail: [0, 0, 0.32, 0, 0.38, 0.7, 0.55, 0.7, 0.7, 0, 1, 0]
  },
  bow: {
    draw: [0, 0, 0.22, 1, 0.28, 1, 0.29, 0, 1, 0],
    pelY: [0, 0, 0.1, -0.6, 0.8, -0.6, 1, 0],
    spY: [0, 0, 0.1, -0.35, 0.8, -0.35, 1, 0],
    shLx: [0, -0.35, 0.12, -1.45, 0.8, -1.45, 1, -0.35],
    shLz: [0, 0.1, 0.12, 0.95, 0.8, 0.95, 1, 0.1],
    elLx: [0, -0.35, 0.12, -0.05, 0.8, -0.05, 1, -0.35],
    shRx: [0, 0.05, 0.12, -1.45, 0.8, -1.4, 1, 0.05],
    shRz: [0, -0.1, 0.12, 0.95, 0.8, 0.9, 1, -0.1],
    elRx: [0, -0.3, 0.06, -0.2, 0.22, -2.0, 0.28, -2.0, 0.32, -0.5, 0.6, -0.3, 1, -0.3]
  },
  gun: {
    shRx: [0, -0.55, 0.2, -1.35, 0.28, -1.35, 0.32, -1.6, 0.45, -1.4, 0.75, -0.9, 1, -0.55],
    elRx: [0, -1.0, 0.2, -0.35, 0.28, -0.35, 0.32, -0.55, 0.45, -0.4, 0.75, -1.2, 1, -1.0],
    wrRx: [0, 0, 0.2, 0.1, 0.32, 0.35, 0.45, 0.12, 1, 0],
    shLx: [0, -0.75, 0.2, -1.4, 0.32, -1.55, 0.45, -1.4, 0.75, -0.9, 1, -0.75],
    shLz: [0, -0.35, 0.2, -0.45, 1, -0.35],
    elLx: [0, -0.85, 0.2, -0.6, 0.32, -0.75, 0.45, -0.6, 0.75, -1.3, 1, -0.85],
    spX: [0, 0, 0.28, 0, 0.32, -0.12, 0.45, -0.04, 1, 0],
    bodyZ: [0, 0, 0.28, 0, 0.31, -0.04, 0.5, -0.01, 1, 0]
  },
  javelin: {
    shRx: [0, -0.5, 0.28, -2.6, 0.38, -1.0, 0.5, 0.2, 0.75, 0.0, 1, -0.5],
    shRz: [0, -0.2, 0.28, -0.5, 0.38, -0.1, 1, -0.2],
    elRx: [0, -1.5, 0.28, -0.4, 0.38, -0.1, 0.5, -0.1, 0.75, -0.8, 1, -1.5],
    wrRx: [0, 1.2, 0.28, 1.4, 0.38, 0.9, 1, 1.2],
    spY: [0, 0, 0.28, -0.55, 0.4, 0.4, 0.55, 0.45, 1, 0],
    bodyZ: [0, 0, 0.28, -0.04, 0.4, 0.06, 1, 0]
  },
  sling: {
    shRx: [0, 0.15, 0.1, -2.7, 0.28, -2.7, 0.36, -0.6, 0.5, 0.1, 1, 0.15],
    elRx: [0, -0.2, 0.1, -0.3, 0.36, -0.1, 1, -0.2],
    spY: [0, 0, 0.28, -0.4, 0.38, 0.35, 1, 0]
  },
  crank: {
    shRx: [0, -0.3, 0.28, -2.2, 0.4, -0.2, 0.55, -2.0, 0.7, -0.2, 1, -0.3],
    elRx: [0, -0.9, 0.28, -1.4, 0.4, -0.4, 0.55, -1.3, 0.7, -0.4, 1, -0.9],
    spX: [0, 0, 0.3, -0.05, 0.4, 0.2, 0.55, -0.05, 0.7, 0.2, 1, 0]
  },
  smash: {
    shRx: [0, -0.25, 0.28, -2.6, 0.4, 0.2, 0.52, 0.35, 0.75, 0.1, 1, -0.25],
    elRx: [0, -0.5, 0.28, -1.0, 0.4, -0.1, 0.52, -0.05, 0.75, -0.3, 1, -0.5],
    shLx: [0, -0.25, 0.28, -2.6, 0.4, 0.2, 0.52, 0.35, 0.75, 0.1, 1, -0.25],
    elLx: [0, -0.5, 0.28, -1.0, 0.4, -0.1, 0.52, -0.05, 0.75, -0.3, 1, -0.5],
    spX: [0, 0, 0.28, -0.25, 0.4, 0.35, 0.52, 0.38, 0.75, 0.12, 1, 0],
    bodyZ: [0, 0, 0.28, -0.04, 0.4, 0.08, 1, 0]
  }
};

const RECOIL = {
  scorpion: [0, 0, 0.28, 0, 0.33, -0.09, 0.6, -0.03, 1, 0],
  mangonel: [0, 0, 0.28, 0, 0.36, -0.07, 0.6, -0.02, 1, 0],
  trebuchet: [0, 0, 0.28, 0, 0.42, -0.05, 0.7, -0.01, 1, 0],
  battering_ram: [0, 0, 0.28, 0.04, 0.36, -0.03, 1, 0],
  siege_tower: [0, 0, 1, 0]
};
const RAM_THRUST = [0, 0, 0.28, -0.38, 0.36, 0.24, 0.5, 0.12, 1, 0];
const SCORPION_ELEV = [0, 0, 0.28, -0.2, 0.4, -0.16, 1, 0];
const SCORPION_SLIDE = [0, 0, 0.28, 0, 0.31, -0.1, 0.55, -0.02, 1, 0];
const MANGONEL_ARM = [0, 0, 0.28, -0.1, 0.36, 1.65, 0.45, 1.45, 0.52, 1.55, 0.75, 0.6, 1, 0];
const TREB_ARM = [0, 0, 0.28, -0.12, 0.42, 2.3, 0.55, 1.95, 0.7, 2.15, 1, 0];
const LANCE_PITCH = [0, 0, 0.28, 0.05, 0.4, -0.08, 0.6, -0.06, 1, 0];
const TRAMPLE_PITCH = [0, 0, 0.28, -0.28, 0.4, 0.08, 0.52, 0.05, 0.75, 0, 1, 0];
const SW_LUNGE_X = [0, 0, 0.28, -0.35, 0.38, 0.15, 0.52, 0.1, 1, 0];
const SW_LUNGE_Z = [0, 0, 0.28, -0.06, 0.38, 0.12, 0.52, 0.1, 1, 0];
const SW_MANDIBLE = [0, 0.25, 0.28, 0.75, 0.36, -0.1, 0.5, -0.05, 0.75, 0.3, 1, 0.25];
const SW_TAIL = [0, 0.45, 0.28, 1.2, 0.4, 1.6, 0.6, 0.9, 1, 0.45];
const MECH_PITCH = [0, 0, 0.28, -0.18, 0.32, -0.08, 0.45, -0.14, 1, 0];
const MECH_PODS = [0, 0, 0.28, 0, 0.31, -0.08, 0.5, 0, 1, 0];
const MUZZLE = [0, 0.01, 0.28, 0.01, 0.29, 1.6, 0.4, 0.01, 1, 0.01];
const GALLOP = [0.55, 0.65, 0.0, 0.1];
const TROT = [0, 0.5, 0.5, 0];
const WALK = [0.5, 0, 0.75, 0.25];
const LEG_A = { hip: 0, knee: 0, ankle: 0 };
const LEG_B = { hip: 0, knee: 0, ankle: 0 };

function humanLeg(p, o) {
  if (p < 0.6) {
    const u = p / 0.6;
    o.hip = -0.42 + 0.76 * u;
    o.knee = 0.06 + 0.16 * Math.sin(PI * Math.min(1, u * 2.2));
    o.ankle = u < 0.15 ? -0.28 * (1 - u / 0.15) : u < 0.75 ? 0.1 * ((u - 0.15) / 0.6) : 0.1 + 0.32 * ((u - 0.75) / 0.25);
  } else {
    const u = (p - 0.6) / 0.4;
    const su = smooth(u);
    o.hip = 0.34 - 0.76 * su;
    o.knee = Math.sin(PI * Math.min(1, u * 1.15)) * 1.05;
    o.ankle = 0.42 - 0.7 * su;
  }
}

/* ------------------------------------------------------------------------- */
/* Common state machine step                                                  */
/* ------------------------------------------------------------------------- */

function common(rig, a, f, dt) {
  a.moveW = approach(a.moveW, f.moving ? 1 : 0, 7, dt);
  if (f.strike) {
    a.atkActive = true;
    a.atkPost = 0;
    a.combo += 1;
    a.vib = 1;
  }
  const cd = f.cooldown > 0 ? f.cooldown : 1;
  a.postDur = Math.min(rig.attackPost || 0.55, Math.max(0.28, cd * 0.85));
  let k = -1;
  if (a.atkActive) {
    a.atkPost += dt;
    const u = a.atkPost / a.postDur;
    if (u >= 1) a.atkActive = false;
    else k = 0.28 + 0.72 * u;
  }
  if (k < 0 && f.windup > 0) k = 0.28 * Math.min(1, f.windup);
  a.k = k;
  a.kk = k < 0 ? 1 : k;
  a.atkW = approach(a.atkW, k >= 0 ? 1 : 0, k >= 0 ? 16 : 5, dt);
  a.idleW = (1 - a.moveW) * (1 - a.atkW);
  if (f.hit) {
    a.hitT = 0;
    a.flashT = 0.09;
  }
  if (a.hitT >= 0) {
    a.hitT += dt;
    if (a.hitT > 0.36) a.hitT = -1;
  }
  a.hitEnv = a.hitT >= 0 ? Math.sin((PI * a.hitT) / 0.36) : 0;
  a.vib = Math.max(0, a.vib - dt * 2.5);
}

function setFlash(rig, on) {
  if (Boolean(rig.flashOn) === on || !rig.flashMeshes) return;
  rig.flashOn = on;
  const fm = getHitFlashMaterial();
  for (const m of rig.flashMeshes) m.material = on ? fm : m.userData.baseMat;
}

function updateFlash(rig, a, dt) {
  if (a.flashT > 0) {
    a.flashT -= dt;
    setFlash(rig, a.flashT > 0);
  } else if (rig.flashOn) setFlash(rig, false);
}

export function stepUnitAnimation(root, a, f) {
  const rig = root.userData;
  if (!rig || !rig.kind) return;
  const dt = Math.min(0.05, Math.max(0, f.dt || 0));
  common(rig, a, f, dt);
  switch (rig.kind) {
    case "humanoid":
      animHumanoid(rig, a, f, dt);
      break;
    case "cavalry":
      animCavalry(rig, a, f, dt);
      break;
    case "siege":
      animSiege(rig, a, f, dt);
      break;
    case "swarmer":
      animSwarmer(rig, a, f, dt);
      break;
    case "saucer":
      animSaucer(rig, a, f, dt);
      break;
    case "trooper":
      animHumanoid(rig, a, f, dt);
      animTrooperExtras(rig, a, f);
      break;
    case "mech":
      animMech(rig, a, f, dt);
      break;
    case "boss":
      rig.style = "smash";
      animHumanoid(rig, a, f, dt, 1.8);
      animBossExtras(rig, a, f, dt);
      break;
    default:
      break;
  }
  updateFlash(rig, a, dt);
}

/* ------------------------------------------------------------------------- */
/* Humanoid / biped (infantry, archers, riders, engineers, troopers, bosses)  */
/* ------------------------------------------------------------------------- */

function animHumanoid(h, a, f, dt, heavy = 1) {
  const t = f.t;
  const s = a.seed;
  const mounted = Boolean(h.mounted);
  const mw = mounted ? 0 : a.moveW;
  const aw = a.atkW;
  const kk = a.kk;
  const style = h.style === "slash" && h.twoHanded ? "slash2h" : h.style;
  const atkKey = style === "slash2h" ? "slash" : style === "crossbow" ? "gun" : style;
  const bash = h.hasShield && h.style === "slash" && ((a.atkActive ? a.combo : a.combo + 1) % 3 === 0);
  const K = bash ? ATK.bash : ATK[atkKey] || ATK.slash;
  const melee = atkKey === "slash" || atkKey === "thrust" || atkKey === "smash";

  // Gait (heel-to-toe, distance-locked)
  if (!mounted) a.phase += f.fwd / Math.max(0.2, h.stride || 0.95);
  const p = frac(a.phase);
  humanLeg(p, LEG_A);
  humanLeg(frac(p + 0.5), LEG_B);
  if (!mounted) {
    const sway = Math.sin(t * 0.8 + s) * 0.03;
    const lunge = melee ? aw * (1 - mw) : 0;
    h.hipL.rotation.x = mix(-0.04 + sway, LEG_A.hip, mw) - 0.32 * lunge;
    h.kneeL.rotation.x = mix(0.08, LEG_A.knee, mw) + 0.32 * lunge;
    h.ankleL.rotation.x = mix(-0.04, LEG_A.ankle, mw);
    h.hipR.rotation.x = mix(-0.04 - sway, LEG_B.hip, mw) + 0.22 * lunge;
    h.kneeR.rotation.x = mix(0.08, LEG_B.knee, mw) + 0.18 * lunge;
    h.ankleR.rotation.x = mix(-0.04, LEG_B.ankle, mw);
  }

  // Pelvis bob (two dips per stride), sway & breathing
  const bob = mounted ? 0 : -Math.cos(p * 2 * TAU) * 0.014 * heavy * mw;
  const py = h.pelvisY + bob - (melee ? 0.012 * aw : 0);
  h.pelvis.position.y = py;
  a.pelvisVel = dt > 0 ? (py - a.lastPelvisY) / dt : 0;
  a.lastPelvisY = py;
  let pelY = 0.1 * Math.sin(p * TAU) * mw;
  h.pelvis.rotation.z = 0.035 * Math.sin(p * TAU) * mw;

  // Spine counter-rotation, breathing, forward lean
  let spY = -0.18 * Math.sin(p * TAU) * mw;
  let spX = 0.07 * mw + Math.sin(t * 2.1 + s) * 0.02 * a.idleW + (mounted ? 0.06 : 0);
  let bodyZ = 0;
  h.spine.position.y = h.spineY + Math.sin(t * 2.1 + s) * 0.004 * (1 - mw);

  // Arms: guard + march swing
  const G = GUARD[style] || GUARD.slash;
  let rSx = G.R[0];
  let rSz = G.R[1];
  let rEx = G.R[2];
  let rWx = G.R[3];
  let lSx = G.L[0];
  let lSz = G.L[1];
  let lEx = G.L[2];
  if (!mounted) {
    rSx += LEG_A.hip * 0.25 * mw;
    lSx += LEG_B.hip * (h.hasShield ? 0.1 : 0.45) * mw;
    if (h.hasShield) {
      lSx = mix(lSx, -0.65, mw);
      lEx = mix(lEx, -1.0, mw);
    }
  }
  rSx += Math.sin(t * 1.1 + s) * 0.03 * a.idleW;
  lSx += Math.sin(t * 1.1 + s + 1.3) * 0.03 * a.idleW;

  // Attack combo blend
  let trail = 0;
  let draw = 0;
  if (aw > 0.001) {
    if (K.shRx) rSx = mix(rSx, kf(K.shRx, kk), aw);
    if (K.shRz) rSz = mix(rSz, kf(K.shRz, kk), aw);
    if (K.elRx) rEx = mix(rEx, kf(K.elRx, kk), aw);
    if (K.wrRx) rWx = mix(rWx, kf(K.wrRx, kk), aw);
    if (K.shLx) lSx = mix(lSx, kf(K.shLx, kk), aw);
    if (K.shLz) lSz = mix(lSz, kf(K.shLz, kk), aw);
    if (K.elLx) lEx = mix(lEx, kf(K.elLx, kk), aw);
    if (K.spY) spY += kf(K.spY, kk) * aw;
    if (K.spX) spX += kf(K.spX, kk) * aw;
    if (K.pelY) pelY += kf(K.pelY, kk) * aw;
    if (K.bodyZ) bodyZ += kf(K.bodyZ, kk) * aw;
    if (K.trail) trail = kf(K.trail, kk) * aw;
    if (K.draw) draw = kf(K.draw, kk) * aw;
  }
  if (h.twoHanded && style !== "crossbow" && style !== "gun") {
    lSx = rSx * 0.9 - 0.25;
    lSz = -rSz * 0.8 - 0.25;
    lEx = rEx * 0.85;
  }
  if (f.victory && !mounted) {
    const cheer = Math.abs(Math.sin(t * 6 + s * 7));
    rSx = mix(rSx, -2.7 + cheer * 0.35, 0.85);
    rEx = mix(rEx, -0.25, 0.85);
  }
  if (style === "sling" && a.k >= 0 && a.k < 0.28) h.wrR.rotation.y += dt * 22;
  else if (h.wrR) h.wrR.rotation.y = approach(h.wrR.rotation.y % TAU, 0, 8, dt);

  // Hit flinch (lean back + knockback)
  spX -= 0.32 * a.hitEnv;
  bodyZ -= 0.05 * a.hitEnv;

  h.pelvis.rotation.y = pelY;
  h.spine.rotation.set(spX, spY, 0);
  h.body.position.z = bodyZ;
  const scan = (Math.sin(t * 0.45 + s * 3) * 0.55 + Math.sin(t * 1.35 + s) * 0.12) * a.idleW;
  h.head.rotation.y = scan - (spY + pelY) * 0.6 * (1 - a.idleW);
  h.head.rotation.x = Math.sin(t * 0.7 + s) * 0.05 * a.idleW - 0.2 * a.hitEnv;
  h.shR.rotation.set(rSx, 0, rSz);
  h.elR.rotation.x = rEx;
  h.wrR.rotation.x = rWx;
  h.shL.rotation.set(lSx, 0, lSz);
  h.elL.rotation.x = lEx;
  if (h.hasShield || h.bow) h.wrL.rotation.x = -(lSx + lEx) * 0.92;

  if (h.trail) {
    h.trail.visible = trail > 0.04;
    if (h.trail.visible) h.trail.scale.set(1, 0.35 + 0.65 * trail, 0.35 + 0.65 * trail);
  }
  if (h.bow) {
    setBowString(h.bow, draw, a.vib * Math.sin(t * 70) * 0.02);
    h.bow.arrow.visible = draw > 0.05 && a.kk < 0.29;
  }
  if (h.weapon && h.style === "javelin") h.weapon.visible = !(a.atkActive && kk > 0.36 && kk < 0.85);

  // Secondary springs: cape and plume lag behind the body
  if (h.capeSegs && h.capeSegs.length) {
    const c0 = spring(a.cape0, 0.22 + 0.5 * a.moveW + Math.min(0.3, (f.speed || 0) * 0.05) - a.pelvisVel * 0.6, dt);
    const c1 = spring(a.cape1, 0.1 + a.moveW * 0.22 + a.cape0.v * 0.06, dt, 45, 7);
    h.capeSegs[0].rotation.x = c0 + Math.sin(t * 7 + s) * 0.05 * a.moveW;
    if (h.capeSegs[1]) h.capeSegs[1].rotation.x = c1 + Math.sin(t * 7 - 0.8 + s) * 0.07 * a.moveW;
  }
  if (h.plume) h.plume.rotation.z = spring(a.plume, -a.pelvisVel * 1.5 - a.moveW * 0.2 - aw * 0.15, dt, 55, 6);
}

/* ------------------------------------------------------------------------- */
/* Cavalry: 4-beat gallop / trot / walk, neck pitch, tail wave, rider posting */
/* ------------------------------------------------------------------------- */

function animCavalry(rig, a, f, dt) {
  const H = rig.horse;
  const q = H.q;
  const t = f.t;
  const s = a.seed;
  const mw = a.moveW;
  const elephant = Boolean(q.elephant);
  a.qphase += f.fwd / Math.max(0.3, rig.stride);
  const ph = frac(a.qphase);
  a.gallopW = approach(a.gallopW, !elephant && (f.speed || 0) > rig.gallopSpeed ? 1 : 0, 4, dt);
  const gw = a.gallopW;
  const duty = elephant ? 0.65 : mix(0.5, 0.38, gw);
  const amp = elephant ? 0.3 : mix(0.45, 0.62, gw);
  const aw = a.atkW;
  const kk = a.kk;
  const rear = rig.style === "trample" ? kf(TRAMPLE_PITCH, kk) * aw : 0;

  for (let i = 0; i < 4; i += 1) {
    const leg = H.legs[i];
    const off = elephant ? WALK[i] : mix(TROT[i], GALLOP[i], gw);
    const p = frac(ph + off);
    let hip;
    let knee;
    let fet;
    if (p < duty) {
      const u = p / duty;
      hip = mix(-amp * 0.8, amp, u);
      knee = (leg.front ? 0.06 : -0.06) * Math.sin(PI * u);
      fet = -0.25 * Math.sin(PI * u);
    } else {
      const u = (p - duty) / (1 - duty);
      const lift = Math.sin(PI * u);
      hip = mix(amp, -amp * 0.8, smooth(u));
      knee = (leg.front ? 1.35 : -1.0) * lift * (elephant ? 0.4 : 1);
      fet = 0.9 * lift * (elephant ? 0.3 : 1);
    }
    const idleCock = !leg.front && leg.side < 0 ? 0.12 * a.idleW : 0;
    let hx = hip * mw;
    let kx = knee * mw - idleCock;
    if (leg.front && rear < 0) {
      hx += rear * 2.2;
      kx += -rear * 3.5;
    }
    leg.hip.rotation.x = hx;
    leg.knee.rotation.x = kx;
    leg.fetlock.rotation.x = fet * mw + idleCock * 0.8;
  }

  const pitch = mix(0.02 * Math.sin(2 * TAU * ph), 0.07 * Math.sin(TAU * ph), gw);
  const heave = mix(0.025 * Math.abs(Math.sin(TAU * ph)), 0.035 * Math.max(0, Math.sin(TAU * (ph - 0.15))), gw);
  H.chassis.position.y = H.chassisY + heave * mw + Math.sin(t * 1.6 + s) * 0.004 * (1 - mw);
  let cx = pitch * mw + rear;
  if (rig.style === "lance") cx += kf(LANCE_PITCH, kk) * aw;
  H.chassis.rotation.x = cx;
  H.chassis.rotation.z = 0.08 * a.hitEnv;

  const nodAmp = elephant ? 0.04 : mix(0.07, 0.12, gw);
  H.neck.rotation.x = H.neckRX + nodAmp * Math.sin(TAU * ph + 0.9) * mw + Math.sin(t * 0.6 + s) * 0.06 * a.idleW - 0.2 * a.hitEnv;
  if (H.head !== H.neck) H.head.rotation.x = H.headRX - 0.08 * Math.sin(TAU * ph + 0.9) * mw;
  H.ears.forEach((ear, i) => {
    const side = i === 0 ? 1 : -1;
    if (elephant) {
      ear.rotation.y = side * (0.35 + Math.sin(t * 1.6 + i) * 0.25);
    } else {
      ear.rotation.z = -side * 0.15 + side * Math.pow(Math.max(0, Math.sin(t * 0.9 + s * 5 + i * 2.1)), 24) * 0.7;
      ear.rotation.x = 0.93 - 0.5 * mw * gw;
    }
  });
  H.trunk.forEach((seg, i) => {
    seg.rotation.x = (i === 0 ? 0.35 : 0.25) + Math.sin(t * 1.2 - i * 0.6 + s) * 0.12 + (rear < 0 ? rear * -1.2 : 0);
    seg.rotation.z = Math.sin(t * 0.8 - i * 0.5) * 0.1;
  });
  H.tailSegs.forEach((seg, i) => {
    seg.rotation.x = (i === 0 ? 0.55 + 0.5 * mw : 0.15 + 0.1 * mw) + Math.sin(t * 7 - i) * 0.12 * mw;
    seg.rotation.z = Math.sin(t * 1.3 + s - i * 0.7) * 0.22 * (1 - mw * 0.6);
  });

  const rp = mix(Math.max(0, Math.sin(2 * TAU * ph)) * 0.045, 0.02 * Math.sin(TAU * ph + 1.2), gw) * mw;
  H.riderPivot.position.y = H.riderY + spring(a.rider, rp, dt, 90, 9);
  if (rig.rider) {
    animHumanoid(rig.rider, a, f, dt);
    rig.rider.spine.rotation.x += 0.15 * gw * mw;
  }
  if (rig.auraRing) {
    rig.auraRing.rotation.z = t * 1.4;
    rig.auraRing.scale.setScalar(0.95 + 0.08 * Math.sin(t * 4.2));
  }
}

/* ------------------------------------------------------------------------- */
/* Siege engines: distance-locked wheels, suspension, recoil, engineer        */
/* ------------------------------------------------------------------------- */

function animSiege(rig, a, f, dt) {
  const t = f.t;
  const s = a.seed;
  const mw = a.moveW;
  const aw = a.atkW;
  const kk = a.kk;
  const rec = kf(RECOIL[rig.line] || RECOIL.siege_tower, kk) * aw;
  const dRec = rec - a.prevRecoil;
  a.prevRecoil = rec;
  rig.body.position.z = rec - 0.03 * a.hitEnv;
  const rootScale = rig.root ? rig.root.scale.x : 1;
  const spin = f.fwd / (rig.wheelR * rootScale) + dRec / rig.wheelR;
  for (const w of rig.wheels) w.rotation.x += spin;
  a.dist += Math.abs(f.fwd);
  rig.chassis.position.y = (Math.sin(a.dist * 11) * 0.012 + Math.sin(a.dist * 17 + 1) * 0.006) * mw - rec * 0.25;
  rig.chassis.rotation.z = Math.sin(a.dist * 7) * 0.012 * mw + 0.03 * a.hitEnv;
  rig.chassis.rotation.x = Math.sin(a.dist * 9 + 0.5) * 0.01 * mw - rec * 0.4;

  if (rig.ramHead) rig.ramHead.position.z = kf(RAM_THRUST, kk) * aw + Math.sin(t * 1.2 + s) * 0.02 * (1 - aw);
  if (rig.garrisonFlags) rig.garrisonFlags.forEach((fl, i) => (fl.visible = i < (f.garrison || 0)));
  if (rig.line === "scorpion") {
    rig.turret.rotation.y = Math.sin(t * 0.5 + s) * 0.25 * a.idleW;
    rig.arm.rotation.x = kf(SCORPION_ELEV, kk) * aw;
    rig.arm.position.z = kf(SCORPION_SLIDE, kk) * aw;
    rig.bolt.visible = !(a.atkActive && kk > 0.29 && kk < 0.85);
  } else if (rig.line === "mangonel") {
    rig.arm.rotation.x = rig.armRest + kf(MANGONEL_ARM, kk) * aw;
    if (a.atkActive && kk > 0.55) rig.windlass.rotation.x -= dt * 9;
  } else if (rig.line === "siege_tower") {
    a.bridge = approach(a.bridge, f.engaged ? 1 : 0, 3, dt);
    rig.drawbridge.rotation.x = a.bridge * 1.45;
    rig.chassis.rotation.z += Math.sin(t * 0.9 + s) * 0.006;
  } else if (rig.line === "trebuchet") {
    const pack = f.pack ?? 1;
    rig.frame.scale.y = 0.45 + 0.55 * pack;
    const restArm = pack < 1 ? 1.25 * (1 - pack) - 0.5 * pack : -0.5;
    rig.arm.rotation.x = restArm + kf(TREB_ARM, kk) * aw;
  }
  if (rig.engineer) animHumanoid(rig.engineer, a, f, dt);
}

/* ------------------------------------------------------------------------- */
/* Alien Swarmer: alternating-tripod scuttle, spine undulation, mandibles     */
/* ------------------------------------------------------------------------- */

function animSwarmer(rig, a, f, dt) {
  const t = f.t;
  const s = a.seed;
  const mw = a.moveW;
  const aw = a.atkW;
  const kk = a.kk;
  a.phase += f.fwd / Math.max(0.2, rig.stride);
  const ph = frac(a.phase);
  for (let i = 0; i < rig.legs.length; i += 1) {
    const leg = rig.legs[i];
    const inA = i === rig.tripodA[0] || i === rig.tripodA[1] || i === rig.tripodA[2];
    const p = frac(ph + (inA ? 0 : 0.5));
    let fwd;
    let lift;
    if (p < 0.5) {
      const u = p / 0.5;
      fwd = mix(-0.32, 0.32, smooth(u));
      lift = Math.sin(PI * u) * 0.35;
    } else {
      fwd = mix(0.32, -0.32, (p - 0.5) / 0.5);
      lift = 0;
    }
    const twitch = Math.sin(t * 9 + i * 1.7 + s) * 0.03 * a.idleW;
    leg.yaw.rotation.y = leg.baseYaw - leg.side * fwd * mw + twitch;
    leg.coxa.rotation.z = leg.coxaZ + leg.side * lift * mw - leg.side * 0.15 * a.hitEnv;
    leg.knee.rotation.z = leg.kneeZ - leg.side * lift * 0.5 * mw;
  }
  rig.thorax.rotation.y = 0.08 * Math.sin(TAU * ph) * mw;
  rig.thorax.position.y = rig.thoraxY + 0.012 * Math.abs(Math.sin(2 * TAU * ph)) * mw + Math.sin(t * 2.4 + s) * 0.004;
  rig.thorax.rotation.x = kf(SW_LUNGE_X, kk) * aw - 0.2 * a.hitEnv;
  rig.body.position.z = kf(SW_LUNGE_Z, kk) * aw - 0.05 * a.hitEnv;
  rig.abdomen.rotation.y = -0.18 * Math.sin(TAU * ph - 0.6) * mw + Math.sin(t * 1.1 + s) * 0.08 * (1 - mw);
  rig.abdomen.rotation.x = Math.sin(t * 2.4 + s) * 0.04;
  rig.tailSegs.forEach((seg, i) => {
    seg.rotation.y = Math.sin(t * 3 - i * 0.7 + s) * 0.25 * (1 + mw);
    const baseX = 0.45 + 0.1 * Math.sin(t * 2 - i);
    seg.rotation.x = i === 0 ? mix(baseX, kf(SW_TAIL, kk), aw) : baseX;
  });
  const idleOpen = 0.25 + Math.pow(Math.max(0, Math.sin(t * 5.5 + s * 4)), 8) * 0.45;
  const open = mix(idleOpen, kf(SW_MANDIBLE, kk), aw);
  for (const m of rig.mandibles) m.j.rotation.y = m.side * open;
}

/* ------------------------------------------------------------------------- */
/* Hover-Saucer: velocity banking, counter-rotating beacon ring, emitter pulse */
/* ------------------------------------------------------------------------- */

function animSaucer(rig, a, f, dt) {
  const t = f.t;
  const s = a.seed;
  const roll = Math.max(-0.45, Math.min(0.45, -(f.yawRate || 0) * 0.3)) + Math.sin(t * 0.9 + s) * 0.05;
  a.bank = approach(a.bank, roll, 3, dt);
  a.pitch = approach(a.pitch, Math.min(0.25, (f.speed || 0) * 0.06), 3, dt);
  rig.hull.rotation.set(a.pitch + 0.15 * a.hitEnv, 0, a.bank);
  rig.body.position.y = Math.sin(t * 2.2 + s) * 0.04;
  rig.ring.rotation.y = -t * 2.4;
  const pulse = 1 + 0.15 * Math.sin(t * 8 + s);
  rig.emitter.scale.set(pulse, 1 + 0.3 * Math.sin(t * 8 + s), pulse);
}

function animTrooperExtras(rig, a, f) {
  const t = f.t;
  if (rig.core) rig.core.scale.setScalar(1 + 0.12 * Math.sin(t * 5 + a.seed));
  if (rig.muzzle) rig.muzzle.scale.setScalar(a.atkActive ? kf(MUZZLE, a.kk) : 0.01);
}

function animBossExtras(rig, a, f, dt) {
  const t = f.t;
  if (rig.shieldRing) {
    rig.shieldRing.rotation.y += dt * 1.2;
    rig.shieldRing.rotation.x = 0.35 + Math.sin(t * 0.7) * 0.12;
    const sc = 1 + 0.04 * Math.sin(t * 3.1) + 0.25 * a.hitEnv;
    rig.shieldRing.scale.setScalar(sc);
  }
  if (rig.spotlight) rig.spotlight.scale.set(1 + 0.05 * Math.sin(t * 2), 1, 1 + 0.05 * Math.sin(t * 2));
}

/* ------------------------------------------------------------------------- */
/* Heavy Siege Mech: reverse-knee hydraulic stomp, rotary cannon spin-up      */
/* ------------------------------------------------------------------------- */

function animMech(rig, a, f, dt) {
  const t = f.t;
  const s = a.seed;
  const mw = a.moveW;
  const aw = a.atkW;
  const kk = a.kk;
  a.phase += f.fwd / Math.max(0.3, rig.stride);
  const ph = frac(a.phase);
  const offs = [0, 0.5, 0.5, 0];
  let drop = 0;
  for (let i = 0; i < rig.legs.length; i += 1) {
    const leg = rig.legs[i];
    const p = frac(ph + offs[i]);
    let ux;
    let kx = -1.0;
    let ax = 0.5;
    let compress = 0;
    if (p < 0.6) {
      const u = p / 0.6;
      ux = 0.5 + mix(-0.25, 0.25, u);
      compress = Math.exp(-p * 14);
    } else {
      const u = (p - 0.6) / 0.4;
      const lift = Math.sin(PI * u);
      ux = 0.5 + mix(0.25, -0.25, smooth(u));
      kx = -1.0 - 0.6 * lift;
      ax = 0.5 + 0.4 * lift;
    }
    drop = Math.max(drop, compress);
    leg.upper.rotation.x = mix(0.5, ux, mw);
    leg.knee.rotation.x = mix(-1.0, kx, mw);
    leg.ankle.rotation.x = mix(0.5, ax, mw);
    leg.piston.scale.y = 1 - 0.25 * compress * mw;
  }
  rig.chassis.position.y = rig.chassisY - 0.045 * drop * mw + Math.sin(t * 3 + s) * 0.006;
  rig.chassis.rotation.z = Math.sin(TAU * ph) * 0.03 * mw;
  rig.chassis.rotation.x = Math.sin(2 * TAU * ph) * 0.015 * mw - 0.08 * a.hitEnv;
  rig.turret.rotation.y = Math.sin(t * 0.4 + s) * 0.5 * a.idleW;
  rig.cannon.rotation.x = kf(MECH_PITCH, kk) * aw;
  const target = a.k < 0 ? 0 : a.k < 0.28 ? 30 * (a.k / 0.28) : a.k < 0.6 ? 30 : 0;
  a.spinV = approach(a.spinV, target, a.k >= 0 && a.k < 0.6 ? 6 : 1.5, dt);
  rig.barrel.rotation.z += a.spinV * dt;
  rig.pods.position.z = kf(MECH_PODS, kk) * aw;
  rig.muzzle.scale.setScalar(a.atkActive ? kf(MUZZLE, kk) : 0.01);
}

/* ------------------------------------------------------------------------- */
/* Death choreography: stagger -> drop weapon -> topple onto base -> fade      */
/* ------------------------------------------------------------------------- */

export function beginDeath(root, a) {
  const rig = root.userData;
  a.dieT = 0;
  a.dieDur = rig && rig.kind === "boss" ? 1.6 : 1.0;
  a.rootScale0 = root.scale.x;
  a.rootY0 = root.position.y;
  if (!rig || !rig.kind) return;
  setFlash(rig, false);
  if (rig.trail) rig.trail.visible = false;
  if (rig.rider && rig.rider.trail) rig.rider.trail.visible = false;
  root.updateMatrixWorld(true);
  const holder = rig.body || root;
  for (const item of rig.dropItems || []) {
    if (!item.parent) continue;
    holder.attach(item);
    item.userData.drop = { y: item.position.y, rx: item.rotation.x, rz: item.rotation.z };
  }
  if (rig.kind === "saucer" && rig.flightBase) a.groundLocal = rig.flightBase.position.y + BASE_H + 0.2;
  if (rig.kind === "siege" && rig.wheels[0]) a.wheel0 = { x: rig.wheels[0].position.x, y: rig.wheels[0].position.y };
}

function collapseBiped(h, stagger, topple, dir = -1) {
  if (!h || !h.body) return;
  h.body.rotation.x = -0.15 * stagger * dir * -1 + dir * 1.45 * topple;
  h.body.position.z = -0.05 * stagger;
  if (h.kneeL && !h.mounted) {
    h.kneeL.rotation.x = 0.7 * topple + 0.3 * stagger;
    h.kneeR.rotation.x = 0.9 * topple;
    h.hipL.rotation.x = -0.5 * topple;
    h.hipR.rotation.x = -0.3 * topple;
  }
  if (h.shR) {
    h.shR.rotation.x = mix(-0.6 * stagger, 0.3, topple);
    h.shL.rotation.x = mix(-0.9 * stagger, -0.2, topple);
    h.elR.rotation.x = -0.2;
    h.elL.rotation.x = -0.3;
  }
  if (h.head) h.head.rotation.x = 0.3 * topple;
}

export function stepDeathAnimation(root, a, dt) {
  const rig = root.userData;
  a.dieT += Math.min(0.05, Math.max(0, dt));
  const u = Math.min(1, a.dieT / a.dieDur);
  if (!rig || !rig.kind) return u >= 1;
  const stagger = u < 0.25 ? Math.sin((u / 0.25) * PI) : 0;
  const topple = smooth((u - 0.45) / 0.4);
  const fade = smooth((u - 0.85) / 0.15);
  const fall = clamp01((u - 0.2) / 0.3);
  const haloScale = Math.max(0.001, 1 - topple);
  if (rig.base) {
    rig.base.scale.setScalar(haloScale);
    rig.base.visible = haloScale > 0.02;
  }
  if (rig.flightBase) {
    rig.flightBase.scale.setScalar(haloScale);
    rig.flightBase.visible = haloScale > 0.02;
  }
  for (const item of rig.dropItems || []) {
    const d = item.userData.drop;
    if (!d) continue;
    item.position.y = mix(d.y, 0.03, fall * fall);
    item.rotation.x = mix(d.rx, PI / 2, fall);
    item.rotation.z = mix(d.rz, d.rz + 0.6, fall);
  }
  switch (rig.kind) {
    case "humanoid":
    case "trooper":
      collapseBiped(rig, stagger, topple, -1);
      break;
    case "boss":
      collapseBiped(rig, stagger, topple, 1);
      if (rig.shieldRing) rig.shieldRing.scale.setScalar(Math.max(0.01, 1 - topple));
      if (rig.spotlight) rig.spotlight.visible = u < 0.6;
      break;
    case "cavalry": {
      const H = rig.horse;
      H.legs.forEach((leg) => {
        leg.hip.rotation.x = mix(leg.hip.rotation.x, leg.front ? -0.6 : 0.6, topple);
        leg.knee.rotation.x = mix(leg.knee.rotation.x, leg.front ? 1.4 : -1.2, topple);
      });
      H.neck.rotation.x = H.neckRX - 0.25 * stagger + 0.5 * topple;
      H.chassis.rotation.z = 1.35 * topple;
      H.chassis.position.y = mix(H.chassisY, H.chassisY * 0.45, topple);
      if (rig.rider) {
        rig.rider.body.rotation.x = -1.2 * topple;
        rig.rider.root.position.x = 0.3 * topple;
      }
      break;
    }
    case "siege":
      rig.chassis.rotation.z = 0.32 * topple;
      rig.chassis.position.y = -0.12 * topple + 0.05 * stagger;
      if (rig.wheels[0] && a.wheel0) {
        rig.wheels[0].rotation.z = 1.3 * topple;
        rig.wheels[0].position.x = a.wheel0.x + Math.sign(a.wheel0.x) * 0.2 * topple;
        rig.wheels[0].position.y = mix(a.wheel0.y, 0.05, topple);
      }
      if (rig.engineer) collapseBiped(rig.engineer, stagger, topple, -1);
      break;
    case "swarmer":
      rig.legs.forEach((leg) => {
        leg.coxa.rotation.z = leg.coxaZ + leg.side * (0.9 * topple + 0.3 * stagger);
        leg.knee.rotation.z = leg.kneeZ - leg.side * 0.9 * topple;
      });
      rig.thorax.rotation.z = PI * 0.95 * topple;
      rig.thorax.position.y = mix(rig.thoraxY, rig.thoraxY * 0.6, topple);
      break;
    case "saucer":
      rig.body.position.y = mix(0, a.groundLocal ?? 0, smooth(u / 0.8));
      rig.hull.rotation.z += dt * 6;
      rig.hull.rotation.x = 0.5 * topple;
      break;
    case "mech":
      rig.legs.forEach((leg) => {
        leg.upper.rotation.x = mix(0.5, 1.3, topple);
        leg.knee.rotation.x = mix(-1.0, -0.2, topple);
      });
      rig.chassis.position.y = mix(rig.chassisY, 0.35, topple);
      rig.chassis.rotation.z = 0.25 * topple + 0.05 * stagger;
      break;
    default:
      break;
  }
  root.scale.setScalar(a.rootScale0 * Math.max(0.02, 1 - 0.95 * fade));
  root.position.y = a.rootY0 - 0.25 * fade * a.rootScale0;
  return u >= 1;
}
