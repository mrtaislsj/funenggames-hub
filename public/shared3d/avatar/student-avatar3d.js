// Articulated 3D Student Avatar & Companion Pet Rig for Main Street & Home Walk-Around
// Reflects student gender, wardrobe palettes, Emperor Crown, and equipped pet.
// Zero vector markup, zero emojis.

import * as THREE from "three";
import { attachMultiStyleShader } from "../shaders/atmosphere-shaders.js";

function hashIdToColor(idStr, palette) {
  const s = String(idStr || "default");
  let h = 0;
  for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return palette[h % palette.length];
}

const HAIR_PALETTE = ["#2b211b", "#4a3222", "#6b442a", "#1f2433", "#8a5634", "#a86b3e"];
const TORSO_PALETTE = ["#3568b8", "#c84b4b", "#3a8f6e", "#6d4cb8", "#d4843b", "#2e7f9e", "#e8eef5"];
const LEGS_PALETTE = ["#29354d", "#3c485e", "#4d3c32", "#1f293d", "#58657d"];
const PET_PALETTE = ["#f4b942", "#64d8cb", "#f2849e", "#93c5fd", "#a7f3d0", "#c4b5fd"];

function makeAvatarMat(hex, roughness = 0.58, metalness = 0.05, emissive = null) {
  const mat = new THREE.MeshStandardMaterial({
    color: hex,
    roughness,
    metalness,
    emissive: emissive ? new THREE.Color(emissive) : new THREE.Color(0x000000),
    emissiveIntensity: emissive ? 0.55 : 0
  });
  return attachMultiStyleShader(mat);
}

export function buildStudentAvatar3D(profile = {}, { scale = 1.0 } = {}) {
  const root = new THREE.Group();
  root.name = "StudentAvatar3D";

  const isGirl = String(profile.gender || "").toLowerCase() === "girl" || String(profile.gender || "").toLowerCase() === "f";
  const hairHex = hashIdToColor(profile.equipped_hair, HAIR_PALETTE);
  const torsoHex = profile.equipped_outfit && profile.equipped_outfit !== "none"
    ? hashIdToColor(profile.equipped_outfit, TORSO_PALETTE)
    : hashIdToColor(profile.equipped_torso, TORSO_PALETTE);
  const legsHex = hashIdToColor(profile.equipped_legs, LEGS_PALETTE);

  const skinMat = makeAvatarMat("#f2c6a5", 0.62);
  const hairMat = makeAvatarMat(hairHex, 0.52);
  const torsoMat = makeAvatarMat(torsoHex, 0.55);
  const collarMat = makeAvatarMat("#f3efe6", 0.5);
  const legsMat = makeAvatarMat(legsHex, 0.65);
  const shoeMat = makeAvatarMat("#2b303c", 0.45);
  const eyeMat = makeAvatarMat("#1c2230", 0.25);

  // Soft ground contact shadow disc
  const shadowMat = new THREE.MeshBasicMaterial({
    color: "#141a29",
    transparent: true,
    opacity: 0.26,
    depthWrite: false
  });
  const shadowDisc = new THREE.Mesh(new THREE.CircleGeometry(0.36, 20), shadowMat);
  shadowDisc.rotation.x = -Math.PI * 0.5;
  shadowDisc.position.y = 0.015;
  root.add(shadowDisc);

  const bodyRig = new THREE.Group();
  root.add(bodyRig);

  // Legs with hip pivots
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.11, 0.52, 0);
  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.11, 0.52, 0);

  const legGeo = new THREE.CapsuleGeometry(0.075, 0.28, 6, 10);
  const shoeGeo = new THREE.BoxGeometry(0.15, 0.09, 0.23);

  const lLeg = new THREE.Mesh(legGeo, legsMat);
  lLeg.position.y = -0.21;
  lLeg.castShadow = true;
  const lShoe = new THREE.Mesh(shoeGeo, shoeMat);
  lShoe.position.set(0, -0.44, 0.03);
  lShoe.castShadow = true;
  leftLegPivot.add(lLeg, lShoe);

  const rLeg = new THREE.Mesh(legGeo, legsMat);
  rLeg.position.y = -0.21;
  rLeg.castShadow = true;
  const rShoe = new THREE.Mesh(shoeGeo, shoeMat);
  rShoe.position.set(0, -0.44, 0.03);
  rShoe.castShadow = true;
  rightLegPivot.add(rLeg, rShoe);

  bodyRig.add(leftLegPivot, rightLegPivot);

  // Torso & school collar / skirt accent
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.34, 8, 14), torsoMat);
  torso.position.y = 0.82;
  torso.castShadow = true;
  bodyRig.add(torso);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.21, 0.1, 14), collarMat);
  collar.position.y = 1.04;
  bodyRig.add(collar);

  if (isGirl) {
    const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.24, 16), legsMat);
    skirt.position.y = 0.58;
    skirt.castShadow = true;
    bodyRig.add(skirt);
  }

  // Cape / Backpack accent if equipped_accessory present
  if (profile.equipped_accessory && profile.equipped_accessory !== "none") {
    const packMat = makeAvatarMat("#c95b42", 0.5);
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.32, 0.14), packMat);
    pack.position.set(0, 0.84, -0.21);
    pack.castShadow = true;
    bodyRig.add(pack);
  }

  // Arms with shoulder pivots
  const armGeo = new THREE.CapsuleGeometry(0.062, 0.28, 6, 10);
  const handGeo = new THREE.SphereGeometry(0.065, 10, 10);

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.27, 1.0, 0);
  const lArm = new THREE.Mesh(armGeo, torsoMat);
  lArm.position.y = -0.17;
  lArm.castShadow = true;
  const lHand = new THREE.Mesh(handGeo, skinMat);
  lHand.position.y = -0.35;
  leftArmPivot.add(lArm, lHand);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.27, 1.0, 0);
  const rArm = new THREE.Mesh(armGeo, torsoMat);
  rArm.position.y = -0.17;
  rArm.castShadow = true;
  const rHand = new THREE.Mesh(handGeo, skinMat);
  rHand.position.y = -0.35;
  rightArmPivot.add(rArm, rHand);

  bodyRig.add(leftArmPivot, rightArmPivot);

  // Head, eyes, hair & optional Emperor Crown
  const headGroup = new THREE.Group();
  headGroup.position.y = 1.32;
  bodyRig.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 18, 16), skinMat);
  head.castShadow = true;
  headGroup.add(head);

  const eyeGeo = new THREE.SphereGeometry(0.028, 8, 8);
  const lEye = new THREE.Mesh(eyeGeo, eyeMat);
  lEye.position.set(-0.08, 0.02, 0.21);
  const rEye = new THREE.Mesh(eyeGeo, eyeMat);
  rEye.position.set(0.08, 0.02, 0.21);
  headGroup.add(lEye, rEye);

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.246, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hairCap.rotation.x = -0.18;
  hairCap.position.y = 0.02;
  hairCap.castShadow = true;
  headGroup.add(hairCap);

  if (isGirl) {
    const ponytail = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.28, 10), hairMat);
    ponytail.position.set(0, -0.04, -0.25);
    ponytail.rotation.x = -0.55;
    headGroup.add(ponytail);
  }

  if (profile.hasEmperorCrown) {
    const crownGroup = new THREE.Group();
    crownGroup.position.y = 0.24;
    const goldMat = makeAvatarMat("#f6c445", 0.22, 0.85, "#b87d14");
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.08, 14), goldMat);
    crownGroup.add(band);
    for (let p = 0; p < 5; p += 1) {
      const a = (p / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.09, 6), goldMat);
      spike.position.set(Math.cos(a) * 0.14, 0.075, Math.sin(a) * 0.14);
      crownGroup.add(spike);
    }
    headGroup.add(crownGroup);
  }

  // Companion Pet if equipped_pet is present
  let petRig = null;
  if (profile.equipped_pet) {
    petRig = new THREE.Group();
    petRig.position.set(0.58, 0.26, -0.28);
    const petHex = hashIdToColor(profile.equipped_pet, PET_PALETTE);
    const isShiny = String(profile.equipped_pet).includes("shiny");
    const petMat = makeAvatarMat(petHex, 0.42, 0.1, isShiny ? "#ffe27a" : null);
    const petBody = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), petMat);
    petBody.scale.set(1, 0.9, 1.12);
    petBody.castShadow = true;
    const earGeo = new THREE.ConeGeometry(0.05, 0.12, 8);
    const e1 = new THREE.Mesh(earGeo, petMat);
    e1.position.set(-0.08, 0.14, 0.03);
    e1.rotation.z = 0.25;
    const e2 = new THREE.Mesh(earGeo, petMat);
    e2.position.set(0.08, 0.14, 0.03);
    e2.rotation.z = -0.25;
    const pEye1 = new THREE.Mesh(eyeGeo, eyeMat);
    pEye1.scale.setScalar(0.75);
    pEye1.position.set(-0.055, 0.03, 0.145);
    const pEye2 = pEye1.clone();
    pEye2.position.x = 0.055;
    petRig.add(petBody, e1, e2, pEye1, pEye2);
    root.add(petRig);
  }

  root.scale.setScalar(scale);
  root.userData.rig = {
    bodyRig,
    headGroup,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    petRig,
    walkPhase: 0,
    waveTimer: 0
  };
  return root;
}

export function triggerAvatarWave(avatarRoot, duration = 1.6) {
  if (!avatarRoot?.userData?.rig) return;
  avatarRoot.userData.rig.waveTimer = duration;
}

export function updateStudentAvatar3D(avatarRoot, dt, time, { speed = 0 } = {}) {
  const rig = avatarRoot?.userData?.rig;
  if (!rig) return;

  const moving = Math.min(1, speed / 3.4);
  if (moving > 0.02) {
    rig.walkPhase += dt * (4.5 + moving * 5.2);
  }
  const swing = Math.sin(rig.walkPhase) * 0.62 * moving;
  rig.leftLegPivot.rotation.x = swing;
  rig.rightLegPivot.rotation.x = -swing;
  rig.leftArmPivot.rotation.x = -swing * 0.85;

  if (rig.waveTimer > 0) {
    rig.waveTimer = Math.max(0, rig.waveTimer - dt);
    rig.rightArmPivot.rotation.x = -2.45;
    rig.rightArmPivot.rotation.z = -0.35 + Math.sin(time * 12) * 0.35;
  } else {
    rig.rightArmPivot.rotation.x = swing * 0.85;
    rig.rightArmPivot.rotation.z = 0;
  }

  // Gentle idle breathing + walk bounce
  const bounce = moving > 0.02 ? Math.abs(Math.cos(rig.walkPhase)) * 0.045 * moving : Math.sin(time * 2.2) * 0.015;
  rig.bodyRig.position.y = bounce;
  rig.headGroup.rotation.z = Math.sin(time * 1.4) * 0.03;

  if (rig.petRig) {
    rig.petRig.position.y = 0.24 + Math.sin(time * 3.4) * 0.055;
    rig.petRig.rotation.y = Math.sin(time * 1.8) * 0.22;
  }
}
