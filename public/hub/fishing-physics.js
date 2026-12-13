/**
 * Fishing Zone 32-Bit Physics & Choreography Engine
 * -------------------------------------------------
 * Pure, DOM-free deterministic simulation module:
 * - 80-node 1D Hookean spring-damper wave mesh with neighbor propagation
 * - Articulated 2D angler rig (idle breathing, wind sway, gaze tracking, 2-bone IK arms)
 * - 12-node (12-segment) elastic rod spline with C-load whip lag, damped harmonic oscillation & fight bend
 * - Re-engineered multi-stage line casting animation:
 *     Idle Pendulum Dangle -> Wind-Up Backswing (hold-to-aim OR snappy auto-windup on quick-tap)
 *     -> Two-Handed Lever Whip Snap (rod C-curve load & catapult release + tip whip arc)
 *     -> Ballistic Gravity+Drag Float Flight with 18-node unfurling kinetic whip-wave & aerial bow line
 *     -> Plunging Buoyancy Splashdown + Crown Droplets + 3 Concentric Ripples + Line Surface Lay-Down
 * - Telegraphed 4-stage bite choreography (Approach -> Nibble -> Dip -> Strike HIT! with 45ms hit-stop)
 * - Rod-stat-synced Green-Zone Tension Battle + Fish Surges + 0.35x Slow-Motion Landing Breach
 */

export const STAGE_W = 480;
export const STAGE_H = 240;
export const WAVE_NODE_COUNT = 80;
export const ROD_NODE_COUNT = 12;
export const LINE_NODE_COUNT = 18;

const GRAVITY = 350;
const AIR_DRAG = 0.72;

export const RARITY_SHADOW_SPECS = {
  very_common: { order: 1, length: 13, speed: 22, pullScale: 0.75 },
  common: { order: 2, length: 16, speed: 27, pullScale: 0.88 },
  uncommon: { order: 3, length: 19, speed: 33, pullScale: 1.0 },
  rare: { order: 4, length: 24, speed: 40, pullScale: 1.18 },
  epic: { order: 5, length: 29, speed: 48, pullScale: 1.36 },
  mystical: { order: 6, length: 35, speed: 57, pullScale: 1.55 }
};

export function clamp(val, min, max) {
  return val < min ? min : val > max ? max : val;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

/**
 * Analytical 2-bone Inverse Kinematics solver (shoulder -> elbow -> hand).
 * bendDir = +1 or -1 selects the natural anatomical elbow bend side.
 */
export function solveTwoBoneIK(sx, sy, tx, ty, len1, len2, bendDir = 1) {
  let dx = tx - sx;
  let dy = ty - sy;
  let dist = Math.hypot(dx, dy);
  const minDist = Math.abs(len1 - len2) + 0.25;
  const maxDist = len1 + len2 - 0.05;

  if (dist < 0.0001) {
    dx = 1;
    dy = 0;
    dist = minDist;
  }

  const clampedDist = clamp(dist, minDist, maxDist);
  const ux = dx / dist;
  const uy = dy / dist;
  const hx = sx + ux * clampedDist;
  const hy = sy + uy * clampedDist;

  const cosA = clamp(
    (len1 * len1 + clampedDist * clampedDist - len2 * len2) / (2 * len1 * clampedDist),
    -1,
    1
  );
  const baseAngle = Math.atan2(uy, ux);
  const elbowOffsetAngle = Math.acos(cosA) * (bendDir >= 0 ? 1 : -1);
  const shoulderAngle = baseAngle + elbowOffsetAngle;

  const ex = sx + Math.cos(shoulderAngle) * len1;
  const ey = sy + Math.sin(shoulderAngle) * len1;

  return {
    shoulder: { x: sx, y: sy },
    elbow: { x: ex, y: ey },
    hand: { x: hx, y: hy }
  };
}

/**
 * 80-node 1D spring-damper water surface wave mesh.
 */
export function createWaveMesh(nodeCount = WAVE_NODE_COUNT) {
  const heights = new Float32Array(nodeCount);
  const velocities = new Float32Array(nodeCount);
  const leftDeltas = new Float32Array(nodeCount);
  const rightDeltas = new Float32Array(nodeCount);

  const tension = 195;
  const damping = 3.35;
  const spread = 0.265;

  function disturb(normX, impulse, radiusNodes = 2) {
    const center = clamp(normX, 0, 1) * (nodeCount - 1);
    const r = Math.max(1, Math.round(radiusNodes));
    const cIdx = Math.round(center);
    for (let i = Math.max(1, cIdx - r); i <= Math.min(nodeCount - 2, cIdx + r); i += 1) {
      const dist = Math.abs(i - center) / (r + 0.5);
      if (dist <= 1) {
        const falloff = 0.5 * (1 + Math.cos(dist * Math.PI));
        velocities[i] += impulse * falloff;
      }
    }
  }

  function step(dt) {
    const safeDt = clamp(dt, 0.0005, 0.033);
    for (let i = 0; i < nodeCount; i += 1) {
      const acc = -tension * heights[i] - damping * velocities[i];
      velocities[i] += acc * safeDt;
      heights[i] += velocities[i] * safeDt;
    }
    // Pin shoreline boundaries softly to prevent standing DC drift
    heights[0] *= 0.5;
    velocities[0] *= 0.5;
    heights[nodeCount - 1] *= 0.5;
    velocities[nodeCount - 1] *= 0.5;

    // Neighbor wave propagation passes
    const passScale = spread * Math.min(1, safeDt * 60);
    for (let pass = 0; pass < 3; pass += 1) {
      for (let i = 0; i < nodeCount; i += 1) {
        if (i > 0) {
          leftDeltas[i] = passScale * (heights[i] - heights[i - 1]);
          velocities[i - 1] += leftDeltas[i] * 14;
        } else {
          leftDeltas[i] = 0;
        }
        if (i < nodeCount - 1) {
          rightDeltas[i] = passScale * (heights[i] - heights[i + 1]);
          velocities[i + 1] += rightDeltas[i] * 14;
        } else {
          rightDeltas[i] = 0;
        }
      }
      for (let i = 0; i < nodeCount; i += 1) {
        if (i > 0) heights[i - 1] += leftDeltas[i];
        if (i < nodeCount - 1) heights[i + 1] += rightDeltas[i];
      }
    }

    for (let i = 0; i < nodeCount; i += 1) {
      heights[i] = clamp(heights[i], -14, 14);
      velocities[i] = clamp(velocities[i], -180, 180);
    }
  }

  function sampleHeight(normX) {
    const pos = clamp(normX, 0, 1) * (nodeCount - 1);
    const i0 = Math.floor(pos);
    const i1 = Math.min(nodeCount - 1, i0 + 1);
    const frac = pos - i0;
    return heights[i0] * (1 - frac) + heights[i1] * frac;
  }

  function reset() {
    heights.fill(0);
    velocities.fill(0);
  }

  return {
    nodeCount,
    heights,
    velocities,
    disturb,
    step,
    sampleHeight,
    reset
  };
}

/**
 * Computes ballistic flight path & initial launch velocity to hit a target water spot
 * under gravity and exponential air drag.
 */
export function computeBallisticCastPlan(startX, startY, power, waterLinePx) {
  const p = clamp(power, 0.18, 1);
  const landingX = STAGE_W * lerp(0.45, 0.85, p);
  const landingY = clamp(waterLinePx + lerp(14, 46, p), waterLinePx + 8, STAGE_H - 16);
  const flightDuration = lerp(0.42, 0.62, p);

  // Solve initial vx0 so integrated drag x(T) = startX + vx0 * (1 - exp(-k*T)) / k = landingX
  const expFactor = (1 - Math.exp(-AIR_DRAG * flightDuration)) / AIR_DRAG;
  const vx0 = (landingX - startX) / Math.max(0.05, expFactor);

  // Solve initial vy0 under gravity + vertical drag numerical match
  // Use subtle upward arc peak proportional to cast power
  const steps = 28;
  const simDt = flightDuration / steps;
  // Closed-form constant-gravity estimate refined with drag compensation
  let vy0 = (landingY - startY - 0.5 * GRAVITY * flightDuration * flightDuration) / flightDuration - lerp(28, 52, p);

  // 2-iteration shooting correction so preview arc lands on the exact target reticle
  for (let iter = 0; iter < 3; iter += 1) {
    let y = startY;
    let vy = vy0;
    for (let s = 0; s < steps; s += 1) {
      vy = vy * Math.exp(-AIR_DRAG * 0.35 * simDt) + GRAVITY * simDt;
      y += vy * simDt;
    }
    const err = landingY - y;
    vy0 += err / flightDuration;
  }

  const arcPoints = [];
  let px = startX;
  let py = startY;
  let vx = vx0;
  let vy = vy0;
  const previewSteps = 16;
  const pDt = flightDuration / previewSteps;
  arcPoints.push({ x: px, y: py, t: 0 });
  for (let s = 1; s <= previewSteps; s += 1) {
    vx *= Math.exp(-AIR_DRAG * pDt);
    vy = vy * Math.exp(-AIR_DRAG * 0.35 * pDt) + GRAVITY * pDt;
    px += vx * pDt;
    py += vy * pDt;
    arcPoints.push({ x: px, y: py, t: s / previewSteps });
  }

  return {
    power: p,
    startX,
    startY,
    landingX,
    landingY,
    flightDuration,
    vx0,
    vy0,
    arcPoints
  };
}

/**
 * Computes an 18-node dynamic fishing line curve between rod tip (x0,y0) and lure/float (x1,y1).
 * Models:
 * - Airborne unfurling kinetic whip-wave + upward billow transitioning to catenary sag during casts
 * - Water-kissing surface lay-down right after splashdown
 * - Relaxed floating catenary while waiting
 * - Razor-taut transverse vibrating string during fish surges and battles
 */
export function computeDynamicLinePoints({
  x0,
  y0,
  x1,
  y1,
  phase,
  flightProgress = 0,
  settleProgress = 1,
  tension = 0,
  vibration = 0,
  waterSurfaceY = 165,
  time = 0,
  pointCount = LINE_NODE_COUNT
}) {
  const pts = new Array(pointCount);
  const dx = x1 - x0;
  const dy = y1 - y0;
  const span = Math.max(1, Math.hypot(dx, dy));
  // Perpendicular normal (pointing upward-left relative to cast direction)
  const nx = -dy / span;
  const ny = dx / span;

  for (let i = 0; i < pointCount; i += 1) {
    const u = i / (pointCount - 1);
    const sinArch = Math.sin(u * Math.PI);
    let lx = x0 + dx * u;
    let ly = y0 + dy * u;

    if (phase === "flying" || phase === "whip") {
      // Unfurling aerial cast ribbon:
      // 1) Early upward aerodynamic billow from the overhead whip that relaxes into downward gravity sag
      const billow = lerp(-22, 11, clamp(flightProgress * 1.25, 0, 1));
      // 2) Traveling S-curve whip wave shooting from rod tip (u=0) toward the float (u=1)
      const waveEnvelope = Math.pow(1 - clamp(flightProgress, 0, 1), 1.15) * sinArch;
      const wavePhase = (u * 2.35 - flightProgress * 5.2) * Math.PI;
      const whipWave = Math.sin(wavePhase) * 11.5 * waveEnvelope;
      // Bias belly slightly behind float due to air drag on the line
      const dragLag = -sinArch * (1 - u * 0.35) * 6 * (1 - flightProgress * 0.5);

      lx += dragLag + nx * whipWave * 0.35;
      ly += sinArch * billow + ny * whipWave * 0.85;
    } else if (phase === "reeling" || phase === "strike" || phase === "breaching") {
      // High-tension battle line: taut straight path with slight slack only if tension drops
      const residualSag = (1 - clamp(tension, 0, 1)) * 4.5;
      const vib =
        vibration > 0
          ? sinArch * Math.sin(time * 58 + u * 9.4) * vibration
          : 0;
      lx += nx * vib * 0.45;
      ly += sinArch * residualSag + ny * vib;
    } else if (phase === "idle" || phase === "charging" || phase === "auto_windup") {
      // Short vertical/pendulum leader dangle from rod tip to bobber
      ly += sinArch * 3.2;
    } else {
      // Waiting / Approach / Nibble / Dip:
      // Smoothly transitions from newly-landed aerial slack into a gentle water-skimming catenary
      const targetSag = phase === "dip" ? 6.5 : 14.5;
      const settleExtra = (1 - clamp(settleProgress, 0, 1)) * 8 * Math.sin(u * Math.PI * 1.2);
      const rippleBob = Math.sin(time * 2.8 + u * 4.2) * 0.9 * sinArch;
      ly += sinArch * targetSag + settleExtra + rippleBob;
      // Clamp line softly so it skims the water surface instead of clipping weirdly deep underwater
      const maxSurfaceY = Math.max(y1, waterSurfaceY) + 2;
      if (ly > maxSurfaceY && u < 0.92) {
        ly = lerp(ly, maxSurfaceY, 0.72);
      }
    }

    pts[i] = { x: lx, y: ly };
  }

  return pts;
}

/**
 * Main Fishing Stage Physics & Choreography World.
 */
export function createFishingPhysicsWorld(callbacks = {}) {
  const waveMesh = createWaveMesh(WAVE_NODE_COUNT);

  const state = {
    time: 0,
    phase: "idle",
    // Phases:
    // "idle" | "charging" | "auto_windup" | "whip" | "flying" |
    // "waiting" | "approach" | "nibble" | "dip" | "strike" |
    // "reeling" | "breaching" | "result"

    location: null,
    rod: null,
    waterLinePx: Math.floor(STAGE_H * 0.62),

    // Camera impact & hit-stop
    hitStopTimer: 0,
    shakeTimer: 0,
    shakeDuration: 0.26,
    shakeDirX: 0,
    shakeDirY: 0,
    cameraOffsetX: 0,
    cameraOffsetY: 0,
    hitBadgeTimer: 0,
    hitBadgeX: STAGE_W * 0.64,
    hitBadgeY: STAGE_H * 0.65,

    // Multi-stage cast state
    chargePower: 0.25,
    chargeDir: 1,
    chargeHoldTime: 0,
    autoWindupTimer: 0,
    autoWindupDuration: 0.17,
    targetCastPower: 0.72,
    whipTimer: 0,
    whipDuration: 0.14,
    whipReleased: false,
    whipTrailPoints: [],
    castPlan: null,
    flightElapsed: 0,
    flightProgress: 0,
    lineSettleProgress: 1,

    // Float / Bobber kinematics (in logical 480x240 coords)
    floatX: 120,
    floatY: 96,
    floatVx: 0,
    floatVy: 0,
    anchorFloatX: STAGE_W * 0.65,
    anchorFloatY: STAGE_H * 0.75,
    buoyancyOffset: 0,
    buoyancyVel: 0,
    submergeOffset: 0,
    pendulumAngle: 0,
    pendulumVel: 0,

    // Articulated Angler & 12-Node Rod Spline
    angler: {
      feetX: 54,
      feetY: 156,
      torsoLean: 0,
      breathOffset: 0,
      windSway: 0,
      headAngle: 0,
      leadArm: null,
      reelArm: null,
      shoulderLead: { x: 58, y: 125 },
      shoulderRear: { x: 51, y: 126 }
    },
    rodState: {
      baseAngle: -0.62,
      targetAngle: -0.62,
      angularVel: 0,
      oscDisp: 0,
      oscVel: 0,
      whipFlexLag: 0,
      loadBend: 0,
      tremor: 0,
      crankAngle: 0.7,
      crankSpeed: 0,
      butt: { x: 50, y: 136 },
      foreGrip: { x: 64, y: 128 },
      reel: { x: 62, y: 133 },
      reelKnob: { x: 66, y: 133 },
      // 13 vertices defining 12 flexible segments; nodes[0..11] are the 12 displaced elastic nodes
      blankVertices: [],
      nodes: [],
      guides: [],
      tip: { x: 122, y: 80 }
    },
    linePoints: [],

    // Underwater shadows & 4-stage bite choreography
    ambientShadows: [],
    targetShadow: null,
    biteRequested: false,
    pendingBite: null,
    waitElapsed: 0,
    waitTotalSec: 2.0,
    choreoTimer: 0,
    nibbleCount: 0,
    targetNibbles: 2,
    strikeAutoReelTimer: 0,

    // High-tension green-zone battle
    holdingReel: false,
    markerPos: 42,
    markerVel: 0,
    zoneCenter: 50,
    zoneTarget: 65,
    zoneWidth: 28,
    zoneSpeed: 28,
    gainRate: 28,
    lossRate: 13,
    catchProgress: 34,
    inZone: true,
    dangerLevel: 0,
    tensionNorm: 0.4,
    lineVibration: 0,
    surgeTimer: 0,
    surgeCooldown: 1.1,
    surgeIntensity: 0,
    reelClickAccum: 0,

    // 0.35x Slow-Motion Landing Breach & Result
    timeScale: 1.0,
    breachTimer: 0,
    breachDuration: 0.76,
    breachFish: {
      active: false,
      x: 0,
      y: 0,
      startX: 0,
      startY: 0,
      endX: 84,
      endY: 132,
      angle: 0,
      progress: 0
    },

    // Visual particle pools (managed smoothly without unbounded growth)
    droplets: [],
    ripples: [],
    starSparks: [],
    celebrationParticles: []
  };

  function initAmbientShadows() {
    state.ambientShadows = Array.from({ length: 3 }, (_, idx) => ({
      x: 80 + idx * 135,
      y: state.waterLinePx + 22 + idx * 20,
      dir: idx % 2 === 0 ? 1 : -1,
      speed: 15 + idx * 5.5,
      length: 13 + idx * 3,
      swimPhase: idx * 2.1,
      alpha: 0.24
    }));
  }

  function configureLoadout({ location, rod }) {
    if (location) {
      state.location = location;
      state.waterLinePx = Math.floor(STAGE_H * (location.waterLineY || 0.62));
      const originX = STAGE_W * (location.castOriginX || 0.21);
      state.angler.feetX = Math.round(clamp(originX - 44, 34, 76));
      state.angler.feetY = Math.round(clamp(state.waterLinePx + 10, 140, 178));
    }
    if (rod) {
      state.rod = rod;
    }
    if (state.ambientShadows.length === 0) {
      initAmbientShadows();
    }
    updateAnglerAndRod(0.016);
    if (state.phase === "idle") {
      state.floatX = state.rodState.tip.x;
      state.floatY = state.rodState.tip.y + 18;
      updateLineCurve();
    }
  }

  function spawnRippleRing(x, y, maxR = 30, alpha = 0.85, delay = 0) {
    state.ripples.push({
      x,
      y,
      r: 2.5,
      maxR,
      alpha,
      delay
    });
  }

  function spawnSplashCrown(x, y, color = "#e0f2fe", count = 16, power = 1) {
    for (let i = 0; i < count; i += 1) {
      const spreadFrac = count > 1 ? i / (count - 1) - 0.5 : 0;
      const speedX = spreadFrac * (115 + Math.random() * 45) * power;
      const speedY = -(65 + (1 - Math.abs(spreadFrac)) * 75 + Math.random() * 35) * power;
      state.droplets.push({
        x: x + spreadFrac * 5,
        y: y - 1,
        vx: speedX,
        vy: speedY,
        size: Math.random() < 0.35 ? 3 : 2,
        life: 0.38 + Math.random() * 0.28,
        maxLife: 0.66,
        color
      });
    }
  }

  function spawnStarSpark(x, y, vx = 0, vy = 0, color = "#fef08a") {
    if (state.starSparks.length > 64) return;
    state.starSparks.push({
      x,
      y,
      vx: vx + (Math.random() - 0.5) * 26,
      vy: vy - 8 + (Math.random() - 0.5) * 22,
      life: 0.32 + Math.random() * 0.28,
      maxLife: 0.6,
      color,
      size: Math.random() < 0.4 ? 2 : 1
    });
  }

  function spawnCelebrationBurst(rarityId) {
    state.celebrationParticles = [];
    const palette =
      rarityId === "mystical"
        ? ["#fb7185", "#fef08a", "#67e8f9", "#c084fc", "#4ade80", "#ffffff"]
        : rarityId === "epic"
          ? ["#f59e0b", "#fef08a", "#fb923c", "#ffffff"]
          : rarityId === "rare"
            ? ["#a78bfa", "#67e8f9", "#f472b6", "#ffffff"]
            : ["#4ade80", "#38bdf8", "#fef08a"];
    const count = rarityId === "mystical" ? 46 : rarityId === "epic" ? 30 : 18;
    for (let i = 0; i < count; i += 1) {
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.25;
      const spd = 45 + Math.random() * (rarityId === "mystical" ? 135 : 85);
      state.celebrationParticles.push({
        x: STAGE_W * 0.5,
        y: STAGE_H * 0.44,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 24,
        color: palette[i % palette.length],
        size: i % 3 === 0 ? 3 : 2,
        life: 0.8 + Math.random() * 0.7,
        maxLife: 1.5
      });
    }
  }

  /**
   * Begins Wind-Up Backswing when the user presses Cast / Space / Canvas.
   */
  function beginCastCharge() {
    if (
      state.phase !== "idle" &&
      state.phase !== "result"
    ) {
      return false;
    }
    state.phase = "charging";
    state.chargePower = 0.26;
    state.chargeDir = 1;
    state.chargeHoldTime = 0;
    state.pendingBite = null;
    state.biteRequested = false;
    state.targetShadow = null;
    state.breachFish.active = false;
    state.timeScale = 1.0;
    state.whipTrailPoints = [];
    updateAnglerAndRod(0.016);
    state.castPlan = computeBallisticCastPlan(
      state.rodState.tip.x + 28,
      state.rodState.tip.y - 12,
      state.chargePower,
      state.waterLinePx
    );
    callbacks.onWindup?.();
    return true;
  }

  /**
   * Releases the cast:
   * - If held < 0.15s (quick tap!), plays a snappy 0.17s auto-windup backswing to sweet-spot power (0.72)
   *   so EVERY cast visibly winds back and whips the line out!
   * - Otherwise immediately fires the Two-Handed Lever Whip Snap at the chosen chargePower!
   */
  function releaseCast() {
    if (state.phase !== "charging") return false;
    if (state.chargeHoldTime < 0.15) {
      state.phase = "auto_windup";
      state.autoWindupTimer = 0;
      state.targetCastPower = 0.66 + Math.random() * 0.16;
      return true;
    }
    startWhipSnap(state.chargePower);
    return true;
  }

  function startWhipSnap(power) {
    const p = clamp(power, 0.22, 1.0);
    state.chargePower = p;
    state.phase = "whip";
    state.whipTimer = 0;
    state.whipReleased = false;
    state.whipTrailPoints = [];
    // Inject strong backward C-curve flex lag into the rod blank as the handle accelerates forward
    state.rodState.whipFlexLag = -0.58 * (0.65 + p * 0.35);
    const rodTier = state.rod?.rodTier || 1;
    callbacks.onCastWhoosh?.(p, rodTier);
  }

  function launchProjectileFromTip() {
    state.whipReleased = true;
    const tip = state.rodState.tip;
    const plan = computeBallisticCastPlan(tip.x, tip.y, state.chargePower, state.waterLinePx);
    state.castPlan = plan;
    state.phase = "flying";
    state.flightElapsed = 0;
    state.flightProgress = 0;
    state.floatX = tip.x;
    state.floatY = tip.y;
    state.floatVx = plan.vx0;
    state.floatVy = plan.vy0;
    // Catapult unloading recoil rings the rod tip oscillator
    state.rodState.oscVel += 11.5 * (0.6 + state.chargePower * 0.5);

    if ((state.rod?.rodTier || 1) === 3) {
      for (let i = 0; i < 8; i += 1) {
        spawnStarSpark(tip.x, tip.y, plan.vx0 * 0.15, plan.vy0 * 0.15, i % 2 === 0 ? "#fef08a" : "#67e8f9");
      }
    }
  }

  function completeSplashdown() {
    const plan = state.castPlan;
    state.anchorFloatX = clamp(state.floatX, STAGE_W * 0.38, STAGE_W * 0.9);
    state.anchorFloatY = plan ? plan.landingY : clamp(state.floatY, state.waterLinePx + 10, STAGE_H - 16);
    state.floatX = state.anchorFloatX;
    state.floatY = state.anchorFloatY;
    state.floatVx = 0;
    state.floatVy = 0;

    // Plunge float underwater on impact & rebound via spring buoyancy
    const p = state.chargePower;
    state.buoyancyOffset = 5.5 + p * 3.0;
    state.buoyancyVel = -26;
    state.submergeOffset = 0;
    state.lineSettleProgress = 0;

    // Disturb 80-node spring-damper wave mesh
    waveMesh.disturb(state.anchorFloatX / STAGE_W, 11 + p * 9, 3);

    // Vertical crown splash + 3 expanding concentric surface ripples
    const splashColor = state.location?.waterHighlight || "#e0f2fe";
    spawnSplashCrown(state.anchorFloatX, state.anchorFloatY, "#f0f9ff", 14 + Math.round(p * 6), 0.78 + p * 0.35);
    spawnSplashCrown(state.anchorFloatX, state.anchorFloatY, splashColor, 6, 0.55);
    spawnRippleRing(state.anchorFloatX, state.anchorFloatY, 22 + p * 10, 0.95, 0);
    spawnRippleRing(state.anchorFloatX, state.anchorFloatY, 34 + p * 12, 0.78, 0.11);
    spawnRippleRing(state.anchorFloatX, state.anchorFloatY, 46 + p * 14, 0.62, 0.23);

    callbacks.onSplashdown?.(0.6 + p * 0.4);

    // Begin waiting timer for 4-stage bite sequence
    state.phase = "waiting";
    state.waitElapsed = 0;
    state.biteRequested = false;
    state.pendingBite = null;
    const minMs = state.rod?.biteMsMin ?? 1600;
    const maxMs = state.rod?.biteMsMax ?? 3000;
    state.waitTotalSec = (minMs + Math.random() * Math.max(200, maxMs - minMs)) / 1000;
  }

  /**
   * Receives the authoritative /api/fishing/bite response so our 4-stage choreography
   * scales the approaching shadow's size & speed to the exact hooked species' rarity!
   */
  function setPendingBite(bite) {
    if (!bite) return;
    state.pendingBite = bite;
    if (
      state.phase === "waiting" ||
      state.phase === "approach" ||
      state.phase === "nibble" ||
      state.phase === "dip"
    ) {
      ensureTargetShadowForBite(bite);
    }
  }

  function ensureTargetShadowForBite(bite) {
    const rarityId = bite?.rarity?.id || "common";
    const spec = RARITY_SHADOW_SPECS[rarityId] || RARITY_SHADOW_SPECS.common;
    if (!state.targetShadow) {
      const fromRight = state.anchorFloatX < STAGE_W * 0.72;
      state.targetShadow = {
        x: state.anchorFloatX + (fromRight ? 54 : -54),
        y: Math.min(STAGE_H - 12, state.anchorFloatY + 18),
        angle: fromRight ? Math.PI : 0,
        orbitAngle: fromRight ? 0 : Math.PI,
        orbitRadius: 34,
        length: spec.length,
        speed: spec.speed,
        rarityId,
        rarityColor: bite?.rarity?.color || "#38bdf8",
        swimPhase: 0,
        alpha: 0.05
      };
    } else {
      state.targetShadow.length = spec.length;
      state.targetShadow.speed = spec.speed;
      state.targetShadow.rarityId = rarityId;
      state.targetShadow.rarityColor = bite?.rarity?.color || "#38bdf8";
    }
  }

  function triggerStrikeHit() {
    state.phase = "strike";
    state.choreoTimer = 0;
    state.strikeAutoReelTimer = 0;

    // 1. Plunge float cleanly underwater with white splash plume
    state.submergeOffset = 14;
    state.buoyancyVel = 28;
    waveMesh.disturb(state.anchorFloatX / STAGE_W, 17, 3);
    spawnSplashCrown(state.anchorFloatX, state.anchorFloatY, "#ffffff", 18, 1.08);
    spawnSplashCrown(state.anchorFloatX, state.anchorFloatY, state.pendingBite?.rarity?.color || "#fde047", 8, 0.85);
    spawnRippleRing(state.anchorFloatX, state.anchorFloatY, 38, 0.95, 0);
    spawnRippleRing(state.anchorFloatX, state.anchorFloatY, 52, 0.75, 0.1);

    // 2. Slam rod tip downward
    state.rodState.oscVel -= 15.5;
    state.rodState.loadBend = 0.78;

    // 3. 45ms hit-stop freeze + directional camera micro-shake along line pull vector
    state.hitStopTimer = 0.045;
    const pullDx = state.anchorFloatX - state.rodState.tip.x;
    const pullDy = state.anchorFloatY - state.rodState.tip.y;
    const pullLen = Math.max(1, Math.hypot(pullDx, pullDy));
    state.shakeDirX = pullDx / pullLen;
    state.shakeDirY = pullDy / pullLen;
    state.shakeTimer = state.shakeDuration;

    // 4. Crisp Canvas HIT! shockwave badge
    state.hitBadgeTimer = 0.68;
    state.hitBadgeX = clamp(state.anchorFloatX, 90, STAGE_W - 90);
    state.hitBadgeY = clamp(state.anchorFloatY - 28, 42, STAGE_H - 72);

    callbacks.onStrike?.(state.pendingBite);
  }

  function beginReelingBattle() {
    if (!state.pendingBite) return false;
    state.phase = "reeling";
    const rarity = state.pendingBite.rarity || {};
    const rod = state.rod || {};

    state.zoneWidth = Math.min(46, (rarity.zoneWidth || 24) + (rod.zoneBonus || 0));
    state.zoneSpeed = (rarity.zoneSpeed || 28) * (rod.speedControl || 1.0);
    state.gainRate = (rarity.gainRate || 26) * (rod.gainBonus || 1.0);
    state.lossRate = rarity.lossRate || 13;

    state.zoneCenter = 50;
    state.zoneTarget = 22 + Math.random() * 56;
    state.markerPos = 44;
    state.markerVel = 0;
    state.catchProgress = 34;
    state.inZone = true;
    state.dangerLevel = 0;
    state.surgeTimer = 0;
    state.surgeIntensity = 0;
    state.surgeCooldown = 1.25 + Math.random() * 0.45;
    return true;
  }

  function beginSlowMoBreach() {
    state.phase = "breaching";
    state.holdingReel = false;
    state.timeScale = 0.35;
    state.breachTimer = 0;
    state.lineVibration = 0;

    state.breachFish.active = true;
    state.breachFish.startX = state.anchorFloatX;
    state.breachFish.startY = state.anchorFloatY + 4;
    state.breachFish.endX = clamp(state.angler.feetX + 44, 76, 138);
    state.breachFish.endY = clamp(state.angler.feetY - 18, 108, 148);
    state.breachFish.x = state.breachFish.startX;
    state.breachFish.y = state.breachFish.startY;
    state.breachFish.progress = 0;

    waveMesh.disturb(state.anchorFloatX / STAGE_W, -18, 4);
    spawnSplashCrown(state.anchorFloatX, state.anchorFloatY, "#ffffff", 22, 1.2);
    spawnRippleRing(state.anchorFloatX, state.anchorFloatY, 44, 0.95, 0);
    spawnRippleRing(state.anchorFloatX, state.anchorFloatY, 58, 0.72, 0.12);

    callbacks.onDragSurge?.(false, 0, 1);
    callbacks.onBreachStart?.(state.pendingBite);
  }

  function enterResultPhase(resultData) {
    state.phase = "result";
    state.timeScale = 1.0;
    state.holdingReel = false;
    state.breachFish.active = false;
    state.targetShadow = null;
    state.submergeOffset = 0;
    state.rodState.loadBend = 0;
    state.rodState.tremor = 0;
    callbacks.onDragSurge?.(false, 0, 1);
    if (resultData && !resultData.escaped && resultData.fish) {
      spawnCelebrationBurst(resultData.fish.rarity || "common");
    }
  }

  function resetToIdle() {
    state.phase = "idle";
    state.timeScale = 1.0;
    state.holdingReel = false;
    state.pendingBite = null;
    state.biteRequested = false;
    state.targetShadow = null;
    state.breachFish.active = false;
    state.submergeOffset = 0;
    state.buoyancyOffset = 0;
    state.hitBadgeTimer = 0;
    state.hitStopTimer = 0;
    state.rodState.loadBend = 0;
    state.rodState.tremor = 0;
    state.celebrationParticles = [];
    callbacks.onDragSurge?.(false, 0, 1);
    updateAnglerAndRod(0.016);
    state.floatX = state.rodState.tip.x;
    state.floatY = state.rodState.tip.y + 18;
    updateLineCurve();
  }

  function setHoldingReel(isHolding) {
    const next = Boolean(isHolding);
    state.holdingReel = next;
    if (next && state.phase === "strike" && state.pendingBite) {
      beginReelingBattle();
    }
  }

  /**
   * Updates the articulated 2D angler, 2-bone IK arms, spinning reel crank,
   * and 12-node elastic rod spline.
   */
  function updateAnglerAndRod(dt) {
    const t = state.time;
    const angler = state.angler;
    const rs = state.rodState;

    // 1. Idle breathing & wind sway
    angler.breathOffset = Math.sin(t * 2.3) * 1.0;
    angler.windSway = Math.sin(t * 1.85) * 1.6 + Math.sin(t * 3.6) * 0.65;

    // 2. Target rod base angle & torso lean per phase
    let desiredTorsoLean = 0;
    if (state.phase === "charging") {
      rs.targetAngle = lerp(-0.85, -2.12, state.chargePower);
      desiredTorsoLean = lerp(-1.5, -5.5, state.chargePower);
    } else if (state.phase === "auto_windup") {
      const u = clamp(state.autoWindupTimer / state.autoWindupDuration, 0, 1);
      const ease = 1 - (1 - u) * (1 - u);
      rs.targetAngle = lerp(-0.62, lerp(-1.45, -2.05, state.targetCastPower), ease);
      desiredTorsoLean = lerp(0, -4.8, ease);
    } else if (state.phase === "whip") {
      const u = clamp(state.whipTimer / state.whipDuration, 0, 1);
      // Fast S-curve snap forward from backcast angle to forward release angle (-0.38 rad)
      const snap = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      const startAng = lerp(-1.45, -2.12, state.chargePower);
      rs.targetAngle = lerp(startAng, -0.36, snap);
      desiredTorsoLean = lerp(-4.8, 3.6, snap);
    } else if (state.phase === "flying") {
      // Follow-through settles cleanly from -0.36 to -0.58
      rs.targetAngle = lerp(-0.38, -0.58, clamp(state.flightProgress * 1.4, 0, 1));
      desiredTorsoLean = lerp(3.2, 0.5, clamp(state.flightProgress * 1.5, 0, 1));
    } else if (state.phase === "strike") {
      rs.targetAngle = -0.44;
      desiredTorsoLean = 2.0;
    } else if (state.phase === "reeling") {
      rs.targetAngle = state.holdingReel ? -0.86 : -0.6;
      desiredTorsoLean = state.holdingReel ? -3.0 : -0.8;
    } else if (state.phase === "breaching") {
      rs.targetAngle = -1.02;
      desiredTorsoLean = -3.4;
    } else {
      rs.targetAngle = -0.62 + Math.sin(t * 1.5) * 0.02;
      desiredTorsoLean = 0;
    }

    const angleSmoothing = state.phase === "whip" || state.phase === "auto_windup" ? 42 : 14;
    rs.baseAngle += (rs.targetAngle - rs.baseAngle) * Math.min(1, angleSmoothing * dt);
    angler.torsoLean += (desiredTorsoLean - angler.torsoLean) * Math.min(1, 16 * dt);

    // 3. Damped harmonic tip oscillator + whip flex lag decay + live tension load bend
    const oscStiffness = 215;
    const oscDamping = 9.2;
    const oscAcc = -oscStiffness * rs.oscDisp - oscDamping * rs.oscVel;
    rs.oscVel += oscAcc * dt;
    rs.oscDisp += rs.oscVel * dt;
    rs.oscDisp = clamp(rs.oscDisp, -0.75, 0.75);

    if (state.phase === "whip" && !state.whipReleased) {
      // Peak backward C-curve load right before catapult release
      const u = clamp(state.whipTimer / (state.whipDuration * 0.72), 0, 1);
      rs.whipFlexLag = -Math.sin(u * Math.PI * 0.85) * (0.48 + state.chargePower * 0.34);
    } else {
      rs.whipFlexLag *= Math.exp(-16 * dt);
    }

    let targetLoad = 0;
    let targetTremor = 0;
    if (state.phase === "reeling") {
      const rarityId = state.pendingBite?.rarity?.id || "common";
      const pullScale = (RARITY_SHADOW_SPECS[rarityId]?.pullScale || 1.0);
      const holdLoad = state.holdingReel ? 0.34 : 0.16;
      const surgeLoad = state.surgeTimer > 0 ? state.surgeIntensity * 0.32 : 0;
      targetLoad = clamp((holdLoad + surgeLoad) * pullScale, 0.12, 1.05);
      targetTremor = (state.surgeTimer > 0 ? 1.8 + state.surgeIntensity * 2.4 : state.holdingReel ? 0.75 : 0.25);
    } else if (state.phase === "strike") {
      targetLoad = 0.82;
      targetTremor = 2.2;
    } else if (state.phase === "dip") {
      targetLoad = 0.18;
    } else if (state.phase === "nibble") {
      targetLoad = 0.06;
    } else if (state.phase === "breaching") {
      targetLoad = 0.22 * (1 - state.breachFish.progress);
    }
    rs.loadBend += (targetLoad - rs.loadBend) * Math.min(1, 13 * dt);
    rs.tremor += (targetTremor - rs.tremor) * Math.min(1, 18 * dt);

    // 4. Spinning reel crank rotation
    if (state.phase === "reeling" && state.holdingReel) {
      rs.crankSpeed = 20;
    } else if (state.phase === "reeling") {
      rs.crankSpeed = state.surgeTimer > 0 ? -9 : 3.5;
    } else if (state.phase === "waiting" && state.lineSettleProgress < 0.75) {
      // Take up casting slack cleanly after splashdown
      rs.crankSpeed = 10;
    } else {
      rs.crankSpeed = 0;
    }
    rs.crankAngle += rs.crankSpeed * dt;

    // Ratchet audio ticks locked strictly to crank angle rotation
    if (rs.crankSpeed > 4) {
      state.reelClickAccum += rs.crankSpeed * dt;
      const clickStep = 1.65;
      if (state.reelClickAccum >= clickStep) {
        state.reelClickAccum %= clickStep;
        callbacks.onReelClick?.(clamp(rs.crankSpeed / 20, 0.2, 1.2));
      }
    }

    // 5. Compute shoulder anchors, handle grip positions, and 2-arm IK
    const hipX = angler.feetX + angler.torsoLean * 0.45;
    const hipY = angler.feetY - 16 + angler.breathOffset * 0.4;
    const chestX = hipX + angler.torsoLean * 0.55;
    const chestY = hipY - 14 + angler.breathOffset * 0.6;

    angler.shoulderRear = { x: chestX - 3, y: chestY + 1 };
    angler.shoulderLead = { x: chestX + 3, y: chestY + 1 };

    // Position rod fore-grip relative to angler's chest and rod base angle
    const cosB = Math.cos(rs.baseAngle);
    const sinB = Math.sin(rs.baseAngle);
    const gripReach = state.phase === "charging" || state.phase === "auto_windup" ? 11.5 : 13.5;
    const foreX = chestX + 4 + cosB * gripReach * 0.55;
    const foreY = chestY + 2 + sinB * gripReach * 0.45;
    const buttLen = 14;
    const buttX = foreX - cosB * buttLen;
    const buttY = foreY - sinB * buttLen;

    rs.foreGrip = { x: foreX, y: foreY };
    rs.butt = { x: buttX, y: buttY };

    // Underside normal of rod handle for reel seat
    const underNx = -sinB;
    const underNy = cosB;
    const reelX = foreX - cosB * 3.5 + underNx * 4.5;
    const reelY = foreY - sinB * 3.5 + underNy * 4.5;
    const knobRadius = 4.2;
    const knobX = reelX + Math.cos(rs.crankAngle) * knobRadius;
    const knobY = reelY + Math.sin(rs.crankAngle) * knobRadius;
    rs.reel = { x: reelX, y: reelY };
    rs.reelKnob = { x: knobX, y: knobY };

    // Lead arm holds the fore-grip; rear arm holds butt-grip during two-handed cast, or cranks reel knob!
    const twoHandCast =
      state.phase === "charging" || state.phase === "auto_windup" || state.phase === "whip";
    const rearTarget = twoHandCast ? rs.butt : rs.reelKnob;

    angler.leadArm = solveTwoBoneIK(
      angler.shoulderLead.x,
      angler.shoulderLead.y,
      foreX,
      foreY,
      10.5,
      10.5,
      1
    );
    angler.reelArm = solveTwoBoneIK(
      angler.shoulderRear.x,
      angler.shoulderRear.y,
      rearTarget.x,
      rearTarget.y,
      10.5,
      10.5,
      1
    );

    // Gaze tracking toward float (or out across water when idle/charging)
    const lookTargetX =
      state.phase === "idle" || state.phase === "charging" || state.phase === "auto_windup"
        ? STAGE_W * 0.65
        : state.breachFish.active
          ? state.breachFish.x
          : state.floatX;
    const lookTargetY =
      state.phase === "idle" || state.phase === "charging" || state.phase === "auto_windup"
        ? state.waterLinePx + 14
        : state.breachFish.active
          ? state.breachFish.y
          : state.floatY;
    const rawHeadAng = Math.atan2(lookTargetY - (chestY - 7), Math.max(12, lookTargetX - chestX));
    angler.headAngle = clamp(rawHeadAng, -0.35, 0.38);

    // 6. 12-Segment / 12-Node Elastic Rod Spline Integration
    // Segment lengths taper slightly toward tip; cumulative curvature grows quadratically toward the flexible tip!
    const totalBlankLen = 68;
    const segLen = totalBlankLen / ROD_NODE_COUNT;
    const vertices = new Array(ROD_NODE_COUNT + 1);
    const nodes = new Array(ROD_NODE_COUNT);
    vertices[0] = { x: foreX, y: foreY, angle: rs.baseAngle };

    let curX = foreX;
    let curY = foreY;
    const tremorOffset = rs.tremor > 0.02 ? Math.sin(t * 54) * rs.tremor * 0.022 : 0;

    // Direction toward water float pulls the outer blank downward into a deep parabolic fighting curve
    const pullTargetAngle =
      state.phase === "reeling" || state.phase === "strike" || state.phase === "dip"
        ? Math.atan2(state.floatY - foreY, Math.max(18, state.floatX - foreX))
        : 0.42;

    for (let i = 1; i <= ROD_NODE_COUNT; i += 1) {
      const s = i / ROD_NODE_COUNT; // 0..1 from fore-grip to tip
      const flexWeight = Math.pow(s, 1.75); // fast-action iso taper: stiff butt, supple tip

      // Combine whip C-curve lag + harmonic tip oscillation + live fish parabolic load
      const whipTerm = (rs.whipFlexLag + rs.oscDisp) * flexWeight;
      const pullDelta = (pullTargetAngle - rs.baseAngle) * clamp(rs.loadBend, 0, 1.1) * Math.pow(s, 1.45) * 0.92;
      const segAngle = rs.baseAngle + whipTerm + pullDelta + tremorOffset * flexWeight;

      curX += Math.cos(segAngle) * segLen;
      curY += Math.sin(segAngle) * segLen;

      const pt = { x: curX, y: curY, angle: segAngle, t: s };
      vertices[i] = pt;
      nodes[i - 1] = pt;
    }

    rs.blankVertices = vertices;
    rs.nodes = nodes;
    rs.tip = vertices[ROD_NODE_COUNT];

    // 4 underside eye-ring line guides mounted along nodes 2, 5, 8, 11
    const guideIndices = [3, 6, 9, 11];
    rs.guides = guideIndices.map((gIdx) => {
      const v = vertices[gIdx];
      const gNx = -Math.sin(v.angle);
      const gNy = Math.cos(v.angle);
      const offset = gIdx <= 6 ? 2.6 : 1.8;
      return {
        x: v.x + gNx * offset,
        y: v.y + gNy * offset
      };
    });

    // Record whip tip arc trail during whip cast for sleek visual motion blur streak
    if (state.phase === "whip" || (state.phase === "flying" && state.flightProgress < 0.25)) {
      state.whipTrailPoints.push({ x: rs.tip.x, y: rs.tip.y, life: 0.14 });
      if (state.whipTrailPoints.length > 10) {
        state.whipTrailPoints.shift();
      }
    }
  }

  function updateDanglingIdleFloat(dt) {
    const tip = state.rodState.tip;
    const leaderLen = 17;
    // Drive pendulum gently from wind & horizontal tip movement
    const windTorque = Math.sin(state.time * 2.1) * 0.9;
    const rodSwingBoost =
      state.phase === "charging" || state.phase === "auto_windup"
        ? -2.8
        : 0;
    const penAcc = -24 * Math.sin(state.pendulumAngle) - 4.2 * state.pendulumVel + windTorque + rodSwingBoost;
    state.pendulumVel += penAcc * dt;
    state.pendulumAngle = clamp(state.pendulumAngle + state.pendulumVel * dt, -1.05, 1.05);

    state.floatX = tip.x + Math.sin(state.pendulumAngle) * leaderLen;
    state.floatY = tip.y + Math.cos(state.pendulumAngle) * leaderLen;
  }

  function updateFloatingBobber(dt) {
    // Spring buoyancy recovery + live wave height from the 80-node spring-damper mesh!
    const bAcc = -140 * state.buoyancyOffset - 8.5 * state.buoyancyVel;
    state.buoyancyVel += bAcc * dt;
    state.buoyancyOffset += state.buoyancyVel * dt;

    const waveH = waveMesh.sampleHeight(state.anchorFloatX / STAGE_W);
    const gentleBob = Math.sin(state.time * 3.1) * 0.85;

    let fightJitterX = 0;
    let fightPullY = 0;
    if (state.phase === "reeling") {
      const jitterAmp = state.surgeTimer > 0 ? 4.2 : 1.8;
      fightJitterX = Math.sin(state.time * 31) * jitterAmp;
      fightPullY = 3.5 + (state.surgeTimer > 0 ? 3.5 : 0) + Math.sin(state.time * 22) * 1.6;
      // Pull float slightly toward angler as catchProgress climbs toward 100%
      const pullIn = clamp((state.catchProgress - 34) / 66, 0, 1) * 18;
      state.floatX = state.anchorFloatX - pullIn + fightJitterX;
    } else {
      state.floatX = state.anchorFloatX + (state.phase === "nibble" ? Math.sin(state.time * 42) * 1.2 : 0);
    }

    state.floatY =
      state.anchorFloatY +
      waveH * 0.65 +
      gentleBob +
      state.buoyancyOffset +
      state.submergeOffset +
      fightPullY;
  }

  function updateLineCurve() {
    const tip = state.rodState.tip;
    const endX = state.breachFish.active ? state.breachFish.x : state.floatX;
    const endY = state.breachFish.active ? state.breachFish.y : state.floatY - 3;

    state.linePoints = computeDynamicLinePoints({
      x0: tip.x,
      y0: tip.y,
      x1: endX,
      y1: endY,
      phase: state.phase,
      flightProgress: state.flightProgress,
      settleProgress: state.lineSettleProgress,
      tension: state.tensionNorm,
      vibration: state.lineVibration,
      waterSurfaceY: state.anchorFloatY,
      time: state.time,
      pointCount: LINE_NODE_COUNT
    });
  }

  function updateShadowsAndBiteChoreography(dt) {
    // 1. Ambient cruising multi-segment pixel fish shadows
    for (let i = 0; i < state.ambientShadows.length; i += 1) {
      const s = state.ambientShadows[i];
      s.x += s.dir * s.speed * dt;
      s.swimPhase += (3.8 + s.speed * 0.14) * dt;
      if (s.dir > 0 && s.x > STAGE_W + 32) {
        s.x = -32;
      } else if (s.dir < 0 && s.x < -32) {
        s.x = STAGE_W + 32;
      }
    }

    // 2. Waiting -> Request server bite early so Approach/Nibble/Dip use real species rarity
    if (state.phase === "waiting") {
      state.waitElapsed += dt;
      state.lineSettleProgress = clamp(state.lineSettleProgress + dt * 2.2, 0, 1);

      const requestThreshold = Math.max(0.22, state.waitTotalSec * 0.32);
      if (!state.biteRequested && state.waitElapsed >= requestThreshold) {
        state.biteRequested = true;
        callbacks.onRequestBite?.();
      }

      // Transition into Stage 1: Approach once bite arrives (and minimum calm settle elapsed)
      if (state.pendingBite && state.waitElapsed >= Math.max(0.45, state.waitTotalSec * 0.45)) {
        ensureTargetShadowForBite(state.pendingBite);
        state.phase = "approach";
        state.choreoTimer = 0;
        state.nibbleCount = 0;
        state.targetNibbles = Math.random() < 0.45 ? 1 : 2;
      }
    }

    // 3. Stage 1: APPROACH — Rarity-scaled shadow circles the float with subtle swirls
    if (state.phase === "approach" && state.targetShadow) {
      const ts = state.targetShadow;
      state.choreoTimer += dt;
      const approachDur = 0.52;
      const u = clamp(state.choreoTimer / approachDur, 0, 1);
      ts.alpha = clamp(lerp(0.08, 0.46, u), 0, 0.55);
      ts.orbitRadius = lerp(34, 11, u);
      ts.orbitAngle += (2.4 + ts.speed * 0.045) * dt;
      const tx = state.anchorFloatX + Math.cos(ts.orbitAngle) * ts.orbitRadius;
      const ty = Math.min(STAGE_H - 10, state.anchorFloatY + 7 + Math.sin(ts.orbitAngle) * (ts.orbitRadius * 0.36));
      const dx = tx - ts.x;
      const dy = ty - ts.y;
      ts.angle = Math.atan2(dy, dx);
      ts.x += dx * Math.min(1, 9 * dt);
      ts.y += dy * Math.min(1, 9 * dt);
      ts.swimPhase += (6 + ts.speed * 0.16) * dt;

      if (Math.random() < 4.5 * dt) {
        spawnRippleRing(ts.x, ts.y - 3, 14, 0.38, 0);
      }

      if (state.choreoTimer >= approachDur) {
        state.phase = "nibble";
        state.choreoTimer = 0;
        triggerSingleNibble();
      }
    }

    // 4. Stage 2: NIBBLE — Micro-twitches + concentric ripples + water plink SFX
    if (state.phase === "nibble" && state.targetShadow) {
      const ts = state.targetShadow;
      state.choreoTimer += dt;
      ts.swimPhase += 9.5 * dt;
      const noseX = state.anchorFloatX - Math.cos(ts.angle) * (ts.length * 0.42);
      const noseY = state.anchorFloatY + 5;
      ts.x += (noseX - ts.x) * Math.min(1, 11 * dt);
      ts.y += (noseY - ts.y) * Math.min(1, 11 * dt);

      if (state.choreoTimer >= 0.32) {
        if (state.nibbleCount < state.targetNibbles) {
          state.choreoTimer = 0;
          triggerSingleNibble();
        } else {
          state.phase = "dip";
          state.choreoTimer = 0;
          // Stage 3: DIP — Pulls float halfway under before popping back up
          state.submergeOffset = 5.5;
          state.buoyancyVel = 14;
          waveMesh.disturb(state.anchorFloatX / STAGE_W, 5.8, 2);
          spawnRippleRing(state.anchorFloatX, state.anchorFloatY, 24, 0.78, 0);
          callbacks.onDip?.();
        }
      }
    }

    // 5. Stage 3: DIP -> Stage 4: STRIKE (HIT!)
    if (state.phase === "dip") {
      state.choreoTimer += dt;
      if (state.choreoTimer > 0.17) {
        // Pop briefly back up right before the full strike plunge!
        state.submergeOffset = lerp(state.submergeOffset, -1.5, Math.min(1, 16 * dt));
      }
      if (state.choreoTimer >= 0.33) {
        triggerStrikeHit();
      }
    }

    // 6. Stage 4: STRIKE beat -> Auto-transitions smoothly into Reeling Battle
    if (state.phase === "strike") {
      state.strikeAutoReelTimer += dt;
      if (state.targetShadow) {
        state.targetShadow.swimPhase += 15 * dt;
        state.targetShadow.x = state.anchorFloatX + Math.sin(state.time * 18) * 8;
        state.targetShadow.y = state.anchorFloatY + 9;
      }
      if (state.strikeAutoReelTimer >= 0.36 && state.pendingBite) {
        beginReelingBattle();
      }
    }
  }

  function triggerSingleNibble() {
    state.nibbleCount += 1;
    state.buoyancyOffset = 2.6;
    state.buoyancyVel = -12;
    state.rodState.oscVel -= 2.8;
    waveMesh.disturb(state.anchorFloatX / STAGE_W, 3.2, 2);
    spawnRippleRing(state.anchorFloatX, state.anchorFloatY, 18, 0.72, 0);
    spawnRippleRing(state.anchorFloatX, state.anchorFloatY, 26, 0.5, 0.09);
    callbacks.onNibble?.();
  }

  function updateReelingBattle(dt) {
    const rod = state.rod || {};
    const rarity = state.pendingBite?.rarity || {};
    const rarityOrder = rarity.order || RARITY_SHADOW_SPECS[rarity.id]?.order || 2;
    const speedControl = rod.speedControl || 1.0;

    // 1. Periodic Fish Surges synced directly with rod's Thrash modifier (100% / 87% / 76%)
    if (state.surgeTimer > 0) {
      state.surgeTimer -= dt;
      state.lineVibration = 1.6 + state.surgeIntensity * 1.8;

      // Hooked fish thrashing near surface with white spray bursts & live wave ripples
      if (Math.random() < 16 * dt) {
        spawnSplashCrown(state.floatX, state.anchorFloatY, "#ffffff", 4, 0.65 + state.surgeIntensity * 0.35);
        waveMesh.disturb(state.floatX / STAGE_W, (Math.random() < 0.5 ? 1 : -1) * 6.5, 2);
      }
      if (Math.random() < 7 * dt) {
        spawnRippleRing(state.floatX, state.anchorFloatY, 28, 0.75, 0);
      }

      // High-pitched spinning-reel drag whine ("ziiiiip!") when Rare/Epic/Mystical fish surge against tension
      const dragActive = rarityOrder >= 4 && (state.holdingReel || state.surgeIntensity > 0.55);
      callbacks.onDragSurge?.(dragActive, state.surgeIntensity, rarityOrder);

      if (state.surgeTimer <= 0) {
        state.surgeTimer = 0;
        state.surgeIntensity = 0;
        state.lineVibration = 0.35;
        state.surgeCooldown = 1.35 + Math.random() * 0.85;
        callbacks.onDragSurge?.(false, 0, rarityOrder);
      }
    } else {
      state.lineVibration = state.holdingReel ? 0.45 : 0.15;
      state.surgeCooldown -= dt;
      if (state.surgeCooldown <= 0) {
        const baseIntensity = clamp(0.42 + rarityOrder * 0.095, 0.45, 1.0) * speedControl;
        state.surgeIntensity = baseIntensity;
        state.surgeTimer = (0.4 + rarityOrder * 0.055) * speedControl;
        const minC = state.zoneWidth / 2 + 2;
        const maxC = 100 - state.zoneWidth / 2 - 2;
        const lungeDir = state.zoneCenter > 55 ? -1 : state.zoneCenter < 45 ? 1 : Math.random() < 0.5 ? 1 : -1;
        const lungeDist = 18 + 18 * baseIntensity;
        state.zoneTarget = clamp(state.zoneCenter + lungeDir * lungeDist, minC, maxC);
      }
    }

    // 2. Green-zone movement & white needle marker physics
    const minC = state.zoneWidth / 2 + 2;
    const maxC = 100 - state.zoneWidth / 2 - 2;
    const surgeSpeedMult = state.surgeTimer > 0 ? 1 + 0.14 * state.surgeIntensity : 0.86;
    if (Math.abs(state.zoneTarget - state.zoneCenter) < 2.8) {
      state.zoneTarget = minC + Math.random() * (maxC - minC);
    } else {
      state.zoneCenter += Math.sign(state.zoneTarget - state.zoneCenter) * state.zoneSpeed * surgeSpeedMult * dt;
      state.zoneCenter = clamp(state.zoneCenter, minC, maxC);
    }

    state.markerVel += (state.holdingReel ? 225 : -175) * dt;
    state.markerVel *= Math.pow(0.06, dt);
    state.markerPos += state.markerVel * dt;
    if (state.markerPos < 2) {
      state.markerPos = 2;
      state.markerVel = 0;
    } else if (state.markerPos > 98) {
      state.markerPos = 98;
      state.markerVel = 0;
    }

    const distFromCenter = Math.abs(state.markerPos - state.zoneCenter);
    const halfZone = state.zoneWidth / 2;
    state.inZone = distFromCenter <= halfZone;
    state.catchProgress = clamp(
      state.catchProgress + (state.inZone ? state.gainRate : -state.lossRate) * dt,
      0,
      100
    );

    // Live tension & danger-edge pulse calculation
    state.tensionNorm = clamp(
      0.32 + (state.holdingReel ? 0.35 : 0) + (state.surgeTimer > 0 ? 0.33 * state.surgeIntensity : 0),
      0.15,
      1
    );
    const edgeProximity = clamp((distFromCenter - halfZone * 0.65) / Math.max(1, halfZone * 0.55), 0, 1);
    const lowProgDanger = state.catchProgress < 26 ? (26 - state.catchProgress) / 26 : 0;
    state.dangerLevel = state.inZone ? Math.max(edgeProximity * 0.7, lowProgDanger) : 1.0;

    // Update hooked fish shadow darting vigorously beneath the surface
    if (state.targetShadow) {
      const ts = state.targetShadow;
      const dartFreq = state.surgeTimer > 0 ? 15 : 9.5;
      const dartAmp = state.surgeTimer > 0 ? 18 : 11;
      const offset = Math.sin(state.time * dartFreq) * dartAmp;
      ts.x = state.floatX + offset;
      ts.y = state.anchorFloatY + (state.surgeTimer > 0 ? 4 : 9) + Math.sin(state.time * 17) * 2.5;
      ts.angle = Math.cos(state.time * dartFreq) >= 0 ? 0 : Math.PI;
      ts.swimPhase += (state.surgeTimer > 0 ? 22 : 13) * dt;
      ts.alpha = 0.56;
    }

    // Check battle victory or escape
    if (state.catchProgress >= 100) {
      beginSlowMoBreach();
      callbacks.onBattleWon?.();
    } else if (state.catchProgress <= 0) {
      callbacks.onDragSurge?.(false, 0, rarityOrder);
      callbacks.onBattleLost?.();
    }
  }

  function updateSlowMoBreach(realDt) {
    state.breachTimer += realDt;
    const u = clamp(state.breachTimer / state.breachDuration, 0, 1);
    const bf = state.breachFish;
    bf.progress = u;

    // High parabolic arc leaping from water toward pier
    const prevX = bf.x;
    const prevY = bf.y;
    const arcHeight = 62;
    bf.x = lerp(bf.startX, bf.endX, u);
    bf.y = lerp(bf.startY, bf.endY, u) - Math.sin(u * Math.PI) * arcHeight;
    bf.angle = Math.atan2(bf.y - prevY, bf.x - prevX);

    // Shed sparkling water droplets & rarity motes in slow motion
    if (Math.random() < 26 * realDt) {
      state.droplets.push({
        x: bf.x + (Math.random() - 0.5) * 8,
        y: bf.y + 3,
        vx: (Math.random() - 0.5) * 42,
        vy: 12 + Math.random() * 28,
        size: 2,
        life: 0.45,
        maxLife: 0.45,
        color: "#e0f2fe"
      });
    }
    if (Math.random() < 16 * realDt) {
      const col = state.pendingBite?.rarity?.color || "#fef08a";
      spawnStarSpark(bf.x, bf.y, 0, 0, col);
    }

    if (u >= 1) {
      bf.active = false;
      state.timeScale = 1.0;
      callbacks.onBreachComplete?.();
    }
  }

  function updateParticles(worldDt, realDt) {
    // Whip tip motion-blur trail
    for (let i = state.whipTrailPoints.length - 1; i >= 0; i -= 1) {
      state.whipTrailPoints[i].life -= realDt;
      if (state.whipTrailPoints[i].life <= 0) {
        state.whipTrailPoints.splice(i, 1);
      }
    }

    // Water droplets
    for (let i = state.droplets.length - 1; i >= 0; i -= 1) {
      const d = state.droplets[i];
      d.x += d.vx * worldDt;
      d.y += d.vy * worldDt;
      d.vy += 265 * worldDt;
      d.life -= worldDt;
      if (d.life <= 0) {
        state.droplets.splice(i, 1);
      }
    }

    // Expanding surface ripples
    for (let i = state.ripples.length - 1; i >= 0; i -= 1) {
      const rp = state.ripples[i];
      if (rp.delay > 0) {
        rp.delay -= worldDt;
        continue;
      }
      rp.r += 28 * worldDt;
      rp.alpha -= 0.78 * worldDt;
      if (rp.alpha <= 0 || rp.r >= rp.maxR) {
        state.ripples.splice(i, 1);
      }
    }

    // Star sparks (Tier 3 cast & breach sparkles)
    for (let i = state.starSparks.length - 1; i >= 0; i -= 1) {
      const sp = state.starSparks[i];
      sp.x += sp.vx * realDt;
      sp.y += sp.vy * realDt;
      sp.life -= realDt;
      if (sp.life <= 0) {
        state.starSparks.splice(i, 1);
      }
    }

    // Catch celebration burst particles (run at realDt so result screen is crisp)
    for (let i = state.celebrationParticles.length - 1; i >= 0; i -= 1) {
      const cp = state.celebrationParticles[i];
      cp.x += cp.vx * realDt;
      cp.y += cp.vy * realDt;
      cp.vy += 95 * realDt;
      cp.life -= realDt;
      if (cp.life <= 0) {
        state.celebrationParticles.splice(i, 1);
      }
    }
  }

  /**
   * Advances one simulation frame.
   */
  function step(rawDt) {
    const realDt = clamp(rawDt, 0.0005, 0.05);

    // Camera micro-shake & HIT! badge timers run even during the 45ms hit-stop freeze!
    if (state.shakeTimer > 0) {
      state.shakeTimer = Math.max(0, state.shakeTimer - realDt);
      const decay = state.shakeTimer / state.shakeDuration;
      const osc = Math.sin((1 - decay) * 62);
      const mag = 4.2 * decay;
      state.cameraOffsetX = Math.round(state.shakeDirX * osc * mag);
      state.cameraOffsetY = Math.round(state.shakeDirY * osc * mag);
    } else {
      state.cameraOffsetX = 0;
      state.cameraOffsetY = 0;
    }

    if (state.hitBadgeTimer > 0) {
      state.hitBadgeTimer = Math.max(0, state.hitBadgeTimer - realDt);
    }

    // 45ms hit-stop freeze pauses world motion on Strike HIT!
    if (state.hitStopTimer > 0) {
      state.hitStopTimer = Math.max(0, state.hitStopTimer - realDt);
      return state;
    }

    const worldDt = realDt * state.timeScale;
    state.time += worldDt;

    // 1. Advance 80-node spring-damper wave mesh
    waveMesh.step(worldDt);

    // 2. Phase-specific cast / flight / bite / battle kinematics
    if (state.phase === "charging") {
      state.chargeHoldTime += realDt;
      state.chargePower += state.chargeDir * 0.92 * realDt;
      if (state.chargePower >= 1.0) {
        state.chargePower = 1.0;
        state.chargeDir = -1;
      } else if (state.chargePower <= 0.24) {
        state.chargePower = 0.24;
        state.chargeDir = 1;
      }
      updateAnglerAndRod(worldDt);
      updateDanglingIdleFloat(worldDt);
      // Project trajectory from forward release tip estimate so aiming arc is stable & intuitive
      const releaseTipX = state.rodState.foreGrip.x + Math.cos(-0.38) * 68;
      const releaseTipY = state.rodState.foreGrip.y + Math.sin(-0.38) * 68;
      state.castPlan = computeBallisticCastPlan(
        releaseTipX,
        releaseTipY,
        state.chargePower,
        state.waterLinePx
      );
    } else if (state.phase === "auto_windup") {
      state.autoWindupTimer += realDt;
      state.chargePower = lerp(0.26, state.targetCastPower, clamp(state.autoWindupTimer / state.autoWindupDuration, 0, 1));
      updateAnglerAndRod(worldDt);
      updateDanglingIdleFloat(worldDt);
      if (state.autoWindupTimer >= state.autoWindupDuration) {
        startWhipSnap(state.targetCastPower);
      }
    } else if (state.phase === "whip") {
      state.whipTimer += realDt;
      updateAnglerAndRod(worldDt);
      if (!state.whipReleased && state.whipTimer >= state.whipDuration * 0.72) {
        launchProjectileFromTip();
      } else if (!state.whipReleased) {
        // Float whips over the top right behind the rod tip prior to release
        state.floatX = state.rodState.tip.x - Math.cos(state.rodState.baseAngle) * 10;
        state.floatY = state.rodState.tip.y - Math.sin(state.rodState.baseAngle) * 10;
      }
    } else if (state.phase === "flying") {
      state.flightElapsed += worldDt;
      const totalDur = state.castPlan?.flightDuration || 0.52;
      state.flightProgress = clamp(state.flightElapsed / totalDur, 0, 1);

      state.floatVx *= Math.exp(-AIR_DRAG * worldDt);
      state.floatVy = state.floatVy * Math.exp(-AIR_DRAG * 0.35 * worldDt) + GRAVITY * worldDt;
      state.floatX += state.floatVx * worldDt;
      state.floatY += state.floatVy * worldDt;

      updateAnglerAndRod(worldDt);

      // Tier 3 Celestial Starlight Rod leaves subtle star-spark particles along cast flight & line!
      if ((state.rod?.rodTier || 1) === 3 && Math.random() < 28 * worldDt) {
        spawnStarSpark(
          state.floatX,
          state.floatY,
          -state.floatVx * 0.08,
          -state.floatVy * 0.08,
          Math.random() < 0.5 ? "#fef08a" : "#f472b6"
        );
      }

      const targetWaterY = state.castPlan?.landingY ?? state.waterLinePx + 24;
      if (state.floatY >= targetWaterY || state.flightElapsed >= totalDur * 1.12) {
        completeSplashdown();
      }
    } else if (state.phase === "idle" || state.phase === "result") {
      updateAnglerAndRod(worldDt);
      updateDanglingIdleFloat(worldDt);
    } else if (state.phase === "breaching") {
      updateAnglerAndRod(worldDt);
      updateSlowMoBreach(realDt);
    } else {
      // waiting | approach | nibble | dip | strike | reeling
      updateShadowsAndBiteChoreography(worldDt);
      if (state.phase === "reeling") {
        updateReelingBattle(worldDt);
      }
      updateFloatingBobber(worldDt);
      updateAnglerAndRod(worldDt);
    }

    // 3. Recompute dynamic 18-node line curve & particles
    updateLineCurve();
    updateParticles(worldDt, realDt);

    return state;
  }

  return {
    state,
    waveMesh,
    configureLoadout,
    beginCastCharge,
    releaseCast,
    setPendingBite,
    triggerStrikeHit,
    beginReelingBattle,
    setHoldingReel,
    enterResultPhase,
    resetToIdle,
    spawnRippleRing,
    step
  };
}
