// Mode 26: Grand Balance Seesaw — 3D Circus Big-Top, Instanced Foam Ball Pit & Sculpted Weights
// Primary Engine: ENGINE_A_THREE_3D (Three.js r187+ WebGPU / WebGL 2 + Gilded Studio PMREM)
// Fallback / Preview: ENGINE_E_CANVAS_ART (BRUSHED_TACTILE_DIORAMA)
// Readability Surface: warm-parchment
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import { Spring1D } from "../../live-vfx.js?v=5";
import { buildThreePbrMaterial } from "../../textures/pbr-baker.js?v=1";
import { createFresnelSpotlightCone } from "../../engines/three-kit.js?v=1";
import { triggerMaterialFoley } from "../../audio/foley-synth.js?v=3";
import {
  drawDiegeticBar,
  drawForegroundFrame,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  drawTexturedBevelPanel
} from "../../live-stage.js?v=7";

export function createMode() {
  const tiltSpring = new Spring1D(0, 120, 12);
  let dropBounce = 0;
  let s3d = null;

  // Pre-seeded big-top spectators on three bleacher tiers + bunting garlands.
  const CROWD_COLS = ["#e84a5f", "#2b7de0", "#fad02c", "#5be0a6", "#c56bff", "#f79438", "#efe2c8"];
  const crowd = [];
  for (let row = 0; row < 3; row += 1) {
    const count = 16 - row * 2;
    for (let i = 0; i < count; i += 1) {
      const x = 16 + row * 10 + i * ((448 - row * 20) / (count - 1));
      if (x > 196 && x < 284) continue; // keep the fulcrum aisle clear
      crowd.push({ x, y: 176 - row * 13, row, col: CROWD_COLS[(i * 3 + row * 2) % CROWD_COLS.length], ph: (i * 1.37 + row * 0.7) % 6.28, cheer: (i + row) % 3 === 0 });
    }
  }
  const garlands = [
    { x0: 0, x1: 160, y: 62, sag: 16 },
    { x0: 160, x1: 320, y: 58, sag: 18 },
    { x0: 320, x1: 480, y: 62, sag: 16 }
  ];
  const FLAG_COLS = ["#fad02c", "#e84a5f", "#2b7de0", "#5be0a6"];

  function build3DUprightPiano(THREE, oakMat, brassMat, disposables) {
    const piano = new THREE.Group();
    const ivoryMat = new THREE.MeshPhysicalMaterial({ color: "#faf2e1", roughness: 0.2, clearcoat: 0.7 });
    const ebonyMat = new THREE.MeshStandardMaterial({ color: "#1c1f2e", roughness: 0.35 });
    disposables.push(ivoryMat, ebonyMat);

    const cabGeo = new THREE.BoxGeometry(1.75, 1.55, 0.92);
    const bedGeo = new THREE.BoxGeometry(1.78, 0.18, 0.56);
    const keyWhiteGeo = new THREE.BoxGeometry(0.14, 0.08, 0.38);
    const keyBlackGeo = new THREE.BoxGeometry(0.09, 0.11, 0.24);
    const pedalGeo = new THREE.BoxGeometry(0.08, 0.06, 0.24);
    disposables.push(cabGeo, bedGeo, keyWhiteGeo, keyBlackGeo, pedalGeo);

    const cab = new THREE.Mesh(cabGeo, oakMat);
    cab.position.set(0, 0.78, -0.14);
    cab.castShadow = true;
    const keyBed = new THREE.Mesh(bedGeo, oakMat);
    keyBed.position.set(0, 0.74, 0.32);
    keyBed.castShadow = true;
    piano.add(cab, keyBed);

    // 9 Sculpted Ivory Keys + 5 Ebony Accidentals
    for (let k = 0; k < 9; k += 1) {
      const kx = -0.64 + k * 0.16;
      const wk = new THREE.Mesh(keyWhiteGeo, ivoryMat);
      wk.position.set(kx, 0.85, 0.38);
      piano.add(wk);
      if (k !== 2 && k !== 6 && k < 8) {
        const bk = new THREE.Mesh(keyBlackGeo, ebonyMat);
        bk.position.set(kx + 0.08, 0.90, 0.30);
        piano.add(bk);
      }
    }

    // Twin Brass Sustain & Soft Pedals
    for (const px of [-0.14, 0.14]) {
      const ped = new THREE.Mesh(pedalGeo, brassMat);
      ped.position.set(px, 0.08, 0.36);
      piano.add(ped);
    }
    return piano;
  }

  function build3DForgedAnvil(THREE, ironMat, disposables) {
    const anvil = new THREE.Group();
    const baseGeo = new THREE.BoxGeometry(1.35, 0.26, 0.82);
    const waistGeo = new THREE.BoxGeometry(0.84, 0.38, 0.54);
    const faceGeo = new THREE.BoxGeometry(1.48, 0.30, 0.72);
    const hornGeo = new THREE.ConeGeometry(0.28, 0.82, 14);
    hornGeo.rotateZ(-Math.PI * 0.5);
    disposables.push(baseGeo, waistGeo, faceGeo, hornGeo);

    const base = new THREE.Mesh(baseGeo, ironMat);
    base.position.y = 0.13;
    const waist = new THREE.Mesh(waistGeo, ironMat);
    waist.position.y = 0.44;
    const face = new THREE.Mesh(faceGeo, ironMat);
    face.position.y = 0.76;
    const horn = new THREE.Mesh(hornGeo, ironMat);
    horn.position.set(1.10, 0.76, 0);

    for (const m of [base, waist, face, horn]) {
      m.castShadow = true;
      anvil.add(m);
    }
    return anvil;
  }

  function build3DWatermelonAndDuck(THREE, disposables) {
    const grp = new THREE.Group();
    const rindMat = new THREE.MeshPhysicalMaterial({ color: "#349c5c", roughness: 0.28, clearcoat: 0.6 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: "#195232", roughness: 0.4 });
    const duckMat = new THREE.MeshPhysicalMaterial({ color: "#f7cc38", roughness: 0.2, clearcoat: 0.8 });
    const beakMat = new THREE.MeshStandardMaterial({ color: "#f26b26", roughness: 0.35 });
    disposables.push(rindMat, stripeMat, duckMat, beakMat);

    const melonGeo = new THREE.SphereGeometry(0.68, 18, 14);
    melonGeo.scale(1.28, 0.94, 0.96);
    const bandGeo = new THREE.TorusGeometry(0.66, 0.045, 8, 22);
    disposables.push(melonGeo, bandGeo);

    const melon = new THREE.Mesh(melonGeo, rindMat);
    melon.position.set(-1.35, 0.64, 0);
    melon.castShadow = true;
    grp.add(melon);
    for (let b = 0; b < 3; b += 1) {
      const band = new THREE.Mesh(bandGeo, stripeMat);
      band.position.copy(melon.position);
      band.scale.set(1.28, 0.94, 0.96);
      band.rotation.y = (b / 3) * Math.PI;
      grp.add(band);
    }

    // Giant Glossy Circus Rubber Duck beside the Watermelon
    const bodyGeo = new THREE.SphereGeometry(0.46, 14, 12);
    bodyGeo.scale(1.22, 0.88, 0.96);
    const headGeo = new THREE.SphereGeometry(0.30, 14, 12);
    const billGeo = new THREE.ConeGeometry(0.14, 0.28, 10);
    billGeo.rotateZ(-Math.PI * 0.5);
    disposables.push(bodyGeo, headGeo, billGeo);

    const dBody = new THREE.Mesh(bodyGeo, duckMat);
    dBody.position.set(0.35, 0.40, 0.1);
    dBody.castShadow = true;
    const dHead = new THREE.Mesh(headGeo, duckMat);
    dHead.position.set(0.62, 0.82, 0.1);
    dHead.castShadow = true;
    const dBill = new THREE.Mesh(billGeo, beakMat);
    dBill.position.set(0.95, 0.78, 0.1);
    grp.add(dBody, dHead, dBill);
    return grp;
  }

  return {
    id: "grand_seesaw",
    name: "Grand Balance Seesaw",
    engine: "ENGINE_A_THREE_3D",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "BRUSHED_TACTILE_DIORAMA",
    readabilitySurface: "warm-parchment",
    primary: "#e84a5f",
    accent: "#2b7de0",
    cameraConfig: {
      fov: 41,
      position: [0, 4.9, 15.2],
      lookAt: [0, 2.5, 0]
    },
    environmentConfig: {
      envPreset: "studio_gilded",
      skyTop: "#2c1c47",
      skyMid: "#702d54",
      skyHorizon: "#cf684e",
      groundBounce: "#472133",
      fogColor: "#4f2545",
      fogDensity: 0.011,
      keyColor: "#fcedc8",
      keyIntensity: 2.5,
      rimColor: "#85dbff",
      rimIntensity: 1.35,
      accentColor: "#fad02c",
      exposure: 1.22
    },

    setup3D({ THREE, scene, disposables }) {
      const velvetMat = buildThreePbrMaterial(THREE, "velvet_pleat", { tint: "#8c1f39", repeatX: 6, repeatY: 2 }, disposables);
      const creamTentMat = buildThreePbrMaterial(THREE, "velvet_pleat", { tint: "#efe0c4", repeatX: 2, repeatY: 4 }, disposables);
      const crimsonTentMat = buildThreePbrMaterial(THREE, "velvet_pleat", { tint: "#b82e46", repeatX: 2, repeatY: 4 }, disposables);
      const brassMat = buildThreePbrMaterial(THREE, "gilded_brass", { repeatX: 2, repeatY: 2 }, disposables);
      const oakMat = buildThreePbrMaterial(THREE, "varnished_oak", { clearcoat: 0.65, repeatX: 5, repeatY: 1 }, disposables);
      const ironMat = buildThreePbrMaterial(THREE, "brushed_steel", { tint: "#3b4661", repeatX: 2, repeatY: 2 }, disposables);

      // 1. Striped 3D Circus Big-Top Canopy Backdrop + Swinging Bunting Pennants
      const stripeGeo = new THREE.BoxGeometry(2.4, 12, 0.35);
      const pennantGeo = new THREE.ConeGeometry(0.45, 0.95, 4);
      pennantGeo.rotateX(Math.PI);
      disposables.push(stripeGeo, pennantGeo);

      for (let i = -5; i <= 5; i += 1) {
        const panel = new THREE.Mesh(stripeGeo, Math.abs(i) % 2 === 0 ? crimsonTentMat : creamTentMat);
        panel.position.set(i * 2.35, 5.6, -5.8 + Math.abs(i) * 0.14);
        scene.add(panel);
      }

      const pennants = [];
      const penMatGold = new THREE.MeshStandardMaterial({ color: "#f7c938", roughness: 0.4 });
      const penMatBlue = new THREE.MeshStandardMaterial({ color: "#2b7de0", roughness: 0.4 });
      disposables.push(penMatGold, penMatBlue);
      for (let i = -5; i <= 5; i += 1) {
        const pen = new THREE.Mesh(pennantGeo, Math.abs(i) % 2 === 0 ? penMatGold : penMatBlue);
        pen.position.set(i * 1.95, 7.6 - Math.cos(i * 0.35) * 0.45, -3.4);
        scene.add(pen);
        pennants.push(pen);
      }

      // 2. Velvet-Trimmed Circus Ring Rim & 120-Ball Instanced 3D Glossy Foam Ball Pit!
      const pitFloorGeo = new THREE.CylinderGeometry(10.8, 11.2, 0.4, 28);
      const pitRimGeo = new THREE.TorusGeometry(9.8, 0.42, 12, 36);
      pitRimGeo.rotateX(Math.PI * 0.5);
      const ballGeo = new THREE.SphereGeometry(0.38, 12, 10);
      const ballMat = new THREE.MeshPhysicalMaterial({
        color: "#faf2e4",
        roughness: 0.18,
        clearcoat: 0.85
      });
      disposables.push(pitFloorGeo, pitRimGeo, ballGeo, ballMat);

      const pitFloor = new THREE.Mesh(pitFloorGeo, velvetMat);
      pitFloor.position.y = -0.2;
      pitFloor.receiveShadow = true;
      const pitRim = new THREE.Mesh(pitRimGeo, brassMat);
      pitRim.position.y = 0.26;
      scene.add(pitFloor, pitRim);

      const ballCount = 120;
      const ballMesh = new THREE.InstancedMesh(ballGeo, ballMat, ballCount);
      ballMesh.castShadow = true;
      ballMesh.receiveShadow = true;
      const ballPalette = ["#e84a5f", "#2b7de0", "#f7c938", "#4ad99d", "#b56bff", "#f28a30"];
      const ballCoords = [];
      const dummy = new THREE.Object3D();
      const cTmp = new THREE.Color();
      for (let i = 0; i < ballCount; i += 1) {
        const bx = ((i % 20) - 9.5) * 0.88 + (Math.floor(i / 20) % 2) * 0.38;
        const bz = (Math.floor(i / 20) - 2.5) * 0.92;
        const by = 0.34 + (i % 3) * 0.14;
        ballCoords.push({ bx, by, bz, phase: i * 0.47 });
        dummy.position.set(bx, by, bz);
        dummy.updateMatrix();
        ballMesh.setMatrixAt(i, dummy.matrix);
        if (typeof ballMesh.setColorAt === "function") {
          cTmp.set(ballPalette[i % ballPalette.length]);
          ballMesh.setColorAt(i, cTmp);
        }
      }
      if (ballMesh.instanceColor) ballMesh.instanceColor.needsUpdate = true;
      scene.add(ballMesh);

      // 3. Riveted Gilded Brass A-Frame Fulcrum Pedestal + Steel Axle
      const fulGeo = new THREE.ConeGeometry(1.55, 2.7, 4);
      fulGeo.rotateY(Math.PI * 0.25);
      const axleGeo = new THREE.CylinderGeometry(0.28, 0.28, 2.3, 16);
      axleGeo.rotateX(Math.PI * 0.5);
      disposables.push(fulGeo, axleGeo);

      const fulcrum = new THREE.Mesh(fulGeo, brassMat);
      fulcrum.position.set(0, 1.35, 0);
      fulcrum.castShadow = true;
      const axle = new THREE.Mesh(axleGeo, ironMat);
      axle.position.set(0, 2.65, 0);
      scene.add(fulcrum, axle);

      // 4. Spring-Damped 3D Varnished Oak Seesaw Plank + Sculpted Absurd Weights!
      const plankPivot = new THREE.Group();
      plankPivot.position.set(0, 2.75, 0);
      scene.add(plankPivot);

      const plankGeo = new THREE.BoxGeometry(12.6, 0.36, 1.95);
      const strapGeo = new THREE.BoxGeometry(0.28, 0.42, 2.05);
      disposables.push(plankGeo, strapGeo);

      const plank = new THREE.Mesh(plankGeo, oakMat);
      plank.castShadow = true;
      plank.receiveShadow = true;
      plankPivot.add(plank);

      for (const sx of [-5.8, -2.6, 0, 2.6, 5.8]) {
        const strap = new THREE.Mesh(strapGeo, brassMat);
        strap.position.x = sx;
        plankPivot.add(strap);
      }

      const leftWeights = build3DWatermelonAndDuck(THREE, disposables);
      leftWeights.position.set(-3.8, 0.18, 0);
      plankPivot.add(leftWeights);

      const piano = build3DUprightPiano(THREE, oakMat, brassMat, disposables);
      piano.position.set(2.9, 0.18, 0);
      plankPivot.add(piano);

      const anvil = build3DForgedAnvil(THREE, ironMat, disposables);
      anvil.position.set(4.9, 0.18, 0);
      plankPivot.add(anvil);

      // 5. Overhead Big-Top Fresnel Spotlight Cone
      const spotCone = createFresnelSpotlightCone(
        THREE,
        { topRadius: 0.9, bottomRadius: 6.2, height: 11.5, color: "#fae69e", opacity: 0.20 },
        disposables
      );
      spotCone.position.set(0, 11.2, 0.4);
      scene.add(spotCone);

      s3d = { THREE, plankPivot, leftWeights, piano, anvil, pennants, ballMesh, ballCoords, dummy };
    },

    onEvent3D(ev, { particles, addTrauma, zoomPunch }) {
      if (ev.type === "seesaw_drop" || ev.type === "seesaw_misfire") {
        dropBounce = 1.0;
        triggerMaterialFoley("wood_creak");
        addTrauma(0.32);
        zoomPunch(0.045);
        const sideX = ev.team === "A" ? 3.8 : -3.8;
        particles.burst(sideX, 3.2, 0.2, 65, {
          colors: ["#e84a5f", "#2b7de0", "#f7c938", "#4ad99d", "#faeed7"],
          floorY: 0.35,
          speed: 8.6
        });
      }
    },

    update3D({ dt, time, modeState }) {
      tiltSpring.setTarget(Number(modeState.tilt_deg) || 0);
      tiltSpring.step(dt);
      if (dropBounce > 0) dropBounce = Math.max(0, dropBounce - dt * 2.4);
      if (!s3d) return;

      s3d.plankPivot.rotation.z = -(tiltSpring.value * Math.PI) / 180;

      const hop = Math.abs(Math.sin(dropBounce * Math.PI * 3)) * dropBounce * 0.45;
      s3d.leftWeights.position.y = 0.18 + hop;
      s3d.piano.position.y = 0.18 + hop * 0.7;
      s3d.anvil.position.y = 0.18 + hop * 0.5;

      s3d.pennants.forEach((p, idx) => {
        p.rotation.z = Math.sin(time * 2.8 + idx * 0.6) * 0.14;
      });

      // Gentle foam-ball pit wave ripple
      const { dummy, ballCoords, ballMesh } = s3d;
      for (let i = 0; i < ballCoords.length; i += 1) {
        const b = ballCoords[i];
        dummy.position.set(b.bx, b.by + Math.sin(time * 3.2 + b.phase) * 0.06, b.bz);
        dummy.updateMatrix();
        ballMesh.setMatrixAt(i, dummy.matrix);
      }
      ballMesh.instanceMatrix.needsUpdate = true;
    },

    onEnter() {
      tiltSpring.snap(0);
    },
    onEvent(ev, stage) {
      if (ev.type === "seesaw_drop" || ev.type === "seesaw_misfire" || ev.type === "seesaw_weight_placed") {
        stage?.audio?.play?.("whistle_drop");
        const w = ev.weight || ev.item || "";
        const snd = w.includes("piano") ? "piano_plonk" : w.includes("melon") || w.includes("duck") ? "rubber_squeak" : "boulder_smash";
        stage?.audio?.play?.(snd);
        stage?.audio?.play?.("wood_creak");
        stage?.vfx?.addTrauma?.(0.28);
        stage?.addTrauma?.(0.28);
      } else if (ev.type === "fulcrum_bolt_tensioned") {
        stage?.audio?.play?.("wood_creak");
      }
    },
    step({ modeState, dt, vfx }) {
      tiltSpring.setTarget(Number(modeState.tilt_deg) || 0);
      tiltSpring.step(dt);
      if (Math.random() < dt * 6) vfx.burstConfetti(40 + Math.random() * 400, 18, 1);
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "BRUSHED_TACTILE_DIORAMA", ["#2b1e45", "#6e2c52", "#c9624c"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      const stripes = 12;
      const sw = W / stripes;
      for (let i = 0; i < stripes; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? "#b8324a" : "#efe2c8";
        ctx.fillRect(i * sw, 0, sw + 1, 146);
      }
    },
    renderLayer2({ ctx, time }) {
      for (let i = 0; i < 11; i += 1) {
        const px = 20 + i * 42;
        const sway = Math.sin(time * 3 + i) * 2;
        ctx.fillStyle = i % 2 === 0 ? "#fad02c" : "#2b7de0";
        ctx.beginPath();
        ctx.moveTo(px, 34);
        ctx.lineTo(px + 22, 34);
        ctx.lineTo(px + 11 + sway, 52);
        ctx.closePath();
        ctx.fill();
      }
    },
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 0, 240, H, 60, 220, "#fae69e", 0.16);
    },
    renderLayer4({ ctx, glowCtx, time, isPreview, tension }) {
      // Swaying bunting garlands strung between the tent king-poles
      for (let g = 0; g < garlands.length; g += 1) {
        const G = garlands[g];
        const sway = Math.sin(time * 1.3 + g) * 2.5;
        ctx.strokeStyle = "#4a281d";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(G.x0, G.y);
        ctx.quadraticCurveTo((G.x0 + G.x1) * 0.5, G.y + G.sag * 2 + sway, G.x1, G.y);
        ctx.stroke();
        const flags = isPreview ? 5 : 9;
        for (let f = 1; f < flags; f += 1) {
          const t = f / flags;
          const fx = G.x0 + (G.x1 - G.x0) * t;
          const fy = G.y + (G.sag * 2 + sway) * 2 * t * (1 - t);
          const flutter = Math.sin(time * 4 + f + g * 2) * 1.6;
          ctx.fillStyle = FLAG_COLS[(f + g) % FLAG_COLS.length];
          ctx.beginPath();
          ctx.moveTo(fx - 4, fy);
          ctx.lineTo(fx + 4, fy);
          ctx.lineTo(fx + flutter, fy + 9);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = "rgba(253, 246, 226, 0.35)";
          ctx.fillRect(fx - 4, fy, 8, 1);
        }
      }
      // Bleacher tiers
      for (let row = 0; row < 3; row += 1) {
        const y = 180 - row * 13;
        ctx.fillStyle = row === 0 ? "#5c3424" : row === 1 ? "#4a2a20" : "#3b221c";
        ctx.fillRect(10 + row * 8, y, 186 - row * 8, 4);
        ctx.fillRect(284, y, 186 - row * 8, 4);
        ctx.fillStyle = "rgba(250, 230, 158, 0.25)";
        ctx.fillRect(10 + row * 8, y, 186 - row * 8, 1);
        ctx.fillRect(284, y, 186 - row * 8, 1);
      }
      // Cheering spectators: bobbing heads, waving arms, rim-lit by the ring spot
      const excite = 1 + (tension || 0) * 1.5;
      const n = isPreview ? Math.min(14, crowd.length) : crowd.length;
      for (let i = 0; i < n; i += 1) {
        const c = crowd[isPreview ? i * 2 % crowd.length : i];
        const bob = Math.abs(Math.sin(time * 3.2 * excite + c.ph)) * 2.2;
        const sc = 1 - c.row * 0.12;
        const y = c.y - bob;
        ctx.fillStyle = c.row === 2 ? "#3a2236" : c.col;
        ctx.beginPath();
        ctx.moveTo(c.x - 5 * sc, c.y + 2);
        ctx.quadraticCurveTo(c.x, y - 11 * sc, c.x + 5 * sc, c.y + 2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = c.row === 2 ? "#4a2c3a" : "#e8b48c";
        ctx.beginPath();
        ctx.arc(c.x, y - 12 * sc, 3.2 * sc, 0, Math.PI * 2);
        ctx.fill();
        if (c.cheer) {
          const arm = Math.sin(time * 6 * excite + c.ph);
          ctx.strokeStyle = c.col;
          ctx.lineWidth = 1.6 * sc;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(c.x - 3 * sc, y - 8 * sc);
          ctx.lineTo(c.x - 6 * sc + arm * 2, y - 17 * sc);
          ctx.moveTo(c.x + 3 * sc, y - 8 * sc);
          ctx.lineTo(c.x + 6 * sc - arm * 2, y - 17 * sc);
          ctx.stroke();
        }
      }
      // Popcorn-stand marquee bulbs twinkling
      if (glowCtx && !isPreview) {
        for (let b = 0; b < 6; b += 1) {
          const on = (b + Math.floor(time * 5)) % 3 === 0;
          if (!on) continue;
          glowCtx.fillStyle = "rgba(250, 208, 44, 0.35)";
          glowCtx.beginPath();
          glowCtx.arc(b < 3 ? 30 + b * 60 : 330 + (b - 3) * 60, 142, 5, 0, Math.PI * 2);
          glowCtx.fill();
        }
      }
    },
    renderLayer5({ ctx, time }) {
      const cols = ["#e84a5f", "#2b7de0", "#fad02c", "#5be0a6", "#c56bff"];
      for (let i = 0; i < 38; i += 1) {
        const bx = 18 + i * 12.4;
        const by = 216 + (i % 3) * 7 + Math.sin(time * 3 + i) * 1.2;
        ctx.fillStyle = cols[i % cols.length];
        ctx.beginPath();
        ctx.arc(bx, by, 7.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#c99236";
      ctx.strokeStyle = "#161a2e";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(240, 152);
      ctx.lineTo(266, 214);
      ctx.lineTo(214, 214);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    },
    renderLayer6({ ctx, glowCtx, W, H, time, isPreview, drawScanlineReflection }) {
      const rad = (tiltSpring.value * Math.PI) / 180;
      const ringY = 212;
      // Lacquered ring-curb planks mirroring the seesaw beam
      ctx.save();
      ctx.globalAlpha = 0.5;
      const rg = ctx.createLinearGradient(0, ringY - 4, 0, ringY + 6);
      rg.addColorStop(0, "#c99236");
      rg.addColorStop(0.4, "#8c5630");
      rg.addColorStop(1, "#4a281d");
      ctx.fillStyle = rg;
      ctx.fillRect(0, ringY - 4, W, 10);
      ctx.fillStyle = "rgba(253, 246, 226, 0.4)";
      ctx.fillRect(0, ringY - 4, W, 1);
      ctx.restore();
      if (drawScanlineReflection && !isPreview) {
        drawScanlineReflection(ringY + 6, Math.min(18, H - ringY - 6), 0.16, 0.7, (rCtx) => {
          rCtx.save();
          rCtx.translate(240, ringY - 54);
          rCtx.rotate(rad);
          rCtx.fillStyle = "#8c5630";
          rCtx.fillRect(-168, -4, 336, 8);
          rCtx.restore();
          rCtx.fillStyle = "#c99236";
          rCtx.beginPath();
          rCtx.moveTo(240, ringY - 54);
          rCtx.lineTo(260, ringY + 6);
          rCtx.lineTo(220, ringY + 6);
          rCtx.closePath();
          rCtx.fill();
        });
      }
      ctx.save();
      // Contact shadow under the fulcrum + projected beam-end shadows (higher end = softer)
      ctx.fillStyle = "rgba(27, 19, 43, 0.5)";
      ctx.beginPath();
      ctx.ellipse(240, ringY + 1, 34, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      for (const end of [-1, 1]) {
        const ex = 240 + Math.cos(rad) * 140 * end;
        const ey = 152 + Math.sin(rad) * 140 * end;
        const lift = Math.max(0, ringY - ey);
        const a = Math.max(0.08, 0.42 - lift * 0.004);
        ctx.fillStyle = `rgba(27, 19, 43, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(ex, ringY + 1, 16 + lift * 0.12, 3 + lift * 0.01, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Gliding specular highlight on the lacquer
      const gx = ((time * 50) % (W + 120)) - 60;
      const gg = ctx.createLinearGradient(gx - 24, 0, gx + 24, 0);
      gg.addColorStop(0, "rgba(253, 246, 226, 0)");
      gg.addColorStop(0.5, "rgba(253, 246, 226, 0.45)");
      gg.addColorStop(1, "rgba(253, 246, 226, 0)");
      ctx.fillStyle = gg;
      ctx.fillRect(gx - 24, ringY - 4, 48, 3);
      if (glowCtx && !isPreview) {
        glowCtx.fillStyle = "rgba(250, 230, 158, 0.16)";
        glowCtx.beginPath();
        glowCtx.ellipse(240, ringY, 110, 5, 0, 0, Math.PI * 2);
        glowCtx.fill();
      }
      ctx.restore();
    },
    renderLayer7({ ctx, glowCtx }) {
      const rad = (tiltSpring.value * Math.PI) / 180;
      ctx.save();
      ctx.translate(240, 152);
      ctx.rotate(rad);
      drawTexturedBevelPanel(ctx, -168, -6, 336, 12, {
        baseColor: "#8c5630",
        litColor: "#cfa06b",
        textureId: "oak_wood",
        radius: 3
      });
      ctx.fillStyle = "#389c5e";
      ctx.beginPath();
      ctx.ellipse(-122, -16, 13, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fad02c";
      ctx.beginPath();
      ctx.arc(-84, -13, 7, 0, Math.PI * 2);
      ctx.arc(-79, -20, 4.5, 0, Math.PI * 2);
      ctx.fill();
      drawTexturedBevelPanel(ctx, 68, -28, 28, 22, { baseColor: "#4a281d", textureId: "oak_wood", radius: 2 });
      ctx.fillStyle = "#faf3e3";
      ctx.fillRect(71, -15, 22, 4);
      drawTexturedBevelPanel(ctx, 114, -20, 26, 14, { baseColor: "#364059", textureId: "brushed_metal", radius: 2 });
      ctx.restore();

      const norm = 0.5 + tiltSpring.value / 70;
      drawDiegeticBar(ctx, glowCtx, { x: 110, y: 242, w: 260, h: 13, ratio: norm, colorA: "#e84a5f", colorB: "#2b7de0", label: "RUBY TORQUE", valueText: "AZURE TORQUE", segments: 10 });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#1b132b", 0.16);
      addLight(240, 135, 135, "#fae69e", 0.78, 0.03);
    }
  };
}
