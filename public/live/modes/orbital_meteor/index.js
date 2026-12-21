// Mode 13: Orbital Meteor Defence — 3D Rotating Planet Earth, Twin Railgun Bastion & Shattering Asteroids
// Primary Engine: ENGINE_A_THREE_3D (Three.js r187+ WebGPU / WebGL 2 + Atmospheric Earth Fresnel Halo)
// Fallback / Preview: ENGINE_E_CANVAS_ART (NEON_HYPER_ARCADE)
// Readability Surface: dark-frosted
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import { buildThreePbrMaterial } from "../../textures/pbr-baker.js?v=1";
import {
  drawDiegeticBar,
  drawForegroundFrame,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  drawTexturedBevelPanel
} from "../../live-stage.js?v=7";

function createProceduralEarthCanvas() {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext("2d");
  if (ctx) {
    const ocean = ctx.createLinearGradient(0, 0, 0, 128);
    ocean.addColorStop(0, "#1d4a8a");
    ocean.addColorStop(0.5, "#1564b8");
    ocean.addColorStop(1, "#123c75");
    ctx.fillStyle = ocean;
    ctx.fillRect(0, 0, 256, 128);

    // Continents & emerald archipelagos
    ctx.fillStyle = "#2b8a64";
    for (let i = 0; i < 14; i += 1) {
      ctx.beginPath();
      ctx.ellipse((i * 47) % 240 + 12, 26 + ((i * 29) % 76), 18 + (i % 4) * 7, 10 + (i % 3) * 5, i * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Cloud swirl bands
    ctx.fillStyle = "rgba(235, 246, 252, 0.48)";
    for (let b = 0; b < 18; b += 1) {
      ctx.beginPath();
      ctx.ellipse((b * 37) % 250, 16 + ((b * 19) % 98), 26, 4.5, 0.15, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return c;
}

export function createMode() {
  let volleyTimer = 0;
  let s3d = null;

  return {
    id: "orbital_meteor",
    name: "Orbital Meteor Defence",
    engine: "ENGINE_A_THREE_3D",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "NEON_HYPER_ARCADE",
    readabilitySurface: "dark-frosted",
    primary: "#14c2e8",
    accent: "#f02e7e",
    cameraConfig: {
      fov: 44,
      position: [0, 4.8, 15.2],
      lookAt: [0, 2.2, 0]
    },
    environmentConfig: {
      envPreset: "cyber_twilight",
      skyTop: "#060918",
      skyMid: "#0d1636",
      skyHorizon: "#1c366b",
      groundBounce: "#143866",
      fogColor: "#0c1530",
      fogDensity: 0.008,
      keyColor: "#e6f4ff",
      keyIntensity: 2.5,
      rimColor: "#38d6ff",
      rimIntensity: 1.8,
      accentColor: "#14c2e8",
      exposure: 1.24
    },

    setup3D({ THREE, scene, disposables }) {
      const hullMat = buildThreePbrMaterial(THREE, "brushed_steel", { tint: "#3b4f78", clearcoat: 0.6 }, disposables);
      const holoMat = buildThreePbrMaterial(THREE, "holo_circuit", { repeatX: 3, repeatY: 3 }, disposables);
      const asteroidMat = buildThreePbrMaterial(THREE, "carved_ashlar", { tint: "#7a4e3e", emissive: "#f77b25", emissiveIntensity: 0.35 }, disposables);

      // 1. Massive Rotating 3D Planet Earth Sphere Below + Cyan Atmospheric Halo
      const earthCanvas = createProceduralEarthCanvas();
      const earthTex = earthCanvas ? new THREE.CanvasTexture(earthCanvas) : null;
      if (earthTex) disposables.push(earthTex);
      const earthGeo = new THREE.SphereGeometry(18.5, 36, 24);
      const earthMat = new THREE.MeshStandardMaterial({
        map: earthTex,
        color: "#8cd6ff",
        roughness: 0.45,
        metalness: 0.12
      });
      const atmoGeo = new THREE.SphereGeometry(19.3, 36, 24);
      const atmoMat = new THREE.MeshBasicMaterial({
        color: "#4be2ff",
        transparent: true,
        opacity: 0.22,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending
      });
      disposables.push(earthGeo, earthMat, atmoGeo, atmoMat);

      const earth = new THREE.Mesh(earthGeo, earthMat);
      earth.position.set(0, -18.2, -6.5);
      const atmo = new THREE.Mesh(atmoGeo, atmoMat);
      atmo.position.copy(earth.position);
      scene.add(earth, atmo);

      // 2. Orbital Defense Command Platform + Twin Articulated 3D Railgun Turrets
      const deckGeo = new THREE.CylinderGeometry(3.8, 4.4, 0.85, 8);
      const radarGeo = new THREE.TorusGeometry(2.6, 0.05, 8, 32);
      const barrelGeo = new THREE.CylinderGeometry(0.14, 0.20, 2.6, 12);
      barrelGeo.translate(0, 1.1, 0);
      const glowCoilMat = new THREE.MeshStandardMaterial({
        color: "#28e8ff",
        emissive: "#28e8ff",
        emissiveIntensity: 2.2
      });
      disposables.push(deckGeo, radarGeo, barrelGeo, glowCoilMat);

      const deck = new THREE.Mesh(deckGeo, holoMat);
      deck.position.set(0, -0.5, 4.2);
      const radarRing = new THREE.Mesh(radarGeo, glowCoilMat);
      radarRing.rotation.x = Math.PI * 0.5;
      radarRing.position.set(0, 0.02, 4.2);
      scene.add(deck, radarRing);

      const turrets = [-1.85, 1.85].map((tx) => {
        const pivot = new THREE.Group();
        pivot.position.set(tx, 0.2, 4.0);
        const brl = new THREE.Mesh(barrelGeo, hullMat);
        brl.rotation.x = -0.65;
        pivot.add(brl);
        scene.add(pivot);
        return pivot;
      });

      // 3. Tumbling 3D Craggy Asteroids + Hexagonal Lock-On Torus Rings + Railgun Laser Beams
      const astGeo = new THREE.DodecahedronGeometry(0.76, 1);
      const lockGeo = new THREE.TorusGeometry(1.08, 0.05, 6, 6);
      const lockMat = new THREE.MeshBasicMaterial({ color: "#ff4d88" });
      const beamGeo = new THREE.CylinderGeometry(0.08, 0.08, 1, 8);
      const beamMat = new THREE.MeshBasicMaterial({ color: "#7bf4ff" });
      disposables.push(astGeo, lockGeo, lockMat, beamGeo, beamMat);

      const asteroids = Array.from({ length: 7 }, (_, i) => {
        const mesh = new THREE.Mesh(astGeo, asteroidMat);
        mesh.castShadow = true;
        const lock = new THREE.Mesh(lockGeo, lockMat);
        const beam = new THREE.Mesh(beamGeo, beamMat);
        beam.visible = false;
        scene.add(mesh, lock, beam);
        return { mesh, lock, beam, seed: i * 1.37 };
      });

      s3d = { earth, radarRing, turrets, asteroids };
    },

    onEvent3D(ev, { particles, addTrauma, zoomPunch, triggerHitStop }) {
      if (ev.type === "orbital_laser_volley") {
        volleyTimer = 0.75;
        triggerHitStop(44);
        addTrauma(0.52);
        zoomPunch(0.06);
        particles.burst(0, 4.2, -1.2, 120, {
          colors: ["#28e8ff", "#f78e2c", "#ff4d88", "#faf2df"],
          speed: 11.5
        });
      }
    },

    update3D({ dt, time, modeState, particles, THREE }) {
      if (!s3d) return;
      if (volleyTimer > 0) volleyTimer = Math.max(0, volleyTimer - dt);

      s3d.earth.rotation.y = time * 0.06;
      s3d.radarRing.rotation.z = time * 0.9;

      const wave = Math.min(7, Math.max(3, Number(modeState.wave_size ?? modeState.incoming) || 5));
      const locked = Array.isArray(modeState.locked_turrets)
        ? modeState.locked_turrets.length
        : Number(modeState.locks) || 3;

      s3d.asteroids.forEach((a, idx) => {
        const active = idx < wave;
        if (!active) {
          a.mesh.visible = false;
          a.lock.visible = false;
          a.beam.visible = false;
          return;
        }
        const ang = -1.15 + (idx / Math.max(1, wave - 1)) * 2.3;
        const ax = Math.sin(ang) * 5.8;
        const ay = 3.6 + Math.cos(idx * 1.4 + time * 1.2) * 1.1;
        const az = -1.6 - Math.cos(ang) * 2.2;
        const isLocked = idx < locked;
        const hitNow = volleyTimer > 0 && isLocked;

        a.mesh.visible = !hitNow;
        a.mesh.position.set(ax, ay, az);
        a.mesh.rotation.set(time * 1.3 + a.seed, time * 0.9 + a.seed, 0);

        a.lock.visible = isLocked && !hitNow;
        a.lock.position.set(ax, ay, az + 0.2);
        a.lock.rotation.z = time * 2.4;

        a.beam.visible = hitNow;
        if (hitNow && THREE) {
          const origin = new THREE.Vector3(idx % 2 === 0 ? -1.85 : 1.85, 0.8, 3.8);
          const target = new THREE.Vector3(ax, ay, az);
          const dir = target.clone().sub(origin);
          const dist = dir.length();
          a.beam.position.copy(origin.clone().add(target).multiplyScalar(0.5));
          a.beam.scale.set(1, dist, 1);
          a.beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
        }

        if (!hitNow && Math.random() < dt * 5) {
          particles.burst(ax, ay, az, 1, {
            colors: ["#f78e2c", "#fae27a"],
            speed: 1.8,
            gravity: 0.2,
            scale: 0.45,
            maxLife: 0.55
          });
        }
      });

      s3d.turrets.forEach((t, idx) => {
        t.rotation.y = Math.sin(time * 1.5 + idx) * 0.35;
      });
    },

    // --- 10-Layer Canvas 2D Preview & Fallback ---
    onEnter() {
      volleyTimer = 0;
    },
    onEvent(ev, stage) {
      if (ev.type === "orbital_laser_volley") {
        volleyTimer = 0.75;
        stage?.audio?.play?.("railgun_volley");
        stage?.audio?.play?.("meteor_shatter");
        stage?.addTrauma?.(0.28);
        stage?.particles?.burst?.(0, 3.2, -1.5, 42, { speed: 6.5, maxLife: 0.9 });
        stage?.vfx?.heavyImpact?.(240, 96, "#14c2e8", 1.1, 220);
      } else if (ev.type === "splitter_meteor_shattered") {
        volleyTimer = 0.9;
        stage?.audio?.play?.("crystal_shatter");
        stage?.addTrauma?.(0.35);
        stage?.particles?.burst?.(0, 3.6, -1.4, 60, { speed: 8, maxLife: 1.1 });
        stage?.vfx?.heavyImpact?.(240, 88, "#f02e7e", 1.2, 240);
        stage?.vfx?.spawnCallout?.(240, 74, "SPLITTER SHATTERED!", { color: "#fae27a" });
      } else if (ev.type === "sector_focus_lock") {
        stage?.audio?.play?.("sonar_ping");
      } else if (ev.type === "radar_static_cleared") {
        stage?.audio?.play?.("shield_tap");
      }
    },
    step({ dt }) {
      if (volleyTimer > 0) volleyTimer = Math.max(0, volleyTimer - dt);
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "NEON_HYPER_ARCADE", ["#07091a", "#0d1636", "#162d59"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      const earth = ctx.createRadialGradient(W * 0.5, 430, 175, W * 0.5, 430, 232);
      earth.addColorStop(0, "#1c549e");
      earth.addColorStop(0.84, "#38b6ff");
      earth.addColorStop(0.95, "#b8f5ff");
      earth.addColorStop(1, "rgba(56, 182, 255, 0)");
      ctx.fillStyle = earth;
      ctx.beginPath();
      ctx.arc(W * 0.5, 430, 232, Math.PI * 1.15, Math.PI * 1.85);
      ctx.fill();
    },
    renderLayer2({ ctx }) {
      ctx.strokeStyle = "rgba(91, 224, 166, 0.22)";
      ctx.beginPath();
      ctx.arc(240, 198, 95, Math.PI, 0);
      ctx.stroke();
    },
    renderLayer3({ ctx, glowCtx }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 222, 240, 24, 200, 70, "#5ec8f8", 0.1);
    },
    renderLayer4({ ctx, time }) {
      const dx = Math.sin(time * 0.9) * 24;
      drawTexturedBevelPanel(ctx, 72 + dx, 142, 24, 8, { baseColor: "#263a66", litColor: "#9bf8ff", radius: 2 });
      drawTexturedBevelPanel(ctx, 384 - dx, 142, 24, 8, { baseColor: "#263a66", litColor: "#9bf8ff", radius: 2 });
    },
    renderLayer5({ ctx }) {
      drawTexturedBevelPanel(ctx, 148, 196, 184, 12, { baseColor: "#1d2a4d", litColor: "#9bf8ff", radius: 3 });
      drawTexturedBevelPanel(ctx, 206, 178, 68, 34, { baseColor: "#2c3d6b", litColor: "#eef8fc", radius: 4 });
    },
    renderLayer6({ drawScanlineReflection }) {
      drawScanlineReflection(218, 22, 0.24, 1.2, (rCtx) => {
        rCtx.fillStyle = "#5ec8f8";
        rCtx.fillRect(206, 178, 68, 34);
      });
    },
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      for (let m = 0; m < 5; m += 1) {
        const ang = -Math.PI * 0.85 + (m / 4) * (Math.PI * 0.7);
        const mx = 240 + Math.cos(ang) * 104;
        const my = 188 + Math.sin(ang) * 104;
        ctx.fillStyle = "#6e473b";
        ctx.beginPath();
        ctx.arc(mx, my, 9, 0, Math.PI * 2);
        ctx.fill();
      }
      drawDiegeticBar(ctx, glowCtx, {
        x: 96,
        y: 244,
        w: 288,
        h: 13,
        ratio: (Number(modeState.station_hp) ?? 100) / 100,
        colorA: "#14c2e8",
        colorB: "#9bf8ff",
        label: `HULL ${modeState.station_hp ?? 100}%`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "girders");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#080d22", 0.24);
      addLight(240, 190, 96, "#8cf2ff", 0.84, 0.05);
    }
  };
}

export default createMode;
