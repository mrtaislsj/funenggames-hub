// Mode 35: Mega Arcade Claw Drop — 3D Specular Glass Claw Cabinet, Pendulum 3-Prong Claw & Crown Relic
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
  drawTexturedBevelPanel,
  traceRoundRect
} from "../../live-stage.js?v=7";

function clampNum(val, lo, hi, fallback) {
  const n = Number(val);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fallback;
}

const PRIZE_COLS = ["#e84a5f", "#2b7de0", "#5be0a6", "#c56bff", "#f79438"];

export function createMode() {
  let s3d = null;
  let hoistFlash = 0;

  function build3DGoldenCrownRelic(THREE, brassMat, disposables) {
    const crown = new THREE.Group();
    const bandGeo = new THREE.CylinderGeometry(0.68, 0.58, 0.36, 18, 1, true);
    const baseGeo = new THREE.TorusGeometry(0.60, 0.08, 10, 24);
    baseGeo.rotateX(Math.PI * 0.5);
    const spireGeo = new THREE.ConeGeometry(0.16, 0.48, 6);
    const gemGeo = new THREE.SphereGeometry(0.085, 10, 8);
    const gemMat = new THREE.MeshStandardMaterial({
      color: "#ff4d8d",
      emissive: "#ff4d8d",
      emissiveIntensity: 1.8,
      roughness: 0.15
    });
    disposables.push(bandGeo, baseGeo, spireGeo, gemGeo, gemMat);

    const band = new THREE.Mesh(bandGeo, brassMat);
    band.position.y = 0.22;
    const base = new THREE.Mesh(baseGeo, brassMat);
    base.position.y = 0.08;
    crown.add(band, base);

    for (let s = 0; s < 5; s += 1) {
      const ang = (s / 5) * Math.PI * 2;
      const sx = Math.cos(ang) * 0.62;
      const sz = Math.sin(ang) * 0.62;
      const spire = new THREE.Mesh(spireGeo, brassMat);
      spire.position.set(sx, 0.56, sz);
      const gem = new THREE.Mesh(gemGeo, gemMat);
      gem.position.set(sx, 0.82, sz);
      crown.add(spire, gem);
    }
    return crown;
  }

  function build3DThreeProngClaw(THREE, chromeMat, brassMat, disposables) {
    const clawRoot = new THREE.Group();
    const hubGeo = new THREE.CylinderGeometry(0.46, 0.56, 0.48, 16);
    const pistonGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.55, 12);
    const upperFingerGeo = new THREE.BoxGeometry(0.14, 0.85, 0.16);
    const lowerFingerGeo = new THREE.ConeGeometry(0.12, 0.78, 8);
    disposables.push(hubGeo, pistonGeo, upperFingerGeo, lowerFingerGeo);

    const hub = new THREE.Mesh(hubGeo, brassMat);
    hub.castShadow = true;
    const piston = new THREE.Mesh(pistonGeo, chromeMat);
    piston.position.y = 0.42;
    clawRoot.add(hub, piston);

    const prongs = [];
    for (let i = 0; i < 3; i += 1) {
      const yawPivot = new THREE.Group();
      yawPivot.rotation.y = (i / 3) * Math.PI * 2;
      clawRoot.add(yawPivot);

      const hinge = new THREE.Group();
      hinge.position.set(0.44, -0.18, 0);
      yawPivot.add(hinge);

      const upper = new THREE.Mesh(upperFingerGeo, chromeMat);
      upper.position.set(0.18, -0.36, 0);
      upper.rotation.z = 0.42;
      upper.castShadow = true;

      const lower = new THREE.Mesh(lowerFingerGeo, chromeMat);
      lower.position.set(0.22, -0.96, 0);
      lower.rotation.z = Math.PI - 0.38;
      lower.castShadow = true;

      hinge.add(upper, lower);
      prongs.push(hinge);
    }

    return { clawRoot, prongs };
  }

  return {
    id: "mega_claw",
    name: "Mega Arcade Claw Drop",
    engine: "ENGINE_A_THREE_3D",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "BRUSHED_TACTILE_DIORAMA",
    readabilitySurface: "dark-frosted",
    primary: "#f73d7a",
    accent: "#fad02c",
    cameraConfig: {
      fov: 40,
      position: [0, 4.8, 13.8],
      lookAt: [0, 3.8, 0]
    },
    environmentConfig: {
      envPreset: "cyber_twilight",
      skyTop: "#130f29",
      skyMid: "#281b4a",
      skyHorizon: "#4d2b66",
      groundBounce: "#241636",
      fogColor: "#1b1436",
      fogDensity: 0.013,
      keyColor: "#fcedd2",
      keyIntensity: 2.35,
      rimColor: "#6be4ff",
      rimIntensity: 1.5,
      accentColor: "#fad02c",
      accentPos: [0, 2.2, 1.4],
      exposure: 1.22
    },

    setup3D({ THREE, scene, disposables }) {
      const crimsonCabMat = buildThreePbrMaterial(THREE, "velvet_pleat", { tint: "#b8284b", clearcoat: 0.55, repeatX: 3, repeatY: 3 }, disposables);
      const velvetBedMat = buildThreePbrMaterial(THREE, "velvet_pleat", { tint: "#231942", repeatX: 4, repeatY: 4 }, disposables);
      const brassMat = buildThreePbrMaterial(THREE, "gilded_brass", { repeatX: 2, repeatY: 2 }, disposables);
      const chromeMat = buildThreePbrMaterial(THREE, "chrome_mirror", { clearcoat: 0.95 }, disposables);
      const steelFloorMat = buildThreePbrMaterial(THREE, "holo_circuit", { tint: "#161d38", repeatX: 6, repeatY: 6 }, disposables);
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: "#b8e6ff",
        transparent: true,
        opacity: 0.14,
        roughness: 0.04,
        metalness: 0.05,
        clearcoat: 1.0,
        depthWrite: false
      });
      disposables.push(glassMat);

      // 1. Arcade Room Floor & Claw Cabinet Pedestal + Prize Chute Hopper
      const roomFloorGeo = new THREE.BoxGeometry(26, 0.5, 18);
      const baseCabGeo = new THREE.BoxGeometry(8.8, 1.35, 6.4);
      const topCanopyGeo = new THREE.BoxGeometry(9.1, 0.85, 6.7);
      const mullionGeo = new THREE.CylinderGeometry(0.20, 0.20, 6.8, 12);
      const chuteGeo = new THREE.BoxGeometry(1.7, 1.1, 1.6);
      disposables.push(roomFloorGeo, baseCabGeo, topCanopyGeo, mullionGeo, chuteGeo);

      const roomFloor = new THREE.Mesh(roomFloorGeo, steelFloorMat);
      roomFloor.position.y = -0.25;
      roomFloor.receiveShadow = true;
      const baseCab = new THREE.Mesh(baseCabGeo, crimsonCabMat);
      baseCab.position.y = 0.68;
      baseCab.receiveShadow = true;
      const prizeBed = new THREE.Mesh(new THREE.BoxGeometry(8.1, 0.16, 5.7), velvetBedMat);
      disposables.push(prizeBed.geometry);
      prizeBed.position.y = 1.38;
      prizeBed.receiveShadow = true;

      const topCanopy = new THREE.Mesh(topCanopyGeo, crimsonCabMat);
      topCanopy.position.y = 8.45;
      topCanopy.castShadow = true;

      const chute = new THREE.Mesh(chuteGeo, brassMat);
      chute.position.set(-2.9, 1.75, 2.05);
      scene.add(roomFloor, baseCab, prizeBed, topCanopy, chute);

      for (const [mx, mz] of [[-4.2, -3.0], [4.2, -3.0], [-4.2, 3.0], [4.2, 3.0]]) {
        const post = new THREE.Mesh(mullionGeo, brassMat);
        post.position.set(mx, 4.75, mz);
        post.castShadow = true;
        scene.add(post);
      }

      // 2. Chasing Emissive Marquee Bulbs across Top Canopy Cornice
      const bulbGeo = new THREE.SphereGeometry(0.14, 10, 8);
      disposables.push(bulbGeo);
      const marqueeBulbs = [];
      for (let i = 0; i < 15; i += 1) {
        const bMat = new THREE.MeshStandardMaterial({
          color: "#fdf4d7",
          emissive: "#fad02c",
          emissiveIntensity: 1.4,
          roughness: 0.2
        });
        disposables.push(bMat);
        const bulb = new THREE.Mesh(bulbGeo, bMat);
        bulb.position.set(-3.85 + i * 0.55, 8.45, 3.42);
        scene.add(bulb);
        marqueeBulbs.push(bMat);
      }

      // 3. 34 Glossy Two-Tone 3D Prize Capsules + Central Sculpted Golden Crown Relic!
      const capGeo = new THREE.SphereGeometry(0.46, 16, 12);
      const capBandGeo = new THREE.TorusGeometry(0.45, 0.035, 8, 18);
      capBandGeo.rotateX(Math.PI * 0.5);
      disposables.push(capGeo, capBandGeo);

      const capColors = ["#e84a5f", "#2b7de0", "#4ad99d", "#b56bff", "#f79438", "#24d8f2"];
      const capMats = capColors.map((hex) => {
        const m = new THREE.MeshPhysicalMaterial({ color: hex, roughness: 0.14, clearcoat: 0.92 });
        disposables.push(m);
        return m;
      });

      const capsules = [];
      for (let i = 0; i < 34; i += 1) {
        const col = i % 7;
        const row = Math.floor(i / 7);
        const cx = -2.6 + col * 0.88 + (row % 2) * 0.28;
        const cz = -1.9 + (row % 3) * 1.15;
        const layer = Math.floor(i / 17);
        // Leave small cradle in center for the Crown Relic
        if (Math.abs(cx) < 0.72 && Math.abs(cz) < 0.65 && layer === 0) continue;

        const grp = new THREE.Group();
        const sph = new THREE.Mesh(capGeo, capMats[i % capMats.length]);
        sph.castShadow = true;
        sph.receiveShadow = true;
        const eq = new THREE.Mesh(capBandGeo, chromeMat);
        grp.add(sph, eq);
        grp.position.set(cx, 1.88 + layer * 0.72, cz);
        grp.rotation.set(i * 0.3, i * 0.7, i * 0.2);
        scene.add(grp);
        capsules.push(grp);
      }

      const crownRelic = build3DGoldenCrownRelic(THREE, brassMat, disposables);
      crownRelic.position.set(0, 1.72, 0.15);
      scene.add(crownRelic);

      const crownHalo = createFresnelSpotlightCone(
        THREE,
        { topRadius: 0.45, bottomRadius: 2.2, height: 6.4, color: "#fad02c", opacity: 0.24 },
        disposables
      );
      crownHalo.position.set(0, 8.0, 0.15);
      scene.add(crownHalo);

      // 4. Overhead X/Z Gantry Trolley, Chrome Cable & Articulated 3-Prong Hydraulic Claw!
      const gantryGroup = new THREE.Group();
      gantryGroup.position.set(0, 7.9, 0.15);
      scene.add(gantryGroup);

      const trolleyGeo = new THREE.BoxGeometry(1.3, 0.38, 1.1);
      const cableGeo = new THREE.CylinderGeometry(0.045, 0.045, 1.0, 8);
      cableGeo.translate(0, -0.5, 0);
      disposables.push(trolleyGeo, cableGeo);

      const trolley = new THREE.Mesh(trolleyGeo, brassMat);
      const cable = new THREE.Mesh(cableGeo, chromeMat);
      gantryGroup.add(trolley, cable);

      const claw = build3DThreeProngClaw(THREE, chromeMat, brassMat, disposables);
      gantryGroup.add(claw.clawRoot);

      // 5. Specular Clearcoat Glass Display Walls (rendered after interior objects for crisp glare!)
      const frontGlassGeo = new THREE.PlaneGeometry(8.2, 6.7);
      const sideGlassGeo = new THREE.PlaneGeometry(5.8, 6.7);
      disposables.push(frontGlassGeo, sideGlassGeo);

      const frontGlass = new THREE.Mesh(frontGlassGeo, glassMat);
      frontGlass.position.set(0, 4.75, 3.02);
      const leftGlass = new THREE.Mesh(sideGlassGeo, glassMat);
      leftGlass.rotation.y = -Math.PI * 0.5;
      leftGlass.position.set(-4.2, 4.75, 0);
      const rightGlass = new THREE.Mesh(sideGlassGeo, glassMat);
      rightGlass.rotation.y = Math.PI * 0.5;
      rightGlass.position.set(4.2, 4.75, 0);
      scene.add(frontGlass, leftGlass, rightGlass);

      s3d = { gantryGroup, cable, claw, crownRelic, marqueeBulbs, capsules };
    },

    onEvent3D(ev, { particles, addTrauma, zoomPunch, triggerHitStop }) {
      if (ev.type === "claw_psi_build") {
        triggerMaterialFoley("servo_whir");
        particles.burst(0, 6.2, 0.2, 22, { color: "#7ce2ff", floorY: 1.5, speed: 5.2 });
      } else if (ev.type === "claw_drop_hoist") {
        hoistFlash = 1.6;
        triggerMaterialFoley("glass_chime");
        triggerHitStop(45);
        addTrauma(0.38);
        zoomPunch(0.06);
        particles.burst(0, 3.4, 0.4, 120, {
          colors: ["#fad02c", "#f73d7a", "#24d8f2", "#4ad99d"],
          floorY: 1.5,
          speed: 10.5
        });
      }
    },

    update3D({ dt, time, modeState }) {
      if (!s3d) return;
      if (hoistFlash > 0) hoistFlash = Math.max(0, hoistFlash - dt);

      const psi = clampNum(modeState.grip_psi, 10, 100, 76);
      const dropping = Boolean(modeState.claw_dropping) || hoistFlash > 0.4;

      const gx = Math.sin(time * 1.6) * (dropping ? 0.25 : 2.35);
      const gz = Math.cos(time * 1.1) * (dropping ? 0.18 : 1.15);
      const dropLen = dropping ? 3.8 + Math.sin(time * 5.2) * 0.65 : 1.55;

      s3d.gantryGroup.position.x = gx;
      s3d.gantryGroup.position.z = gz;
      s3d.cable.scale.y = dropLen;
      s3d.claw.clawRoot.position.y = -dropLen;
      s3d.claw.clawRoot.rotation.z = Math.sin(time * 3.1) * 0.11;
      s3d.claw.clawRoot.rotation.x = Math.cos(time * 2.6) * 0.08;

      // Close 3 hydraulic claw talons inward as Grip PSI builds!
      const gripAngle = 0.44 - (psi / 100) * 0.56;
      s3d.claw.prongs.forEach((hinge) => {
        hinge.rotation.z = gripAngle;
      });

      s3d.crownRelic.rotation.y = time * 1.25;
      s3d.crownRelic.position.y = 1.72 + Math.sin(time * 3.0) * 0.08 + (hoistFlash > 0 ? hoistFlash * 1.4 : 0);

      // Chasing marquee bulbs along top cornice
      const chase = Math.floor(time * 10);
      s3d.marqueeBulbs.forEach((bMat, idx) => {
        bMat.emissiveIntensity = (idx + chase) % 3 === 0 ? 2.2 : 0.45;
      });
    },

    onEvent(ev, stage) {
      if (ev.type === "claw_psi_build" || ev.type === "hydraulic_psi_pumped") {
        stage?.audio?.play?.(ev.type === "hydraulic_psi_pumped" ? "claw_whir" : "claw_servo");
      } else if (ev.type === "claw_gantry_locked") {
        stage?.audio?.play?.((Number(ev.precision) || 0) >= 0.55 ? "capsule_pop" : "gantry_click");
      } else if (ev.type === "claw_drop_hoist") {
        stage?.audio?.play?.(ev.crown ? "gold_chime" : "prize_chute");
        stage?.vfx?.burstConfetti?.(240, 130, 26);
        stage?.vfx?.spawnCallout?.(240, 86, ev.crown ? "CROWN!" : "LOOT!", { color: "#f7d47c" });
      }
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 6) vfx.spawnWeather(W, H, "motes", 1, { color: "#f7d47c" });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "BRUSHED_TACTILE_DIORAMA", ["#17132e", "#2d1f4d", "#4a2c63"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      drawTexturedBevelPanel(ctx, 88, 12, W - 176, 224, { baseColor: "#b8324f", litColor: "#ff8ca3", radius: 8, rivets: true });
    },
    renderLayer2({ ctx, W }) {
      traceRoundRect(ctx, 104, 28, W - 208, 192, 5);
      ctx.fillStyle = "#141830";
      ctx.fill();
    },
    renderLayer3({ ctx, glowCtx }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 28, 240, 218, 90, 200, "#7cc6ff", 0.14);
    },
    renderLayer4({ ctx, time, W }) {
      for (let i = 0; i < 14; i += 1) {
        const lit = (i + Math.floor(time * 8)) % 2 === 0;
        ctx.fillStyle = lit ? "#fdf6e2" : "#fad02c";
        ctx.beginPath();
        ctx.arc(106 + i * ((W - 212) / 13), 20, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    renderLayer5({ ctx }) {
      const cols = ["#e84a5f", "#2b7de0", "#5be0a6", "#c56bff", "#f79438"];
      for (let i = 0; i < 15; i += 1) {
        const cx = 126 + (i % 8) * 32 + (i > 7 ? 14 : 0);
        const cy = 204 - Math.floor(i / 8) * 20;
        ctx.fillStyle = cols[i % cols.length];
        ctx.beginPath();
        ctx.arc(cx, cy, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(253, 246, 226, 0.55)";
        ctx.beginPath();
        ctx.arc(cx - 4, cy - 4, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#fad02c";
      ctx.beginPath();
      ctx.arc(240, 194, 14, 0, Math.PI * 2);
      ctx.fill();
    },
    renderLayer6({ ctx, glowCtx, W, modeState, time, isPreview, drawScanlineReflection }) {
      const dropping = Boolean(modeState.claw_dropping);
      const cx = 240 + Math.sin(time * 1.9) * (dropping ? 6 : 64);
      const cy = dropping ? 156 + Math.sin(time * 6) * 18 : 78;
      const floorY = 216;
      // Chrome prize-bin floor mirroring the claw and crown capsule
      if (drawScanlineReflection && !isPreview) {
        drawScanlineReflection(floorY, 18, 0.22, 0.6, (rCtx) => {
          for (let i = 0; i < 8; i += 1) {
            rCtx.fillStyle = PRIZE_COLS[i % PRIZE_COLS.length];
            rCtx.beginPath();
            rCtx.arc(126 + i * 32, 204, 12, 0, Math.PI * 2);
            rCtx.fill();
          }
          rCtx.fillStyle = "#fad02c";
          rCtx.beginPath();
          rCtx.arc(240, 204, 12, 0, Math.PI * 2);
          rCtx.fill();
        });
      }
      ctx.save();
      // Soft contact shadows under the front row of capsules
      ctx.fillStyle = "rgba(10, 8, 24, 0.45)";
      ctx.beginPath();
      for (let i = 0; i < 8; i += 1) {
        const px = 126 + i * 32;
        ctx.moveTo(px + 12, floorY);
        ctx.ellipse(px, floorY, 12, 2.6, 0, 0, Math.PI * 2);
      }
      ctx.fill();
      // Claw shadow cast onto the prize pile, tightening as it descends
      const h = Math.max(0, 180 - cy);
      const sw = 10 + h * 0.18;
      const sg = ctx.createRadialGradient(cx, 182, 1, cx, 182, sw);
      sg.addColorStop(0, `rgba(10, 8, 24, ${(0.5 - h * 0.0025).toFixed(3)})`);
      sg.addColorStop(1, "rgba(10, 8, 24, 0)");
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.ellipse(cx, 182, sw, sw * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cabinet glass: drifting specular sweeps + mirrored marquee bulbs
      ctx.beginPath();
      ctx.rect(104, 28, W - 208, 192);
      ctx.clip();
      const sweep = ((time * 26) % 360) - 60;
      for (let k = 0; k < 2; k += 1) {
        const x0 = 104 + sweep + k * 46;
        ctx.fillStyle = k ? "rgba(124, 198, 255, 0.06)" : "rgba(253, 246, 226, 0.09)";
        ctx.beginPath();
        ctx.moveTo(x0, 28);
        ctx.lineTo(x0 + (k ? 10 : 22), 28);
        ctx.lineTo(x0 - 70 + (k ? 10 : 22), 220);
        ctx.lineTo(x0 - 70, 220);
        ctx.closePath();
        ctx.fill();
      }
      if (!isPreview) {
        for (let i = 0; i < 14; i += 1) {
          const lit = (i + Math.floor(time * 8)) % 2 === 0;
          if (!lit) continue;
          const bx = 106 + i * ((W - 212) / 13);
          ctx.fillStyle = "rgba(250, 208, 44, 0.16)";
          ctx.beginPath();
          ctx.ellipse(bx + 6, 36, 2.6, 1.4, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Faint fingerprint smudges on the glass
      ctx.strokeStyle = "rgba(220, 230, 245, 0.07)";
      ctx.lineWidth = 0.7;
      for (let r = 2; r < 9; r += 2) {
        ctx.beginPath();
        ctx.ellipse(338, 168, r, r * 1.3, 0.4, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      if (glowCtx && !isPreview) {
        glowCtx.fillStyle = "rgba(250, 208, 44, 0.14)";
        glowCtx.beginPath();
        glowCtx.ellipse(240, floorY, 40, 4, 0, 0, Math.PI * 2);
        glowCtx.fill();
      }
    },
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const psi = clampNum(modeState.grip_psi, 10, 100, 76);
      const dropping = Boolean(modeState.claw_dropping);
      const cx = 240 + Math.sin(time * 1.9) * (dropping ? 6 : 64);
      const cy = dropping ? 156 + Math.sin(time * 6) * 18 : 78;
      const sway = Math.sin(time * 3.2) * 0.12;

      drawTexturedBevelPanel(ctx, cx - 16, 30, 32, 10, { baseColor: "#c99236", radius: 2 });
      ctx.strokeStyle = "#dce6f5";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx, 40);
      ctx.lineTo(cx, cy);
      ctx.stroke();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(sway);
      drawTexturedBevelPanel(ctx, -11, -6, 22, 14, { baseColor: "#4a5c82", litColor: "#eef8fc", radius: 4 });
      const gripAng = 0.45 - (psi / 100) * 0.28;
      ctx.strokeStyle = "#eef8fc";
      ctx.lineWidth = 3;
      for (const dir of [-1, 1]) {
        ctx.save();
        ctx.translate(dir * 8, 6);
        ctx.rotate(dir * gripAng);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(dir * 9, 14);
        ctx.lineTo(dir * 2, 24);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      ctx.fillStyle = "rgba(253, 246, 226, 0.08)";
      ctx.beginPath();
      ctx.moveTo(118, 28);
      ctx.lineTo(156, 28);
      ctx.lineTo(106, 178);
      ctx.lineTo(104, 134);
      ctx.closePath();
      ctx.fill();

      drawDiegeticBar(ctx, glowCtx, {
        x: 88,
        y: 242,
        w: 304,
        h: 13,
        ratio: psi / 100,
        colorA: "#e84a5f",
        colorB: "#f7d47c",
        label: `HYDRAULIC GRIP ${psi} PSI`,
        valueText: `LOOT ${modeState.capsules_won || 0}`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#120d26", 0.22);
      addLight(240, 194, 72, "#fad02c", 0.85, 0.06);
      addLight(240, 96, 95, "#7cc6ff", 0.65, 0.04);
    }
  };
}
