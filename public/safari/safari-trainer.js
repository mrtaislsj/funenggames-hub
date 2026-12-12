// Articulated 3D chibi Safari trainer + detailed Mach Bike & Acro Bike.
// Forward is local -Z (yaw 0 = walking north). Hierarchy:
// group (feet) -> wheeliePivot (rear axle) -> rig -> pelvis -> torso/head/arms/legs, bikes.
// Strictly ZERO emojis and ZERO SVG.

import * as THREE from "three";
import { M, mergeParts } from "./safari-assets.js";
import { getContactShadowTexture, getDetailTextures, getTrainerFaceTexture } from "./safari-textures.js";

export const HAIR_HEX_BY_ID = {
  hair_classic: 0x2b1d16,
  hair_spiky: 0x1e293b,
  hair_ponytail: 0x5c3317,
  hair_twintails: 0xd97706,
  hair_bob_neon: 0xec4899,
  hair_anime_cyan: 0x06b6d4,
  hair_gold_super: 0xfacc15,
  hair_sakura_wave: 0xf472b6,
  hair_silver_wolf: 0xcbd5e1
};

function torsoHexFor(user, isBoy) {
  const outfitId = String(user.equipped_outfit || "");
  if (outfitId.includes("crimson")) return 0xdc2626;
  if (outfitId.includes("gold") || user.hasEmperorCrown) return 0xd97706;
  return isBoy ? 0x0284c7 : 0xdb2777;
}

const UP = new THREE.Vector3(0, 1, 0);
function tube(a, b, r, color) {
  const va = new THREE.Vector3(...a);
  const vb = new THREE.Vector3(...b);
  const len = va.distanceTo(vb);
  const g = new THREE.CylinderGeometry(r, r, len, 8);
  const mid = va.clone().add(vb).multiplyScalar(0.5);
  const q = new THREE.Quaternion().setFromUnitVectors(UP, vb.clone().sub(va).normalize());
  return { geo: g, matrix: new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1)), color };
}

function wheelGeometry(radius, rimHex) {
  const parts = [
    { geo: new THREE.TorusGeometry(radius, 0.045, 8, 32), matrix: M(0, 0, 0, 0, Math.PI / 2, 0), color: 0x151515 },
    { geo: new THREE.TorusGeometry(radius - 0.04, 0.016, 6, 32), matrix: M(0, 0, 0, 0, Math.PI / 2, 0), color: rimHex },
    { geo: new THREE.CylinderGeometry(0.042, 0.042, 0.11, 12), matrix: M(0, 0, 0, 0, 0, Math.PI / 2), color: 0xcbd5e1 }
  ];
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    const g = new THREE.CylinderGeometry(0.006, 0.006, radius - 0.05, 4);
    g.translate(0, (radius - 0.05) * 0.5, 0);
    parts.push({ geo: g, matrix: M(i % 2 ? 0.02 : -0.02, 0, 0, a, 0, 0), color: 0xe2e8f0 });
  }
  return mergeParts(parts);
}

function crankGeometry() {
  return mergeParts([
    { geo: new THREE.TorusGeometry(0.1, 0.014, 6, 24), matrix: M(0.05, 0, 0, 0, Math.PI / 2, 0), color: 0x94a3b8 },
    { geo: new THREE.BoxGeometry(0.03, 0.2, 0.035), matrix: M(0.1, -0.1, 0), color: 0x334155 },
    { geo: new THREE.BoxGeometry(0.03, 0.2, 0.035), matrix: M(-0.1, 0.1, 0), color: 0x334155 },
    { geo: new THREE.BoxGeometry(0.1, 0.025, 0.07), matrix: M(0.16, -0.2, 0), color: 0x111827 },
    { geo: new THREE.BoxGeometry(0.1, 0.025, 0.07), matrix: M(-0.16, 0.2, 0), color: 0x111827 }
  ]);
}

function buildBike(kind) {
  const isMach = kind === "mach";
  const frameHex = isMach ? 0xdc2626 : 0x06b6d4;
  const accentHex = isMach ? 0xfbbf24 : 0xa3e635;
  const grp = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.55, roughness: 0.32, ...getDetailTextures("metal") });
  metal.bumpScale = 0.3;

  const R = isMach ? 0.31 : 0.27;
  const rearZ = isMach ? 0.46 : 0.38;
  const frontZ = isMach ? -0.46 : -0.38;
  const seat = [0, isMach ? 0.82 : 0.72, isMach ? 0.2 : 0.16];
  const head = [0, isMach ? 0.8 : 0.74, isMach ? -0.3 : -0.25];
  const crank = [0, 0.33, 0.02];
  const rearAx = [0, R, rearZ];

  const parts = [
    tube(seat, head, 0.032, frameHex),
    tube([0, head[1] - 0.08, head[2]], crank, 0.036, frameHex),
    tube(crank, seat, 0.03, frameHex),
    tube(crank, [0.06, R, rearZ], 0.018, frameHex),
    tube(crank, [-0.06, R, rearZ], 0.018, frameHex),
    tube(seat, [0.06, R, rearZ], 0.016, frameHex),
    tube(seat, [-0.06, R, rearZ], 0.016, frameHex),
    { geo: new THREE.BoxGeometry(0.12, 0.05, 0.26), matrix: M(seat[0], seat[1] + 0.05, seat[2] + 0.02), color: 0x111827 },
    { geo: new THREE.CylinderGeometry(0.02, 0.02, 0.12, 8), matrix: M(seat[0], seat[1] - 0.02, seat[2]), color: 0x9ca3af }
  ];
  if (isMach) {
    const fairing = new THREE.SphereGeometry(0.16, 14, 10);
    fairing.scale(0.9, 0.75, 1.6);
    parts.push({ geo: fairing, matrix: M(0, head[1] + 0.04, head[2] - 0.12, -0.25, 0, 0), color: frameHex });
    parts.push({ geo: new THREE.BoxGeometry(0.02, 0.06, 0.4), matrix: M(0.09, head[1] - 0.12, -0.02, 0.5, 0, 0), color: accentHex });
    parts.push({ geo: new THREE.BoxGeometry(0.02, 0.06, 0.4), matrix: M(-0.09, head[1] - 0.12, -0.02, 0.5, 0, 0), color: accentHex });
    parts.push({ geo: new THREE.SphereGeometry(0.035, 8, 6), matrix: M(0, head[1] + 0.02, head[2] - 0.36), color: 0xfef3c7 });
  } else {
    for (const ax of [rearZ]) {
      parts.push({ geo: new THREE.CylinderGeometry(0.025, 0.025, 0.34, 8), matrix: M(0, R, ax, 0, 0, Math.PI / 2), color: 0xcbd5e1 });
    }
    parts.push({ geo: new THREE.TorusGeometry(0.05, 0.012, 6, 16), matrix: M(0, seat[1] - 0.14, seat[2] - 0.05), color: accentHex });
  }
  const frame = new THREE.Mesh(mergeParts(parts), metal);
  frame.castShadow = true;
  grp.add(frame);

  // Fork + handlebars on a pivot so the Acro spring fork can compress on bunny hops.
  const forkPivot = new THREE.Group();
  forkPivot.position.set(head[0], head[1], head[2]);
  grp.add(forkPivot);
  const forkParts = [
    tube([0.05, 0, 0], [0.05, R - head[1], frontZ - head[2]], 0.018, frameHex),
    tube([-0.05, 0, 0], [-0.05, R - head[1], frontZ - head[2]], 0.018, frameHex),
    tube([0, 0, 0], [0, 0.2, -0.02], 0.022, 0x9ca3af),
    tube([-0.26, 0.2, -0.04], [0.26, 0.2, -0.04], 0.018, 0x9ca3af),
    { geo: new THREE.CylinderGeometry(0.03, 0.03, 0.1, 8), matrix: M(0.27, 0.2, -0.04, 0, 0, Math.PI / 2), color: 0x111827 },
    { geo: new THREE.CylinderGeometry(0.03, 0.03, 0.1, 8), matrix: M(-0.27, 0.2, -0.04, 0, 0, Math.PI / 2), color: 0x111827 },
    { geo: new THREE.SphereGeometry(0.03, 8, 6), matrix: M(0.18, 0.24, -0.04), color: 0xfacc15 }
  ];
  if (!isMach) {
    for (let k = 0; k < 4; k += 1) {
      forkParts.push({ geo: new THREE.TorusGeometry(0.03, 0.008, 4, 12), matrix: M(0.05, -0.12 - k * 0.04, -0.03, Math.PI / 2, 0, 0), color: accentHex });
      forkParts.push({ geo: new THREE.TorusGeometry(0.03, 0.008, 4, 12), matrix: M(-0.05, -0.12 - k * 0.04, -0.03, Math.PI / 2, 0, 0), color: accentHex });
    }
    forkParts.push({ geo: new THREE.CylinderGeometry(0.025, 0.025, 0.34, 8), matrix: M(0, R - head[1], frontZ - head[2], 0, 0, Math.PI / 2), color: 0xcbd5e1 });
  }
  const fork = new THREE.Mesh(mergeParts(forkParts), metal);
  fork.castShadow = true;
  forkPivot.add(fork);

  const wheelGeo = wheelGeometry(R, isMach ? 0xf8fafc : accentHex);
  const frontWheel = new THREE.Mesh(wheelGeo, metal);
  frontWheel.position.set(0, R - head[1], frontZ - head[2]);
  frontWheel.castShadow = true;
  forkPivot.add(frontWheel);
  const rearWheel = new THREE.Mesh(wheelGeo, metal);
  rearWheel.position.set(...rearAx);
  rearWheel.castShadow = true;
  grp.add(rearWheel);

  const crankMesh = new THREE.Mesh(crankGeometry(), metal);
  crankMesh.position.set(...crank);
  grp.add(crankMesh);

  return { group: grp, frontWheel, rearWheel, crank: crankMesh, forkPivot, radius: R, seatY: seat[1] + 0.08, seatZ: seat[2], barZ: head[2] - 0.04, barY: head[1] + 0.2, rearZ };
}

export function createSafariTrainer(user = {}) {
  const isBoy = (user.gender || "girl") === "boy";
  const hairHex = HAIR_HEX_BY_ID[user.equipped_hair] || (isBoy ? 0x1e293b : 0x451a03);
  const torsoHex = torsoHexFor(user, isBoy);
  const skin = 0xffdbb5;

  const cloth = getDetailTextures("cloth");
  const mat = (color, rough = 0.62, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
  const skinMat = mat(skin, 0.6);
  const torsoMat = mat(torsoHex, 0.7, { map: cloth.map });
  const shortsMat = mat(0x1e293b, 0.75, { map: cloth.map });
  const hairMat = mat(hairHex, 0.45);
  const capMat = mat(0xd6c08a, 0.7, { map: cloth.map });
  const capBandMat = mat(0x3f6212, 0.6);
  const bootMat = mat(0x6b3f1f, 0.55);
  const packMat = mat(0xb45309, 0.7, { map: cloth.map });
  const sockMat = mat(0xf8fafc, 0.8);

  const group = new THREE.Group();
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.25, 1.25),
    new THREE.MeshBasicMaterial({ map: getContactShadowTexture(), transparent: true, depthWrite: false, opacity: 0.9, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.035;
  shadow.renderOrder = 2;
  group.add(shadow);

  const wheeliePivot = new THREE.Group();
  group.add(wheeliePivot);
  const rig = new THREE.Group();
  wheeliePivot.add(rig);

  const pelvis = new THREE.Group();
  pelvis.position.y = 0.56;
  rig.add(pelvis);

  const cast = (m) => {
    m.castShadow = true;
    return m;
  };

  // Torso
  const torsoGrp = new THREE.Group();
  pelvis.add(torsoGrp);
  const torsoGeo = new THREE.CapsuleGeometry(0.2, 0.2, 4, 12);
  torsoGeo.scale(1, 1, 0.78);
  const torso = cast(new THREE.Mesh(torsoGeo, torsoMat));
  torso.position.y = 0.2;
  torsoGrp.add(torso);
  const belt = cast(new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.03, 6, 20), mat(0x3b2a1a, 0.5)));
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1, 0.8, 1);
  belt.position.y = 0.04;
  torsoGrp.add(belt);
  const shorts = cast(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.16, 12), shortsMat));
  shorts.scale.z = 0.8;
  shorts.position.y = -0.04;
  torsoGrp.add(shorts);

  // Backpack + bedroll
  const pack = cast(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.34, 0.16, 2, 2, 2), packMat));
  pack.position.set(0, 0.26, 0.2);
  torsoGrp.add(pack);
  const flap = cast(new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.1, 0.17), mat(0x92400e, 0.7)));
  flap.position.set(0, 0.4, 0.2);
  torsoGrp.add(flap);
  const roll = cast(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.38, 10), mat(0x15803d, 0.8, { map: cloth.map })));
  roll.rotation.z = Math.PI / 2;
  roll.position.set(0, 0.5, 0.2);
  torsoGrp.add(roll);

  // Head
  const headGrp = new THREE.Group();
  headGrp.position.y = 0.62;
  torsoGrp.add(headGrp);
  const head = cast(new THREE.Mesh(new THREE.SphereGeometry(0.33, 24, 18), skinMat));
  headGrp.add(head);
  const faceTex = getTrainerFaceTexture();
  const face = new THREE.Mesh(
    new THREE.SphereGeometry(0.334, 16, 8, Math.PI * 1.5 - 0.62, 1.24, Math.PI / 2 - 0.38, 0.72),
    new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, alphaTest: 0.35, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -1 })
  );
  headGrp.add(face);
  const hairCap = cast(new THREE.Mesh(new THREE.SphereGeometry(0.35, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat));
  hairCap.position.set(0, 0.02, 0.03);
  headGrp.add(hairCap);
  const backHair = cast(new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), hairMat));
  backHair.scale.set(1.05, 0.95, 0.7);
  backHair.position.set(0, -0.06, 0.16);
  headGrp.add(backHair);
  for (const sx of [-1, 1]) {
    const tuft = cast(new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 6), hairMat));
    tuft.position.set(sx * 0.27, -0.08, -0.12);
    tuft.rotation.set(0.3, 0, sx * 0.25 + Math.PI);
    headGrp.add(tuft);
  }
  if (!isBoy) {
    const tail = cast(new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.28, 4, 8), hairMat));
    tail.position.set(0, -0.2, 0.34);
    tail.rotation.x = 0.5;
    headGrp.add(tail);
  }
  // Safari cap (crown + band + brim)
  const crown = cast(new THREE.Mesh(new THREE.SphereGeometry(0.355, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.42), capMat));
  crown.position.y = 0.07;
  headGrp.add(crown);
  const band = cast(new THREE.Mesh(new THREE.CylinderGeometry(0.335, 0.34, 0.05, 20, 1, true), capBandMat));
  band.position.y = 0.13;
  headGrp.add(band);
  const brimGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.025, 20, 1, false, Math.PI * 0.5, Math.PI);
  const brim = cast(new THREE.Mesh(brimGeo, capMat));
  brim.scale.set(1.15, 1, 1.25);
  brim.position.set(0, 0.11, -0.2);
  brim.rotation.x = 0.12;
  headGrp.add(brim);
  const button = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), capBandMat);
  button.position.y = 0.42;
  headGrp.add(button);

  // Arms
  const makeArm = (side) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.25, 0.36, 0);
    torsoGrp.add(shoulder);
    const upper = cast(new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.14, 4, 8), torsoMat));
    upper.position.y = -0.1;
    shoulder.add(upper);
    const elbow = new THREE.Group();
    elbow.position.y = -0.21;
    shoulder.add(elbow);
    const fore = cast(new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.12, 4, 8), skinMat));
    fore.position.y = -0.09;
    elbow.add(fore);
    const hand = cast(new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), skinMat));
    hand.position.y = -0.19;
    elbow.add(hand);
    return { shoulder, elbow };
  };
  const armL = makeArm(-1);
  const armR = makeArm(1);

  // Legs
  const makeLeg = (side) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.1, -0.08, 0);
    pelvis.add(hip);
    const thigh = cast(new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.12, 4, 8), shortsMat));
    thigh.position.y = -0.1;
    hip.add(thigh);
    const knee = new THREE.Group();
    knee.position.y = -0.2;
    hip.add(knee);
    const shin = cast(new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.1, 4, 8), skinMat));
    shin.position.y = -0.08;
    knee.add(shin);
    const sock = cast(new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.06, 10), sockMat));
    sock.position.y = -0.17;
    knee.add(sock);
    const bootGeo = new THREE.BoxGeometry(0.14, 0.1, 0.24, 2, 1, 2);
    const boot = cast(new THREE.Mesh(bootGeo, bootMat));
    boot.position.set(0, -0.24, -0.04);
    knee.add(boot);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.03, 0.25), mat(0x1f1309, 0.8));
    sole.position.set(0, -0.29, -0.04);
    knee.add(sole);
    return { hip, knee };
  };
  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  // Bikes
  const mach = buildBike("mach");
  const acro = buildBike("acro");
  mach.group.visible = false;
  acro.group.visible = false;
  rig.add(mach.group, acro.group);

  let mode = "foot";
  let walk = 0;
  let crankA = 0;
  let blinkT = 2.5;
  let breath = 0;
  let wasOnGround = true;
  let landSquash = 0;
  let lastStepSign = 1;
  let leanZ = 0;
  let prevYaw = 0;

  function setBikeMode(m) {
    mode = m;
    mach.group.visible = m === "mach";
    acro.group.visible = m === "acro";
  }

  function update(dt, s) {
    const bike = mode === "mach" ? mach : mode === "acro" ? acro : null;
    const onBike = Boolean(bike);
    const moving = s.moving;
    const result = { footfall: false };

    // Wheelie pivots around the rear axle.
    const rearZ = bike ? bike.rearZ : 0;
    wheeliePivot.position.set(0, bike ? bike.radius : 0, rearZ);
    rig.position.set(0, bike ? -bike.radius : 0, -rearZ);
    wheeliePivot.rotation.x = s.wheelie || 0;

    // Turn lean
    let yawRate = (s.facingYaw - prevYaw) / Math.max(dt, 1e-3);
    while (yawRate > 40) yawRate -= (Math.PI * 2) / Math.max(dt, 1e-3);
    while (yawRate < -40) yawRate += (Math.PI * 2) / Math.max(dt, 1e-3);
    prevYaw = s.facingYaw;
    const targetLean = THREE.MathUtils.clamp(-yawRate * (onBike ? 0.05 : 0.025), -0.32, 0.32);
    leanZ += (targetLean - leanZ) * Math.min(1, dt * 8);
    rig.rotation.z = leanZ;

    // Hop squash & stretch
    if (!s.onGround) {
      rig.scale.y = THREE.MathUtils.clamp(1 + s.vy * 0.018, 0.9, 1.12);
    } else {
      if (!wasOnGround) landSquash = 0.16;
      landSquash = Math.max(0, landSquash - dt);
      rig.scale.y = 1 - landSquash * 0.7;
    }
    rig.scale.x = rig.scale.z = 1 + (1 - rig.scale.y) * 0.5;
    wasOnGround = s.onGround;

    // Blink
    blinkT -= dt;
    if (blinkT < 0) {
      faceTex.offset.x = 0.5;
      if (blinkT < -0.12) {
        blinkT = 2.2 + Math.random() * 3;
        faceTex.offset.x = 0;
      }
    }

    breath += dt * 2.2;
    if (onBike) {
      const spd = moving ? s.speedRatio : 0;
      crankA += dt * spd * 9;
      bike.crank.rotation.x = -crankA;
      const spin = moving ? (dt * 6.2 * s.speedRatio) / bike.radius : 0;
      bike.frontWheel.rotation.x -= spin;
      bike.rearWheel.rotation.x -= spin;
      bike.forkPivot.scale.y = mode === "acro" && !s.onGround && s.vy > 0 ? 0.82 : 1;

      pelvis.position.set(0, bike.seatY - 0.02, bike.seatZ);
      const lean = mode === "mach" ? 0.5 : 0.28;
      torsoGrp.rotation.x = -lean;
      headGrp.rotation.x = lean * 0.7;
      for (const [arm, side] of [[armL, -1], [armR, 1]]) {
        arm.shoulder.rotation.set(-1.15 + lean * 0.3, 0, side * 0.18);
        arm.elbow.rotation.x = -0.35;
      }
      const c = crankA;
      legL.hip.rotation.x = -1.05 + Math.sin(c) * 0.38;
      legL.knee.rotation.x = 1.1 + Math.cos(c) * 0.35;
      legR.hip.rotation.x = -1.05 + Math.sin(c + Math.PI) * 0.38;
      legR.knee.rotation.x = 1.1 + Math.cos(c + Math.PI) * 0.35;
    } else {
      pelvis.position.set(0, 0.56, 0);
      if (moving) {
        walk += dt * 10.5;
        const sw = Math.sin(walk);
        legL.hip.rotation.x = sw * 0.62;
        legR.hip.rotation.x = -sw * 0.62;
        legL.knee.rotation.x = Math.max(0, -Math.cos(walk)) * 0.9;
        legR.knee.rotation.x = Math.max(0, Math.cos(walk)) * 0.9;
        armL.shoulder.rotation.set(-sw * 0.55, 0, -0.12);
        armR.shoulder.rotation.set(sw * 0.55, 0, 0.12);
        armL.elbow.rotation.x = -0.3;
        armR.elbow.rotation.x = -0.3;
        pelvis.position.y = 0.56 + Math.abs(Math.cos(walk)) * 0.045;
        torsoGrp.rotation.x = -0.08;
        headGrp.rotation.x = 0.04;
        const sign = Math.sign(sw) || 1;
        if (sign !== lastStepSign) {
          result.footfall = true;
          lastStepSign = sign;
        }
      } else {
        const k = Math.max(0, 1 - dt * 10);
        legL.hip.rotation.x *= k;
        legR.hip.rotation.x *= k;
        legL.knee.rotation.x *= k;
        legR.knee.rotation.x *= k;
        armL.shoulder.rotation.x *= k;
        armR.shoulder.rotation.x *= k;
        armL.shoulder.rotation.z = -0.12;
        armR.shoulder.rotation.z = 0.12;
        armL.elbow.rotation.x = -0.15;
        armR.elbow.rotation.x = -0.15;
        torsoGrp.rotation.x *= k;
        headGrp.rotation.x = Math.sin(breath * 0.5) * 0.03;
        pelvis.position.y = 0.56 + Math.sin(breath) * 0.008;
      }
      if (!s.onGround) {
        legL.knee.rotation.x = 0.7;
        legR.knee.rotation.x = 0.5;
        armL.shoulder.rotation.set(-0.4, 0, -0.7);
        armR.shoulder.rotation.set(-0.4, 0, 0.7);
      }
    }
    torso.scale.y = 1 + Math.sin(breath) * 0.012;
    return result;
  }

  function dispose() {
    group.traverse((o) => {
      if (o.isMesh) {
        o.geometry.dispose();
      }
    });
  }

  return { group, update, setBikeMode, dispose, pelvis };
}
