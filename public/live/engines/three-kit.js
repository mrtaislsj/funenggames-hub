// AAA Sculpted Multi-Part 3D Geometry, PBR Lighting, Fresnel Volumetrics & GPU Instanced VFX Kit
// Powers all Engine A (Three.js r187+ WebGPU / WebGL2) 3D stages with PMREMGenerator studio
// reflections, Sobel normal-mapped PBR materials, beveled extrusions, articulated rigs, and soft shadows.
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading ramps.

import { buildThreePbrMaterial, getBakedEquirectEnvCanvas } from "../textures/pbr-baker.js?v=1";
import { clamp, lerpHex } from "../render-kit/palettes.js?v=2";

function createSoftShadowCanvas() {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 3, 32, 32, 31);
    g.addColorStop(0, "rgba(12, 14, 28, 0.72)");
    g.addColorStop(0.55, "rgba(12, 14, 28, 0.32)");
    g.addColorStop(1, "rgba(12, 14, 28, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  }
  return c;
}

let _sharedShadowCanvas = null;

export function createSoftContactShadow(THREE, radiusX = 1.4, radiusZ = 1.4, opacity = 0.65, disposables = []) {
  if (!_sharedShadowCanvas) _sharedShadowCanvas = createSoftShadowCanvas();
  const tex = _sharedShadowCanvas ? new THREE.CanvasTexture(_sharedShadowCanvas) : null;
  if (tex) disposables.push(tex);
  const geo = new THREE.PlaneGeometry(radiusX * 2, radiusZ * 2);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    color: "#12162b",
    transparent: true,
    opacity,
    depthWrite: false
  });
  disposables.push(geo, mat);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI * 0.5;
  mesh.position.y = 0.03;
  return mesh;
}

/**
 * Configures ACES Filmic tone mapping, PCFShadowMap, PMREM studio reflections,
 * 3D atmospheric sky dome, exponential fog, and 4-point cinematic lighting.
 */
export function setupCinematic3DEnvironment(THREE, renderer, scene, opts = {}, disposables = []) {
  if (renderer) {
    if (THREE.ACESFilmicToneMapping !== undefined) {
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = opts.exposure ?? 1.18;
    }
    if (renderer.shadowMap) {
      renderer.shadowMap.enabled = true;
      if (THREE.PCFShadowMap !== undefined) {
        renderer.shadowMap.type = THREE.PCFShadowMap;
      }
    }
  }

  const skyTop = opts.skyTop || "#111836";
  const skyMid = opts.skyMid || "#263869";
  const skyHorizon = opts.skyHorizon || "#5e467a";
  const groundBounce = opts.groundBounce || "#1f1930";

  scene.background = new THREE.Color(skyTop);
  scene.fog = new THREE.FogExp2(opts.fogColor || skyHorizon, opts.fogDensity ?? 0.014);

  // PMREM Equirectangular Environment Reflection Map (crucial for metallic brass/steel/chrome/clearcoat)
  let pmremRT = null;
  if (renderer && THREE.PMREMGenerator && !renderer.isWebGPURenderer) {
    try {
      const envCanvas = getBakedEquirectEnvCanvas(opts.envPreset || "studio_gilded");
      if (envCanvas) {
        const eqTex = new THREE.CanvasTexture(envCanvas);
        eqTex.mapping = THREE.EquirectangularReflectionMapping;
        if (THREE.SRGBColorSpace) eqTex.colorSpace = THREE.SRGBColorSpace;
        const pmrem = new THREE.PMREMGenerator(renderer);
        pmrem.compileEquirectangularShader?.();
        pmremRT = pmrem.fromEquirectangular(eqTex);
        scene.environment = pmremRT.texture;
        eqTex.dispose();
        pmrem.dispose();
        disposables.push(pmremRT);
      }
    } catch {
      // Safe fallback if mock context lacks WebGL render targets
    }
  }

  // Sculpted 3D Atmospheric Sky Dome (gradient + glowing horizon band)
  const domeGeo = new THREE.SphereGeometry(115, 28, 18);
  disposables.push(domeGeo);
  let domeMat;
  if (THREE.ShaderMaterial && !renderer?.isWebGPURenderer) {
    domeMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTop: { value: new THREE.Color(skyTop) },
        uMid: { value: new THREE.Color(skyMid) },
        uHor: { value: new THREE.Color(skyHorizon) },
        uTime: { value: 0 }
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uMid;
        uniform vec3 uHor;
        uniform float uTime;
        varying vec3 vWorldPos;
        void main() {
          float h = clamp(normalize(vWorldPos).y * 0.85 + 0.15, 0.0, 1.0);
          vec3 col = mix(uHor, uMid, smoothstep(0.0, 0.42, h));
          col = mix(col, uTop, smoothstep(0.38, 0.95, h));
          float band = 0.04 * sin(vWorldPos.x * 0.08 + uTime * 0.4) * (1.0 - h);
          col = clamp(col + band, vec3(0.035), vec3(0.96));
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
  } else {
    domeMat = new THREE.MeshBasicMaterial({ color: skyMid, side: THREE.BackSide, depthWrite: false });
  }
  disposables.push(domeMat);
  const skyDome = new THREE.Mesh(domeGeo, domeMat);
  scene.add(skyDome);

  // 1. Hemisphere Ambient Sky/Ground Bounce
  const hemi = new THREE.HemisphereLight(opts.hemiSky || lerpHex(skyHorizon, "#fdf6e2", 0.45), groundBounce, opts.hemiIntensity ?? 0.95);
  scene.add(hemi);

  // 2. Shadow-Casting Key Directional Light
  const keyLight = new THREE.DirectionalLight(opts.keyColor || "#fae8c8", opts.keyIntensity ?? 2.35);
  const kp = opts.keyPos || [14, 22, 16];
  keyLight.position.set(kp[0], kp[1], kp[2]);
  keyLight.castShadow = true;
  if (keyLight.shadow) {
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
    const d = opts.shadowBounds || 20;
    if (keyLight.shadow.camera) {
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 75;
    }
  }
  scene.add(keyLight);

  // 3. Crisp Chromatic Rim Backlight (carves 3D silhouettes out from dark backgrounds)
  const rimLight = new THREE.DirectionalLight(opts.rimColor || "#66d9ff", opts.rimIntensity ?? 1.35);
  const rp = opts.rimPos || [-15, 11, -16];
  rimLight.position.set(rp[0], rp[1], rp[2]);
  scene.add(rimLight);

  // 4. Dynamic Hero Accent PointLight
  const accentLight = new THREE.PointLight(opts.accentColor || "#f7b940", opts.accentIntensity ?? 2.4, opts.accentDistance ?? 36, 1.6);
  const ap = opts.accentPos || [0, 6, 4];
  accentLight.position.set(ap[0], ap[1], ap[2]);
  scene.add(accentLight);

  return { skyDome, domeMat, hemi, keyLight, rimLight, accentLight };
}

/**
 * View-space Fresnel-attenuated 3D volumetric spotlight cone (zero hard cylinder edges).
 */
export function createFresnelSpotlightCone(
  THREE,
  { topRadius = 0.35, bottomRadius = 3.2, height = 14, color = "#8cf2ff", opacity = 0.24 } = {},
  disposables = []
) {
  const geo = new THREE.CylinderGeometry(topRadius, bottomRadius, height, 24, 1, true);
  geo.translate(0, -height * 0.5, 0);
  disposables.push(geo);

  let mat;
  if (THREE.ShaderMaterial) {
    mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: new THREE.Color(color) },
        uOpacity: { value: opacity },
        uHeight: { value: height }
      },
      vertexShader: `
        varying vec3 vNormalView;
        varying vec3 vViewPos;
        varying float vLocalY;
        void main() {
          vLocalY = position.y;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mvPos.xyz;
          vNormalView = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uOpacity;
        uniform float uHeight;
        varying vec3 vNormalView;
        varying vec3 vViewPos;
        varying float vLocalY;
        void main() {
          float ndv = abs(dot(normalize(vNormalView), normalize(vViewPos)));
          float fresnel = pow(ndv, 1.65);
          float yNorm = clamp(-vLocalY / max(0.01, uHeight), 0.0, 1.0);
          float axial = smoothstep(0.0, 0.08, yNorm) * pow(1.0 - yNorm, 0.85);
          gl_FragColor = vec4(uColor, fresnel * axial * uOpacity);
        }
      `
    });
  } else {
    mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: opacity * 0.45,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
  }
  disposables.push(mat);
  return new THREE.Mesh(geo, mat);
}

/**
 * Sculpted Architectural Column / Podium Riser with stepped plinth, fluted shaft & glowing trim ring.
 */
export function createFlutedColumn3D(
  THREE,
  { radius = 1.0, height = 4.0, pbrPreset = "obsidian_marble", trimColor = "#f5c84c" } = {},
  disposables = []
) {
  const group = new THREE.Group();
  const mainMat = buildThreePbrMaterial(THREE, pbrPreset, { clearcoat: 0.65, repeatX: 2, repeatY: 3 }, disposables);
  const brassMat = buildThreePbrMaterial(THREE, "gilded_brass", { tint: trimColor, repeatX: 1, repeatY: 1 }, disposables);
  const glowMat = new THREE.MeshStandardMaterial({
    color: trimColor,
    emissive: trimColor,
    emissiveIntensity: 1.4,
    roughness: 0.2
  });
  disposables.push(glowMat);

  const plinthGeo = new THREE.CylinderGeometry(radius * 1.24, radius * 1.32, 0.34, 12);
  const shaftGeo = new THREE.CylinderGeometry(radius * 0.96, radius * 1.04, Math.max(0.4, height - 0.68), 16);
  const capGeo = new THREE.CylinderGeometry(radius * 1.28, radius * 1.12, 0.34, 12);
  const ringGeo = new THREE.TorusGeometry(radius * 1.16, 0.055, 10, 24);
  disposables.push(plinthGeo, shaftGeo, capGeo, ringGeo);

  const plinth = new THREE.Mesh(plinthGeo, brassMat);
  plinth.position.y = 0.17;
  plinth.castShadow = true;
  plinth.receiveShadow = true;

  const shaft = new THREE.Mesh(shaftGeo, mainMat);
  shaft.position.y = height * 0.5;
  shaft.castShadow = true;
  shaft.receiveShadow = true;

  const cap = new THREE.Mesh(capGeo, brassMat);
  cap.position.y = height - 0.17;
  cap.castShadow = true;
  cap.receiveShadow = true;

  const ring = new THREE.Mesh(ringGeo, glowMat);
  ring.rotation.x = Math.PI * 0.5;
  ring.position.y = height - 0.34;

  group.add(plinth, shaft, cap, ring);
  return { group, shaft, cap, ring, glowMat };
}

/**
 * True Beveled Extruded Toothed Gear Wheel with inner spokes, recessed hub & hex bolts.
 */
export function createExtrudedGear3D(
  THREE,
  {
    outerR = 2.4,
    innerR = 1.45,
    teeth = 14,
    depth = 0.42,
    spokeCount = 5,
    pbrPreset = "gilded_brass",
    tint = null
  } = {},
  disposables = []
) {
  const group = new THREE.Group();
  const gearMat = buildThreePbrMaterial(THREE, pbrPreset, { tint, repeatX: 2, repeatY: 2 }, disposables);
  const steelMat = buildThreePbrMaterial(THREE, "brushed_steel", { repeatX: 1, repeatY: 1 }, disposables);

  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;
  const rootR = outerR * 0.84;

  for (let i = 0; i < teeth; i += 1) {
    const a0 = i * step;
    const a1 = a0 + step * 0.20;
    const a2 = a0 + step * 0.30;
    const a3 = a0 + step * 0.58;
    const a4 = a0 + step * 0.68;
    const p0x = Math.cos(a0) * rootR;
    const p0y = Math.sin(a0) * rootR;
    if (i === 0) shape.moveTo(p0x, p0y);
    else shape.lineTo(p0x, p0y);
    shape.lineTo(Math.cos(a1) * rootR, Math.sin(a1) * rootR);
    shape.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    shape.lineTo(Math.cos(a3) * outerR, Math.sin(a3) * outerR);
    shape.lineTo(Math.cos(a4) * rootR, Math.sin(a4) * rootR);
  }
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.06,
    bevelThickness: 0.06
  });
  extrudeGeo.translate(0, 0, -depth * 0.5);
  disposables.push(extrudeGeo);

  const rimMesh = new THREE.Mesh(extrudeGeo, gearMat);
  rimMesh.castShadow = true;
  rimMesh.receiveShadow = true;
  group.add(rimMesh);

  // Radial spokes + central collar + rivets
  const spokeGeo = new THREE.BoxGeometry(innerR * 1.92, outerR * 0.14, depth * 0.72);
  const hubGeo = new THREE.CylinderGeometry(innerR * 0.38, innerR * 0.42, depth * 1.35, 16);
  hubGeo.rotateX(Math.PI * 0.5);
  const boltGeo = new THREE.CylinderGeometry(0.08, 0.08, depth * 1.25, 6);
  boltGeo.rotateX(Math.PI * 0.5);
  disposables.push(spokeGeo, hubGeo, boltGeo);

  for (let s = 0; s < spokeCount; s += 1) {
    const sp = new THREE.Mesh(spokeGeo, steelMat);
    sp.rotation.z = (s / spokeCount) * Math.PI;
    sp.castShadow = true;
    group.add(sp);
  }
  const hub = new THREE.Mesh(hubGeo, steelMat);
  hub.castShadow = true;
  group.add(hub);

  const boltR = (rootR + innerR) * 0.5;
  for (let b = 0; b < Math.min(8, teeth); b += 1) {
    const ba = (b / Math.min(8, teeth)) * Math.PI * 2;
    const bolt = new THREE.Mesh(boltGeo, steelMat);
    bolt.position.set(Math.cos(ba) * boltR, Math.sin(ba) * boltR, 0);
    group.add(bolt);
  }

  return group;
}

/**
 * Multi-Jointed 5-Tier Sculpted 3D Mecha Assembly (Mecha Hangar Clash & Sci-Fi Arenas).
 * Each tier (`tierGroups[0..4]`) animates and toggles cleanly as `tiersBuilt` climbs 1..5.
 */
export function createSculptedMecha3D(
  THREE,
  { primaryHex = "#e04f3e", accentHex = "#f5c242", visorHex = "#47e8ff" } = {},
  disposables = []
) {
  const root = new THREE.Group();
  const armorMat = buildThreePbrMaterial(THREE, "brushed_steel", { tint: primaryHex, clearcoat: 0.5 }, disposables);
  const frameMat = buildThreePbrMaterial(THREE, "brushed_steel", { tint: "#3c475e" }, disposables);
  const goldMat = buildThreePbrMaterial(THREE, "gilded_brass", { tint: accentHex }, disposables);
  const visorMat = new THREE.MeshStandardMaterial({
    color: visorHex,
    emissive: visorHex,
    emissiveIntensity: 2.1,
    roughness: 0.15
  });
  disposables.push(visorMat);

  const tierGroups = Array.from({ length: 5 }, () => new THREE.Group());
  tierGroups.forEach((tg) => root.add(tg));

  // Tier 1: Splayed Armored Feet, Hydraulic Pistons & Beveled Shin Thrusters
  const footGeo = new THREE.BoxGeometry(0.95, 0.34, 1.45);
  const shinGeo = new THREE.CylinderGeometry(0.38, 0.48, 1.85, 8);
  const kneeGeo = new THREE.OctahedronGeometry(0.38, 0);
  disposables.push(footGeo, shinGeo, kneeGeo);
  for (const side of [-1, 1]) {
    const foot = new THREE.Mesh(footGeo, frameMat);
    foot.position.set(side * 0.82, 0.17, 0.12);
    foot.castShadow = true;
    const shin = new THREE.Mesh(shinGeo, armorMat);
    shin.position.set(side * 0.82, 1.22, 0);
    shin.castShadow = true;
    const knee = new THREE.Mesh(kneeGeo, goldMat);
    knee.position.set(side * 0.82, 2.12, 0.28);
    tierGroups[0].add(foot, shin, knee);
  }

  // Tier 2: Thighs, Pelvic Core & Angled Armor Skirts
  const thighGeo = new THREE.CylinderGeometry(0.34, 0.32, 1.15, 8);
  const waistGeo = new THREE.CylinderGeometry(0.86, 0.72, 0.68, 8);
  const skirtGeo = new THREE.BoxGeometry(0.62, 0.78, 0.18);
  disposables.push(thighGeo, waistGeo, skirtGeo);
  for (const side of [-1, 1]) {
    const thigh = new THREE.Mesh(thighGeo, frameMat);
    thigh.position.set(side * 0.76, 2.65, 0);
    const skirt = new THREE.Mesh(skirtGeo, armorMat);
    skirt.position.set(side * 0.92, 3.05, 0.32);
    skirt.rotation.z = side * -0.22;
    tierGroups[1].add(thigh, skirt);
  }
  const waist = new THREE.Mesh(waistGeo, frameMat);
  waist.position.set(0, 3.22, 0);
  tierGroups[1].add(waist);

  // Tier 3: Faceted Chest Cockpit & Glowing Reactor Turbine
  const chestGeo = new THREE.CylinderGeometry(1.32, 0.94, 1.48, 6);
  const coreGeo = new THREE.SphereGeometry(0.36, 16, 12);
  const ringGeo = new THREE.TorusGeometry(0.42, 0.08, 8, 20);
  disposables.push(chestGeo, coreGeo, ringGeo);
  const chest = new THREE.Mesh(chestGeo, armorMat);
  chest.position.set(0, 4.25, 0);
  chest.castShadow = true;
  const core = new THREE.Mesh(coreGeo, visorMat);
  core.position.set(0, 4.28, 1.05);
  const coreRing = new THREE.Mesh(ringGeo, goldMat);
  coreRing.position.set(0, 4.28, 1.02);
  tierGroups[2].add(chest, core, coreRing);

  // Tier 4: Winged Pauldrons, Articulated Arms & Twin Plasma Forearm Cannons
  const pauldronGeo = new THREE.BoxGeometry(1.05, 0.75, 1.18);
  const armGeo = new THREE.CylinderGeometry(0.28, 0.24, 1.55, 8);
  const barrelGeo = new THREE.CylinderGeometry(0.11, 0.14, 1.35, 10);
  barrelGeo.rotateX(Math.PI * 0.5);
  disposables.push(pauldronGeo, armGeo, barrelGeo);
  const armPivots = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 1.65, 4.72, 0);
    const pauldron = new THREE.Mesh(pauldronGeo, armorMat);
    pauldron.rotation.z = side * -0.28;
    pauldron.castShadow = true;
    const arm = new THREE.Mesh(armGeo, frameMat);
    arm.position.set(side * 0.12, -0.88, 0.15);
    arm.rotation.x = -0.35;
    const barrel = new THREE.Mesh(barrelGeo, goldMat);
    barrel.position.set(side * 0.14, -1.35, 0.72);
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), visorMat);
    disposables.push(muzzle.geometry);
    muzzle.position.set(side * 0.14, -1.35, 1.42);
    pivot.add(pauldron, arm, barrel, muzzle);
    tierGroups[3].add(pivot);
    armPivots.push(pivot);
  }

  // Tier 5: V-Fin Mecha Head, Glowing Visor Slit & Swept Dorsal Wing Binders
  const headGeo = new THREE.OctahedronGeometry(0.58, 1);
  const visorGeo = new THREE.BoxGeometry(0.76, 0.18, 0.42);
  const finGeo = new THREE.ConeGeometry(0.12, 0.95, 4);
  const wingGeo = new THREE.BoxGeometry(0.16, 2.35, 0.92);
  disposables.push(headGeo, visorGeo, finGeo, wingGeo);

  const head = new THREE.Mesh(headGeo, armorMat);
  head.position.set(0, 5.42, 0.1);
  const visor = new THREE.Mesh(visorGeo, visorMat);
  visor.position.set(0, 5.44, 0.42);
  tierGroups[4].add(head, visor);

  for (const side of [-1, 1]) {
    const fin = new THREE.Mesh(finGeo, goldMat);
    fin.position.set(side * 0.36, 5.88, 0.36);
    fin.rotation.z = side * -0.62;
    const wing = new THREE.Mesh(wingGeo, armorMat);
    wing.position.set(side * 1.05, 5.35, -0.85);
    wing.rotation.z = side * -0.42;
    wing.rotation.x = 0.28;
    wing.castShadow = true;
    tierGroups[4].add(fin, wing);
  }

  root.add(createSoftContactShadow(THREE, 2.1, 1.8, 0.72, disposables));

  return {
    group: root,
    tierGroups,
    armPivots,
    core,
    update(time, tiersBuilt = 5, firing = false) {
      const built = clamp(Math.round(tiersBuilt), 0, 5);
      for (let i = 0; i < 5; i += 1) {
        tierGroups[i].visible = i < built;
      }
      const breathe = Math.sin(time * 2.6) * 0.06;
      for (let i = 2; i < 5; i += 1) {
        tierGroups[i].position.y = breathe;
      }
      armPivots.forEach((p, idx) => {
        p.rotation.x = firing ? -0.75 + Math.sin(time * 22 + idx) * 0.08 : Math.sin(time * 2.6 + idx) * 0.08;
      });
    }
  };
}

/**
 * Aerodynamic 3D Hover-Kart with clearcoat canopy, outrigger plasma nacelles & banking springs.
 */
export function createHoverKart3D(
  THREE,
  { bodyHex = "#e83c78", glowHex = "#28e0ff" } = {},
  disposables = []
) {
  const root = new THREE.Group();
  const hullMat = buildThreePbrMaterial(THREE, "chrome_mirror", { tint: bodyHex, clearcoat: 0.85 }, disposables);
  const darkMat = buildThreePbrMaterial(THREE, "brushed_steel", { tint: "#232b42" }, disposables);
  const canopyMat = new THREE.MeshPhysicalMaterial
    ? new THREE.MeshPhysicalMaterial({
        color: "#8ce8ff",
        metalness: 0.15,
        roughness: 0.08,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.82
      })
    : new THREE.MeshStandardMaterial({ color: "#8ce8ff", roughness: 0.12 });
  const plasmaMat = new THREE.MeshStandardMaterial({
    color: glowHex,
    emissive: glowHex,
    emissiveIntensity: 2.3,
    roughness: 0.15
  });
  disposables.push(canopyMat, plasmaMat);

  const hullGeo = new THREE.ConeGeometry(0.62, 2.55, 10);
  hullGeo.rotateX(Math.PI * 0.5);
  const canopyGeo = new THREE.SphereGeometry(0.42, 14, 10);
  canopyGeo.scale(0.85, 0.65, 1.45);
  const nacelleGeo = new THREE.CylinderGeometry(0.18, 0.24, 1.45, 12);
  nacelleGeo.rotateX(Math.PI * 0.5);
  const ringGeo = new THREE.TorusGeometry(0.22, 0.05, 8, 16);
  const wingGeo = new THREE.BoxGeometry(1.65, 0.08, 0.42);
  disposables.push(hullGeo, canopyGeo, nacelleGeo, ringGeo, wingGeo);

  const hull = new THREE.Mesh(hullGeo, hullMat);
  hull.position.set(0, 0.48, 0.1);
  hull.castShadow = true;

  const canopy = new THREE.Mesh(canopyGeo, canopyMat);
  canopy.position.set(0, 0.72, -0.15);

  const wing = new THREE.Mesh(wingGeo, hullMat);
  wing.position.set(0, 0.88, -1.02);
  wing.castShadow = true;

  root.add(hull, canopy, wing);

  for (const side of [-1, 1]) {
    const nac = new THREE.Mesh(nacelleGeo, darkMat);
    nac.position.set(side * 0.76, 0.40, -0.1);
    nac.castShadow = true;
    const thr = new THREE.Mesh(ringGeo, plasmaMat);
    thr.position.set(side * 0.76, 0.40, -0.84);
    root.add(nac, thr);
  }

  root.add(createSoftContactShadow(THREE, 1.15, 1.45, 0.58, disposables));
  return { group: root, plasmaMat };
}

/**
 * Expressive Stylized 3D Wildlife Companion Rig (Safari Companion Showdown).
 */
export function create3DWildlifeCompanion(
  THREE,
  { species = "lion", primaryHex = "#e89c38", secondaryHex = "#8c4a1c", accentHex = "#fae27a" } = {},
  disposables = []
) {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const furMat = buildThreePbrMaterial(THREE, "savanna_turf", { tint: primaryHex, roughness: 0.65 }, disposables);
  const secMat = buildThreePbrMaterial(THREE, "varnished_oak", { tint: secondaryHex, roughness: 0.58 }, disposables);
  const eyeMat = new THREE.MeshStandardMaterial({ color: "#121528", roughness: 0.12, metalness: 0.2 });
  const glintMat = new THREE.MeshBasicMaterial({ color: "#faf4e6" });
  const crestMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.65,
    roughness: 0.35
  });
  disposables.push(eyeMat, glintMat, crestMat);

  const torsoGeo = new THREE.SphereGeometry(0.66, 16, 12);
  torsoGeo.scale(0.95, 0.85, 1.25);
  const headGeo = new THREE.SphereGeometry(0.50, 16, 12);
  const legGeo = new THREE.CylinderGeometry(0.14, 0.12, 0.55, 10);
  const eyeGeo = new THREE.SphereGeometry(0.085, 10, 8);
  const glintGeo = new THREE.SphereGeometry(0.032, 6, 6);
  disposables.push(torsoGeo, headGeo, legGeo, eyeGeo, glintGeo);

  const torso = new THREE.Mesh(torsoGeo, species === "turtle" ? secMat : furMat);
  torso.position.set(0, 0.78, 0);
  torso.castShadow = true;
  bodyGroup.add(torso);

  const head = new THREE.Mesh(headGeo, furMat);
  head.position.set(0, 1.24, 0.62);
  head.castShadow = true;
  bodyGroup.add(head);

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(side * 0.21, 1.30, 1.04);
    const glint = new THREE.Mesh(glintGeo, glintMat);
    glint.position.set(side * 0.23, 1.34, 1.11);
    bodyGroup.add(eye, glint);
  }

  for (const lx of [-0.36, 0.36]) {
    for (const lz of [-0.42, 0.42]) {
      const leg = new THREE.Mesh(legGeo, furMat);
      leg.position.set(lx, 0.28, lz);
      leg.castShadow = true;
      bodyGroup.add(leg);
    }
  }

  // Species-specific sculpted anatomy
  let wingL = null;
  let wingR = null;
  let tail = null;
  if (species === "lion") {
    const maneGeo = new THREE.TorusGeometry(0.52, 0.20, 10, 16);
    const tailGeo = new THREE.CylinderGeometry(0.05, 0.07, 0.85, 8);
    disposables.push(maneGeo, tailGeo);
    const mane = new THREE.Mesh(maneGeo, secMat);
    mane.position.set(0, 1.24, 0.50);
    tail = new THREE.Mesh(tailGeo, secMat);
    tail.position.set(0, 0.95, -0.88);
    tail.rotation.x = -0.7;
    bodyGroup.add(mane, tail);
  } else if (species === "falcon") {
    const wingGeo = new THREE.BoxGeometry(1.15, 0.10, 0.58);
    const beakGeo = new THREE.ConeGeometry(0.14, 0.36, 6);
    beakGeo.rotateX(Math.PI * 0.5);
    disposables.push(wingGeo, beakGeo);
    wingL = new THREE.Mesh(wingGeo, secMat);
    wingL.position.set(-0.92, 0.98, 0);
    wingR = new THREE.Mesh(wingGeo, secMat);
    wingR.position.set(0.92, 0.98, 0);
    const beak = new THREE.Mesh(beakGeo, crestMat);
    beak.position.set(0, 1.20, 1.16);
    bodyGroup.add(wingL, wingR, beak);
  } else if (species === "turtle") {
    const shellGeo = new THREE.SphereGeometry(0.82, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55);
    disposables.push(shellGeo);
    const shell = new THREE.Mesh(shellGeo, crestMat);
    shell.position.set(0, 0.78, -0.04);
    shell.castShadow = true;
    bodyGroup.add(shell);
  } else {
    // fox
    const earGeo = new THREE.ConeGeometry(0.18, 0.48, 6);
    const tailGeo = new THREE.ConeGeometry(0.24, 0.95, 10);
    disposables.push(earGeo, tailGeo);
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(earGeo, secMat);
      ear.position.set(side * 0.28, 1.72, 0.58);
      ear.rotation.z = side * -0.24;
      bodyGroup.add(ear);
    }
    tail = new THREE.Mesh(tailGeo, crestMat);
    tail.position.set(0, 0.92, -0.96);
    tail.rotation.x = -0.95;
    bodyGroup.add(tail);
  }

  root.add(createSoftContactShadow(THREE, 1.05, 1.25, 0.65, disposables));

  return {
    group: root,
    animate(time, phaseOffset = 0, attackImpulse = 0) {
      const hop = Math.abs(Math.sin(time * 3.4 + phaseOffset)) * (0.12 + attackImpulse * 0.45);
      bodyGroup.position.y = hop;
      bodyGroup.position.z = attackImpulse * 0.55;
      bodyGroup.rotation.x = attackImpulse * -0.18;
      if (wingL && wingR) {
        const flap = Math.sin(time * 8 + phaseOffset) * 0.42;
        wingL.rotation.z = flap;
        wingR.rotation.z = -flap;
      }
      if (tail) {
        tail.rotation.z = Math.sin(time * 5.2 + phaseOffset) * 0.28;
      }
    }
  };
}

/**
 * Stylized 3D Stage Contestant Rig (Classic Live Stage & 3D Podiums).
 */
export function create3DStageContestant(
  THREE,
  { suitHex = "#3c84f5", accentHex = "#f7c631", hasCrown = false } = {},
  disposables = []
) {
  const root = new THREE.Group();
  const suitMat = buildThreePbrMaterial(THREE, "velvet_pleat", { tint: suitHex, roughness: 0.42 }, disposables);
  const skinMat = new THREE.MeshStandardMaterial({ color: "#f5cfa8", roughness: 0.55 });
  const goldMat = buildThreePbrMaterial(THREE, "gilded_brass", { tint: accentHex }, disposables);
  disposables.push(skinMat);

  const torsoGeo = new THREE.CylinderGeometry(0.28, 0.36, 0.78, 12);
  const headGeo = new THREE.SphereGeometry(0.32, 16, 12);
  const armGeo = new THREE.CylinderGeometry(0.09, 0.08, 0.52, 8);
  disposables.push(torsoGeo, headGeo, armGeo);

  const torso = new THREE.Mesh(torsoGeo, suitMat);
  torso.position.y = 0.52;
  torso.castShadow = true;

  const head = new THREE.Mesh(headGeo, skinMat);
  head.position.y = 1.15;
  head.castShadow = true;

  const armL = new THREE.Mesh(armGeo, suitMat);
  armL.position.set(-0.42, 0.68, 0);
  armL.rotation.z = 0.45;

  const armR = new THREE.Mesh(armGeo, suitMat);
  armR.position.set(0.42, 0.68, 0);
  armR.rotation.z = -0.45;

  root.add(torso, head, armL, armR);

  if (hasCrown) {
    const crownGeo = new THREE.CylinderGeometry(0.24, 0.20, 0.22, 6);
    disposables.push(crownGeo);
    const crown = new THREE.Mesh(crownGeo, goldMat);
    crown.position.y = 1.52;
    root.add(crown);
  }

  return {
    group: root,
    animate(time, seed = 0, cheering = false) {
      const bounce = cheering ? Math.abs(Math.sin(time * 6.2 + seed)) * 0.22 : Math.sin(time * 2.8 + seed) * 0.04;
      root.position.y = bounce;
      armL.rotation.z = cheering ? 2.4 + Math.sin(time * 10 + seed) * 0.3 : 0.38 + Math.sin(time * 3 + seed) * 0.1;
      armR.rotation.z = cheering ? -2.4 - Math.cos(time * 10 + seed) * 0.3 : -0.38 - Math.cos(time * 3 + seed) * 0.1;
    }
  };
}

/**
 * 2,000-Instance Zero-GC GPU 3D Particle & Tumbling Debris Pool (`THREE.InstancedMesh`).
 */
export class Instanced3DParticlePool {
  constructor(THREE, scene, maxCount = 1800, disposables = []) {
    this.THREE = THREE;
    this.maxCount = maxCount;
    this.cursor = 0;

    const geo = new THREE.OctahedronGeometry(0.16, 0);
    const mat = new THREE.MeshStandardMaterial({
      color: "#faf4e6",
      emissive: "#f5c249",
      emissiveIntensity: 0.85,
      roughness: 0.25,
      metalness: 0.35
    });
    disposables.push(geo, mat);

    this.mesh = new THREE.InstancedMesh(geo, mat, maxCount);
    this.mesh.instanceMatrix.setUsage?.(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);

    this._dummy = new THREE.Object3D();
    this._color = new THREE.Color();
    this._zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);

    this.particles = Array.from({ length: maxCount }, (_, idx) => {
      this.mesh.setMatrixAt(idx, this._zeroMat);
      return {
        active: false,
        x: 0,
        y: -999,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        gravity: 9.8,
        floorY: -999,
        rx: 0,
        ry: 0,
        rz: 0,
        vrx: 0,
        vry: 0,
        scale: 1,
        life: 0,
        maxLife: 1
      };
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  burst(x, y, z, count = 48, opts = {}) {
    const colors = opts.colors || [opts.color || "#f7c631", "#8cf2ff", "#ff7a9e", "#faf2df"];
    const speed = opts.speed ?? 7.5;
    const gravity = opts.gravity ?? 12.0;
    const floorY = opts.floorY ?? -99;
    const baseScale = opts.scale ?? 1.0;

    for (let i = 0; i < count; i += 1) {
      const idx = this.cursor;
      this.cursor = (this.cursor + 1) % this.maxCount;
      const p = this.particles[idx];
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.32) * Math.PI;
      const spd = speed * (0.35 + Math.random() * 0.85);

      p.active = true;
      p.x = x + (Math.random() - 0.5) * 0.35;
      p.y = y + (Math.random() - 0.5) * 0.35;
      p.z = z + (Math.random() - 0.5) * 0.35;
      p.vx = Math.cos(theta) * Math.cos(phi) * spd;
      p.vy = Math.abs(Math.sin(phi)) * spd + (opts.upBias ?? 2.2);
      p.vz = Math.sin(theta) * Math.cos(phi) * spd;
      p.gravity = gravity;
      p.floorY = floorY;
      p.rx = Math.random() * 6.28;
      p.ry = Math.random() * 6.28;
      p.rz = Math.random() * 6.28;
      p.vrx = (Math.random() - 0.5) * 9;
      p.vry = (Math.random() - 0.5) * 9;
      p.scale = baseScale * (0.55 + Math.random() * 0.9);
      p.life = 0;
      p.maxLife = (opts.maxLife || 1.15) * (0.7 + Math.random() * 0.6);

      if (typeof this.mesh.setColorAt === "function") {
        this._color.set(colors[i % colors.length]);
        this.mesh.setColorAt(idx, this._color);
      }
    }
    if (this.mesh.instanceColor) {
      this.mesh.instanceColor.needsUpdate = true;
    }
  }

  step(dt) {
    let dirty = false;
    const d = this._dummy;
    for (let i = 0; i < this.maxCount; i += 1) {
      const p = this.particles[i];
      if (!p.active) continue;
      dirty = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        this.mesh.setMatrixAt(i, this._zeroMat);
        continue;
      }
      p.vy -= p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.y < p.floorY) {
        p.y = p.floorY;
        p.vy = Math.abs(p.vy) * 0.45;
        p.vx *= 0.82;
        p.vz *= 0.82;
      }
      p.rx += p.vrx * dt;
      p.ry += p.vry * dt;
      const t = p.life / p.maxLife;
      const sc = p.scale * (1 - t * t * 0.88);
      d.position.set(p.x, p.y, p.z);
      d.rotation.set(p.rx, p.ry, p.rz);
      d.scale.set(sc, sc, sc);
      d.updateMatrix();
      this.mesh.setMatrixAt(i, d.matrix);
    }
    if (dirty) {
      this.mesh.instanceMatrix.needsUpdate = true;
    }
  }
}
