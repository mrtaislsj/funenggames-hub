// Mode 1: Classic Live Stage — 3D Grand Championship Velvet & Marble Studio Diorama
// Primary Engine: ENGINE_A_THREE_3D (Three.js r187+ WebGPU / WebGL 2 + PMREM Studio Reflections)
// Fallback / Preview: ENGINE_E_CANVAS_ART (BRUSHED_TACTILE_DIORAMA)
// Readability Surface: dark-frosted (>= 13:1 WCAG luminance contrast, stationary native-DPR DOM plane)
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import { Spring1D } from "../../live-vfx.js?v=5";
import { buildThreePbrMaterial } from "../../textures/pbr-baker.js?v=1";
import {
  create3DStageContestant,
  createFlutedColumn3D,
  createFresnelSpotlightCone
} from "../../engines/three-kit.js?v=1";
import { triggerMaterialFoley } from "../../audio/foley-synth.js?v=3";
import {
  drawArticulatedAvatar,
  drawForegroundFrame,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  drawTexturedBevelPanel,
  hexAlpha,
  lerpHex,
  traceRoundRect
} from "../../live-stage.js?v=7";

export function createMode() {
  const riserSprings = Array.from({ length: 5 }, () => new Spring1D(0.26, 125, 15));
  let lastPhaseKey = "";
  let state3D = null;

  function drawPleatedCurtain2D(ctx, x, y, w, h, folds, time, flip = false) {
    const foldW = w / folds;
    for (let i = 0; i < folds; i += 1) {
      const fx = x + i * foldW;
      const sway = Math.sin(time * 2.2 + i * 0.8) * 1.8 * (flip ? -1 : 1);
      const g = ctx.createLinearGradient(fx, y, fx + foldW, y);
      g.addColorStop(0, "#3b1736");
      g.addColorStop(0.45, "#8f2447");
      g.addColorStop(1, "#261029");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(fx, y);
      ctx.lineTo(fx + foldW + 0.6, y);
      ctx.quadraticCurveTo(fx + foldW + sway, y + h * 0.55, fx + foldW * 0.92 + sway, y + h);
      ctx.quadraticCurveTo(fx + foldW * 0.5 + sway, y + h + 3, fx + sway, y + h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = "#f2c45a";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x + w, y + h);
    ctx.stroke();
  }

  function drawContenders2D(ctx, glowCtx, players, time) {
    const sorted = [...players].sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0));
    const slots = [2, 0, 1, 3, 4];
    const colors = ["#f2c45a", "#5ec8f8", "#f26b83", "#6be0a8", "#cfa8f8"];

    for (let s = 0; s < 5; s += 1) {
      const rankIdx = slots[s];
      const cx = 112 + s * 64;
      const ratio = riserSprings[rankIdx].value;
      const riserH = 18 + ratio * 58;
      const topY = 204 - riserH;

      const holoGrad = ctx.createLinearGradient(cx, topY - 42, cx, topY);
      holoGrad.addColorStop(0, hexAlpha(colors[rankIdx], 0.04));
      holoGrad.addColorStop(1, hexAlpha(colors[rankIdx], 0.34));
      ctx.fillStyle = holoGrad;
      traceRoundRect(ctx, cx - 13, topY - 42, 26, 40, 3);
      ctx.fill();
      if (glowCtx) {
        glowCtx.fillStyle = hexAlpha(colors[rankIdx], 0.28);
        glowCtx.fillRect(cx - 11, topY - 34, 22, 32);
      }

      drawTexturedBevelPanel(ctx, cx - 23, topY, 46, riserH, {
        baseColor: rankIdx === 0 ? "#b8842e" : "#4f3628",
        litColor: rankIdx === 0 ? "#fae69e" : "#9c6b49",
        textureId: rankIdx === 0 ? "brushed_metal" : "oak_wood",
        textureAlpha: 0.28,
        radius: 3,
        rivets: true
      });

      drawArticulatedAvatar(ctx, glowCtx, {
        x: cx,
        y: topY - 9,
        scale: 1.48,
        color: colors[rankIdx],
        pose: rankIdx === 0 ? "cheer" : "idle",
        crowned: rankIdx === 0,
        anim: time + rankIdx * 0.6,
        label: ""
      });
    }
  }

  return {
    id: "classic",
    name: "Classic Live Stage",
    engine: "ENGINE_A_THREE_3D",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "BRUSHED_TACTILE_DIORAMA",
    readabilitySurface: "dark-frosted",
    primary: "#3c84f5",
    accent: "#f7c631",
    cameraConfig: {
      fov: 40,
      position: [0, 5.8, 16.4],
      lookAt: [0, 2.2, 0]
    },
    environmentConfig: {
      envPreset: "studio_gilded",
      skyTop: "#12172e",
      skyMid: "#222b52",
      skyHorizon: "#463566",
      groundBounce: "#24192e",
      fogColor: "#2a2347",
      fogDensity: 0.013,
      keyColor: "#fae8c6",
      keyIntensity: 2.4,
      rimColor: "#6be2ff",
      rimIntensity: 1.4,
      accentColor: "#f7c631",
      exposure: 1.22
    },

    setup3D({ THREE, scene, disposables }) {
      const marbleMat = buildThreePbrMaterial(THREE, "obsidian_marble", { clearcoat: 0.85, repeatX: 4, repeatY: 4 }, disposables);
      const oakMat = buildThreePbrMaterial(THREE, "varnished_oak", { clearcoat: 0.55, repeatX: 4, repeatY: 2 }, disposables);
      const brassMat = buildThreePbrMaterial(THREE, "gilded_brass", { repeatX: 2, repeatY: 2 }, disposables);
      const velvetMat = buildThreePbrMaterial(THREE, "velvet_pleat", { tint: "#a82b56", repeatX: 2, repeatY: 2 }, disposables);

      // 1. Semicircular Polished Obsidian-Marble Championship Stage + Varnished Oak Apron + Gilded Brass Trim
      const deckGeo = new THREE.CylinderGeometry(11.2, 11.6, 0.72, 40);
      const apronGeo = new THREE.CylinderGeometry(11.65, 11.8, 0.22, 40);
      const trimRingGeo = new THREE.TorusGeometry(11.4, 0.09, 10, 48);
      disposables.push(deckGeo, apronGeo, trimRingGeo);

      const deck = new THREE.Mesh(deckGeo, marbleMat);
      deck.position.set(0, -0.36, 0.6);
      deck.receiveShadow = true;

      const apron = new THREE.Mesh(apronGeo, oakMat);
      apron.position.set(0, -0.02, 0.6);
      apron.receiveShadow = true;

      const trimRing = new THREE.Mesh(trimRingGeo, brassMat);
      trimRing.rotation.x = Math.PI * 0.5;
      trimRing.position.set(0, 0.03, 0.6);
      scene.add(deck, apron, trimRing);

      // 2. Sculpted Multi-Pleated 3D Velvet Grand Curtains & Proscenium Arch
      const drapes = [];
      const pleatGeo = new THREE.CylinderGeometry(0.46, 0.54, 9.6, 14);
      disposables.push(pleatGeo);
      for (const side of [-1, 1]) {
        for (let f = 0; f < 5; f += 1) {
          const pleat = new THREE.Mesh(pleatGeo, velvetMat);
          const bx = side * (6.9 + f * 0.78);
          const bz = -2.2 + f * 0.45;
          pleat.position.set(bx, 4.5, bz);
          pleat.castShadow = true;
          scene.add(pleat);
          drapes.push({ mesh: pleat, bx, phase: f * 0.7 + (side > 0 ? 1.5 : 0) });
        }
      }
      const valanceGeo = new THREE.BoxGeometry(21, 1.35, 1.2);
      disposables.push(valanceGeo);
      const valance = new THREE.Mesh(valanceGeo, velvetMat);
      valance.position.set(0, 8.9, -0.8);
      scene.add(valance);

      // 3. Chasing Marquee Bulb Globes along Stage Rim & Proscenium
      const bulbGeo = new THREE.SphereGeometry(0.13, 10, 8);
      disposables.push(bulbGeo);
      const marqueeBulbs = [];
      for (let i = 0; i < 19; i += 1) {
        const ang = -0.85 + (i / 18) * 1.7;
        const bMat = new THREE.MeshStandardMaterial({
          color: "#fae69e",
          emissive: "#f7c631",
          emissiveIntensity: 1.4,
          roughness: 0.2
        });
        disposables.push(bMat);
        const bulb = new THREE.Mesh(bulbGeo, bMat);
        bulb.position.set(Math.sin(ang) * 9.8, 0.14, 0.6 + Math.cos(ang) * 5.8);
        scene.add(bulb);
        marqueeBulbs.push(bMat);
      }

      // 4. Five Spring-Driven Fluted Marble & Brass Podium Risers + 3D Contestants + Holo Pillars
      const slotOrder = [2, 0, 1, 3, 4]; // #1 Center Champion flanked by #2, #3, #4, #5
      const colors = ["#f2c45a", "#5ec8f8", "#f26b83", "#6be0a8", "#cfa8f8"];
      const podiums = [];

      for (let s = 0; s < 5; s += 1) {
        const rankIdx = slotOrder[s];
        const xPos = (s - 2) * 2.55;
        const zPos = rankIdx === 0 ? 1.15 : 0.35 - Math.abs(s - 2) * 0.35;

        const colObj = createFlutedColumn3D(
          THREE,
          {
            radius: rankIdx === 0 ? 0.96 : 0.82,
            height: 3.4,
            pbrPreset: rankIdx === 0 ? "gilded_brass" : "obsidian_marble",
            trimColor: colors[rankIdx]
          },
          disposables
        );
        colObj.group.position.set(xPos, -2.2, zPos);
        scene.add(colObj.group);

        const avatar = create3DStageContestant(
          THREE,
          { suitHex: colors[rankIdx], accentHex: "#fae69e", hasCrown: rankIdx === 0 },
          disposables
        );
        const avatarWrap = new THREE.Group();
        avatarWrap.position.set(xPos, 1.2, zPos);
        avatarWrap.add(avatar.group);
        scene.add(avatarWrap);

        // Additive Holographic Score Beam behind each podium
        const holoBeam = createFresnelSpotlightCone(
          THREE,
          { topRadius: 0.55, bottomRadius: 0.75, height: 5.5, color: colors[rankIdx], opacity: 0.20 },
          disposables
        );
        holoBeam.position.set(xPos, 6.2, zPos - 0.65);
        scene.add(holoBeam);

        podiums.push({ rankIdx, colGroup: colObj.group, avatar, avatarWrap, holoBeam });
      }

      // 5. Four Sweeping Overhead Volumetric Stage Spotlights
      const spotColors = ["#fae69e", "#6be2ff", "#ff8ec4", "#fae69e"];
      const spots = spotColors.map((col, idx) => {
        const cone = createFresnelSpotlightCone(
          THREE,
          { topRadius: 0.25, bottomRadius: 3.4, height: 12.5, color: col, opacity: 0.22 },
          disposables
        );
        cone.position.set(-5.4 + idx * 3.6, 9.2, -1.2);
        scene.add(cone);
        return cone;
      });

      // 6. Audience Amphitheater Glowing Light-Stick Crowd Wave (64 Instanced Sticks)
      const stickGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.48, 6);
      const stickMat = new THREE.MeshStandardMaterial({
        color: "#8cf2ff",
        emissive: "#8cf2ff",
        emissiveIntensity: 1.8
      });
      disposables.push(stickGeo, stickMat);
      const crowdSticks = new THREE.InstancedMesh(stickGeo, stickMat, 64);
      scene.add(crowdSticks);

      state3D = { drapes, marqueeBulbs, podiums, spots, crowdSticks, dummy: new THREE.Object3D() };
    },

    update3D({ dt, time, room, players, particles, zoomPunch, addTrauma }) {
      if (!state3D) return;
      const phase = String(room?.phase || "lobby");
      const qIdx = Number(room?.current_index) || 0;
      const pKey = `${phase}:${qIdx}`;
      const cheering = phase === "reveal" || phase === "podium";

      if (pKey !== lastPhaseKey) {
        const prev = lastPhaseKey;
        lastPhaseKey = pKey;
        if (prev && cheering) {
          triggerMaterialFoley("crowd_swell");
          zoomPunch(0.05);
          addTrauma(0.24);
          particles.burst(-5.2, 1.2, 2.2, 65, { floorY: 0.05, speed: 9.5 });
          particles.burst(0, 3.6, 1.2, 85, { floorY: 0.05, speed: 10.5 });
          particles.burst(5.2, 1.2, 2.2, 65, { floorY: 0.05, speed: 9.5 });
        }
      }

      const sorted = [...players].sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0));
      const topScore = Math.max(1000, Number(sorted[0]?.score) || 1000);
      for (let i = 0; i < 5; i += 1) {
        const p = sorted[i];
        const target = p ? Math.max(0.25, Math.min(1, (Number(p.score) || 0) / topScore)) : 0.28 + (4 - i) * 0.14;
        riserSprings[i].setTarget(target);
        riserSprings[i].step(dt);
      }

      for (const pod of state3D.podiums) {
        const ratio = riserSprings[pod.rankIdx].value;
        const liftY = -2.6 + ratio * 2.2;
        pod.colGroup.position.y = liftY;
        pod.avatarWrap.position.y = liftY + 3.42;
        pod.avatar.animate(time, pod.rankIdx * 1.1, cheering || pod.rankIdx === 0);
      }

      state3D.drapes.forEach((d) => {
        d.mesh.position.x = d.bx + Math.sin(time * 1.8 + d.phase) * 0.08;
      });

      state3D.marqueeBulbs.forEach((bMat, idx) => {
        const lit = (idx + Math.floor(time * 8)) % 3 === 0;
        bMat.emissiveIntensity = lit ? 2.2 : 0.35;
      });

      state3D.spots.forEach((cone, idx) => {
        cone.rotation.z = Math.sin(time * 1.15 + idx * 1.7) * 0.32;
        cone.rotation.x = 0.14 + Math.cos(time * 0.9 + idx) * 0.08;
      });

      const dummy = state3D.dummy;
      for (let i = 0; i < 64; i += 1) {
        const row = Math.floor(i / 32);
        const col = i % 32;
        const ang = -1.1 + (col / 31) * 2.2;
        const rad = 8.4 + row * 1.3;
        const wave = cheering ? Math.max(0, Math.sin(time * 6.5 - col * 0.35)) * 0.55 : Math.sin(time * 2.5 + i) * 0.12;
        dummy.position.set(Math.sin(ang) * rad, 0.8 + row * 0.65 + wave, -2.5 - Math.cos(ang) * 3.2);
        dummy.rotation.set(0, 0, Math.sin(time * 5 + i) * 0.35);
        dummy.updateMatrix();
        state3D.crowdSticks.setMatrixAt(i, dummy.matrix);
      }
      state3D.crowdSticks.instanceMatrix.needsUpdate = true;

      if (Math.random() < dt * 7) {
        particles.burst((Math.random() - 0.5) * 10, 4.5, (Math.random() - 0.5) * 3, 2, {
          speed: 1.4,
          gravity: 0.6,
          scale: 0.45,
          maxLife: 1.6
        });
      }
    },

    // --- 10-Layer High-DPI Canvas 2D Preview & Offline Fallback ---
    onEnter() {
      lastPhaseKey = "";
      riserSprings.forEach((s) => s.snap(0.26));
    },
    onEvent(ev, stage) {
      if (ev.type === "crown_bounty_lock") {
        stage?.audio?.play?.("spotlight_on");
        stage?.particles?.burst?.(0, 3.8, 1.2, 24, { floorY: 0.05, speed: 6.5 });
        stage?.vfx?.burstSparks?.(240, 96, 18, { color: "#fae27a", speed: 110 });
      } else if (ev.type === "spotlight_polished") {
        stage?.audio?.play?.("coin_cascade", { count: 3 });
      } else if (ev.type === "beat3_climax" && ev.toys > 0) {
        stage?.audio?.play?.("confetti_burst");
        stage?.addTrauma?.(0.18);
        stage?.particles?.burst?.(0, 4.2, 1.4, 48, { floorY: 0.05, speed: 8.5 });
        stage?.vfx?.burstConfetti?.(240, 82, 26);
      }
    },
    step({ room, players, dt, vfx, audio, W, H }) {
      const phase = String(room?.phase || "lobby");
      const qIdx = Number(room?.current_index) || 0;
      const pKey = `${phase}:${qIdx}`;
      if (pKey !== lastPhaseKey) {
        const prev = lastPhaseKey;
        lastPhaseKey = pKey;
        if (prev && (phase === "reveal" || phase === "podium")) {
          audio?.play("reveal");
          vfx.burstConfetti(240, 130, 32);
        }
      }
      const sorted = [...players].sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0));
      const topScore = Math.max(1000, Number(sorted[0]?.score) || 1000);
      for (let i = 0; i < 5; i += 1) {
        const p = sorted[i];
        const target = p ? Math.max(0.22, Math.min(1, (Number(p.score) || 0) / topScore)) : 0.24 + (4 - i) * 0.14;
        riserSprings[i].setTarget(target);
        riserSprings[i].step(dt);
      }
      if (Math.random() < dt * 6) vfx.spawnWeather(W, H, "motes", 1, { color: "#fff0a6" });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "BRUSHED_TACTILE_DIORAMA", ["#151a30", "#262f54", "#453866"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      drawTexturedBevelPanel(ctx, 20, 38, W - 40, 108, { baseColor: "#252e4d", textureId: "brushed_metal", radius: 6, rivets: true });
    },
    renderLayer2({ ctx, W, time }) {
      drawPleatedCurtain2D(ctx, 4, 14, 72, 168, 5, time, false);
      drawPleatedCurtain2D(ctx, W - 76, 14, 72, 168, 5, time + 0.6, true);
      drawPleatedCurtain2D(ctx, 0, 0, W, 24, 16, time * 0.7, false);
    },
    renderLayer3({ ctx, glowCtx, time, H }) {
      for (let i = 0; i < 3; i += 1) {
        const sx = 110 + i * 130;
        const dstX = sx + Math.sin(time * 1.4 + i * 2.1) * 46;
        drawSmoothVolumetricCone(ctx, glowCtx, sx, 20, dstX, H - 34, 10, 62, i === 1 ? "#fae69e" : "#8cf2ff", 0.2);
      }
    },
    renderLayer4({ ctx, glowCtx, time }) {
      for (let i = 0; i < 19; i += 1) {
        const lit = (i + Math.floor(time * 7)) % 3 === 0;
        const bx = 36 + i * 22.6;
        ctx.fillStyle = lit ? "#fdf6e2" : "#8c5c20";
        ctx.beginPath();
        ctx.arc(bx, 23, 2.2, 0, Math.PI * 2);
        ctx.fill();
        if (lit && glowCtx) {
          glowCtx.fillStyle = "#fae69e";
          glowCtx.beginPath();
          ctx.arc(bx, 23, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    },
    renderLayer5({ ctx, W, H }) {
      drawTexturedBevelPanel(ctx, 6, 198, W - 12, 12, { baseColor: "#78492a", textureId: "oak_wood", radius: 2 });
      const deckGrad = ctx.createLinearGradient(0, 206, 0, H);
      deckGrad.addColorStop(0, "#2c3657");
      deckGrad.addColorStop(1, "#161c33");
      ctx.fillStyle = deckGrad;
      ctx.fillRect(14, 206, W - 28, H - 206);
      for (const cx of [54, W - 68]) {
        drawTexturedBevelPanel(ctx, cx, 186, 14, 18, {
          baseColor: "#c99236",
          litColor: lerpHex("#c99236", "#fdf6e2", 0.45),
          textureId: "brushed_metal",
          radius: 3,
          rivets: true
        });
      }
    },
    renderLayer6({ players, time, drawScanlineReflection }) {
      drawScanlineReflection(206, 44, 0.24, 1.1, (rCtx) => drawContenders2D(rCtx, null, players, time));
    },
    renderLayer7({ ctx, glowCtx, players, time }) {
      drawContenders2D(ctx, glowCtx, players, time);
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight, W, time }) {
      setAmbient("#13152b", 0.22);
      addLight(240 + Math.sin(time * 1.4) * 38, 145, 98, "#fae69e", 0.82, 0.05);
      addLight(110, 165, 74, "#8cf2ff", 0.62, 0.06);
      addLight(W - 110, 165, 74, "#ff8ec4", 0.62, 0.06);
    }
  };
}

export default createMode;
