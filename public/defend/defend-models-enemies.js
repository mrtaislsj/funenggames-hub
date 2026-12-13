// Articulated Alien & Robot Enemy Miniature Rigs for DEFEND! (7 map factions x 5 archetypes)
// - scout        -> Alien Swarmer: segmented carapace, 6 multi-jointed insectoid legs (alternating tripods),
//                   snapping mandibles, glowing eyes and a segmented whip tail
// - saucer       -> Recon Hover-Saucer: LatheGeometry disc hull, translucent dome cockpit, counter-rotating
//                   beacon ring, pulsing underside emitter, on a clear tabletop flight stand
// - brute        -> Cyber-Trooper: angular dark-titanium exo-suit, visor slit, chest reactor, plasma rifle
// - siege_walker -> Heavy Siege Mech: reverse-jointed hydraulic legs (hip -> reverse-knee -> ankle piston),
//                   armored cockpit turret, twin rocket pods, rotating multi-barrel cannon
// - megabot      -> Wave Boss: Hive Titan (organic factions) / Dreadnought Overlord (machine factions), 2.2x scale,
//                   crowned horns/antennae, rotating energy shield ring, heavy siege limbs
// Organic factions use iridescent chitin; machine factions use cyber-alloy plating. Every unit stands on a
// scorched-earth miniature base.
// Strictly ZERO Emojis and ZERO SVG.

import * as THREE from "three";
import { M, mergeParts, latheProfile, bevelBar } from "./defend-models.js";
import { BASE_H, buildMiniatureBase, cg, extrudeAt, finalizeRig, joint, limbGeo, part, tubeGeo } from "./defend-models-troops.js";
import { getChitinMaterial, getCyberAlloyMaterial, getGlassMaterial, getGlowMaterial } from "./defend-materials.js";

const PI = Math.PI;
const ORGANIC = new Set(["biomech", "prism", "cosmic"]);
const mp = (parts) => mergeParts(parts);

function factionMats(spec) {
  const style = spec.factionStyle || "amphibious";
  const organic = ORGANIC.has(style);
  const prim = spec.primaryHex ?? 0x475569;
  const sec = spec.secondaryHex ?? 0xb45309;
  const glowHex = spec.glowHex ?? 0x38bdf8;
  return {
    style,
    organic,
    glowHex,
    shell: organic ? getChitinMaterial(prim, glowHex) : getCyberAlloyMaterial(prim, glowHex),
    limb: organic ? getChitinMaterial(sec, glowHex) : getCyberAlloyMaterial(sec, glowHex),
    alloy: getCyberAlloyMaterial(prim, glowHex),
    sec: getCyberAlloyMaterial(sec, glowHex),
    glow: getGlowMaterial(glowHex, 2.2, 0.35),
    eye: getGlowMaterial(organic ? 0x84ff2e : glowHex, 2.6, 0.25)
  };
}

/* ------------------------------------------------------------------------- */
/* Alien Swarmer (scout)                                                      */
/* ------------------------------------------------------------------------- */

function buildSwarmer(spec, F) {
  const root = new THREE.Group();
  const rig = { kind: "swarmer", legs: [], tailSegs: [], mandibles: [], dropItems: [], stride: 0.7, attackPost: 0.45 };
  rig.base = buildMiniatureBase(0.45, "scorched");
  root.add(rig.base);
  const body = joint(root, 0, BASE_H, 0);
  rig.body = body;
  const thorax = joint(body, 0, 0.26, 0.02);
  rig.thorax = thorax;
  rig.thoraxY = 0.26;
  part(
    thorax,
    cg("swThorax", () =>
      mp([
        { geo: latheProfile([[0.0005, -0.16], [0.09, -0.15], [0.13, -0.06], [0.13, 0.06], [0.1, 0.14], [0.0005, 0.17]], 12), matrix: M(0, 0, 0, PI / 2, 0, 0, 1.1, 1, 0.75) },
        { geo: extrudeAt([[-0.04, 0], [0.04, 0], [0.0, 0.1]], 0.03, 0.008), matrix: M(0, 0.08, 0.05) },
        { geo: extrudeAt([[-0.04, 0], [0.04, 0], [0.0, 0.12]], 0.03, 0.008), matrix: M(0, 0.08, -0.04) }
      ])
    ),
    F.shell,
    true
  );
  const head = joint(thorax, 0, 0.02, 0.16);
  rig.head = head;
  part(head, cg("swHead", () => latheProfile([[0.0005, -0.02], [0.08, 0.0], [0.085, 0.06], [0.05, 0.12], [0.0005, 0.14]], 10).applyMatrix4(M(0, 0, 0, PI / 2, 0, 0, 1.15, 1, 0.8))), F.shell, true);
  part(head, cg("swEyes", () => mp([[0.04, 0.045, 0.1, 0.022], [-0.04, 0.045, 0.1, 0.022], [0.068, 0.025, 0.07, 0.016], [-0.068, 0.025, 0.07, 0.016]].map(([x, y, z, r]) => ({ geo: new THREE.SphereGeometry(r, 8, 6), matrix: M(x, y, z) })))), F.eye, false);
  for (const side of [1, -1]) {
    const mand = joint(head, side * 0.045, -0.025, 0.12);
    part(mand, cg("swMandible", () => tubeGeo([[0, 0, 0], [0.03, 0, 0.05], [0.02, 0, 0.1], [-0.02, 0, 0.13]], 0.012, 10, 5)), F.limb, false, 0, 0, 0, 0, 0, 0);
    mand.scale.x = side;
    rig.mandibles.push({ j: mand, side });
  }
  const abdomen = joint(thorax, 0, 0.02, -0.14);
  rig.abdomen = abdomen;
  part(abdomen, cg("swAbdomen", () => latheProfile([[0.0005, 0.0], [0.11, 0.03], [0.14, 0.12], [0.11, 0.22], [0.0005, 0.27]], 12).applyMatrix4(M(0, 0, 0, -PI / 2, 0, 0, 1.0, 1, 0.8))), F.shell, true);
  let tp = joint(abdomen, 0, 0.04, -0.26);
  for (let i = 0; i < 3; i += 1) {
    const L = 0.12 - i * 0.015;
    const seg = i === 0 ? tp : joint(tp, 0, 0, -(0.12 - (i - 1) * 0.015));
    seg.rotation.x = 0.45;
    part(seg, cg(`swTail:${i}`, () => latheProfile([[0.0005, 0], [0.045 - i * 0.01, 0.01], [0.04 - i * 0.01, L * 0.8], [0.0005, L]], 8).rotateX(-PI / 2)), F.shell, i === 0);
    rig.tailSegs.push(seg);
    tp = seg;
  }
  part(tp, cg("swStinger", () => latheProfile([[0.025, 0], [0.0005, 0.08]], 6).rotateX(-PI / 2).translate(0, 0, -0.09)), F.glow, false);
  // 6 multi-jointed insectoid legs: yaw -> coxa(femur) -> knee(tibia). Order L0,R0,L1,R1,L2,R2
  const spread = [0.55, 0, -0.55];
  const zs = [0.09, 0, -0.09];
  for (let k = 0; k < 3; k += 1) {
    for (const side of [1, -1]) {
      const yaw = joint(thorax, side * 0.1, -0.02, zs[k]);
      const baseYaw = -side * spread[k];
      yaw.rotation.y = baseYaw;
      const coxa = joint(yaw);
      coxa.rotation.z = side * 2.2;
      part(coxa, cg("swFemur", () => limbGeo(0.03, 0.022, 0.22, 7)), F.limb, true);
      const knee = joint(coxa, 0, -0.22, 0);
      knee.rotation.z = -side * 1.8;
      part(knee, cg("swTibia", () => limbGeo(0.022, 0.008, 0.42, 6)), F.limb, false);
      rig.legs.push({ yaw, coxa, knee, side, baseYaw, coxaZ: side * 2.2, kneeZ: -side * 1.8 });
    }
  }
  rig.tripodA = [0, 3, 4];
  rig.root = root;
  return rig;
}

/* ------------------------------------------------------------------------- */
/* Recon Hover-Saucer                                                         */
/* ------------------------------------------------------------------------- */

function buildSaucer(spec, F) {
  const root = new THREE.Group();
  const rig = { kind: "saucer", dropItems: [], attackPost: 0.4 };
  const fb = joint(root);
  fb.add(buildMiniatureBase(0.4, "scorched"));
  const stem = joint(fb, 0, BASE_H, 0);
  part(stem, cg("flightStem", () => latheProfile([[0.02, 0], [0.018, 1]], 8)), getGlassMaterial(0xdbeafe), false);
  rig.flightBase = fb;
  rig.stem = stem;
  const body = joint(root);
  rig.body = body;
  const hull = joint(body);
  rig.hull = hull;
  part(hull, cg("scHull", () => latheProfile([[0.0005, -0.15], [0.12, -0.14], [0.58, -0.03], [0.62, 0.03], [0.34, 0.14], [0.24, 0.2], [0.0005, 0.21]], 24)), F.alloy, true);
  part(hull, cg("scDome", () => latheProfile([[0.25, 0.17], [0.23, 0.3], [0.13, 0.39], [0.0005, 0.41]], 18)), getGlassMaterial(F.glowHex), false);
  part(hull, cg("scPilot", () => mp([{ geo: new THREE.SphereGeometry(0.08, 10, 8), matrix: M(0, 0.27, 0, 0, 0, 0, 0.9, 1.2, 0.9) }])), F.organic ? F.shell : F.sec, false);
  if (F.style === "airship" || F.style === "amphibious") {
    part(hull, cg("scFins", () => mp([{ geo: extrudeAt([[0, 0], [0.22, 0.02], [0.18, 0.16], [0, 0.08]], 0.03, 0.008), matrix: M(0, 0.05, -0.55, 0, PI / 2, 0) }])), F.sec, true);
  }
  const ring = joint(hull, 0, -0.01, 0);
  part(ring, cg("scRing", () => new THREE.TorusGeometry(0.5, 0.028, 6, 32).rotateX(PI / 2)), F.sec, true);
  part(ring, cg("scBeacons", () => mp(Array.from({ length: 8 }, (_, k) => ({ geo: new THREE.SphereGeometry(0.035, 8, 6), matrix: M(Math.cos((k * PI) / 4) * 0.5, 0, Math.sin((k * PI) / 4) * 0.5) })))), F.glow, false);
  rig.ring = ring;
  const emitter = joint(hull, 0, -0.15, 0);
  part(emitter, cg("scEmitter", () => latheProfile([[0.0005, -0.12], [0.06, -0.1], [0.12, -0.03], [0.13, 0.0]], 14)), F.glow, false);
  rig.emitter = emitter;
  rig.root = root;
  return rig;
}

/* ------------------------------------------------------------------------- */
/* Cyber-Trooper (brute)                                                      */
/* ------------------------------------------------------------------------- */

function buildPlasmaRifle(F) {
  const outer = new THREE.Group();
  const g = joint(outer);
  g.rotation.x = PI / 2;
  part(g, cg("rfBody", () => mp([{ geo: bevelBar(0.07, 0.1, 0.46, 0.015), matrix: M(0, 0, 0.08) }, { geo: bevelBar(0.05, 0.12, 0.08, 0.012), matrix: M(0, -0.08, -0.04) }])), F.alloy, true);
  part(g, cg("rfBarrel", () => latheProfile([[0.03, 0], [0.026, 0.3], [0.036, 0.34]], 10).rotateX(PI / 2).translate(0, 0.02, 0.28)), F.sec, true);
  part(g, cg("rfCoils", () => mp([0.34, 0.42, 0.5].map((z) => ({ geo: new THREE.TorusGeometry(0.036, 0.009, 5, 12), matrix: M(0, 0.02, z) })))), F.glow, false);
  const muzzle = joint(g, 0, 0.02, 0.66);
  part(muzzle, cg("rfMuzzle", () => new THREE.SphereGeometry(0.05, 10, 8)), F.glow, false);
  muzzle.scale.setScalar(0.01);
  return { outer, muzzle };
}

function buildTrooper(spec, F) {
  const root = new THREE.Group();
  const rig = { kind: "trooper", dropItems: [], pelvisY: 0.56, spineY: 0.04, stride: 1.0, attackPost: 0.5, style: "gun" };
  rig.base = buildMiniatureBase(0.42, "scorched");
  root.add(rig.base);
  const body = joint(root, 0, BASE_H, 0);
  rig.body = body;
  const pelvis = joint(body, 0, rig.pelvisY, 0);
  rig.pelvis = pelvis;
  part(pelvis, cg("trPelvis", () => mp([{ geo: bevelBar(0.3, 0.12, 0.2, 0.03), matrix: M(0, 0, 0) }, { geo: extrudeAt([[-0.1, 0], [0.1, 0], [0.06, -0.14], [-0.06, -0.14]], 0.04, 0.01), matrix: M(0, -0.02, 0.1) }])), F.alloy, true);
  for (const side of [1, -1]) {
    const hip = joint(pelvis, side * 0.12, -0.03, 0);
    part(hip, cg("trThigh", () => limbGeo(0.08, 0.06, 0.24)), F.sec, true);
    const knee = joint(hip, 0, -0.24, 0);
    part(knee, cg("trShin", () => mp([{ geo: limbGeo(0.066, 0.05, 0.22) }, { geo: extrudeAt([[-0.05, -0.04], [0.05, -0.04], [0.04, 0.06], [-0.04, 0.06]], 0.04, 0.012), matrix: M(0, -0.02, 0.06) }])), F.alloy, true);
    const ankle = joint(knee, 0, -0.22, 0);
    part(ankle, cg("trBoot", () => bevelBar(0.12, 0.07, 0.22, 0.02).translate(0, -0.035, 0.04)), F.alloy, true);
    if (side > 0) Object.assign(rig, { hipL: hip, kneeL: knee, ankleL: ankle });
    else Object.assign(rig, { hipR: hip, kneeR: knee, ankleR: ankle });
  }
  const spine = joint(pelvis, 0, rig.spineY, 0);
  rig.spine = spine;
  part(
    spine,
    cg("trTorso", () =>
      mp([
        { geo: extrudeAt([[-0.2, 0], [0.2, 0], [0.27, 0.24], [0.2, 0.36], [-0.2, 0.36], [-0.27, 0.24]], 0.3, 0.03) },
        { geo: extrudeAt([[-0.1, 0], [0.1, 0], [0.12, 0.08], [-0.12, 0.08]], 0.12, 0.02), matrix: M(0.27, 0.34, 0, 0, 0, -0.5) },
        { geo: extrudeAt([[-0.1, 0], [0.1, 0], [0.12, 0.08], [-0.12, 0.08]], 0.12, 0.02), matrix: M(-0.27, 0.34, 0, 0, 0, 0.5) },
        { geo: bevelBar(0.28, 0.26, 0.12, 0.03), matrix: M(0, 0.2, -0.2) }
      ])
    ),
    F.alloy,
    true
  );
  const core = joint(spine, 0, 0.2, 0.17);
  part(core, cg("trCore", () => mp([{ geo: latheProfile([[0.0005, 0], [0.06, 0.005], [0.055, 0.03], [0.0005, 0.04]], 12).rotateX(PI / 2) }])), F.glow, false);
  part(core, cg("trCoreRing", () => new THREE.TorusGeometry(0.07, 0.014, 5, 14)), F.sec, false);
  rig.core = core;
  const neck = joint(spine, 0, 0.36, 0);
  const head = joint(neck, 0, 0.06, 0);
  rig.neck = neck;
  rig.head = head;
  part(head, cg("trHelm", () => latheProfile([[0.0005, -0.06], [0.1, -0.05], [0.11, 0.05], [0.08, 0.12], [0.0005, 0.13]], 6)), F.alloy, true);
  part(head, cg("trVisor", () => bevelBar(0.15, 0.026, 0.03, 0.006)), F.glow, false, 0, 0.03, 0.095);
  for (const side of [1, -1]) {
    const sh = joint(spine, side * 0.29, 0.3, 0);
    part(sh, cg("trUArm", () => limbGeo(0.07, 0.06, 0.2)), F.sec, true);
    const el = joint(sh, 0, -0.2, 0);
    part(el, cg("trFArm", () => mp([{ geo: limbGeo(0.06, 0.055, 0.18) }, { geo: bevelBar(0.12, 0.12, 0.12, 0.02), matrix: M(0, -0.17, 0) }])), F.alloy, true);
    const wr = joint(el, 0, -0.19, 0);
    if (side > 0) Object.assign(rig, { shL: sh, elL: el, wrL: wr });
    else Object.assign(rig, { shR: sh, elR: el, wrR: wr });
  }
  const rifle = buildPlasmaRifle(F);
  rig.wrR.add(rifle.outer);
  rig.weapon = rifle.outer;
  rig.muzzle = rifle.muzzle;
  rig.dropItems.push(rifle.outer);
  rig.root = root;
  return rig;
}

/* ------------------------------------------------------------------------- */
/* Heavy Siege Mech (siege_walker)                                            */
/* ------------------------------------------------------------------------- */

function buildMech(spec, F) {
  const root = new THREE.Group();
  const rig = { kind: "mech", legs: [], dropItems: [], stride: 1.5, attackPost: 0.8 };
  rig.base = buildMiniatureBase(0.78, "scorched");
  root.add(rig.base);
  const body = joint(root, 0, BASE_H, 0);
  rig.body = body;
  const chassis = joint(body, 0, 1.1, 0);
  rig.chassis = chassis;
  rig.chassisY = 1.1;
  part(chassis, cg("mcHull", () => mp([{ geo: latheProfile([[0.0005, -0.2], [0.5, -0.18], [0.56, 0.0], [0.48, 0.14], [0.0005, 0.16]], 8) }, { geo: bevelBar(0.9, 0.1, 0.9, 0.03), matrix: M(0, -0.12, 0, 0, PI / 8, 0) }])), F.alloy, true);
  const turret = joint(chassis, 0, 0.16, 0);
  rig.turret = turret;
  part(turret, cg("mcPod", () => latheProfile([[0.0005, 0], [0.36, 0.02], [0.4, 0.18], [0.3, 0.36], [0.0005, 0.4]], 8)), F.alloy, true);
  part(turret, cg("mcVisor", () => bevelBar(0.36, 0.06, 0.05, 0.01)), F.glow, false, 0, 0.24, 0.34);
  const pods = joint(turret, 0, 0.26, 0);
  rig.pods = pods;
  part(pods, cg("mcRocketPods", () => mp([{ geo: bevelBar(0.18, 0.2, 0.32, 0.03), matrix: M(0.5, 0, 0) }, { geo: bevelBar(0.18, 0.2, 0.32, 0.03), matrix: M(-0.5, 0, 0) }])), F.sec, true);
  part(pods, cg("mcRocketTips", () => {
    const parts = [];
    for (const sx of [0.5, -0.5]) for (const [dx, dy] of [[-0.045, -0.045], [0.045, -0.045], [-0.045, 0.045], [0.045, 0.045]]) parts.push({ geo: new THREE.SphereGeometry(0.03, 6, 5), matrix: M(sx + dx, dy, 0.165) });
    return mp(parts);
  }), F.glow, false);
  const cannon = joint(turret, 0, 0.16, 0.36);
  rig.cannon = cannon;
  part(cannon, cg("mcHousing", () => latheProfile([[0.13, -0.06], [0.14, 0.05], [0.12, 0.14]], 10).rotateX(PI / 2)), F.sec, true);
  const barrel = joint(cannon, 0, 0, 0.1);
  rig.barrel = barrel;
  part(barrel, cg("mcBarrels", () => {
    const parts = [{ geo: latheProfile([[0.05, 0], [0.05, 0.5]], 8).rotateX(PI / 2) }];
    for (let k = 0; k < 6; k += 1) {
      const a = (k / 6) * PI * 2;
      parts.push({ geo: latheProfile([[0.026, 0], [0.024, 0.55], [0.03, 0.58]], 8).rotateX(PI / 2), matrix: M(Math.cos(a) * 0.075, Math.sin(a) * 0.075, 0) });
    }
    parts.push({ geo: new THREE.TorusGeometry(0.1, 0.018, 5, 14), matrix: M(0, 0, 0.42) });
    return mp(parts);
  }), F.alloy, true);
  const muzzle = joint(barrel, 0, 0, 0.62);
  part(muzzle, cg("mcMuzzle", () => new THREE.SphereGeometry(0.11, 10, 8)), F.glow, false);
  muzzle.scale.setScalar(0.01);
  rig.muzzle = muzzle;
  // Reverse-jointed hydraulic legs: hip -> upper -> reverse knee -> lower -> ankle piston -> foot  (order FL, FR, HL, HR)
  for (const [lx, lz, front] of [[0.42, 0.38, true], [-0.42, 0.38, true], [0.42, -0.38, false], [-0.42, -0.38, false]]) {
    const side = Math.sign(lx);
    const hip = joint(chassis, lx, -0.05, lz);
    hip.rotation.y = side * (front ? -0.35 : 0.35) * -1;
    const upper = joint(hip);
    upper.rotation.x = 0.5;
    part(upper, cg("mcUpper", () => mp([{ geo: limbGeo(0.085, 0.06, 0.45, 8) }, { geo: new THREE.SphereGeometry(0.1, 10, 8) }])), F.sec, true);
    const knee = joint(upper, 0, -0.45, 0);
    knee.rotation.x = -1.0;
    part(knee, cg("mcLower", () => mp([{ geo: limbGeo(0.065, 0.05, 0.5, 8) }, { geo: latheProfile([[0.016, -0.42], [0.016, -0.04]], 5), matrix: M(0, 0, -0.07) }, { geo: new THREE.SphereGeometry(0.075, 8, 6) }])), F.alloy, true);
    const ankle = joint(knee, 0, -0.5, 0);
    ankle.rotation.x = 0.5;
    const piston = joint(ankle);
    part(piston, cg("mcPiston", () => mp([{ geo: latheProfile([[0.05, -0.18], [0.04, 0.0]], 8) }, { geo: latheProfile([[0.025, -0.1], [0.025, 0.02]], 6), matrix: M(0, -0.08, 0) }])), F.sec, false);
    part(piston, cg("mcFoot", () => bevelBar(0.24, 0.05, 0.3, 0.02).translate(0, -0.2, 0.03)), F.alloy, true);
    rig.legs.push({ hip, upper, knee, ankle, piston, front, side });
  }
  rig.root = root;
  return rig;
}

/* ------------------------------------------------------------------------- */
/* Wave Boss: Hive Titan / Dreadnought Overlord (megabot)                     */
/* ------------------------------------------------------------------------- */

function buildBoss(spec, F) {
  const root = new THREE.Group();
  const titan = F.organic;
  const rig = { kind: "boss", dropItems: [], pelvisY: 0.82, spineY: 0.06, stride: 1.25, attackPost: 0.95, titan };
  rig.base = buildMiniatureBase(0.7, "scorched");
  root.add(rig.base);
  const body = joint(root, 0, BASE_H, 0);
  rig.body = body;
  const pelvis = joint(body, 0, rig.pelvisY, 0);
  rig.pelvis = pelvis;
  part(pelvis, cg(`bsPelvis:${titan}`, () => (titan ? latheProfile([[0.0005, -0.1], [0.2, -0.08], [0.24, 0.02], [0.18, 0.1], [0.0005, 0.12]], 10) : bevelBar(0.46, 0.2, 0.3, 0.04))), F.shell, true);
  for (const side of [1, -1]) {
    const hip = joint(pelvis, side * 0.2, -0.04, 0);
    part(hip, cg("bsThigh", () => limbGeo(0.13, 0.1, 0.38, 10)), F.limb, true);
    const knee = joint(hip, 0, -0.38, 0);
    part(knee, cg(`bsShin:${titan}`, () => mp([{ geo: limbGeo(0.11, 0.09, 0.36, 10) }, { geo: titan ? latheProfile([[0.06, 0], [0.0005, 0.16]], 6) : bevelBar(0.14, 0.2, 0.06, 0.02), matrix: titan ? M(0, -0.02, 0.08, 1.2, 0, 0) : M(0, -0.08, 0.1) }])), F.shell, true);
    const ankle = joint(knee, 0, -0.36, 0);
    part(ankle, cg(`bsFoot:${titan}`, () => (titan ? mp([-0.35, 0, 0.35].map((a) => ({ geo: latheProfile([[0.04, 0], [0.0005, 0.2]], 6), matrix: M(Math.sin(a) * 0.05, -0.03, 0.04, PI / 2 - 0.15, a, 0) }))) : bevelBar(0.22, 0.08, 0.32, 0.03).translate(0, -0.04, 0.05))), F.limb, true);
    if (side > 0) Object.assign(rig, { hipL: hip, kneeL: knee, ankleL: ankle });
    else Object.assign(rig, { hipR: hip, kneeR: knee, ankleR: ankle });
  }
  const spine = joint(pelvis, 0, rig.spineY, 0);
  rig.spine = spine;
  part(
    spine,
    cg(`bsTorso:${titan}`, () =>
      titan
        ? mp([
            { geo: latheProfile([[0.18, 0.0], [0.3, 0.12], [0.36, 0.3], [0.3, 0.48], [0.14, 0.56]], 14), matrix: M(0, 0, 0, 0, 0, 0, 1.1, 1, 0.85) },
            ...[0.12, 0.24, 0.36].map((y) => ({ geo: new THREE.TorusGeometry(0.33, 0.025, 5, 16), matrix: M(0, y, 0, PI / 2, 0, 0, 1.1, 0.85, 1) }))
          ])
        : mp([
            { geo: extrudeAt([[-0.3, 0], [0.3, 0], [0.4, 0.34], [0.26, 0.56], [-0.26, 0.56], [-0.4, 0.34]], 0.44, 0.05) },
            { geo: bevelBar(0.36, 0.3, 0.16, 0.04), matrix: M(0, 0.3, -0.28) }
          ])
    ),
    F.shell,
    true
  );
  part(spine, cg("bsCore", () => latheProfile([[0.0005, 0], [0.09, 0.01], [0.08, 0.04], [0.0005, 0.05]], 14).rotateX(PI / 2).translate(0, 0.3, 0.27)), F.glow, false);
  // Faction dorsal dressing
  const dress = cg(`bsDress:${F.style}`, () => {
    if (F.style === "biomech") {
      const scythe = extrudeAt([[0, 0], [0.5, 0.32], [0.65, 0.08], [0.27, -0.09]], 0.06, 0.016);
      return mp([{ geo: scythe, matrix: M(0.32, 0.52, -0.1, 0.2, -0.4, 0.3) }, { geo: scythe, matrix: M(-0.32, 0.52, -0.1, 0.2, PI + 0.4, -0.3) }]);
    }
    if (F.style === "airship") return latheProfile([[0.0005, -0.7], [0.3, -0.35], [0.34, 0.3], [0.0005, 0.7]], 14).applyMatrix4(M(0, 0.78, -0.25, PI / 2, 0, 0));
    if (F.style === "prism" || F.style === "cosmic") {
      const spire = latheProfile([[0.12, 0], [0.09, 0.36], [0.0005, 0.6]], 6);
      return mp([{ geo: spire, matrix: M(0.36, 0.46, -0.08, -0.15, 0, -0.35) }, { geo: spire, matrix: M(-0.36, 0.46, -0.08, -0.15, 0, 0.35) }, { geo: spire, matrix: M(0, 0.5, -0.22, -0.4, 0, 0, 0.8) }]);
    }
    const shape = new THREE.Shape();
    for (let i = 0; i < 20; i += 1) {
      const r = i % 2 === 0 ? 0.36 : 0.28;
      const a = (i / 20) * PI * 2;
      if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    shape.closePath();
    const hole = new THREE.Path();
    hole.absarc(0, 0, 0.12, 0, PI * 2, true);
    shape.holes.push(hole);
    const gear = new THREE.ExtrudeGeometry(shape, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 1 });
    gear.center();
    return gear.applyMatrix4(M(0, 0.4, -0.36));
  });
  part(spine, dress, F.limb, true);
  const neck = joint(spine, 0, 0.56, 0.02);
  const head = joint(neck, 0, 0.08, 0);
  rig.neck = neck;
  rig.head = head;
  part(
    head,
    cg(`bsHead:${titan}`, () =>
      titan
        ? mp([
            { geo: latheProfile([[0.0005, -0.1], [0.11, -0.06], [0.13, 0.04], [0.09, 0.14], [0.0005, 0.18]], 10), matrix: M(0, 0, 0.02, 0.35, 0, 0, 1, 1, 1.3) },
            { geo: tubeGeo([[0.08, 0.08, 0], [0.18, 0.2, -0.04], [0.22, 0.36, -0.12], [0.16, 0.46, -0.2]], 0.03, 10, 6) },
            { geo: tubeGeo([[-0.08, 0.08, 0], [-0.18, 0.2, -0.04], [-0.22, 0.36, -0.12], [-0.16, 0.46, -0.2]], 0.03, 10, 6) },
            { geo: tubeGeo([[0.03, 0.14, 0.04], [0.06, 0.3, 0.1], [0.12, 0.42, 0.16]], 0.01, 8, 4) },
            { geo: tubeGeo([[-0.03, 0.14, 0.04], [-0.06, 0.3, 0.1], [-0.12, 0.42, 0.16]], 0.01, 8, 4) }
          ])
        : mp([
            { geo: latheProfile([[0.0005, -0.08], [0.14, -0.07], [0.15, 0.08], [0.1, 0.15], [0.0005, 0.16]], 6) },
            ...Array.from({ length: 5 }, (_, k) => ({ geo: latheProfile([[0.025, 0], [0.0005, 0.16 + (k === 2 ? 0.08 : 0)]], 5), matrix: M((k - 2) * 0.06, 0.14, -0.02, -0.15, 0, (k - 2) * -0.25) }))
          ])
    ),
    F.shell,
    true
  );
  part(head, cg(`bsEyes:${titan}`, () => (titan ? mp([[0.05, 0.04], [-0.05, 0.04], [0.085, 0.0], [-0.085, 0.0]].map(([x, y]) => ({ geo: new THREE.SphereGeometry(0.024, 8, 6), matrix: M(x, y, 0.15) }))) : bevelBar(0.22, 0.04, 0.04, 0.01).translate(0, 0.03, 0.14))), F.eye, false);
  for (const side of [1, -1]) {
    const sh = joint(spine, side * 0.45, 0.46, 0);
    part(sh, cg("bsUArm", () => mp([{ geo: limbGeo(0.12, 0.1, 0.32, 10) }, { geo: new THREE.SphereGeometry(0.15, 10, 8), matrix: M(0, 0.02, 0, 0, 0, 0, 1, 0.8, 1) }])), F.limb, true);
    const el = joint(sh, 0, -0.32, 0);
    part(
      el,
      cg(`bsFArm:${titan}`, () =>
        titan
          ? mp([{ geo: limbGeo(0.1, 0.07, 0.28, 10) }, { geo: extrudeAt([[0, 0], [0.06, -0.1], [0.04, -0.34], [-0.02, -0.42], [-0.02, -0.08]], 0.05, 0.015), matrix: M(0, -0.24, 0.02, 0, PI / 2, 0) }])
          : mp([{ geo: limbGeo(0.1, 0.09, 0.26, 10) }, { geo: latheProfile([[0.12, -0.42], [0.1, -0.3], [0.13, -0.24]], 10) }, { geo: latheProfile([[0.06, -0.48], [0.06, -0.4]], 8) }])
      ),
      F.shell,
      true
    );
    const wr = joint(el, 0, -0.42, 0);
    if (!titan) part(wr, cg("bsFistGlow", () => new THREE.SphereGeometry(0.055, 8, 6).translate(0, -0.08, 0)), F.glow, false);
    if (side > 0) Object.assign(rig, { shL: sh, elL: el, wrL: wr });
    else Object.assign(rig, { shR: sh, elR: el, wrR: wr });
  }
  const shieldRing = joint(spine, 0, 0.3, 0);
  shieldRing.rotation.x = 0.35;
  part(shieldRing, cg("bsShield", () => mp([{ geo: new THREE.TorusGeometry(0.78, 0.022, 6, 48).rotateX(PI / 2) }, ...Array.from({ length: 6 }, (_, k) => ({ geo: new THREE.OctahedronGeometry(0.06, 0), matrix: M(Math.cos((k * PI) / 3) * 0.78, 0, Math.sin((k * PI) / 3) * 0.78) }))])), F.glow, false);
  rig.shieldRing = shieldRing;
  const spot = new THREE.Mesh(
    cg("bsSpot", () => new THREE.CylinderGeometry(0.2, 0.95, 2.5, 18, 1, true)),
    new THREE.MeshBasicMaterial({ color: F.glowHex, transparent: true, opacity: spec.isFinalBoss ? 0.22 : 0.15, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  );
  spot.position.y = 1.25;
  spot.userData.noOutline = true;
  root.add(spot);
  rig.spotlight = spot;
  rig.root = root;
  return rig;
}

/* ------------------------------------------------------------------------- */
/* Factory                                                                    */
/* ------------------------------------------------------------------------- */

export function buildInvaderMesh(invOrType, bank) {
  void bank;
  const spec =
    typeof invOrType === "string"
      ? { type: invOrType, factionStyle: "amphibious", primaryHex: 0x0ea5e9, secondaryHex: 0xb45309, glowHex: 0x38bdf8, isFinalBoss: false }
      : invOrType;
  const type = spec.type || "scout";
  const F = factionMats(spec);
  let rig;
  if (type === "saucer") rig = buildSaucer(spec, F);
  else if (type === "brute") rig = buildTrooper(spec, F);
  else if (type === "siege_walker") rig = buildMech(spec, F);
  else if (type === "megabot") rig = buildBoss(spec, F);
  else rig = buildSwarmer(spec, F);
  rig.type = type;
  rig.isBoss = type === "megabot";
  rig.isFinalBoss = Boolean(spec.isFinalBoss);
  const scale = type === "megabot" ? (spec.isFinalBoss ? 2.2 : 1.8) : type === "brute" ? 1.05 : 1;
  rig.root.scale.setScalar(scale);
  rig.scale = scale;
  rig.stride = (rig.stride || 1) * scale;
  return finalizeRig(rig.root, rig, type === "megabot" ? 0.012 : 0.017);
}
