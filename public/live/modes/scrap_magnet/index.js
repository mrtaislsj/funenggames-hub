// Mode 25: Scrap-Magnet Roll-Up — 3D Sunlit Oak Toy-Workshop, Rolling Electromagnets & Bowling Pins
// Primary Engine: ENGINE_A_THREE_3D (Three.js r187+ WebGPU / WebGL 2 + Gilded Studio PMREM)
// Fallback / Preview: ENGINE_E_CANVAS_ART (BRUSHED_TACTILE_DIORAMA)
// Readability Surface: warm-parchment
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import { buildThreePbrMaterial } from "../../textures/pbr-baker.js?v=1";
import {
  createExtrudedGear3D,
  createFresnelSpotlightCone,
  createSoftContactShadow
} from "../../engines/three-kit.js?v=1";
import { triggerMaterialFoley } from "../../audio/foley-synth.js?v=3";
import {
  drawDiegeticBar,
  drawForegroundFrame,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  drawTexturedBevelPanel
} from "../../live-stage.js?v=7";

function clampNum(val, lo, hi, fallback) {
  const n = Number(val);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fallback;
}

export function createMode() {
  let s3d = null;

  // Pre-computed gantry-crane geometry for the workshop back wall.
  const CRANES = [
    { x: 96, ph: 0, col: "#e84a5f" },
    { x: 356, ph: 1.9, col: "#2b7de0" }
  ];
  const ARC_SEGS = 7;

  function drawArc(ctx, x0, y0, x1, y1, seed, time, amp) {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    for (let i = 1; i < ARC_SEGS; i += 1) {
      const t = i / ARC_SEGS;
      const j = Math.sin(seed * 12.9898 + i * 78.233 + Math.floor(time * 18) * 3.17) * amp;
      ctx.lineTo(x0 + (x1 - x0) * t + j * 0.4, y0 + (y1 - y0) * t + j);
    }
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }

  function build3DRubberDuck(THREE, yellowMat, orangeMat, disposables) {
    const duck = new THREE.Group();
    const bodyGeo = new THREE.SphereGeometry(0.24, 12, 10);
    bodyGeo.scale(1.22, 0.88, 0.95);
    const headGeo = new THREE.SphereGeometry(0.16, 12, 10);
    const beakGeo = new THREE.ConeGeometry(0.07, 0.16, 8);
    beakGeo.rotateZ(-Math.PI * 0.5);
    disposables.push(bodyGeo, headGeo, beakGeo);

    const body = new THREE.Mesh(bodyGeo, yellowMat);
    const head = new THREE.Mesh(headGeo, yellowMat);
    head.position.set(0.14, 0.22, 0);
    const beak = new THREE.Mesh(beakGeo, orangeMat);
    beak.position.set(0.30, 0.20, 0);
    body.castShadow = true;
    head.castShadow = true;
    duck.add(body, head, beak);
    return duck;
  }

  function build3DBowlingPin(THREE, creamMat, stripeMat, disposables) {
    const pin = new THREE.Group();
    const bellyGeo = new THREE.SphereGeometry(0.34, 14, 12);
    bellyGeo.scale(0.92, 1.38, 0.92);
    const neckGeo = new THREE.CylinderGeometry(0.13, 0.23, 0.55, 12);
    const headGeo = new THREE.SphereGeometry(0.18, 12, 10);
    headGeo.scale(1, 1.15, 1);
    const bandGeo = new THREE.TorusGeometry(0.155, 0.032, 8, 16);
    bandGeo.rotateX(Math.PI * 0.5);
    disposables.push(bellyGeo, neckGeo, headGeo, bandGeo);

    const belly = new THREE.Mesh(bellyGeo, creamMat);
    belly.position.y = 0.45;
    belly.castShadow = true;
    const neck = new THREE.Mesh(neckGeo, creamMat);
    neck.position.y = 0.92;
    neck.castShadow = true;
    const head = new THREE.Mesh(headGeo, creamMat);
    head.position.y = 1.28;
    head.castShadow = true;
    const band1 = new THREE.Mesh(bandGeo, stripeMat);
    band1.position.y = 0.98;
    const band2 = new THREE.Mesh(bandGeo, stripeMat);
    band2.position.y = 0.86;

    pin.add(belly, neck, head, band1, band2);
    return pin;
  }

  function buildRollingMagnetSphere3D(THREE, coreHex, glowHex, disposables) {
    const root = new THREE.Group();
    const rollPivot = new THREE.Group();
    root.add(rollPivot);

    const coilMat = buildThreePbrMaterial(THREE, "chrome_mirror", { tint: coreHex, clearcoat: 0.7 }, disposables);
    const poleMat = buildThreePbrMaterial(THREE, "brushed_steel", { repeatX: 2, repeatY: 2 }, disposables);
    const brassMat = buildThreePbrMaterial(THREE, "gilded_brass", {}, disposables);
    const woodMat = buildThreePbrMaterial(THREE, "varnished_oak", { clearcoat: 0.5 }, disposables);
    const duckMat = new THREE.MeshPhysicalMaterial({ color: "#f5c838", roughness: 0.22, clearcoat: 0.75 });
    const orangeMat = new THREE.MeshStandardMaterial({ color: "#f26d29", roughness: 0.35 });
    const arcMat = new THREE.MeshStandardMaterial({
      color: glowHex,
      emissive: glowHex,
      emissiveIntensity: 1.55,
      roughness: 0.2
    });
    disposables.push(duckMat, orangeMat, arcMat);

    // Core sphere + steel north/south magnetic pole caps + glowing induction equator
    const sphereGeo = new THREE.SphereGeometry(0.95, 24, 18);
    const capGeo = new THREE.CylinderGeometry(0.62, 0.72, 0.24, 16);
    const eqGeo = new THREE.TorusGeometry(0.98, 0.06, 10, 28);
    disposables.push(sphereGeo, capGeo, eqGeo);

    const sphere = new THREE.Mesh(sphereGeo, coilMat);
    sphere.castShadow = true;
    sphere.receiveShadow = true;

    const capTop = new THREE.Mesh(capGeo, poleMat);
    capTop.position.y = 0.88;
    capTop.castShadow = true;
    const capBot = new THREE.Mesh(capGeo, poleMat);
    capBot.position.y = -0.88;
    capBot.castShadow = true;

    const eqRing = new THREE.Mesh(eqGeo, arcMat);
    const eqRing2 = new THREE.Mesh(eqGeo, arcMat);
    eqRing2.rotation.x = Math.PI * 0.5;
    rollPivot.add(sphere, capTop, capBot, eqRing, eqRing2);

    // 10 Sculpted Accreted Toy & Workshop Crust Items distributed on golden-spiral Fibonacci directions!
    const crustItems = [];
    const boltGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.34, 6);
    const spoolGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.30, 12);
    const coneGeo = new THREE.ConeGeometry(0.19, 0.40, 12);
    disposables.push(boltGeo, spoolGeo, coneGeo);

    for (let i = 0; i < 10; i += 1) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / 10);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const nx = Math.sin(phi) * Math.cos(theta);
      const ny = Math.cos(phi);
      const nz = Math.sin(phi) * Math.sin(theta);

      let item;
      if (i % 4 === 0) {
        item = createExtrudedGear3D(
          THREE,
          { outerR: 0.38, innerR: 0.16, teeth: 10, depth: 0.12, spokeCount: 4, pbrPreset: "gilded_brass" },
          disposables
        );
      } else if (i % 4 === 1) {
        item = build3DRubberDuck(THREE, duckMat, orangeMat, disposables);
      } else if (i % 4 === 2) {
        item = new THREE.Mesh(boltGeo, poleMat);
        item.castShadow = true;
      } else {
        item = new THREE.Mesh(i === 7 ? coneGeo : spoolGeo, i === 7 ? orangeMat : woodMat);
        item.castShadow = true;
      }

      item.position.set(nx * 1.05, ny * 1.05, nz * 1.05);
      item.lookAt(nx * 2.5, ny * 2.5, nz * 2.5);
      rollPivot.add(item);
      crustItems.push(item);
    }

    const shadow = createSoftContactShadow(THREE, 1.35, 1.15, 0.62, disposables);
    root.add(shadow);

    return { root, rollPivot, crustItems, shadow };
  }

  return {
    id: "scrap_magnet",
    name: "Scrap-Magnet Roll-Up",
    engine: "ENGINE_A_THREE_3D",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "BRUSHED_TACTILE_DIORAMA",
    readabilitySurface: "warm-parchment",
    primary: "#e84a5f",
    accent: "#2b7de0",
    cameraConfig: {
      fov: 40,
      position: [0, 7.6, 15.8],
      lookAt: [0.4, 1.5, -0.4]
    },
    environmentConfig: {
      envPreset: "studio_gilded",
      skyTop: "#243456",
      skyMid: "#4b6591",
      skyHorizon: "#9ab3d6",
      groundBounce: "#4f321e",
      fogColor: "#637ca6",
      fogDensity: 0.010,
      keyColor: "#fcedca",
      keyIntensity: 2.55,
      keyPos: [-12, 20, 14],
      rimColor: "#89d4ff",
      rimIntensity: 1.35,
      accentColor: "#f7c85c",
      exposure: 1.22
    },

    setup3D({ THREE, scene, disposables }) {
      const oakFloorMat = buildThreePbrMaterial(
        THREE,
        "varnished_oak",
        { clearcoat: 0.62, repeatX: 7, repeatY: 4 },
        disposables
      );
      const darkWoodMat = buildThreePbrMaterial(
        THREE,
        "varnished_oak",
        { tint: "#593822", repeatX: 4, repeatY: 2 },
        disposables
      );
      const brassMat = buildThreePbrMaterial(THREE, "gilded_brass", { repeatX: 4, repeatY: 1 }, disposables);
      const creamEnamelMat = new THREE.MeshPhysicalMaterial({
        color: "#f7efe0",
        roughness: 0.18,
        clearcoat: 0.85
      });
      const stripeMat = new THREE.MeshStandardMaterial({ color: "#e03e52", roughness: 0.3 });
      disposables.push(creamEnamelMat, stripeMat);

      // 1. Wide Varnished Oak Toy-Workshop Floor + Brass Lane Divider Strip
      const floorGeo = new THREE.BoxGeometry(28, 0.6, 14);
      const stripGeo = new THREE.BoxGeometry(23, 0.05, 0.22);
      disposables.push(floorGeo, stripGeo);

      const floor = new THREE.Mesh(floorGeo, oakFloorMat);
      floor.position.set(0, -0.3, 0);
      floor.receiveShadow = true;
      scene.add(floor);

      const divider = new THREE.Mesh(stripGeo, brassMat);
      divider.position.set(0, 0.03, 0);
      scene.add(divider);

      // 2. Back Toy-Workshop Pegboard Wall, Brass Tool Rail & Sunlit Arched Window Shafts
      const wallGeo = new THREE.BoxGeometry(26, 7.5, 0.6);
      const shelfGeo = new THREE.BoxGeometry(24, 0.35, 1.3);
      disposables.push(wallGeo, shelfGeo);

      const backWall = new THREE.Mesh(wallGeo, darkWoodMat);
      backWall.position.set(0, 3.6, -5.8);
      backWall.receiveShadow = true;
      const shelf = new THREE.Mesh(shelfGeo, brassMat);
      shelf.position.set(0, 4.4, -5.1);
      shelf.castShadow = true;
      scene.add(backWall, shelf);

      // Decorative Workshop Gears mounted on the back pegboard
      for (let g = -2; g <= 2; g += 1) {
        const wallGear = createExtrudedGear3D(
          THREE,
          { outerR: 0.72, innerR: 0.32, teeth: 12, depth: 0.18, pbrPreset: g % 2 === 0 ? "gilded_brass" : "brushed_steel" },
          disposables
        );
        wallGear.position.set(g * 4.2, 5.6, -5.35);
        scene.add(wallGear);
      }

      const sunConeA = createFresnelSpotlightCone(
        THREE,
        { topRadius: 0.8, bottomRadius: 4.8, height: 12, color: "#fae6a2", opacity: 0.20 },
        disposables
      );
      sunConeA.position.set(-4.5, 11.2, -1.5);
      sunConeA.rotation.z = -0.22;
      const sunConeB = createFresnelSpotlightCone(
        THREE,
        { topRadius: 0.8, bottomRadius: 4.6, height: 12, color: "#fae6a2", opacity: 0.17 },
        disposables
      );
      sunConeB.position.set(3.5, 11.2, -1.5);
      sunConeB.rotation.z = -0.18;
      scene.add(sunConeA, sunConeB);

      // 3. Two Rolling 3D Spherical Electromagnets (Lane A foreground-back, Lane B foreground)
      const magnetA = buildRollingMagnetSphere3D(THREE, "#e84a5f", "#7ce2ff", disposables);
      const magnetB = buildRollingMagnetSphere3D(THREE, "#2b7de0", "#9bf8ff", disposables);
      scene.add(magnetA.root, magnetB.root);

      // 4. Two 6-Pin Triangle Racks of Sculpted 3D Red-Striped Bowling Pins at X = +8.8
      const pinsA = [];
      const pinsB = [];
      const pinOffsets = [
        [0, 0],
        [0.65, -0.42],
        [0.65, 0.42],
        [1.30, -0.84],
        [1.30, 0],
        [1.30, 0.84]
      ];
      for (const [ox, oz] of pinOffsets) {
        const pA = build3DBowlingPin(THREE, creamEnamelMat, stripeMat, disposables);
        pA.position.set(8.4 + ox, 0, -2.5 + oz);
        scene.add(pA);
        pinsA.push({ mesh: pA, baseX: 8.4 + ox, baseZ: -2.5 + oz });

        const pB = build3DBowlingPin(THREE, creamEnamelMat, stripeMat, disposables);
        pB.position.set(8.4 + ox, 0, 2.5 + oz);
        scene.add(pB);
        pinsB.push({ mesh: pB, baseX: 8.4 + ox, baseZ: 2.5 + oz });
      }

      s3d = { magnetA, magnetB, pinsA, pinsB };
    },

    onEvent3D(ev, { particles, addTrauma, zoomPunch }) {
      const z = ev.team === "A" ? -2.5 : 2.5;
      if (ev.type === "magnet_accrete") {
        triggerMaterialFoley("magnet_clink");
        addTrauma(0.20);
        zoomPunch(0.03);
        particles.burst(0, 1.4, z, 42, {
          colors: ["#7ce2ff", "#f7c85c", "#f5ebd6"],
          floorY: 0.04,
          speed: 7.4
        });
      } else if (ev.type === "magnet_repel") {
        addTrauma(0.18);
        particles.burst(0, 1.3, z, 24, { color: "#e84a5f", floorY: 0.04, speed: 6.2 });
      }
    },

    update3D({ time, modeState }) {
      if (!s3d) return;
      const sA = clampNum(modeState.magnet_a, 10, 100, 62);
      const sB = clampNum(modeState.magnet_b, 10, 100, 52);

      const updateLane = (mag, pins, pct, laneZ, phase) => {
        const scale = 0.72 + (pct / 100) * 0.78;
        const radius = 0.95 * scale;
        const x = -8.6 + (pct / 100) * 15.8;

        mag.root.position.set(x, radius, laneZ);
        mag.rollPivot.scale.setScalar(scale);
        mag.rollPivot.rotation.z = -x / Math.max(0.4, radius) - time * 1.35;
        mag.rollPivot.rotation.x = Math.sin(time * 2.1 + phase) * 0.16;
        mag.shadow.position.y = -radius + 0.03;
        mag.shadow.scale.setScalar(scale);

        const visibleItems = Math.max(2, Math.round((pct / 100) * mag.crustItems.length));
        mag.crustItems.forEach((item, idx) => {
          item.visible = idx < visibleItems;
        });

        // Knock/wobble bowling pins when magnet approaches finish!
        const strike = Math.max(0, (pct - 84) / 16);
        pins.forEach((p, idx) => {
          p.mesh.rotation.z = strike * (0.85 + (idx % 3) * 0.25) * Math.sin(time * 7 + idx);
          p.mesh.rotation.x = strike * 0.65 * Math.cos(time * 6 + idx);
          p.mesh.position.y = strike * Math.abs(Math.sin(time * 8 + idx)) * 0.45;
        });
      };

      updateLane(s3d.magnetA, s3d.pinsA, sA, -2.5, 0);
      updateLane(s3d.magnetB, s3d.pinsB, sB, 2.5, 1.5);
    },

    onEvent(ev, stage) {
      if (ev.type === "magnet_accrete" || ev.type === "magnet_attract_sweep") {
        stage?.audio?.play?.("magnet_clink", { mass: (Number(ev.size) || 40) / 50, pan: ev.team === "A" ? -0.4 : 0.4 });
        stage?.vfx?.burstSparks?.(ev.team === "A" ? 180 : 220, 168, 10, { color: "#7cc6ff" });
      } else if (ev.type === "magnet_repel_pulse") {
        stage?.audio?.play?.("metal_clang");
        stage?.addTrauma?.(0.22);
      } else if (ev.type === "coil_wound") {
        stage?.audio?.play?.("coil_hum");
      } else if (ev.type === "magnet_repel") {
        stage?.audio?.play?.("wrong_buzz");
      }
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 6) vfx.spawnWeather(W, H, "motes", 1, { color: "#fae69e" });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "BRUSHED_TACTILE_DIORAMA", ["#24304d", "#455a82", "#8ca4c9"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      drawTexturedBevelPanel(ctx, 16, 22, W - 32, 92, { baseColor: "#5c3c26", textureId: "oak_wood", radius: 5 });
    },
    renderLayer2({ ctx }) {
      for (const baseY of [138, 196]) {
        for (let p = 0; p < 3; p += 1) {
          const px = 426 + p * 8;
          const py = baseY + (p - 1) * 7;
          ctx.fillStyle = "#faf3e3";
          ctx.strokeStyle = "#161a2e";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(px, py, 3.8, 8.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#e84a5f";
          ctx.fillRect(px - 3.2, py - 2, 6.4, 2.2);
        }
      }
    },
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 120, 0, 210, H, 46, 170, "#fae69e", 0.16);
    },
    renderLayer4({ ctx, glowCtx, time, isPreview }) {
      ctx.save();
      // Overhead I-beam runway rail
      ctx.fillStyle = "#2a2230";
      ctx.fillRect(16, 26, 448, 6);
      ctx.fillStyle = "rgba(250, 230, 158, 0.3)";
      ctx.fillRect(16, 26, 448, 1);
      for (let c = 0; c < CRANES.length; c += 1) {
        const K = CRANES[c];
        const tx = K.x + Math.sin(time * 0.45 + K.ph) * 34;
        // Trolley + lattice truss silhouette
        ctx.fillStyle = "#1e1a26";
        ctx.fillRect(tx - 14, 30, 28, 8);
        ctx.strokeStyle = "#1e1a26";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (let k = 0; k < 4; k += 1) {
          const lx = tx - 12 + k * 8;
          ctx.moveTo(lx, 38);
          ctx.lineTo(lx + 8, 30);
        }
        ctx.stroke();
        // Swinging cable + hook-mounted electromagnet coil
        const swing = Math.sin(time * 1.6 + K.ph) * 0.14;
        const len = 44 + Math.sin(time * 0.7 + K.ph) * 6;
        const hx = tx + Math.sin(swing) * len;
        const hy = 38 + Math.cos(swing) * len;
        ctx.strokeStyle = "#3a3242";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(tx - 3, 38);
        ctx.lineTo(hx - 3, hy);
        ctx.moveTo(tx + 3, 38);
        ctx.lineTo(hx + 3, hy);
        ctx.stroke();
        ctx.save();
        ctx.translate(hx, hy);
        ctx.rotate(-swing);
        const mg = ctx.createLinearGradient(-12, 0, 12, 0);
        mg.addColorStop(0, "#1e1a26");
        mg.addColorStop(0.5, "#55506a");
        mg.addColorStop(1, "#1e1a26");
        ctx.fillStyle = mg;
        ctx.fillRect(-12, 0, 24, 9);
        ctx.fillStyle = K.col;
        ctx.fillRect(-12, 7, 24, 2.5);
        // Copper winding stripes
        ctx.fillStyle = "rgba(201, 138, 50, 0.7)";
        for (let w = -9; w <= 8; w += 4) ctx.fillRect(w, 1.5, 1.5, 5);
        ctx.restore();
        // Dangling scrap bits clinging magnetically
        ctx.fillStyle = "#6b6478";
        for (let b = 0; b < 3; b += 1) {
          const bx = hx - 8 + b * 8 + Math.sin(time * 5 + b + c) * 0.8;
          ctx.fillRect(bx - 2, hy + 10 + (b % 2) * 2, 4, 3);
        }
        // Crackling magnetic arc sparks between coil poles
        const flicker = Math.sin(time * 11 + c * 3) > -0.2;
        if (flicker) {
          ctx.strokeStyle = "rgba(158, 242, 255, 0.85)";
          ctx.lineWidth = 1;
          drawArc(ctx, hx - 11, hy + 10, hx + 11, hy + 10, c + 1, time, 3);
          if (!isPreview) drawArc(ctx, hx - 6, hy + 10, hx + 3, hy + 18, c + 5, time, 2.4);
          if (glowCtx) {
            glowCtx.strokeStyle = "rgba(124, 198, 255, 0.55)";
            glowCtx.lineWidth = 3;
            drawArc(glowCtx, hx - 11, hy + 10, hx + 11, hy + 10, c + 1, time, 3);
            glowCtx.fillStyle = "rgba(124, 198, 255, 0.22)";
            glowCtx.beginPath();
            glowCtx.arc(hx, hy + 10, 12, 0, Math.PI * 2);
            glowCtx.fill();
          }
        }
      }
      // Distant pegboard tool silhouettes (hanging wrenches) with sway
      ctx.fillStyle = "rgba(30, 26, 38, 0.55)";
      for (let t = 0; t < 5; t += 1) {
        const tx = 196 + t * 22;
        const a = Math.sin(time * 1.1 + t) * 0.06;
        ctx.save();
        ctx.translate(tx, 48);
        ctx.rotate(a);
        ctx.fillRect(-1.5, 0, 3, 22 + (t % 2) * 6);
        ctx.beginPath();
        ctx.arc(0, 24 + (t % 2) * 6, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    },
    renderLayer5({ ctx, W, H }) {
      drawTexturedBevelPanel(ctx, 0, 114, W, H - 114, { baseColor: "#8c5934", textureId: "oak_wood", textureAlpha: 0.36, radius: 0, rivets: false });
      ctx.strokeStyle = "rgba(250, 243, 227, 0.3)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(20, 168);
      ctx.lineTo(W - 20, 168);
      ctx.stroke();
    },
    renderLayer6({ ctx, modeState }) {
      const sA = clampNum(modeState.magnet_a, 10, 100, 62);
      const sB = clampNum(modeState.magnet_b, 10, 100, 52);
      const xA = 56 + (sA / 100) * 340;
      const xB = 56 + (sB / 100) * 340;
      ctx.fillStyle = "rgba(18, 16, 30, 0.38)";
      ctx.beginPath();
      ctx.ellipse(xA, 152, 12 + sA * 0.14, 5, 0, 0, Math.PI * 2);
      ctx.ellipse(xB, 212, 12 + sB * 0.14, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    },
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const sA = clampNum(modeState.magnet_a, 10, 100, 62);
      const sB = clampNum(modeState.magnet_b, 10, 100, 52);

      const drawMagnetBall = (size, y, coreCol, timeSign) => {
        const x = 56 + (size / 100) * 340;
        const r = 11 + (size / 100) * 14;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(time * 3.2 * timeSign);
        const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 2, 0, 0, r);
        g.addColorStop(0, "#faf3e3");
        g.addColorStop(0.45, coreCol);
        g.addColorStop(1, "#182038");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();

        const items = Math.max(3, Math.floor(size / 12));
        for (let i = 0; i < items; i += 1) {
          const a = (i / items) * Math.PI * 2;
          ctx.fillStyle = i % 3 === 0 ? "#fad02c" : i % 3 === 1 ? "#c98a32" : "#7cc6ff";
          ctx.beginPath();
          ctx.arc(Math.cos(a) * (r - 1), Math.sin(a) * (r - 1), 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        if (glowCtx) {
          glowCtx.strokeStyle = "rgba(124, 198, 255, 0.45)";
          glowCtx.lineWidth = 2.5;
          glowCtx.beginPath();
          glowCtx.arc(x, y, r + 4, 0, Math.PI * 2);
          glowCtx.stroke();
        }
      };

      drawMagnetBall(sA, 140, "#e84a5f", 1);
      drawMagnetBall(sB, 198, "#2b7de0", -1);

      drawDiegeticBar(ctx, glowCtx, { x: 24, y: 242, w: 176, h: 13, ratio: sA / 100, colorA: "#e84a5f", colorB: "#f7d47c", label: "CRIMSON COIL", valueText: `${Math.round(sA)}%` });
      drawDiegeticBar(ctx, glowCtx, { x: 280, y: 242, w: 176, h: 13, ratio: sB / 100, colorA: "#2b7de0", colorB: "#7cc6ff", label: "COBALT COIL", valueText: `${Math.round(sB)}%` });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#161a2e", 0.16);
      addLight(210, 120, 140, "#fae69e", 0.72, 0.03);
    }
  };
}
