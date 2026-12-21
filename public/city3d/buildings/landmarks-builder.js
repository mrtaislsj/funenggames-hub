// Dedicated Multi-Part 3D Builders for the 6 Connected Hub Landmarks on Main Street
// Tapping or walking up to any landmark routes seamlessly to the corresponding hub view or activity page.
// Zero vector markup, zero emojis.

import * as THREE from "three";
import { createArchFrameGeometry, createGableRoofGeometry, createTiledBoxGeometry } from "../../shared3d/geometry/world-uv.js";
import { createStyledPbrMaterial } from "../../shared3d/textures/pbr-bank.js";
import { MAIN_STREET_LANDMARKS } from "../city3d-layout.js";

export { MAIN_STREET_LANDMARKS };

export function buildAllMainStreetLandmarks() {
  const root = new THREE.Group();
  root.name = "MainStreetLandmarks";
  const animatedBulbs = [];
  const pickTargets = [];

  const stoneMat = createStyledPbrMaterial("limestone_wall", { sharedKey: "lm_stone", roughness: 0.6 });
  const walnutMat = createStyledPbrMaterial("walnut_wood", { sharedKey: "lm_walnut", roughness: 0.42, clearcoat: 0.3 });
  const brassMat = createStyledPbrMaterial("brushed_brass", { sharedKey: "lm_brass", roughness: 0.24, metalness: 0.85 });
  const roofMat = createStyledPbrMaterial("terracotta_tile", { sharedKey: "lm_roof", roughness: 0.56 });
  const marbleMat = createStyledPbrMaterial("white_marble", { sharedKey: "lm_marble", roughness: 0.24, clearcoat: 0.4 });
  const glassMat = createStyledPbrMaterial(null, {
    sharedKey: "lm_glass",
    color: "#c8f2f6",
    roughness: 0.1,
    metalness: 0.05,
    transmission: 0.68,
    ior: 1.5,
    iridescence: 0.25,
    transparent: true,
    opacity: 0.72
  });
  const neonCyanMat = new THREE.MeshStandardMaterial({
    color: "#52f2ff",
    emissive: new THREE.Color("#1ad9f2"),
    emissiveIntensity: 1.15,
    roughness: 0.2
  });
  const neonPinkMat = new THREE.MeshStandardMaterial({
    color: "#ff7bc0",
    emissive: new THREE.Color("#eb3b96"),
    emissiveIntensity: 1.1,
    roughness: 0.2
  });

  for (const def of MAIN_STREET_LANDMARKS) {
    const group = new THREE.Group();
    group.position.set(def.x, 0.12, def.z);
    group.rotation.y = def.rotY;
    group.userData.landmarkId = def.id;

    if (def.id === "landmark_arcade") {
      // Glossy Brushed Brass & Retro-Arcade Grand Hall
      const plinth = new THREE.Mesh(createTiledBoxGeometry(11.6, 0.45, 7.6, 1.5), marbleMat);
      plinth.position.y = 0.22;
      const hall = new THREE.Mesh(createTiledBoxGeometry(10.6, 5.8, 6.6, 1.6), walnutMat);
      hall.position.y = 3.3;
      hall.castShadow = true;
      hall.receiveShadow = true;
      const brassCornice = new THREE.Mesh(createTiledBoxGeometry(11.2, 0.48, 7.1, 1.2), brassMat);
      brassCornice.position.y = 6.35;

      const archEntry = new THREE.Mesh(createArchFrameGeometry(4.4, 4.2, 1.5, 2.8, 0.65), brassMat);
      archEntry.position.set(0, 0.42, 3.4);

      const marqueeBoard = new THREE.Mesh(new THREE.BoxGeometry(7.6, 1.25, 0.45), walnutMat);
      marqueeBoard.position.set(0, 5.3, 3.55);
      const neonTrim = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.16, 0.52), neonCyanMat);
      neonTrim.position.set(0, 5.85, 3.58);
      const neonTrimBot = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.16, 0.52), neonPinkMat);
      neonTrimBot.position.set(0, 4.75, 3.58);

      // Chasing marquee bulbs
      for (let b = 0; b < 12; b += 1) {
        const bulbMat = new THREE.MeshStandardMaterial({
          color: "#fff1b8",
          emissive: new THREE.Color("#ffb732"),
          emissiveIntensity: 0.9
        });
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), bulbMat);
        bulb.position.set(-3.3 + b * 0.6, 5.3, 3.82);
        group.add(bulb);
        animatedBulbs.push({ mat: bulbMat, idx: b });
      }
      group.add(plinth, hall, brassCornice, archEntry, marqueeBoard, neonTrim, neonTrimBot);
    } else if (def.id === "landmark_greenhouse") {
      // Warm Woodcraft & Botanical Sunroom Glass Conservatory
      const base = new THREE.Mesh(createTiledBoxGeometry(13.6, 0.85, 8.8, 1.4), stoneMat);
      base.position.y = 0.42;
      const glassBody = new THREE.Mesh(new THREE.BoxGeometry(12.4, 3.8, 7.6), glassMat);
      glassBody.position.y = 2.75;
      const dome = new THREE.Mesh(
        new THREE.CylinderGeometry(3.8, 3.8, 12.4, 18, 1, false, 0, Math.PI),
        glassMat
      );
      dome.rotation.z = Math.PI * 0.5;
      dome.rotation.y = Math.PI * 0.5;
      dome.position.y = 4.65;

      // Oak & Brass structural conservatory ribs
      for (let r = -5.2; r <= 5.2; r += 2.6) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.22, 4.0, 7.85), brassMat);
        rib.position.set(r, 2.75, 0);
        group.add(rib);
      }
      // Lush indoor botanical silhouettes visible through conservatory glass
      const palmMat = createStyledPbrMaterial(null, { color: "#3d8c54", roughness: 0.65, foliageSway: 0.35 });
      for (let p = -3.8; p <= 3.8; p += 1.9) {
        const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 1), palmMat);
        bush.position.set(p, 1.9, 0);
        group.add(bush);
      }
      const porch = new THREE.Mesh(createArchFrameGeometry(3.6, 3.8, 1.2, 2.2, 0.8), brassMat);
      porch.position.set(0, 0.42, 4.1);
      group.add(base, glassBody, dome, porch);
    } else if (def.id === "landmark_shop") {
      // Grand Furniture & Exterior Boutique Shopfront
      const body = new THREE.Mesh(createTiledBoxGeometry(9.6, 4.8, 7.2, 1.4), stoneMat);
      body.position.y = 2.4;
      body.castShadow = true;
      const roof = new THREE.Mesh(createGableRoofGeometry(9.8, 1.9, 7.4, 0.35), roofMat);
      roof.position.y = 4.8;
      roof.castShadow = true;

      // Twin brass-framed display windows + striped boutique awning
      for (const wx of [-2.6, 2.6]) {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.1, 0.3), brassMat);
        frame.position.set(wx, 1.8, 3.62);
        const pane = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.8, 0.36), glassMat);
        pane.position.set(wx, 1.8, 3.64);
        const awningMat = createStyledPbrMaterial("fabric_velvet", { color: "#c24646", sheen: 0.65 });
        const awning = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.22, 1.15), awningMat);
        awning.position.set(wx, 3.05, 4.05);
        awning.rotation.x = 0.28;
        group.add(frame, pane, awning);
      }
      const door = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.6, 0.32), walnutMat);
      door.position.set(0, 1.35, 3.6);
      group.add(body, roof, door);
    } else if (def.id === "landmark_pinboard") {
      // Timber-and-Brass Class Bulletin Kiosk
      const pad = new THREE.Mesh(createTiledBoxGeometry(3.8, 0.26, 2.2, 1.0), stoneMat);
      pad.position.y = 0.13;
      const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 2.9, 10), walnutMat);
      postL.position.set(-1.35, 1.55, 0);
      postL.castShadow = true;
      const postR = postL.clone();
      postR.position.x = 1.35;
      const board = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.55, 0.22), walnutMat);
      board.position.set(0, 1.95, 0);
      const canopy = new THREE.Mesh(createGableRoofGeometry(3.2, 0.85, 1.6, 0.2), roofMat);
      canopy.position.y = 2.95;

      const noteColors = ["#fef08a", "#bae6fd", "#fbcfe8", "#bbf7d0", "#fed7aa"];
      noteColors.forEach((hex, idx) => {
        const note = new THREE.Mesh(
          new THREE.BoxGeometry(0.36, 0.42, 0.04),
          new THREE.MeshStandardMaterial({ color: hex, roughness: 0.7 })
        );
        note.position.set(-0.8 + (idx % 3) * 0.78, 2.15 - Math.floor(idx / 3) * 0.55, 0.14);
        note.rotation.z = (idx % 2 === 0 ? 1 : -1) * 0.07;
        group.add(note);
      });
      group.add(pad, postL, postR, board, canopy);
    } else if (def.id === "landmark_colosseum") {
      // Classical Fluted Marble Colosseum Gate
      const steps = new THREE.Mesh(createTiledBoxGeometry(9.4, 0.55, 5.8, 1.4), marbleMat);
      steps.position.y = 0.27;
      const archWall = new THREE.Mesh(createArchFrameGeometry(7.8, 4.8, 1.8, 3.2, 1.6), stoneMat);
      archWall.position.y = 0.55;
      archWall.castShadow = true;
      for (const cx of [-3.1, -1.9, 1.9, 3.1]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.35, 4.5, 14), marbleMat);
        col.position.set(cx, 2.8, 1.05);
        col.castShadow = true;
        group.add(col);
      }
      const pediment = new THREE.Mesh(createGableRoofGeometry(8.2, 1.45, 2.2, 0.2), marbleMat);
      pediment.position.set(0, 5.15, 0.3);
      group.add(steps, archWall, pediment);
    } else if (def.id === "landmark_playground") {
      // Twin-Turret Storybook Playground Archway
      for (const tx of [-2.8, 2.8]) {
        const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.08, 4.4, 14), stoneMat);
        tower.position.set(tx, 2.2, 0);
        tower.castShadow = true;
        const cone = new THREE.Mesh(new THREE.ConeGeometry(1.3, 1.8, 14), roofMat);
        cone.position.set(tx, 5.2, 0);
        cone.castShadow = true;
        group.add(tower, cone);
      }
      const spanBeam = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.72, 0.8), brassMat);
      spanBeam.position.set(0, 3.95, 0);
      group.add(spanBeam);
    }

    // Invisible click collider box for crisp raycasting
    const hitBox = new THREE.Mesh(
      new THREE.BoxGeometry(10.5, 6.2, 7.6),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitBox.position.y = 3.1;
    hitBox.userData = { pickKind: "landmark", landmarkId: def.id };
    group.add(hitBox);
    pickTargets.push(hitBox);

    root.add(group);
  }

  function update(time) {
    for (let i = 0; i < animatedBulbs.length; i += 1) {
      const b = animatedBulbs[i];
      const wave = 0.5 + 0.5 * Math.sin(time * 6.5 - b.idx * 0.7);
      b.mat.emissiveIntensity = 0.35 + wave * 1.25;
    }
  }

  return { root, pickTargets, update };
}
