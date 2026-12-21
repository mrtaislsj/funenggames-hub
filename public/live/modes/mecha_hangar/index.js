// Mode 7: Mecha Hangar Clash — 3D Rain-Lit Steel Gantry Bay & Dual 5-Tier Assembling Mechs
// Primary Engine: ENGINE_A_THREE_3D (Three.js r187+ WebGPU / WebGL 2 + Industrial Foundry PMREM)
// Fallback / Preview: ENGINE_E_CANVAS_ART (BRUSHED_TACTILE_DIORAMA)
// Readability Surface: dark-frosted
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import { buildThreePbrMaterial } from "../../textures/pbr-baker.js?v=1";
import {
  createFresnelSpotlightCone,
  createSculptedMecha3D
} from "../../engines/three-kit.js?v=1";
import { triggerMaterialFoley } from "../../audio/foley-synth.js?v=3";
import {
  drawDiegeticBar,
  drawForegroundFrame,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  drawTexturedBevelPanel
} from "../../live-stage.js?v=7";

export function createMode() {
  let clashTimer = 0;
  let s3d = null;

  return {
    id: "mecha_hangar",
    name: "Mecha Hangar Clash",
    engine: "ENGINE_A_THREE_3D",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "BRUSHED_TACTILE_DIORAMA",
    readabilitySurface: "dark-frosted",
    primary: "#f78e2c",
    accent: "#3c84f5",
    cameraConfig: {
      fov: 42,
      position: [0, 5.4, 15.6],
      lookAt: [0, 3.2, 0]
    },
    environmentConfig: {
      envPreset: "industrial_foundry",
      skyTop: "#0e1424",
      skyMid: "#1d2945",
      skyHorizon: "#38496b",
      groundBounce: "#2e1c17",
      fogColor: "#1b253d",
      fogDensity: 0.015,
      keyColor: "#f7dfb6",
      keyIntensity: 2.3,
      rimColor: "#6be4ff",
      rimIntensity: 1.5,
      accentColor: "#f78e2c",
      exposure: 1.2
    },

    setup3D({ THREE, scene, disposables }) {
      const steelFloorMat = buildThreePbrMaterial(THREE, "brushed_steel", { clearcoat: 0.65, repeatX: 6, repeatY: 6 }, disposables);
      const girderMat = buildThreePbrMaterial(THREE, "brushed_steel", { tint: "#2a354f", repeatX: 2, repeatY: 4 }, disposables);
      const craneMat = buildThreePbrMaterial(THREE, "gilded_brass", { tint: "#d99834" }, disposables);

      // 1. Wet Specular Hangar Bay Deck + Dual Hydraulic Lift Platforms
      const floorGeo = new THREE.BoxGeometry(28, 0.5, 18);
      const padGeo = new THREE.CylinderGeometry(2.8, 3.05, 0.36, 16);
      disposables.push(floorGeo, padGeo);

      const floor = new THREE.Mesh(floorGeo, steelFloorMat);
      floor.position.set(0, -0.25, 0);
      floor.receiveShadow = true;
      scene.add(floor);

      const padMatA = buildThreePbrMaterial(THREE, "gilded_brass", { tint: "#d95b26" }, disposables);
      const padMatB = buildThreePbrMaterial(THREE, "chrome_mirror", { tint: "#2d6ee0" }, disposables);
      const padA = new THREE.Mesh(padGeo, padMatA);
      padA.position.set(-4.3, 0.18, 0);
      padA.receiveShadow = true;
      const padB = new THREE.Mesh(padGeo, padMatB);
      padB.position.set(4.3, 0.18, 0);
      padB.receiveShadow = true;
      scene.add(padA, padB);

      // 2. Towering Industrial Hangar Pillars & Overhead Bridge Truss
      const pillarGeo = new THREE.BoxGeometry(0.9, 10.5, 0.9);
      const railGeo = new THREE.BoxGeometry(24, 0.65, 1.1);
      disposables.push(pillarGeo, railGeo);
      for (let i = -2; i <= 2; i += 1) {
        const p = new THREE.Mesh(pillarGeo, girderMat);
        p.position.set(i * 5.2, 5.2, -5.2);
        p.castShadow = true;
        scene.add(p);
      }
      const rail = new THREE.Mesh(railGeo, girderMat);
      rail.position.set(0, 8.9, 0);
      scene.add(rail);

      // 3. Sliding Overhead Gantry Welding Cranes + Volumetric Skylight Beams
      const trolleyGeo = new THREE.BoxGeometry(1.8, 0.7, 1.4);
      const cableGeo = new THREE.CylinderGeometry(0.05, 0.05, 2.2, 8);
      disposables.push(trolleyGeo, cableGeo);

      const makeCrane = (bx, beamCol) => {
        const g = new THREE.Group();
        g.position.set(bx, 8.5, 0);
        const tr = new THREE.Mesh(trolleyGeo, craneMat);
        const cb = new THREE.Mesh(cableGeo, girderMat);
        cb.position.y = -1.1;
        g.add(tr, cb);
        scene.add(g);

        const cone = createFresnelSpotlightCone(
          THREE,
          { topRadius: 0.4, bottomRadius: 3.6, height: 9.2, color: beamCol, opacity: 0.20 },
          disposables
        );
        cone.position.set(bx, 8.8, 0);
        scene.add(cone);
        return { group: g, bx };
      };
      const craneA = makeCrane(-4.3, "#ffd275");
      const craneB = makeCrane(4.3, "#7be6ff");

      // 4. Two Full Multi-Jointed 5-Tier Sculpted 3D Mechs Facing Center
      const mechA = createSculptedMecha3D(
        THREE,
        { primaryHex: "#e05a2b", accentHex: "#f5c84c", visorHex: "#fae89e" },
        disposables
      );
      mechA.group.position.set(-4.3, 0.36, 0);
      mechA.group.rotation.y = 0.52;

      const mechB = createSculptedMecha3D(
        THREE,
        { primaryHex: "#2b6ee0", accentHex: "#a6e8ff", visorHex: "#3ce8ff" },
        disposables
      );
      mechB.group.position.set(4.3, 0.36, 0);
      mechB.group.rotation.y = -0.52;
      scene.add(mechA.group, mechB.group);

      // 5. Climax Plasma Clash Beam between Mechs
      const beamGeo = new THREE.CylinderGeometry(0.24, 0.24, 7.6, 14);
      beamGeo.rotateZ(Math.PI * 0.5);
      const beamMat = new THREE.MeshBasicMaterial({
        color: "#faf0c8",
        transparent: true,
        opacity: 0.92
      });
      disposables.push(beamGeo, beamMat);
      const clashBeam = new THREE.Mesh(beamGeo, beamMat);
      clashBeam.position.set(0, 4.1, 0.6);
      clashBeam.visible = false;
      scene.add(clashBeam);

      s3d = { mechA, mechB, craneA, craneB, clashBeam };
    },

    onEvent3D(ev, { particles, addTrauma, zoomPunch, triggerHitStop }) {
      const mx = ev.team === "A" ? -4.3 : 4.3;
      if (ev.type === "mecha_part_welded") {
        triggerMaterialFoley("mecha_weld");
        addTrauma(0.32);
        zoomPunch(0.045);
        particles.burst(mx, 4.2, 0.6, 75, { color: "#fae69e", floorY: 0.05, speed: 9.2 });
      } else if (ev.type === "mecha_weld_progress") {
        particles.burst(mx, 4.8, 0.4, 28, { color: "#f78e2c", floorY: 0.05, speed: 6.5 });
      } else if (ev.type === "mecha_final_clash") {
        clashTimer = 2.4;
        triggerMaterialFoley("plasma_arc");
        triggerHitStop(50);
        addTrauma(0.68);
        zoomPunch(0.075);
        particles.burst(0, 4.1, 0.6, 140, {
          colors: ["#f78e2c", "#3ce8ff", "#fae69e"],
          floorY: 0.05,
          speed: 13.5
        });
      }
    },

    update3D({ dt, time, modeState, particles }) {
      if (!s3d) return;
      if (clashTimer > 0) clashTimer = Math.max(0, clashTimer - dt);

      const tA = Number(modeState.mechs?.A?.tier ?? modeState.mechs?.A?.tiers_built ?? modeState.tier_a ?? 3);
      const tB = Number(modeState.mechs?.B?.tier ?? modeState.mechs?.B?.tiers_built ?? modeState.tier_b ?? 3);
      const firing = clashTimer > 0 || Boolean(modeState.duel_result);

      s3d.mechA.update(time, Math.max(1, tA), firing);
      s3d.mechB.update(time + 0.9, Math.max(1, tB), firing);

      s3d.craneA.group.position.x = s3d.craneA.bx + Math.sin(time * 1.9) * 0.85;
      s3d.craneB.group.position.x = s3d.craneB.bx - Math.cos(time * 1.8) * 0.85;

      s3d.clashBeam.visible = firing;
      if (firing) {
        const pulse = 0.8 + Math.sin(time * 32) * 0.35;
        s3d.clashBeam.scale.set(1, pulse, pulse);
      }

      // Ambient overhead welding spark drizzle
      if (Math.random() < dt * 14) {
        const side = Math.random() > 0.5 ? s3d.craneA.group.position.x : s3d.craneB.group.position.x;
        particles.burst(side, 6.2, 0.2, 4, {
          colors: ["#fae69e", "#f78e2c"],
          floorY: 0.05,
          speed: 4.2,
          scale: 0.55,
          maxLife: 0.85
        });
      }
    },

    // --- 10-Layer Canvas 2D Preview & Fallback ---
    onEnter() {
      clashTimer = 0;
    },
    onEvent(ev, stage) {
      const mx = ev.team === "A" ? 132 : 348;
      if (ev.type === "mecha_part_welded") {
        stage?.audio?.play?.("mech_clang");
        stage?.vfx?.burstSparks?.(mx, 138, 24, { color: "#fff0a6", speed: 140, groundY: 204 });
      } else if (ev.type === "mecha_gear_drafted" || ev.type === "mecha_patch_welded") {
        stage?.audio?.play?.("servo_whir");
        stage?.particles?.burst?.(ev.team === "A" ? -3.4 : 3.4, 3.2, 0.4, 18, { speed: 4.5 });
        stage?.vfx?.burstSparks?.(mx, 144, 12, { color: "#fae27a" });
      } else if (ev.type === "mecha_final_clash") {
        clashTimer = 2.4;
        stage?.audio?.play?.("reactor_blast");
        stage?.vfx?.heavyImpact?.(240, 140, "#f78e2c", 1.2, 204);
      }
    },
    step({ dt, vfx, W, H }) {
      if (clashTimer > 0) clashTimer = Math.max(0, clashTimer - dt);
      if (Math.random() < dt * 16) vfx.spawnWeather(W, H, "rain", 2, { groundY: 204 });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "BRUSHED_TACTILE_DIORAMA", ["#111729", "#1f2a47", "#36466b"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      for (let x = 24; x < W; x += 56) {
        drawTexturedBevelPanel(ctx, x, 38, 34, 162, { baseColor: "#1d253d", textureId: "brushed_metal", radius: 3, rivets: true });
      }
    },
    renderLayer2({ ctx, W }) {
      drawTexturedBevelPanel(ctx, 0, 32, W, 14, { baseColor: "#334163", textureId: "brushed_metal", radius: 0 });
    },
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 132, 46, 132, H, 20, 92, "#ffd275", 0.16);
      drawSmoothVolumetricCone(ctx, glowCtx, 348, 46, 348, H, 20, 92, "#8cf2ff", 0.16);
    },
    renderLayer4({ ctx, time }) {
      for (const baseX of [132, 348]) {
        const cx = baseX + Math.sin(time * 2.1 + baseX) * 16;
        drawTexturedBevelPanel(ctx, cx - 12, 46, 24, 11, { baseColor: "#c99236", radius: 2 });
      }
    },
    renderLayer5({ ctx, W, H }) {
      drawTexturedBevelPanel(ctx, 0, 204, W, H - 204, { baseColor: "#26304a", textureId: "brushed_metal", radius: 0 });
    },
    renderLayer6({ drawScanlineReflection }) {
      drawScanlineReflection(206, 26, 0.24, 1.3, (rCtx) => {
        rCtx.fillStyle = "#f78e2c";
        rCtx.fillRect(112, 120, 40, 76);
        rCtx.fillStyle = "#3c84f5";
        rCtx.fillRect(328, 120, 40, 76);
      });
    },
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const mA = modeState.mechs?.A || { tier: 3, part_points: 2 };
      const mB = modeState.mechs?.B || { tier: 3, part_points: 2 };
      const drawMech2D = (cx, mech, armorCol, visorCol) => {
        const bob = Math.sin(time * 3 + cx) * 1.2;
        drawTexturedBevelPanel(ctx, cx - 19, 158, 15, 38, { baseColor: armorCol, radius: 3 });
        drawTexturedBevelPanel(ctx, cx + 4, 158, 15, 38, { baseColor: armorCol, radius: 3 });
        drawTexturedBevelPanel(ctx, cx - 25, 118 + bob, 50, 42, { baseColor: armorCol, radius: 5 });
        drawTexturedBevelPanel(ctx, cx - 13, 97 + bob, 26, 21, { baseColor: armorCol, radius: 4 });
        ctx.fillStyle = visorCol;
        ctx.fillRect(cx - 8, 105 + bob, 16, 4);
        drawDiegeticBar(ctx, glowCtx, {
          x: cx - 76,
          y: 242,
          w: 152,
          h: 12,
          ratio: Math.min(1, (Number(mech.tier) || 1) / 5),
          colorA: armorCol,
          colorB: visorCol
        });
      };
      drawMech2D(132, mA, "#d96b27", "#fae69e");
      drawMech2D(348, mB, "#2b68c4", "#8cf2ff");
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "girders");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#0e1524", 0.26);
      addLight(132, 126, 76, "#ffd275", 0.8, 0.08);
      addLight(348, 126, 76, "#8cf2ff", 0.8, 0.08);
    }
  };
}

export default createMode;
