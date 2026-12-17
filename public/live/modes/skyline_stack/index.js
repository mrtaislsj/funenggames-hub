// Mode 40: Skyline Stack — 3D Twilight Metropolis, Twin Lattice Tower Cranes & Curtain-Wall Skyscrapers
// Primary Engine: ENGINE_A_THREE_3D (Three.js r187+ WebGPU / WebGL 2 + Cyber Twilight PMREM)
// Fallback / Preview: ENGINE_E_CANVAS_ART (BRUSHED_TACTILE_DIORAMA)
// Readability Surface: dark-frosted
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import { buildThreePbrMaterial } from "../../textures/pbr-baker.js?v=1";
import { createFresnelSpotlightCone } from "../../engines/three-kit.js?v=1";
import { triggerMaterialFoley } from "../../audio/foley-synth.js?v=1";
import {
  drawDiegeticBar,
  drawForegroundFrame,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  drawTexturedBevelPanel
} from "../../live-stage.js?v=6";

function clampNum(val, lo, hi, fallback) {
  const n = Number(val);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fallback;
}

export function createMode() {
  let s3d = null;

  function build3DSkyscraperFloor(THREE, frameMat, glassMat, winLitMat, disposables) {
    const floorGrp = new THREE.Group();
    const coreGeo = new THREE.BoxGeometry(3.35, 0.78, 2.85);
    const spandrelGeo = new THREE.BoxGeometry(3.52, 0.14, 3.02);
    const mullionGeo = new THREE.BoxGeometry(0.10, 0.78, 2.94);
    const litWinGeo = new THREE.PlaneGeometry(0.46, 0.42);
    disposables.push(coreGeo, spandrelGeo, mullionGeo, litWinGeo);

    const glassBox = new THREE.Mesh(coreGeo, glassMat);
    glassBox.castShadow = true;
    glassBox.receiveShadow = true;
    const botTrim = new THREE.Mesh(spandrelGeo, frameMat);
    botTrim.position.y = -0.34;
    const topTrim = new THREE.Mesh(spandrelGeo, frameMat);
    topTrim.position.y = 0.34;
    floorGrp.add(glassBox, botTrim, topTrim);

    for (let m = -2; m <= 2; m += 1) {
      const mul = new THREE.Mesh(mullionGeo, frameMat);
      mul.position.x = m * 0.78;
      floorGrp.add(mul);
      if (m < 2) {
        const win = new THREE.Mesh(litWinGeo, winLitMat);
        win.position.set(m * 0.78 + 0.39, 0, 1.44);
        floorGrp.add(win);
      }
    }
    return floorGrp;
  }

  function build3DTowerCrane(THREE, craneMat, steelMat, frameMat, glassMat, winLitMat, baseX, jibSign, disposables) {
    const crane = new THREE.Group();
    const mastGeo = new THREE.BoxGeometry(0.62, 12.6, 0.62);
    const jibGeo = new THREE.BoxGeometry(6.8, 0.46, 0.55);
    const counterweightGeo = new THREE.BoxGeometry(1.2, 0.78, 0.85);
    const cableGeo = new THREE.CylinderGeometry(0.04, 0.04, 2.1, 8);
    cableGeo.translate(0, -1.05, 0);
    disposables.push(mastGeo, jibGeo, counterweightGeo, cableGeo);

    const mast = new THREE.Mesh(mastGeo, craneMat);
    mast.position.set(baseX + jibSign * 3.1, 6.3, -1.2);
    mast.castShadow = true;

    const jib = new THREE.Mesh(jibGeo, craneMat);
    jib.position.set(baseX + jibSign * 0.9, 11.8, -0.4);
    jib.castShadow = true;

    const counter = new THREE.Mesh(counterweightGeo, steelMat);
    counter.position.set(baseX + jibSign * 4.0, 11.55, -0.4);
    crane.add(mast, jib, counter);

    // Swaying Hoist Trolley + Cable + Suspended Pre-Fab Skyscraper Floor Module!
    const trolleyPivot = new THREE.Group();
    trolleyPivot.position.set(baseX, 11.55, 0);
    const cable = new THREE.Mesh(cableGeo, steelMat);
    const suspendedFloor = build3DSkyscraperFloor(THREE, frameMat, glassMat, winLitMat, disposables);
    suspendedFloor.scale.setScalar(0.86);
    suspendedFloor.position.y = -2.35;
    trolleyPivot.add(cable, suspendedFloor);
    crane.add(trolleyPivot);

    return { crane, trolleyPivot, baseX };
  }

  return {
    id: "skyline_stack",
    name: "Skyline Stack",
    engine: "ENGINE_A_THREE_3D",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "BRUSHED_TACTILE_DIORAMA",
    readabilitySurface: "dark-frosted",
    primary: "#e84a5f",
    accent: "#2b7de0",
    cameraConfig: {
      fov: 42,
      position: [0, 6.4, 17.6],
      lookAt: [0, 5.4, 0]
    },
    environmentConfig: {
      envPreset: "cyber_twilight",
      skyTop: "#131c36",
      skyMid: "#283f6e",
      skyHorizon: "#6e8bb8",
      groundBounce: "#1b2238",
      fogColor: "#24375e",
      fogDensity: 0.013,
      keyColor: "#fae8c6",
      keyIntensity: 2.4,
      rimColor: "#7be6ff",
      rimIntensity: 1.45,
      accentColor: "#fad02c",
      exposure: 1.2
    },

    setup3D({ THREE, scene, disposables }) {
      const plazaMat = buildThreePbrMaterial(THREE, "obsidian_marble", { clearcoat: 0.65, repeatX: 6, repeatY: 4 }, disposables);
      const craneBrassMat = buildThreePbrMaterial(THREE, "gilded_brass", { tint: "#e0a234", repeatX: 2, repeatY: 6 }, disposables);
      const steelMat = buildThreePbrMaterial(THREE, "brushed_steel", { repeatX: 2, repeatY: 2 }, disposables);
      const bgTowerMat = buildThreePbrMaterial(THREE, "brushed_steel", { tint: "#1c2947", repeatX: 2, repeatY: 4 }, disposables);

      const rubyFrameMat = buildThreePbrMaterial(THREE, "gilded_brass", { tint: "#c93b54" }, disposables);
      const azureFrameMat = buildThreePbrMaterial(THREE, "chrome_mirror", { tint: "#2d74e0" }, disposables);
      const glassCurtainMat = new THREE.MeshPhysicalMaterial({
        color: "#223b66",
        roughness: 0.08,
        metalness: 0.35,
        clearcoat: 0.95
      });
      const warmWinMat = new THREE.MeshStandardMaterial({
        color: "#fae6a2",
        emissive: "#f7c95c",
        emissiveIntensity: 1.35,
        roughness: 0.25
      });
      const cyanWinMat = new THREE.MeshStandardMaterial({
        color: "#b8f4ff",
        emissive: "#3ce2ff",
        emissiveIntensity: 1.35,
        roughness: 0.25
      });
      disposables.push(glassCurtainMat, warmWinMat, cyanWinMat);

      // 1. Specular Metropolis Construction Plaza + Background Skyline Silhouette Towers
      const plazaGeo = new THREE.BoxGeometry(30, 0.5, 18);
      const bgGeo = new THREE.BoxGeometry(2.4, 1, 2.2);
      disposables.push(plazaGeo, bgGeo);

      const plaza = new THREE.Mesh(plazaGeo, plazaMat);
      plaza.position.y = -0.25;
      plaza.receiveShadow = true;
      scene.add(plaza);

      for (let i = -5; i <= 5; i += 1) {
        const bh = 4.5 + ((Math.abs(i) * 7 + 3) % 6);
        const bgT = new THREE.Mesh(bgGeo, bgTowerMat);
        bgT.scale.y = bh;
        bgT.position.set(i * 2.7, bh * 0.5, -6.8 - (Math.abs(i) % 2) * 1.4);
        scene.add(bgT);
      }

      // 2. Two 12-Story Stackable 3D Curtain-Wall Skyscrapers (Apex Left X=-4.1, Zenith Right X=+4.1)
      const stackA = [];
      const stackB = [];
      for (let f = 0; f < 12; f += 1) {
        const flA = build3DSkyscraperFloor(THREE, rubyFrameMat, glassCurtainMat, warmWinMat, disposables);
        flA.position.set(-4.1, 0.42 + f * 0.80, 0);
        scene.add(flA);
        stackA.push(flA);

        const flB = build3DSkyscraperFloor(THREE, azureFrameMat, glassCurtainMat, cyanWinMat, disposables);
        flB.position.set(4.1, 0.42 + f * 0.80, 0);
        scene.add(flB);
        stackB.push(flB);
      }

      // 3. Twin Lattice 3D Tower Cranes Lowering Suspended Pre-Fab Skyscraper Modules
      const craneA = build3DTowerCrane(THREE, craneBrassMat, steelMat, rubyFrameMat, glassCurtainMat, warmWinMat, -4.1, -1, disposables);
      const craneB = build3DTowerCrane(THREE, craneBrassMat, steelMat, azureFrameMat, glassCurtainMat, cyanWinMat, 4.1, 1, disposables);
      scene.add(craneA.crane, craneB.crane);

      // 4. Twin Rooftop Searchlight Cones
      const spotA = createFresnelSpotlightCone(THREE, { topRadius: 0.35, bottomRadius: 3.4, height: 11, color: "#ff859d", opacity: 0.18 }, disposables);
      spotA.position.set(-4.1, 12.2, 0.4);
      const spotB = createFresnelSpotlightCone(THREE, { topRadius: 0.35, bottomRadius: 3.4, height: 11, color: "#7be6ff", opacity: 0.18 }, disposables);
      spotB.position.set(4.1, 12.2, 0.4);
      scene.add(spotA, spotB);

      s3d = { stackA, stackB, craneA, craneB };
    },

    onEvent3D(ev, { particles, addTrauma, zoomPunch, triggerHitStop }) {
      if (ev.type === "skyscraper_drop") {
        const tx = ev.team === "B" ? 4.1 : -4.1;
        triggerMaterialFoley("metal_slam");
        if (ev.centered) triggerHitStop(40);
        addTrauma(ev.centered ? 0.42 : 0.24);
        zoomPunch(ev.centered ? 0.055 : 0.03);
        particles.burst(tx, 5.2, 1.2, ev.centered ? 95 : 48, {
          colors: ev.team === "B" ? ["#3ce2ff", "#fad02c", "#faeed7"] : ["#ff6b8b", "#fad02c", "#faeed7"],
          floorY: 0.04,
          speed: 9.2
        });
      }
    },

    update3D({ time, modeState }) {
      if (!s3d) return;
      const fA = clampNum(modeState.floors_a, 1, 12, 6);
      const fB = clampNum(modeState.floors_b, 1, 12, 5);

      s3d.stackA.forEach((mesh, idx) => {
        mesh.visible = idx < fA;
      });
      s3d.stackB.forEach((mesh, idx) => {
        mesh.visible = idx < fB;
      });

      s3d.craneA.trolleyPivot.position.x = -4.1 + Math.sin(time * 2.4) * 1.35;
      s3d.craneA.trolleyPivot.rotation.z = Math.cos(time * 2.4) * 0.12;

      s3d.craneB.trolleyPivot.position.x = 4.1 + Math.sin(time * 2.3 + 1.6) * 1.35;
      s3d.craneB.trolleyPivot.rotation.z = Math.cos(time * 2.3 + 1.6) * 0.12;
    },

    onEvent(ev, stage) {
      if (ev.type === "skyscraper_drop") {
        stage.audio?.play("mech_clang");
        stage.vfx.heavyImpact(ev.team === "B" ? 344 : 136, 150, "#f7d47c", 0.85, 212);
        if (ev.centered) stage.vfx.spawnCallout(ev.team === "B" ? 344 : 136, 98, "2X DROP!", { color: "#f7d47c" });
      }
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 7) vfx.spawnWeather(W, H, "motes", 1, { color: "#faf3e3" });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "BRUSHED_TACTILE_DIORAMA", ["#1b2847", "#364f7d", "#7a98c2"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      for (let x = 14; x < W; x += 56) {
        drawTexturedBevelPanel(ctx, x, 112, 34, 98, { baseColor: "#253352", radius: 2, rivets: false });
      }
    },
    renderLayer2({ ctx, W }) {
      drawTexturedBevelPanel(ctx, 18, 18, W - 36, 10, { baseColor: "#c99236", litColor: "#fae69e", radius: 2 });
    },
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 0, 240, H, 60, 220, "#fae69e", 0.14);
    },
    renderLayer4() {},
    renderLayer5({ ctx, W, H }) {
      drawTexturedBevelPanel(ctx, 0, 210, W, H - 210, { baseColor: "#242c42", textureId: "brushed_metal", radius: 0 });
    },
    renderLayer6() {},
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const fA = clampNum(modeState.floors_a, 1, 12, 6);
      const fB = clampNum(modeState.floors_b, 1, 12, 5);

      const drawTowerAndCrane = (cx, floors, col, phaseOff) => {
        for (let f = 0; f < Math.min(8, floors); f += 1) {
          const fy = 194 - f * 15;
          drawTexturedBevelPanel(ctx, cx - 32, fy, 64, 15, {
            baseColor: col,
            litColor: "#eef8fc",
            textureId: "brushed_metal",
            radius: 2
          });
          ctx.fillStyle = "rgba(238, 248, 252, 0.55)";
          for (let w = -24; w <= 16; w += 12) {
            ctx.fillRect(cx + w, fy + 4, 7, 7);
          }
        }
        const swayX = cx + Math.sin(time * 2.5 + phaseOff) * 24;
        ctx.strokeStyle = "#dce6f5";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(swayX, 28);
        ctx.lineTo(swayX, 58);
        ctx.stroke();
        drawTexturedBevelPanel(ctx, swayX - 24, 58, 48, 13, { baseColor: col, litColor: "#fae69e", radius: 2 });
      };

      drawTowerAndCrane(136, fA, "#b8384f", 0);
      drawTowerAndCrane(344, fB, "#2b68c4", 1.7);

      drawDiegeticBar(ctx, glowCtx, { x: 28, y: 242, w: 180, h: 13, ratio: Math.min(1, fA / 10), colorA: "#e84a5f", colorB: "#f7d47c", label: "APEX TOWER", valueText: `${fA}F` });
      drawDiegeticBar(ctx, glowCtx, { x: 272, y: 242, w: 180, h: 13, ratio: Math.min(1, fB / 10), colorA: "#2b7de0", colorB: "#7cc6ff", label: "ZENITH TOWER", valueText: `${fB}F` });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "girders");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#141a2e", 0.16);
      addLight(240, 82, 140, "#fae69e", 0.72, 0.03);
    }
  };
}
