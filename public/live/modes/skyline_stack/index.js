// Mode 40: Skyline Stack — 3D Twilight Metropolis, Twin Lattice Tower Cranes & Curtain-Wall Skyscrapers
// Primary Engine: ENGINE_A_THREE_3D (Three.js r187+ WebGPU / WebGL 2 + Cyber Twilight PMREM)
// Fallback / Preview: ENGINE_E_CANVAS_ART (BRUSHED_TACTILE_DIORAMA)
// Readability Surface: dark-frosted
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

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

function clampNum(val, lo, hi, fallback) {
  const n = Number(val);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fallback;
}

const HELIS = [
  { off: 0, y: 46, speed: 16, s: 1 },
  { off: 300, y: 74, speed: -11, s: 0.72 }
];
const FAR_CRANES = [
  { x: 60, base: 112, h: 58, jib: 46, ph: 0 },
  { x: 424, base: 112, h: 66, jib: 40, ph: 2.1 }
];

function drawHeli(ctx, glowCtx, x, y, s, dir, time, isPreview) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * dir, s);
  ctx.fillStyle = "#121a30";
  ctx.beginPath();
  ctx.ellipse(0, 0, 9, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-20, -1.2, 14, 2.4);
  ctx.fillRect(-21, -4, 2, 5);
  ctx.fillStyle = "rgba(124, 198, 255, 0.55)";
  ctx.beginPath();
  ctx.ellipse(4.5, -1, 3.6, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#121a30";
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(-6, 5);
  ctx.lineTo(6, 5);
  ctx.moveTo(0, -4.5);
  ctx.lineTo(0, -6);
  ctx.stroke();
  const blade = Math.abs(Math.cos(time * 40)) * 14 + 2;
  ctx.strokeStyle = "rgba(220, 230, 245, 0.4)";
  ctx.beginPath();
  ctx.moveTo(-blade, -6);
  ctx.lineTo(blade, -6);
  ctx.stroke();
  ctx.restore();
  const blink = Math.sin(time * 6 + x * 0.01) > 0.6;
  ctx.fillStyle = blink ? "#ff6b6b" : "#5a2430";
  ctx.fillRect(x - 1, y + 3 * s, 2, 2);
  if (glowCtx && blink) {
    glowCtx.fillStyle = "rgba(255, 107, 107, 0.5)";
    glowCtx.beginPath();
    glowCtx.arc(x, y + 4 * s, 5, 0, Math.PI * 2);
    glowCtx.fill();
  }
  // Faint searchlight from the lead chopper
  if (!isPreview && s > 0.9) {
    const g = ctx.createLinearGradient(x, y, x, y + 70);
    g.addColorStop(0, "rgba(250, 230, 158, 0.16)");
    g.addColorStop(1, "rgba(250, 230, 158, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - 2, y + 4);
    ctx.lineTo(x + 2, y + 4);
    ctx.lineTo(x + 16 + Math.sin(time) * 8, y + 70);
    ctx.lineTo(x - 16 + Math.sin(time) * 8, y + 70);
    ctx.closePath();
    ctx.fill();
  }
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
        stage?.audio?.play?.("crane_release");
        stage?.audio?.play?.(ev.centered ? "steel_thud" : "cable_creak");
        stage?.vfx?.heavyImpact?.(ev.team === "B" ? 344 : 136, 150, "#f7d47c", 0.85, 212);
        if (ev.centered) stage?.vfx?.spawnCallout?.(ev.team === "B" ? 344 : 136, 98, "2X DROP!", { color: "#f7d47c" });
      } else if (ev.type === "skyline_brace_tensioned") {
        stage?.audio?.play?.("cable_creak");
      } else if (ev.type === "beat3_climax") {
        stage?.audio?.play?.("combo_chime");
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
    renderLayer4({ ctx, glowCtx, W, time, isPreview }) {
      ctx.save();
      // Far lattice tower cranes slewing over the skyline
      for (let c = 0; c < FAR_CRANES.length; c += 1) {
        const K = FAR_CRANES[c];
        const top = K.base - K.h;
        ctx.strokeStyle = "#18223c";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(K.x - 3, K.base);
        ctx.lineTo(K.x - 3, top);
        ctx.moveTo(K.x + 3, K.base);
        ctx.lineTo(K.x + 3, top);
        for (let y = K.base; y > top; y -= 7) {
          ctx.moveTo(K.x - 3, y);
          ctx.lineTo(K.x + 3, y - 7);
        }
        const slew = Math.cos(time * 0.25 + K.ph);
        const jibL = K.jib * slew;
        ctx.moveTo(K.x - jibL * 0.35, top);
        ctx.lineTo(K.x + jibL, top);
        ctx.moveTo(K.x, top - 8);
        ctx.lineTo(K.x + jibL, top);
        ctx.moveTo(K.x, top - 8);
        ctx.lineTo(K.x - jibL * 0.35, top);
        const hookX = K.x + jibL * (0.55 + Math.sin(time * 0.6 + K.ph) * 0.3);
        ctx.moveTo(hookX, top);
        ctx.lineTo(hookX, top + 22);
        ctx.stroke();
        ctx.fillStyle = "#18223c";
        ctx.fillRect(K.x - jibL * 0.35 - 3, top, 6, 4);
        ctx.fillRect(hookX - 3, top + 22, 6, 4);
        // Aviation beacon on crane apex
        const on = Math.sin(time * 3.4 + K.ph * 2) > 0.3;
        ctx.fillStyle = on ? "#ff5c5c" : "#4a1e28";
        ctx.fillRect(K.x - 1, top - 10, 2, 2);
        if (glowCtx && on) {
          glowCtx.fillStyle = "rgba(255, 92, 92, 0.5)";
          glowCtx.beginPath();
          glowCtx.arc(K.x, top - 9, 5, 0, Math.PI * 2);
          glowCtx.fill();
        }
      }
      // Blinking aviation lights + flickering office windows on far towers
      const beat = Math.floor(time * 1.6);
      for (let x = 14, i = 0; x < W; x += 56, i += 1) {
        const on = (beat + i) % 2 === 0;
        ctx.fillStyle = on ? "#ff6b6b" : "#5a2430";
        ctx.fillRect(x + 16, 108, 2, 3);
        if (glowCtx && on && !isPreview) {
          glowCtx.fillStyle = "rgba(255, 107, 107, 0.4)";
          glowCtx.beginPath();
          glowCtx.arc(x + 17, 109, 4, 0, Math.PI * 2);
          glowCtx.fill();
        }
        if (!isPreview) {
          for (let w = 0; w < 6; w += 1) {
            const lit = ((i * 7 + w * 3 + Math.floor(time * 0.5 + w * 0.3)) % 5) < 2;
            if (!lit) continue;
            ctx.fillStyle = w % 2 ? "rgba(250, 230, 158, 0.55)" : "rgba(158, 242, 255, 0.4)";
            ctx.fillRect(x + 6 + (w % 3) * 8, 122 + Math.floor(w / 3) * 14, 5, 4);
          }
        }
      }
      // Drifting helicopters
      const span = W + 80;
      for (let h = 0; h < HELIS.length; h += 1) {
        const Hc = HELIS[h];
        let x = (Hc.off + time * Hc.speed) % span;
        if (x < 0) x += span;
        x -= 40;
        drawHeli(ctx, glowCtx, x, Hc.y + Math.sin(time * 0.8 + h) * 3, Hc.s, Hc.speed > 0 ? 1 : -1, time, isPreview);
      }
      ctx.restore();
    },
    renderLayer5({ ctx, W, H }) {
      drawTexturedBevelPanel(ctx, 0, 210, W, H - 210, { baseColor: "#242c42", textureId: "brushed_metal", radius: 0 });
    },
    renderLayer6({ ctx, glowCtx, W, H, modeState, time, isPreview, drawScanlineReflection }) {
      const fA = Math.min(8, clampNum(modeState.floors_a, 1, 12, 6));
      const fB = Math.min(8, clampNum(modeState.floors_b, 1, 12, 5));
      const plazaY = 210;
      // Curtain-wall glass towers mirrored in the polished plaza
      if (drawScanlineReflection && !isPreview) {
        drawScanlineReflection(plazaY, Math.min(30, H - plazaY), 0.3, 1.0, (rCtx) => {
          for (const [cx, floors, col] of [[136, fA, "#b8384f"], [344, fB, "#2b68c4"]]) {
            const top = 209 - floors * 15;
            rCtx.fillStyle = col;
            rCtx.fillRect(cx - 32, top, 64, 209 - top);
            rCtx.fillStyle = "#eef8fc";
            for (let f = 0; f < floors; f += 1) {
              for (let w = -24; w <= 16; w += 12) rCtx.fillRect(cx + w, 198 - f * 15, 7, 7);
            }
          }
        });
      }
      ctx.save();
      // Grounded contact shadows at tower footings (skewed by the key light)
      for (const [cx, floors] of [[136, fA], [344, fB]]) {
        const sw = 40 + floors * 2;
        const sg = ctx.createRadialGradient(cx + 6, plazaY + 2, 2, cx + 6, plazaY + 2, sw);
        sg.addColorStop(0, "rgba(10, 14, 30, 0.55)");
        sg.addColorStop(1, "rgba(10, 14, 30, 0)");
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.ellipse(cx + 6, plazaY + 2, sw, 5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Twilight sky sheen + moving glint across the glazed plaza
      const sheen = ctx.createLinearGradient(0, plazaY, 0, Math.min(H, plazaY + 30));
      sheen.addColorStop(0, "rgba(122, 152, 194, 0.18)");
      sheen.addColorStop(1, "rgba(122, 152, 194, 0)");
      ctx.fillStyle = sheen;
      ctx.fillRect(0, plazaY, W, 30);
      const gx = ((time * 40) % (W + 100)) - 50;
      ctx.fillStyle = "rgba(250, 230, 158, 0.14)";
      ctx.beginPath();
      ctx.moveTo(gx, plazaY);
      ctx.lineTo(gx + 12, plazaY);
      ctx.lineTo(gx - 6, Math.min(H, plazaY + 28));
      ctx.lineTo(gx - 18, Math.min(H, plazaY + 28));
      ctx.closePath();
      ctx.fill();
      // Paving mullion seams
      ctx.strokeStyle = "rgba(220, 230, 245, 0.1)";
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      for (let i = -5; i <= 5; i += 1) {
        ctx.moveTo(240 + i * 40, plazaY);
        ctx.lineTo(240 + i * 70, H);
      }
      ctx.stroke();
      if (glowCtx && !isPreview) {
        glowCtx.fillStyle = "rgba(250, 230, 158, 0.12)";
        glowCtx.beginPath();
        glowCtx.ellipse(240, plazaY + 6, 120, 6, 0, 0, Math.PI * 2);
        glowCtx.fill();
      }
      ctx.restore();
    },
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
