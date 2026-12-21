// Mode 28: Clockwork Vault Heist — 3D Steampunk Bank Vault & 5 Concentric Extruded Brass Gears
// Primary Engine: ENGINE_A_THREE_3D (Three.js r187+ WebGPU / WebGL 2 + Industrial Foundry PMREM)
// Fallback / Preview: ENGINE_E_CANVAS_ART (BRUSHED_TACTILE_DIORAMA)
// Readability Surface: dark-frosted
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import { buildThreePbrMaterial } from "../../textures/pbr-baker.js?v=1";
import {
  createExtrudedGear3D,
  createFresnelSpotlightCone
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

  return {
    id: "clockwork_vault",
    name: "Clockwork Vault Heist",
    engine: "ENGINE_A_THREE_3D",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "BRUSHED_TACTILE_DIORAMA",
    readabilitySurface: "dark-frosted",
    primary: "#f2c45a",
    accent: "#5ec8f8",
    cameraConfig: {
      fov: 40,
      position: [0, 3.8, 14.6],
      lookAt: [0, 3.6, 0]
    },
    environmentConfig: {
      envPreset: "industrial_foundry",
      skyTop: "#0e1324",
      skyMid: "#1c2542",
      skyHorizon: "#334266",
      groundBounce: "#2b1d14",
      fogColor: "#161e36",
      fogDensity: 0.014,
      keyColor: "#fae4b8",
      keyIntensity: 2.4,
      keyPos: [10, 16, 15],
      rimColor: "#6be0ff",
      rimIntensity: 1.45,
      accentColor: "#f7c84c",
      accentPos: [0, 3.8, 3.2],
      exposure: 1.2
    },

    setup3D({ THREE, scene, disposables }) {
      const steelMat = buildThreePbrMaterial(THREE, "brushed_steel", { clearcoat: 0.6, repeatX: 5, repeatY: 4 }, disposables);
      const darkSteelMat = buildThreePbrMaterial(THREE, "brushed_steel", { tint: "#1e2740", repeatX: 4, repeatY: 4 }, disposables);
      const copperMat = buildThreePbrMaterial(THREE, "gilded_brass", { tint: "#b86b38", repeatX: 1, repeatY: 4 }, disposables);
      const brassMat = buildThreePbrMaterial(THREE, "gilded_brass", { repeatX: 2, repeatY: 2 }, disposables);
      const chromeMat = buildThreePbrMaterial(THREE, "chrome_mirror", { clearcoat: 0.9 }, disposables);

      // 1. Specular Steel Vault Chamber Floor & Heavy Riveted Bulkhead Wall
      const floorGeo = new THREE.BoxGeometry(26, 0.5, 16);
      const wallGeo = new THREE.BoxGeometry(22, 11.5, 0.9);
      const frameRingGeo = new THREE.TorusGeometry(4.95, 0.36, 14, 42);
      disposables.push(floorGeo, wallGeo, frameRingGeo);

      const floor = new THREE.Mesh(floorGeo, steelMat);
      floor.position.set(0, -0.25, 0);
      floor.receiveShadow = true;
      const wall = new THREE.Mesh(wallGeo, darkSteelMat);
      wall.position.set(0, 5.2, -1.6);
      wall.receiveShadow = true;
      const outerFrame = new THREE.Mesh(frameRingGeo, brassMat);
      outerFrame.position.set(0, 4.1, -1.05);
      outerFrame.castShadow = true;
      scene.add(floor, wall, outerFrame);

      // 2. Flanking Pressurized Copper Steam Pipes & Valve Handwheels
      const pipeGeo = new THREE.CylinderGeometry(0.24, 0.24, 10.2, 14);
      const collarGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.28, 14);
      disposables.push(pipeGeo, collarGeo);
      for (const px of [-8.2, -7.1, -6.0, 6.0, 7.1, 8.2]) {
        const pipe = new THREE.Mesh(pipeGeo, copperMat);
        pipe.position.set(px, 4.8, -0.95);
        pipe.castShadow = true;
        scene.add(pipe);
        for (const cy of [1.6, 4.2, 6.8]) {
          const col = new THREE.Mesh(collarGeo, brassMat);
          col.position.set(px, cy, -0.95);
          scene.add(col);
        }
      }

      // 3. 5 Concentric Interlocking Beveled Extruded 3D Toothed Tumbler Gears!
      const ringSpecs = [
        { outerR: 4.45, innerR: 3.72, teeth: 28, depth: 0.36, preset: "gilded_brass", z: -0.78, speed: 0.62 },
        { outerR: 3.65, innerR: 2.98, teeth: 24, depth: 0.40, preset: "brushed_steel", z: -0.58, speed: -0.85 },
        { outerR: 2.90, innerR: 2.26, teeth: 20, depth: 0.44, preset: "gilded_brass", z: -0.38, speed: 1.12 },
        { outerR: 2.18, innerR: 1.56, teeth: 16, depth: 0.48, preset: "brushed_steel", z: -0.18, speed: -1.42 },
        { outerR: 1.48, innerR: 0.86, teeth: 12, depth: 0.52, preset: "gilded_brass", z: 0.02, speed: 1.75 }
      ];

      const tumblerRings = [];
      const notchGeo = new THREE.BoxGeometry(0.32, 0.46, 0.32);
      disposables.push(notchGeo);

      ringSpecs.forEach((spec, idx) => {
        const gear = createExtrudedGear3D(
          THREE,
          {
            outerR: spec.outerR,
            innerR: spec.innerR,
            teeth: spec.teeth,
            depth: spec.depth,
            spokeCount: 6,
            pbrPreset: spec.preset
          },
          disposables
        );
        gear.position.set(0, 4.1, spec.z);

        const notchMat = new THREE.MeshStandardMaterial({
          color: "#e84a5f",
          emissive: "#e84a5f",
          emissiveIntensity: 1.35,
          roughness: 0.25
        });
        disposables.push(notchMat);
        const notch = new THREE.Mesh(notchGeo, notchMat);
        notch.position.set(0, (spec.outerR + spec.innerR) * 0.5, spec.depth * 0.45);
        gear.add(notch);

        scene.add(gear);
        tumblerRings.push({ gear, notchMat, speed: spec.speed, index: idx });
      });

      // 4. 4 Corner Meshing Pinion Cogwheels + 6 Radial Chrome Deadbolts
      const pinions = [];
      for (const [gx, gy, dir] of [[-4.7, 7.3, -1], [4.7, 7.3, 1], [-4.7, 1.1, 1], [4.7, 1.1, -1]]) {
        const pin = createExtrudedGear3D(
          THREE,
          { outerR: 1.05, innerR: 0.42, teeth: 12, depth: 0.32, pbrPreset: "gilded_brass", tint: "#c98b34" },
          disposables
        );
        pin.position.set(gx, gy, -0.82);
        scene.add(pin);
        pinions.push({ group: pin, dir });
      }

      const deadbolts = [];
      const boltGeo = new THREE.CylinderGeometry(0.22, 0.22, 1.65, 14);
      disposables.push(boltGeo);
      for (let b = 0; b < 6; b += 1) {
        const ang = (b / 6) * Math.PI * 2;
        const bolt = new THREE.Mesh(boltGeo, chromeMat);
        bolt.rotation.z = ang - Math.PI * 0.5;
        bolt.castShadow = true;
        scene.add(bolt);
        deadbolts.push({ mesh: bolt, ang });
      }

      // 5. Central Gold Bullion Core + Sweeping Security Fresnel Cone
      const coreMat = new THREE.MeshStandardMaterial({
        color: "#f7d468",
        emissive: "#f5b832",
        emissiveIntensity: 1.1,
        metalness: 0.85,
        roughness: 0.18
      });
      const coreGeo = new THREE.CylinderGeometry(0.76, 0.76, 0.48, 20);
      coreGeo.rotateX(Math.PI * 0.5);
      disposables.push(coreMat, coreGeo);
      const coreHub = new THREE.Mesh(coreGeo, coreMat);
      coreHub.position.set(0, 4.1, 0.16);
      scene.add(coreHub);

      const secCone = createFresnelSpotlightCone(
        THREE,
        { topRadius: 0.45, bottomRadius: 4.2, height: 11.2, color: "#6be0ff", opacity: 0.21 },
        disposables
      );
      secCone.position.set(0, 10.6, 1.5);
      scene.add(secCone);

      s3d = { THREE, tumblerRings, pinions, deadbolts, coreHub, coreMat, secCone };
    },

    onEvent3D(ev, { particles, addTrauma, zoomPunch, triggerHitStop }) {
      if (ev.type === "vault_gear_tick") {
        triggerMaterialFoley("brass_ratchet");
        particles.burst(0, 4.1, 0.5, 18, { color: "#f7d47c", floorY: 0.04, speed: 5.5 });
      } else if (ev.type === "vault_pin_rattle") {
        addTrauma(0.22);
        particles.burst(-4.2, 2.2, 0.2, 32, { color: "#cfe2f5", floorY: 0.04, speed: 6.4 });
      } else if (ev.type === "vault_ring_locked") {
        triggerMaterialFoley("metal_slam");
        triggerHitStop(45);
        addTrauma(0.45);
        zoomPunch(0.055);
        particles.burst(0, 4.1, 0.6, 115, {
          colors: ["#f7d47c", "#5be0a6", "#faeed7"],
          floorY: 0.04,
          speed: 10.8
        });
      }
    },

    update3D({ dt, time, modeState, particles }) {
      if (!s3d) return;
      const locked = clampNum(modeState.rings_locked, 0, 5, 3);
      const alarm = clampNum(modeState.alarm_pct, 0, 100, 28);

      s3d.tumblerRings.forEach((tr) => {
        const isLocked = tr.index < locked;
        if (isLocked) {
          // Smoothly snap locked tumbler keyway to 12 o'clock alignment!
          tr.gear.rotation.z += (0 - tr.gear.rotation.z) * Math.min(1, dt * 9);
          tr.notchMat.color.set("#4ad99d");
          tr.notchMat.emissive.set("#4ad99d");
        } else {
          tr.gear.rotation.z += dt * tr.speed;
          tr.notchMat.color.set("#e84a5f");
          tr.notchMat.emissive.set("#e84a5f");
        }
      });

      s3d.pinions.forEach((p) => {
        p.group.rotation.z = time * 1.5 * p.dir;
      });

      // Retract radial chrome deadbolts as rings lock
      const retract = (locked / 5) * 0.95;
      s3d.deadbolts.forEach((b) => {
        const rad = 4.45 + retract;
        b.mesh.position.set(Math.cos(b.ang) * rad, 4.1 + Math.sin(b.ang) * rad, -0.52);
      });

      s3d.coreMat.emissiveIntensity = locked >= 5 ? 2.4 + Math.sin(time * 8) * 0.4 : 0.75 + locked * 0.25;

      // Security Fresnel laser sweeps horizontally and shifts crimson under high alarm
      s3d.secCone.rotation.z = Math.sin(time * (1.1 + alarm * 0.015)) * 0.42;
      if (s3d.secCone.material?.uniforms?.uColor) {
        s3d.secCone.material.uniforms.uColor.value.set(alarm > 65 ? "#ff5c7c" : "#6be0ff");
      }

      // Ambient pressurized steam seam puffs
      if (Math.random() < dt * 7) {
        particles.burst(Math.random() > 0.5 ? -5.8 : 5.8, 2.0, -0.4, 3, {
          color: "#d4e6f7",
          floorY: 0.04,
          speed: 3.4
        });
      }
    },

    onEvent(ev, stage) {
      if (ev.type === "vault_gear_tick" || ev.type === "vault_dial_aligned") {
        stage?.audio?.play?.(ev.type === "vault_dial_aligned" ? "vault_click" : "winch_ratchet");
      } else if (ev.type === "vault_pinion_oiled") {
        stage?.audio?.play?.("gear_grind");
      } else if (ev.type === "vault_pin_rattle") {
        stage?.audio?.play?.("steam_hiss");
        stage?.vfx?.burstSmoke?.(240, 128, 10, { color: "#cfe2f5" });
      } else if (ev.type === "vault_ring_locked" || ev.type === "vault_tumbler_clicked") {
        stage?.audio?.play?.(ev.type === "vault_tumbler_clicked" ? "bolt_slide" : "blast_door_slam");
        stage?.audio?.play?.("gold_chime");
        stage?.vfx?.heavyImpact?.(240, 128, "#f7d47c", 0.9, 210);
        stage?.vfx?.spawnCallout?.(240, 82, `RING #${ev.rings_locked}!`, { color: "#f7d47c" });
      }
    },
    step({ dt, vfx }) {
      if (Math.random() < dt * 7) vfx.burstSmoke(126, 186, 1, { color: "#cfe2f5", vy: -26, size: 4 });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "BRUSHED_TACTILE_DIORAMA", ["#131829", "#222b47", "#3a4566"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      drawTexturedBevelPanel(ctx, 18, 18, W - 36, 198, { baseColor: "#212942", textureId: "brushed_metal", radius: 8, rivets: true });
    },
    renderLayer2({ ctx }) {
      for (const px of [52, 74, 406, 428]) {
        drawTexturedBevelPanel(ctx, px - 5, 24, 10, 184, { baseColor: "#9c5e32", litColor: "#f2b880", radius: 3, rivets: false });
      }
    },
    renderLayer3({ ctx, glowCtx, H, time }) {
      const sx = 240 + Math.sin(time * 1.3) * 120;
      drawSmoothVolumetricCone(ctx, glowCtx, sx, 16, 240, H, 14, 90, "#7cc6ff", 0.14);
    },
    renderLayer4({ ctx, time }) {
      for (const [gx, gy, dir] of [[116, 86, 1], [364, 86, -1], [116, 172, -1], [364, 172, 1]]) {
        ctx.save();
        ctx.translate(gx, gy);
        ctx.rotate(time * 1.4 * dir);
        ctx.strokeStyle = "#8c6527";
        ctx.lineWidth = 4;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
    },
    renderLayer5({ ctx, W, H }) {
      drawTexturedBevelPanel(ctx, 0, 208, W, H - 208, { baseColor: "#1b2238", textureId: "brushed_metal", radius: 0 });
    },
    renderLayer6({ drawScanlineReflection }) {
      drawScanlineReflection(210, 24, 0.22, 0.9, (rCtx) => {
        rCtx.fillStyle = "#f2c45a";
        rCtx.beginPath();
        rCtx.arc(240, 128, 72, 0, Math.PI * 2);
        rCtx.fill();
      });
    },
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const locked = clampNum(modeState.rings_locked, 0, 5, 3);
      const alarm = clampNum(modeState.alarm_pct, 0, 100, 28);

      for (let r = 5; r >= 1; r -= 1) {
        const rad = 18 + r * 13;
        const isLocked = 6 - r <= locked;
        const ang = isLocked ? 0 : time * (r % 2 === 0 ? 1.4 : -1.1);

        ctx.save();
        ctx.translate(240, 126);
        ctx.rotate(ang);
        ctx.strokeStyle = isLocked ? "#f7d47c" : "#5c6d94";
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = isLocked ? "#5be0a6" : "#e84a5f";
        ctx.fillRect(-3.5, -rad - 4.5, 7, 9);
        ctx.restore();
      }

      ctx.fillStyle = locked >= 5 ? "#fdf6e2" : "#c98a32";
      ctx.beginPath();
      ctx.arc(240, 126, 15, 0, Math.PI * 2);
      ctx.fill();
      if (glowCtx && locked >= 3) {
        glowCtx.fillStyle = "rgba(247, 212, 124, 0.48)";
        glowCtx.beginPath();
        glowCtx.arc(240, 126, 48, 0, Math.PI * 2);
        glowCtx.fill();
      }

      drawDiegeticBar(ctx, glowCtx, { x: 32, y: 242, w: 204, h: 13, ratio: locked / 5, colorA: "#c98a32", colorB: "#f7d47c", label: `RINGS ${locked}/5`, segments: 5 });
      drawDiegeticBar(ctx, glowCtx, { x: 256, y: 242, w: 192, h: 13, ratio: alarm / 100, colorA: "#9c1f3b", colorB: "#ff6b8b", label: "ALARM", valueText: `${alarm}%` });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#101426", 0.26);
      addLight(240, 126, 105, "#f7d47c", 0.82, 0.05);
    }
  };
}
