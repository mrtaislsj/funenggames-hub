// Mode 16: Crown Island — 3D Floating Sky-Archipelago Summit & Radiant Golden Crown Pillar
// Primary Engine: ENGINE_A_THREE_3D (Three.js r187+ WebGPU / WebGL 2 + Golden Savanna Sky PMREM)
// Fallback / Preview: ENGINE_E_CANVAS_ART (PAINTERLY_STORYBOOK)
// Readability Surface: warm-parchment
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import { buildThreePbrMaterial } from "../../textures/pbr-baker.js?v=1";
import {
  create3DStageContestant,
  createFresnelSpotlightCone
} from "../../engines/three-kit.js?v=1";
import {
  drawArticulatedAvatar,
  drawCausticLiquid,
  drawForegroundFrame,
  drawGouacheCluster,
  drawNativePipelineDome,
  drawSmoothVolumetricCone
} from "../../live-stage.js?v=7";

export function createMode() {
  let s3d = null;

  function drawStorybookIsland(ctx, cx, cy, w, h, time, seed) {
    const bob = Math.sin(time * 1.7 + seed) * 2.2;
    const y = cy + bob;
    ctx.save();
    const rockGrad = ctx.createLinearGradient(cx, y, cx, y + h * 1.6);
    rockGrad.addColorStop(0, "#756880");
    rockGrad.addColorStop(1, "#393352");
    ctx.fillStyle = rockGrad;
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.46, y + 2);
    ctx.bezierCurveTo(cx - w * 0.32, y + h * 1.5, cx - w * 0.08, y + h * 1.7, cx, y + h * 1.9);
    ctx.bezierCurveTo(cx + w * 0.12, y + h * 1.65, cx + w * 0.36, y + h * 1.4, cx + w * 0.46, y + 2);
    ctx.closePath();
    ctx.fill();
    drawGouacheCluster(ctx, cx, y, w * 0.52, 6.5, {
      baseColor: "#4da878",
      litColor: "#a8ebba",
      shadeColor: "#2c6154",
      dabs: 6,
      seed
    });
    ctx.restore();
  }

  const TIERS = [
    { x: 240, y: 214, w: 264, h: 16 },
    { x: 240, y: 168, w: 192, h: 14 },
    { x: 240, y: 124, w: 130, h: 13 },
    { x: 240, y: 80, w: 76, h: 12 }
  ];
  const LAGOON_Y = 240;
  const cloudShadows = [
    { off: 0, w: 46, speed: 9 },
    { off: 170, w: 34, speed: 12 },
    { off: 330, w: 56, speed: 7 }
  ];

  return {
    id: "crown_island",
    name: "Crown Island",
    engine: "ENGINE_A_THREE_3D",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "PAINTERLY_STORYBOOK",
    readabilitySurface: "warm-parchment",
    primary: "#f2c14e",
    accent: "#4da878",
    cameraConfig: {
      fov: 42,
      position: [0, 5.2, 16.8],
      lookAt: [0, 2.8, 0]
    },
    environmentConfig: {
      envPreset: "golden_savanna",
      skyTop: "#386eb0",
      skyMid: "#7ab4db",
      skyHorizon: "#f7dcb4",
      groundBounce: "#4b8c6e",
      fogColor: "#c8e0f0",
      fogDensity: 0.011,
      keyColor: "#faeac6",
      keyIntensity: 2.5,
      rimColor: "#9ef0ff",
      rimIntensity: 1.25,
      accentColor: "#f7c844",
      exposure: 1.2
    },

    setup3D({ THREE, scene, disposables }) {
      const rockMat = buildThreePbrMaterial(THREE, "carved_ashlar", { tint: "#7a6f88", repeatX: 3, repeatY: 3 }, disposables);
      const turfMat = buildThreePbrMaterial(THREE, "savanna_turf", { tint: "#52b87a", repeatX: 3, repeatY: 3 }, disposables);
      const goldMat = buildThreePbrMaterial(THREE, "gilded_brass", { tint: "#fae06b", clearcoat: 0.9 }, disposables);
      const cloudMat = new THREE.MeshStandardMaterial({ color: "#faf2e1", roughness: 0.85, metalness: 0.02 });
      const waterMat = new THREE.MeshPhysicalMaterial
        ? new THREE.MeshPhysicalMaterial({
            color: "#52d1f5",
            emissive: "#2898c9",
            emissiveIntensity: 0.35,
            roughness: 0.12,
            clearcoat: 0.95,
            transparent: true,
            opacity: 0.85
          })
        : new THREE.MeshStandardMaterial({ color: "#52d1f5", roughness: 0.2 });
      disposables.push(cloudMat, waterMat);

      // 1. Sculpted 4-Tier Floating Sky-Islands + Outlying Flanking Isles
      const islandSpecs = [
        { x: 0, y: -0.4, z: 0, r: 5.4, h: 3.4 },
        { x: 0, y: 1.5, z: -0.2, r: 3.8, h: 2.4 },
        { x: 0, y: 3.2, z: -0.4, r: 2.5, h: 1.8 },
        { x: 0, y: 4.8, z: -0.5, r: 1.45, h: 1.3 },
        { x: -6.8, y: 2.1, z: -2.2, r: 1.9, h: 2.2 },
        { x: 6.8, y: 2.6, z: -2.4, r: 2.1, h: 2.4 }
      ];
      const islands = islandSpecs.map((sp, idx) => {
        const g = new THREE.Group();
        g.position.set(sp.x, sp.y, sp.z);
        const coneGeo = new THREE.ConeGeometry(sp.r, sp.h, 11);
        coneGeo.rotateX(Math.PI);
        coneGeo.translate(0, -sp.h * 0.5, 0);
        const capGeo = new THREE.CylinderGeometry(sp.r * 1.03, sp.r * 0.96, 0.38, 14);
        disposables.push(coneGeo, capGeo);

        const rock = new THREE.Mesh(coneGeo, rockMat);
        rock.castShadow = true;
        const cap = new THREE.Mesh(capGeo, turfMat);
        cap.position.y = 0.16;
        cap.receiveShadow = true;
        cap.castShadow = true;
        g.add(rock, cap);
        scene.add(g);
        return { group: g, baseY: sp.y, seed: idx * 1.1 };
      });

      // 2. Cascading Sky Waterfall Ribbon
      const fallGeo = new THREE.BoxGeometry(0.85, 6.2, 0.25);
      disposables.push(fallGeo);
      const waterfall = new THREE.Mesh(fallGeo, waterMat);
      waterfall.position.set(1.35, 1.8, 1.15);
      scene.add(waterfall);

      // 3. Summit Golden Crown Sculpture + Towering Sun-Pillar Volumetric Beam
      const crownGroup = new THREE.Group();
      crownGroup.position.set(0, 5.85, -0.5);
      const bandGeo = new THREE.CylinderGeometry(0.68, 0.62, 0.38, 12, 1, true);
      const spikeGeo = new THREE.ConeGeometry(0.18, 0.52, 5);
      const jewelGeo = new THREE.OctahedronGeometry(0.14, 0);
      const rubyMat = new THREE.MeshStandardMaterial({ color: "#e83c68", emissive: "#e83c68", emissiveIntensity: 0.9 });
      disposables.push(bandGeo, spikeGeo, jewelGeo, rubyMat);

      const band = new THREE.Mesh(bandGeo, goldMat);
      crownGroup.add(band);
      for (let k = 0; k < 6; k += 1) {
        const ka = (k / 6) * Math.PI * 2;
        const sp = new THREE.Mesh(spikeGeo, goldMat);
        sp.position.set(Math.cos(ka) * 0.64, 0.42, Math.sin(ka) * 0.64);
        const jw = new THREE.Mesh(jewelGeo, rubyMat);
        jw.position.set(Math.cos(ka) * 0.66, 0.02, Math.sin(ka) * 0.66);
        crownGroup.add(sp, jw);
      }
      scene.add(crownGroup);

      const sunPillar = createFresnelSpotlightCone(
        THREE,
        { topRadius: 1.1, bottomRadius: 3.8, height: 14, color: "#fae69e", opacity: 0.24 },
        disposables
      );
      sunPillar.position.set(0, 11.5, -0.5);
      scene.add(sunPillar);

      // 4. Drifting Sea of Fluffy 3D Cumulus Clouds Below
      const puffGeo = new THREE.SphereGeometry(1.4, 12, 10);
      disposables.push(puffGeo);
      const clouds = Array.from({ length: 16 }, (_, i) => {
        const m = new THREE.Mesh(puffGeo, cloudMat);
        m.scale.set(1.6 + (i % 3) * 0.4, 0.65, 1.1);
        m.position.set(-14 + (i * 2.1), -2.9 - (i % 2) * 0.5, -3 + (i % 4) * 2.2);
        scene.add(m);
        return m;
      });

      // 5. Climbing 3D Contenders
      const climbers = Array.from({ length: 6 }, (_, i) => {
        const cols = ["#f2c14e", "#5ec8f8", "#f26b83", "#6be0a8", "#cfa8f8", "#f79438"];
        const av = create3DStageContestant(THREE, { suitHex: cols[i], hasCrown: i === 0 }, disposables);
        const wrap = new THREE.Group();
        wrap.add(av.group);
        scene.add(wrap);
        return { av, wrap };
      });

      s3d = { islands, crownGroup, clouds, climbers };
    },

    onEvent3D(ev, { particles, zoomPunch }) {
      if (ev.type === "crown_claimed") {
        zoomPunch(0.06);
        particles.burst(0, 5.8, -0.5, 95, {
          colors: ["#fae27a", "#6be2ff", "#9de0be"],
          speed: 9.5
        });
      }
    },

    update3D({ dt, time, modeState, players, particles }) {
      if (!s3d) return;
      s3d.islands.forEach((isl) => {
        isl.group.position.y = isl.baseY + Math.sin(time * 1.5 + isl.seed) * 0.14;
      });
      s3d.crownGroup.rotation.y = time * 1.25;
      s3d.crownGroup.position.y = 5.85 + Math.sin(time * 2.8) * 0.18;

      s3d.clouds.forEach((c) => {
        c.position.x += dt * 0.55;
        if (c.position.x > 16) c.position.x = -16;
      });

      const altMap = modeState.altitude_by_player || modeState.altitudes || {};
      const maxAlt = Math.max(100, ...Object.values(altMap).map((v) => Number(v) || 0));
      s3d.climbers.forEach((cl, idx) => {
        const p = players[idx];
        const lk = String(p?.login_id || "").toLowerCase();
        const ratio = p ? Math.min(1, (Number(altMap[lk]) || 20) / maxAlt) : 0.15 + idx * 0.12;
        const y = 0.1 + ratio * 4.8;
        const spread = (1 - ratio * 0.68) * 3.8;
        const ang = (idx / 6) * Math.PI * 1.2 - Math.PI * 0.6;
        cl.wrap.position.set(Math.sin(ang) * spread, y, Math.cos(ang) * spread * 0.6 + 0.8);
        cl.av.animate(time, idx, ratio > 0.8);
      });

      // Waterfall spray mist
      if (Math.random() < dt * 12) {
        particles.burst(1.35, -0.6, 1.3, 2, {
          colors: ["#d8f8ff", "#9ef2ff"],
          speed: 2.2,
          gravity: 1.5,
          scale: 0.5,
          maxLife: 0.9
        });
      }
    },

    // --- 10-Layer Canvas 2D Preview & Fallback ---
    onEvent(ev, stage) {
      if (ev.type === "grapple_climb") {
        stage?.audio?.play?.("grapple_zip");
      } else if (ev.type === "safe_step_locked") {
        stage?.audio?.play?.("wood_clack");
      } else if (ev.type === "rope_cinched") {
        stage?.audio?.play?.("kite_twang");
      } else if (ev.type === "crown_claimed") {
        stage?.audio?.play?.("triumph_horn");
        stage?.particles?.burst?.(0, 5.2, -0.4, 46, { speed: 5.5, maxLife: 1.2 });
        stage?.vfx?.burstConfetti?.(240, 62, 28);
      } else if (ev.type === "swing_twist") {
        stage?.audio?.play?.("thunder_crack");
      }
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 8) vfx.spawnWeather(W, H, "leaves", 1, { color: "#9de0be" });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "PAINTERLY_STORYBOOK", ["#4a7eb8", "#88b8d6", "#f7dcb4"], tension, time);
    },
    renderLayer1({ ctx, W, time }) {
      for (let i = 0; i < 6; i += 1) {
        const cx = ((i * 94 + time * 8) % (W + 80)) - 40;
        drawGouacheCluster(ctx, cx, 228 + (i % 2) * 8, 52, 20, { baseColor: "#eedfc6", litColor: "#fcf6e8", shadeColor: "#9aa8c4", dabs: 5, seed: i });
      }
    },
    renderLayer2({ ctx, time }) {
      drawStorybookIsland(ctx, 64, 98, 52, 14, time, 1.2);
      drawStorybookIsland(ctx, 416, 112, 52, 14, time, 2.6);
    },
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, -6, 240, H, 32, 148, "#fae69e", 0.22);
    },
    renderLayer4({ ctx, glowCtx, time }) {
      drawCausticLiquid(ctx, glowCtx, 266, 84, 14, 158, 1, "#d8f8ff", "#5b9ec9", time);
    },
    renderLayer5({ ctx, time }) {
      [
        { x: 240, y: 214, w: 264, h: 16 },
        { x: 240, y: 168, w: 192, h: 14 },
        { x: 240, y: 124, w: 130, h: 13 },
        { x: 240, y: 80, w: 76, h: 12 }
      ].forEach((t, i) => drawStorybookIsland(ctx, t.x, t.y, t.w, t.h, time, i * 0.9));
    },
    renderLayer6({ ctx, glowCtx, W, H, time, players, isPreview, drawScanlineReflection }) {
      ctx.save();
      // Turquoise summit lagoon pooled beneath the waterfall
      const lg = ctx.createLinearGradient(0, LAGOON_Y, 0, H);
      lg.addColorStop(0, "rgba(91, 178, 201, 0.78)");
      lg.addColorStop(1, "rgba(44, 97, 140, 0.9)");
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.moveTo(60, LAGOON_Y);
      ctx.bezierCurveTo(140, LAGOON_Y - 4, 340, LAGOON_Y - 4, 420, LAGOON_Y);
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      if (drawScanlineReflection && !isPreview) {
        drawScanlineReflection(LAGOON_Y, Math.min(34, H - LAGOON_Y), 0.3, 1.6, (rCtx) => {
          for (let i = 0; i < 2; i += 1) {
            const t = TIERS[i];
            rCtx.fillStyle = i ? "#4da878" : "#5a5470";
            rCtx.beginPath();
            rCtx.ellipse(t.x, LAGOON_Y - 12 + i * 4, t.w * 0.42, 10, 0, 0, Math.PI * 2);
            rCtx.fill();
          }
          rCtx.fillStyle = "#f2c14e";
          rCtx.beginPath();
          rCtx.arc(240, LAGOON_Y - 6, 6, 0, Math.PI * 2);
          rCtx.fill();
          rCtx.fillStyle = "#d8f8ff";
          rCtx.fillRect(266, LAGOON_Y - 26, 14, 26);
        });
      }
      ctx.save();
      // Painterly lagoon ripple strokes + waterfall splash rings
      ctx.strokeStyle = "rgba(252, 246, 232, 0.4)";
      ctx.lineWidth = 1;
      for (let k = 0; k < 3; k += 1) {
        const y = LAGOON_Y + 6 + k * 7;
        if (y > H - 2) break;
        const ox = Math.sin(time * 0.9 + k) * 12;
        ctx.beginPath();
        ctx.moveTo(110 + ox + k * 20, y);
        ctx.quadraticCurveTo(150 + ox, y - 1.5, 190 + ox - k * 6, y);
        ctx.moveTo(300 - ox, y + 2);
        ctx.quadraticCurveTo(340 - ox, y + 0.5, 380 - ox - k * 10, y + 2);
        ctx.stroke();
      }
      const sp = (time * 0.9) % 1;
      ctx.strokeStyle = `rgba(216, 248, 255, ${(0.6 * (1 - sp)).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(273, LAGOON_Y + 2, 8 + sp * 18, 2 + sp * 4, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Drifting cloud shadows passing over the island tiers
      const span = W + 120;
      for (let c = 0; c < cloudShadows.length; c += 1) {
        const cs = cloudShadows[c];
        const cx = ((cs.off + time * cs.speed) % span) - 60;
        for (let i = 0; i < TIERS.length; i += 1) {
          const t = TIERS[i];
          const half = t.w * 0.44;
          if (cx < t.x - half - cs.w || cx > t.x + half + cs.w) continue;
          const sx = Math.max(t.x - half + cs.w * 0.5, Math.min(t.x + half - cs.w * 0.5, cx));
          const by = t.y + Math.sin(time * 1.7 + i * 0.9) * 2.2;
          ctx.fillStyle = "rgba(44, 58, 92, 0.2)";
          ctx.beginPath();
          ctx.ellipse(sx, by + 1, cs.w * 0.5, 3.4, 0, 0, Math.PI * 2);
          ctx.ellipse(sx + cs.w * 0.25, by + 2, cs.w * 0.3, 2.6, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Grounded contact shadows under climbers
      const nClimb = players.length ? Math.min(6, players.length) : 2;
      ctx.fillStyle = "rgba(28, 43, 69, 0.32)";
      for (let idx = 0; idx < nClimb; idx += 1) {
        ctx.beginPath();
        ctx.ellipse(160 + idx * 32, 200 - idx * 18, 9, 2.6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      if (glowCtx && !isPreview) {
        glowCtx.fillStyle = "rgba(250, 230, 158, 0.14)";
        glowCtx.beginPath();
        glowCtx.ellipse(240, LAGOON_Y + 10, 60, 7, 0, 0, Math.PI * 2);
        glowCtx.fill();
      }
      ctx.restore();
    },
    renderLayer7({ ctx, glowCtx, players, time }) {
      const list = players.length ? players.slice(0, 6) : [{ login_id: "p1" }, { login_id: "p2" }];
      list.forEach((p, idx) => {
        drawArticulatedAvatar(ctx, glowCtx, {
          x: 160 + idx * 32,
          y: 198 - idx * 18,
          scale: 1.28,
          color: idx === 0 ? "#f2c14e" : "#5ec8f8",
          crowned: idx === 0,
          anim: time + idx
        });
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "ferns");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#1c2b45", 0.14);
      addLight(240, 60, 86, "#fae69e", 0.85, 0.05);
    }
  };
}

export default createMode;
