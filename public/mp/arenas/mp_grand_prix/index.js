// Multiplayer Preset 2: Skyway & Circuit Grand Prix (mp_grand_prix) — Dedicated 3D Module
// Primary Engine: ENGINE_A_THREE_3D (Three.js r187+ WebGPU / WebGL 2 Elevated Neon-Cloud 3D Circuit)
// Fallback / Preview: ENGINE_E_CANVAS_ART (NEON_HYPER_ARCADE)
// Readability Surface: dark-frosted
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import {
  createGrandPrixArena,
  createMpGrandPrixSceneRenderer
} from "../arena-grand-prix.js?v=5";
import { buildThreePbrMaterial } from "../../../live/textures/pbr-baker.js?v=1";
import {
  createFresnelSpotlightCone,
  createHoverKart3D
} from "../../../live/engines/three-kit.js?v=1";

export function createMode() {
  const base2D = createMpGrandPrixSceneRenderer();
  let s3d = null;

  return {
    ...base2D,
    id: "mp_grand_prix",
    name: "Skyway & Circuit Grand Prix",
    engine: "ENGINE_A_THREE_3D",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "NEON_HYPER_ARCADE",
    readabilitySurface: "dark-frosted",
    primary: "#14c2e8",
    accent: "#f02e7e",
    cameraConfig: {
      fov: 46,
      position: [0, 7.6, 17.2],
      lookAt: [0, 1.2, -1.0]
    },
    environmentConfig: {
      envPreset: "cyber_twilight",
      skyTop: "#09081f",
      skyMid: "#1e164a",
      skyHorizon: "#4b2478",
      groundBounce: "#1b1442",
      fogColor: "#24164d",
      fogDensity: 0.013,
      keyColor: "#f2e8ff",
      keyIntensity: 2.3,
      rimColor: "#28e8ff",
      rimIntensity: 1.7,
      accentColor: "#ff3c96",
      exposure: 1.22
    },

    setup3D({ THREE, scene, disposables }) {
      const trackMat = buildThreePbrMaterial(THREE, "holo_circuit", { repeatX: 12, repeatY: 3, clearcoat: 0.75 }, disposables);
      const railMat = new THREE.MeshStandardMaterial({
        color: "#28e8ff",
        emissive: "#28e8ff",
        emissiveIntensity: 1.9,
        roughness: 0.2
      });
      const pinkRailMat = new THREE.MeshStandardMaterial({
        color: "#ff3c96",
        emissive: "#ff3c96",
        emissiveIntensity: 1.9,
        roughness: 0.2
      });
      const towerMat = buildThreePbrMaterial(THREE, "brushed_steel", { tint: "#1c2448", emissive: "#28c8f5", emissiveIntensity: 0.25 }, disposables);
      disposables.push(railMat, pinkRailMat);

      // 1. Elevated Banking 3D Skyway Oval Circuit + Glowing Plasma Guardrails
      const roadGeo = new THREE.RingGeometry(5.6, 9.6, 56, 2);
      roadGeo.rotateX(-Math.PI * 0.5);
      const outerRailGeo = new THREE.TorusGeometry(9.65, 0.11, 10, 56);
      outerRailGeo.rotateX(Math.PI * 0.5);
      const innerRailGeo = new THREE.TorusGeometry(5.55, 0.11, 10, 56);
      innerRailGeo.rotateX(Math.PI * 0.5);
      disposables.push(roadGeo, outerRailGeo, innerRailGeo);

      const road = new THREE.Mesh(roadGeo, trackMat);
      road.scale.set(1.25, 1, 0.72);
      road.receiveShadow = true;

      const outerRail = new THREE.Mesh(outerRailGeo, pinkRailMat);
      outerRail.scale.set(1.25, 1, 0.72);
      outerRail.position.y = 0.16;

      const innerRail = new THREE.Mesh(innerRailGeo, railMat);
      innerRail.scale.set(1.25, 1, 0.72);
      innerRail.position.y = 0.16;
      scene.add(road, outerRail, innerRail);

      // 2. Holographic Laser Start/Finish Gantry Arch + Sweeping Stadium Cones
      const archPillarGeo = new THREE.CylinderGeometry(0.22, 0.26, 4.2, 10);
      const archBeamGeo = new THREE.BoxGeometry(5.8, 0.52, 0.42);
      disposables.push(archPillarGeo, archBeamGeo);
      const archGroup = new THREE.Group();
      archGroup.position.set(0, 0, 5.45);
      const pL = new THREE.Mesh(archPillarGeo, towerMat);
      pL.position.set(-2.6, 2.1, 0);
      const pR = new THREE.Mesh(archPillarGeo, towerMat);
      pR.position.set(2.6, 2.1, 0);
      const topBeam = new THREE.Mesh(archBeamGeo, pinkRailMat);
      topBeam.position.set(0, 4.1, 0);
      archGroup.add(pL, pR, topBeam);
      scene.add(archGroup);

      const spotL = createFresnelSpotlightCone(THREE, { topRadius: 0.3, bottomRadius: 3.4, height: 11, color: "#28e8ff", opacity: 0.20 }, disposables);
      spotL.position.set(-7.5, 9.2, -3.5);
      const spotR = createFresnelSpotlightCone(THREE, { topRadius: 0.3, bottomRadius: 3.4, height: 11, color: "#ff3c96", opacity: 0.20 }, disposables);
      spotR.position.set(7.5, 9.2, -3.5);
      scene.add(spotL, spotR);

      // 3. Distant Megacity Skyline Towers Rising Below the Skyway
      const bldgGeo = new THREE.BoxGeometry(1.4, 1, 1.4);
      disposables.push(bldgGeo);
      for (let i = 0; i < 24; i += 1) {
        const bh = 5 + (i * 2.7) % 11;
        const b = new THREE.Mesh(bldgGeo, towerMat);
        b.scale.set(1 + (i % 3) * 0.35, bh, 1 + (i % 2) * 0.4);
        const ang = (i / 24) * Math.PI * 2;
        const dist = 16 + (i % 3) * 3.5;
        b.position.set(Math.cos(ang) * dist, -9.5 + bh * 0.5, Math.sin(ang) * dist - 4);
        scene.add(b);
      }

      // 4. Five Aerodynamic 3D Hover-Karts Racing Around the Circuit
      const kartPalette = [
        { body: "#ff3c82", glow: "#28e8ff" },
        { body: "#28c8f5", glow: "#fae27a" },
        { body: "#f5c238", glow: "#ff3c82" },
        { body: "#45e09e", glow: "#28e8ff" },
        { body: "#a85cf5", glow: "#fae27a" }
      ];
      const karts = kartPalette.map((kp, idx) => {
        const k = createHoverKart3D(THREE, { bodyHex: kp.body, glowHex: kp.glow }, disposables);
        scene.add(k.group);
        return { kart: k, idx, glow: kp.glow };
      });

      s3d = { karts, spotL, spotR };
    },

    update3D({ dt, time, players, particles }) {
      if (!s3d) return;
      s3d.spotL.rotation.z = Math.sin(time * 1.3) * 0.36;
      s3d.spotR.rotation.z = -Math.sin(time * 1.3) * 0.36;

      s3d.karts.forEach((item, idx) => {
        const p = players[idx];
        const scoreBoost = p ? Math.min(2.2, (Number(p.score) || 0) * 0.0005) : 0;
        const laneR = 6.3 + (idx % 3) * 1.1;
        const theta = time * (0.95 + idx * 0.07) + idx * 1.15 + scoreBoost;

        const rx = Math.cos(theta) * laneR * 1.25;
        const rz = Math.sin(theta) * laneR * 0.72;
        const tx = -Math.sin(theta) * laneR * 1.25;
        const tz = Math.cos(theta) * laneR * 0.72;
        const heading = Math.atan2(tx, tz);

        item.kart.group.position.set(rx, 0.14 + Math.sin(time * 7 + idx) * 0.06, rz);
        item.kart.group.rotation.y = heading;
        item.kart.group.rotation.z = -0.24; // Dynamic inward track banking

        if (Math.random() < dt * 14) {
          particles.burst(rx, 0.45, rz, 1, {
            colors: [item.glow, "#faf0d2"],
            speed: 2.4,
            gravity: 0.4,
            scale: 0.48,
            maxLife: 0.45
          });
        }
      });
    }
  };
}

export { createGrandPrixArena };
export default createMode;
