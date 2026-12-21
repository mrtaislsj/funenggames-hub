// Multiplayer Preset 5: Safari Companion Showdown (mp_pet_arena) — Dedicated 3D Savanna Module
// Primary Engine: ENGINE_A_THREE_3D (Three.js r187+ WebGPU / WebGL 2 Golden-Hour Savanna & 3D Companions)
// Fallback / Preview: ENGINE_E_CANVAS_ART (PAINTERLY_STORYBOOK)
// Readability Surface: warm-parchment
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import {
  createMpPetArenaSceneRenderer,
  createPetArena
} from "../arena-pet-arena.js?v=6";
import { buildThreePbrMaterial } from "../../../live/textures/pbr-baker.js?v=1";
import {
  create3DWildlifeCompanion,
  createFlutedColumn3D,
  createFresnelSpotlightCone
} from "../../../live/engines/three-kit.js?v=1";

export function createMode() {
  const base2D = createMpPetArenaSceneRenderer();
  let s3d = null;

  return {
    ...base2D,
    id: "mp_pet_arena",
    name: "Safari Companion Showdown",
    engine: "ENGINE_A_THREE_3D",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "PAINTERLY_STORYBOOK",
    readabilitySurface: "warm-parchment",
    primary: "#e89c38",
    accent: "#4da878",
    cameraConfig: {
      fov: 42,
      position: [0, 5.4, 15.8],
      lookAt: [0, 1.6, 0]
    },
    environmentConfig: {
      envPreset: "golden_savanna",
      skyTop: "#2b568c",
      skyMid: "#c9744d",
      skyHorizon: "#f7c873",
      groundBounce: "#544224",
      fogColor: "#e8b478",
      fogDensity: 0.012,
      keyColor: "#fae4b0",
      keyIntensity: 2.5,
      rimColor: "#8ce8ff",
      rimIntensity: 1.25,
      accentColor: "#f7b940",
      exposure: 1.22
    },

    setup3D({ THREE, scene, disposables }) {
      const savannaMat = buildThreePbrMaterial(THREE, "savanna_turf", { tint: "#8c9c4a", repeatX: 6, repeatY: 6 }, disposables);
      const stoneMat = buildThreePbrMaterial(THREE, "carved_ashlar", { tint: "#a89882", repeatX: 3, repeatY: 3 }, disposables);
      const barkMat = buildThreePbrMaterial(THREE, "varnished_oak", { tint: "#5c3b24" }, disposables);
      const canopyMat = buildThreePbrMaterial(THREE, "savanna_turf", { tint: "#467a3e" }, disposables);

      // 1. Golden-Hour Savanna Ground + Ancient Circular Stone Duel Ring
      const groundGeo = new THREE.CylinderGeometry(20, 20, 0.5, 32);
      const arenaGeo = new THREE.CylinderGeometry(6.8, 7.2, 0.36, 28);
      disposables.push(groundGeo, arenaGeo);

      const ground = new THREE.Mesh(groundGeo, savannaMat);
      ground.position.y = -0.25;
      ground.receiveShadow = true;

      const arenaRing = new THREE.Mesh(arenaGeo, stoneMat);
      arenaRing.position.y = 0.16;
      arenaRing.receiveShadow = true;
      scene.add(ground, arenaRing);

      // 2. Weathered Stone Ruin Columns & Flat-Topped 3D Acacia Trees on Horizon
      for (let i = 0; i < 5; i += 1) {
        const ang = -1.15 + (i / 4) * 2.3;
        const ruin = createFlutedColumn3D(
          THREE,
          { radius: 0.58, height: 2.6 + (i % 2) * 1.4, pbrPreset: "carved_ashlar", trimColor: "#d99e3b" },
          disposables
        );
        ruin.group.position.set(Math.sin(ang) * 7.8, 0.15, -Math.cos(ang) * 5.8 - 1.2);
        scene.add(ruin.group);
      }

      const trunkGeo = new THREE.CylinderGeometry(0.18, 0.32, 3.8, 8);
      const crownGeo = new THREE.CylinderGeometry(2.4, 1.6, 0.55, 12);
      disposables.push(trunkGeo, crownGeo);
      for (const side of [-1, 1]) {
        const tree = new THREE.Group();
        tree.position.set(side * 9.2, 0, -4.5);
        const tr = new THREE.Mesh(trunkGeo, barkMat);
        tr.position.y = 1.9;
        tr.rotation.z = side * -0.14;
        tr.castShadow = true;
        const cr = new THREE.Mesh(crownGeo, canopyMat);
        cr.position.set(side * 0.35, 3.85, 0);
        cr.castShadow = true;
        tree.add(tr, cr);
        scene.add(tree);
      }

      // 3. 96 Instanced Wind-Swaying 3D Savanna Grass Blades
      const bladeGeo = new THREE.ConeGeometry(0.08, 0.72, 4);
      bladeGeo.translate(0, 0.36, 0);
      disposables.push(bladeGeo);
      const grassMesh = new THREE.InstancedMesh(bladeGeo, canopyMat, 96);
      scene.add(grassMesh);

      // 4. Four Sculpted 3D Wildlife Companions on Carved Pedestals (Lion, Falcon, Turtle, Fox)
      const specs = [
        { species: "lion", pri: "#e89c38", sec: "#8c4a1c", acc: "#fae27a", x: -4.1, z: 1.0, rotY: 0.65 },
        { species: "falcon", pri: "#3c84d9", sec: "#1e4478", acc: "#9ee8ff", x: -1.45, z: 1.9, rotY: 0.25 },
        { species: "turtle", pri: "#3ca86e", sec: "#1e5c42", acc: "#9ef2c2", x: 1.45, z: 1.9, rotY: -0.25 },
        { species: "fox", pri: "#e05a38", sec: "#78281c", acc: "#fae69e", x: 4.1, z: 1.0, rotY: -0.65 }
      ];
      const pedGeo = new THREE.CylinderGeometry(1.15, 1.32, 0.42, 12);
      disposables.push(pedGeo);

      const companions = specs.map((sp, idx) => {
        const ped = new THREE.Mesh(pedGeo, stoneMat);
        ped.position.set(sp.x, 0.42, sp.z);
        ped.receiveShadow = true;
        ped.castShadow = true;
        scene.add(ped);

        const comp = create3DWildlifeCompanion(
          THREE,
          { species: sp.species, primaryHex: sp.pri, secondaryHex: sp.sec, accentHex: sp.acc },
          disposables
        );
        comp.group.position.set(sp.x, 0.63, sp.z);
        comp.group.rotation.y = sp.rotY;
        scene.add(comp.group);
        return { comp, idx, x: sp.x, z: sp.z, acc: sp.acc };
      });

      const sunRay = createFresnelSpotlightCone(
        THREE,
        { topRadius: 1.4, bottomRadius: 6.2, height: 14, color: "#fae29c", opacity: 0.18 },
        disposables
      );
      sunRay.position.set(-2.5, 11.5, -2.0);
      sunRay.rotation.z = -0.22;
      scene.add(sunRay);

      s3d = { companions, grassMesh, dummy: new THREE.Object3D() };
    },

    update3D({ dt, time, particles }) {
      if (!s3d) return;

      s3d.companions.forEach((c) => {
        const lunge = Math.max(0, Math.sin(time * 2.1 + c.idx * 1.6) - 0.65) * 1.4;
        c.comp.animate(time, c.idx * 1.3, lunge);
        if (lunge > 0.35 && Math.random() < dt * 8) {
          particles.burst(c.x, 1.5, c.z + 0.6, 3, {
            colors: [c.acc, "#faf2df"],
            speed: 3.5,
            gravity: 2.2,
            scale: 0.5,
            maxLife: 0.65
          });
        }
      });

      const dummy = s3d.dummy;
      for (let i = 0; i < 96; i += 1) {
        const ang = (i / 96) * Math.PI * 2;
        const rad = 7.4 + (i % 5) * 0.9;
        dummy.position.set(Math.cos(ang) * rad, 0.02, Math.sin(ang) * rad * 0.8);
        dummy.rotation.set(0, ang, Math.sin(time * 3.2 + i * 0.5) * 0.24);
        dummy.updateMatrix();
        s3d.grassMesh.setMatrixAt(i, dummy.matrix);
      }
      s3d.grassMesh.instanceMatrix.needsUpdate = true;

      // Drifting golden savanna pollen motes
      if (Math.random() < dt * 9) {
        particles.burst((Math.random() - 0.5) * 12, 2.2 + Math.random() * 2.5, (Math.random() - 0.5) * 6, 1, {
          colors: ["#fae69e", "#c9f2a6"],
          speed: 0.9,
          gravity: 0.15,
          scale: 0.38,
          maxLife: 1.8
        });
      }
    }
  };
}

export { createPetArena };
export default createMode;
