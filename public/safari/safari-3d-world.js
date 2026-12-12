// Full 3D WebGL 5-Biome Pokemon Emerald Safari Zone Reserve (Three.js ES Module)
// - Fixed Single-Angle Overhead 3D Camera (~50.4 deg top-down tilt looking NNW, zero camera rotation)
// - Smooth camera pan-follow & encounter clearing zoom
// - PCFSoftShadowMap, ACESFilmicToneMapping, directional sun/moon shadows, hemisphere fill, exponential biome fog
// - 5 Seamless Interconnected 3D Biomes with GPU wind-parting InstancedMesh grass, caustic water shaders,
//   magma point lights, rolling lagoon wave crests, glowing rune pillars, 3D particle systems,
//   Acro Bike white stepping-stone rails, Mach Bike steep mud slopes, and 3D Pokeblock Feeders.
// Strictly ZERO emojis and ZERO SVG.

import * as THREE from "three";
import { SAFARI_BIOME_BY_ID } from "./safari-roster.js";

const WORLD_HALF = 46;

// Biome spatial centers & enclave zones in the interconnected 92x92 reserve:
// - Savanna: South-Center (0, 20)
// - Wetlands: West (-26, 8)
// - Crater: East (26, 8)
// - Lagoon: Northwest (-24, -22)
// - Ruins: Northeast (22, -24)
const BIOME_CENTERS = [
  { id: "savanna", x: 0, z: 20, radius: 22 },
  { id: "wetlands", x: -26, z: 8, radius: 20 },
  { id: "crater", x: 26, z: 8, radius: 20 },
  { id: "lagoon", x: -24, z: -22, radius: 21 },
  { id: "ruins", x: 22, z: -24, radius: 21 }
];

// Special Bike Obstacles leading to Rare Enclaves (Rare x1.8, Epic x2.5, Apex x3.0):
// - Acro Bike White Stepping-Stone Rails
const ACRO_RAILS = [
  { id: "rail_savanna", biome: "savanna", xMin: 9.5, xMax: 15.5, zMin: 18, zMax: 29, enclaveCenter: { x: 12.5, z: 33, r: 5.2 } },
  { id: "rail_crater", biome: "crater", xMin: 30, xMax: 35, zMin: -2, zMax: 8, enclaveCenter: { x: 35, z: -6.5, r: 5.0 } },
  { id: "rail_ruins", biome: "ruins", xMin: 12, xMax: 18, zMin: -31, zMax: -23, enclaveCenter: { x: 15, z: -35.5, r: 5.2 } }
];

// - Mach Bike Steep Mud / Sandbar Slopes
const MACH_SLOPES = [
  { id: "slope_wetlands", biome: "wetlands", xMin: -37, xMax: -30, zMin: 9, zMax: 18, climbDirZ: 1, enclaveCenter: { x: -34, z: 23, r: 5.4 } },
  { id: "slope_lagoon", biome: "lagoon", xMin: -36, xMax: -29, zMin: -28, zMax: -19, climbDirZ: -1, enclaveCenter: { x: -33.5, z: -33.5, r: 5.2 } },
  { id: "slope_ruins_apex", biome: "ruins", xMin: 27, xMax: 34, zMin: -30, zMax: -21, climbDirZ: -1, enclaveCenter: { x: 31, z: -35, r: 5.5 } }
];

// 5 Interactive 3D Pokeblock Feeders (1 per biome)
const FEEDER_SPOTS = [
  { id: "feeder_savanna", biome: "savanna", x: -4.5, z: 16.5 },
  { id: "feeder_wetlands", biome: "wetlands", x: -22.5, z: 5.5 },
  { id: "feeder_crater", biome: "crater", x: 22.5, z: 6.5 },
  { id: "feeder_lagoon", biome: "lagoon", x: -19.5, z: -18.5 },
  { id: "feeder_ruins", biome: "ruins", x: 19.5, z: -18.5 }
];

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function getBiomeAtPosition(x, z) {
  let best = BIOME_CENTERS[0];
  let bestScore = Infinity;
  for (const b of BIOME_CENTERS) {
    const d = Math.hypot(x - b.x, z - b.z) / b.radius;
    if (d < bestScore) {
      bestScore = d;
      best = b;
    }
  }
  return best.id;
}

export function isInsideBikeEnclave(x, z) {
  for (const r of ACRO_RAILS) {
    if (Math.hypot(x - r.enclaveCenter.x, z - r.enclaveCenter.z) <= r.enclaveCenter.r) {
      return { enclave: true, kind: "acro", biome: r.biome };
    }
  }
  for (const s of MACH_SLOPES) {
    if (Math.hypot(x - s.enclaveCenter.x, z - s.enclaveCenter.z) <= s.enclaveCenter.r) {
      return { enclave: true, kind: "mach", biome: s.biome };
    }
  }
  return { enclave: false, kind: null, biome: null };
}

export function getTerrainHeight(x, z) {
  // Base gentle rolling hills
  let h =
    Math.sin(x * 0.085) * Math.cos(z * 0.085) * 0.42 +
    Math.sin(x * 0.19 + z * 0.14) * 0.14;

  // Depress Wetlands marsh basin & Lagoon tidal basin slightly below water level (y = -0.18)
  const dWet = Math.hypot(x - -26, z - 8);
  if (dWet < 16) {
    h -= (1 - smoothstep(4, 16, dWet)) * 0.46;
  }
  const dLag = Math.hypot(x - -24, z - -22);
  if (dLag < 17) {
    h -= (1 - smoothstep(5, 17, dLag)) * 0.52;
  }

  // Elevate Crater rim & Sky Pillar Ruins plateau slightly
  const dCra = Math.hypot(x - 26, z - 8);
  if (dCra < 18) {
    h += (1 - smoothstep(6, 18, dCra)) * 0.55;
  }
  const dRui = Math.hypot(x - 22, z - -24);
  if (dRui < 19) {
    h += (1 - smoothstep(5, 19, dRui)) * 0.68;
  }

  // Raise Mach Bike mud/sandbar slopes smoothly up to elevated enclave plateaus (+1.85m)
  for (const s of MACH_SLOPES) {
    const dEnc = Math.hypot(x - s.enclaveCenter.x, z - s.enclaveCenter.z);
    if (dEnc < s.enclaveCenter.r + 3.2) {
      h += (1 - smoothstep(s.enclaveCenter.r - 0.6, s.enclaveCenter.r + 3.2, dEnc)) * 1.85;
    } else if (x >= s.xMin - 1.2 && x <= s.xMax + 1.2 && z >= s.zMin && z <= s.zMax) {
      const t =
        s.climbDirZ > 0
          ? (z - s.zMin) / (s.zMax - s.zMin)
          : (s.zMax - z) / (s.zMax - s.zMin);
      const xFade =
        smoothstep(s.xMin - 1.2, s.xMin + 0.4, x) *
        (1 - smoothstep(s.xMax - 0.4, s.xMax + 1.2, x));
      h += Math.max(0, Math.min(1, t)) * 1.85 * xFade;
    }
  }

  // Raise Acro Bike enclave islands (+1.1m) separated by shallow trench under the white rails
  for (const r of ACRO_RAILS) {
    const dEnc = Math.hypot(x - r.enclaveCenter.x, z - r.enclaveCenter.z);
    if (dEnc < r.enclaveCenter.r + 2.0) {
      h += (1 - smoothstep(r.enclaveCenter.r - 0.5, r.enclaveCenter.r + 2.0, dEnc)) * 1.1;
    } else if (x >= r.xMin && x <= r.xMax && z >= r.zMin && z <= r.zMax) {
      h -= 0.55;
    }
  }

  return h;
}

const HAIR_HEX_BY_ID = {
  hair_classic: 0x2b1d16,
  hair_spiky: 0x1e293b,
  hair_ponytail: 0x5c3317,
  hair_twintails: 0xd97706,
  hair_bob_neon: 0xec4899,
  hair_anime_cyan: 0x06b6d4,
  hair_gold_super: 0xfacc15,
  hair_sakura_wave: 0xf472b6,
  hair_silver_wolf: 0xcbd5e1
};

export class Safari3DWorld {
  constructor({
    canvas,
    overlayLayer,
    audio,
    onStepChanged,
    onBiomeChanged,
    onEncounterTriggered,
    onFeederActivated,
    onHintMessage
  }) {
    this.canvas = canvas;
    this.overlayLayer = overlayLayer;
    this.audio = audio;
    this.onStepChanged = onStepChanged || (() => {});
    this.onBiomeChanged = onBiomeChanged || (() => {});
    this.onEncounterTriggered = onEncounterTriggered || (() => {});
    this.onFeederActivated = onFeederActivated || (() => {});
    this.onHintMessage = onHintMessage || (() => {});

    // 1. WebGLRenderer (PCFSoftShadowMap + ACESFilmicToneMapping + capped DPR <= 2)
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: "high-performance"
    });
    this.renderer.setPixelRatio(Math.min(typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    // 2. Scene & Fixed Single-Angle Overhead 3D Camera (~50.4 deg pitch looking NNW, ZERO rotation!)
    this.scene = new THREE.Scene();
    this.skyColor = new THREE.Color(0x86d7ff);
    this.scene.background = this.skyColor;
    this.fog = new THREE.FogExp2(0xa7e6c4, 0.011);
    this.scene.fog = this.fog;

    this.camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.5, 130);
    // Fixed offset: atan2(15.8, hypot(3.2, 12.8)) = 50.2 deg overhead tilt looking North-Northwest
    this.baseCameraOffset = new THREE.Vector3(3.2, 15.8, 12.8);
    this.cameraFocus = new THREE.Vector3(0, 0.5, 22);
    this.cameraDesiredFocus = new THREE.Vector3(0, 0.5, 22);
    this.cameraZoom = 1.0;
    this.cameraTargetZoom = 1.0;
    this.battleFocusPoint = null;

    // 3. Full 3D Lighting (Hemisphere Sky/Ground Fill + Directional Sun/Moon Shadows + Crater Magma PointLights)
    this.hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x2f5e38, 0.82);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xfff3c4, 1.55);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.width = 1024;
    this.dirLight.shadow.mapSize.height = 1024;
    this.dirLight.shadow.camera.near = 2;
    this.dirLight.shadow.camera.far = 58;
    const dCam = 18;
    this.dirLight.shadow.camera.left = -dCam;
    this.dirLight.shadow.camera.right = dCam;
    this.dirLight.shadow.camera.top = dCam;
    this.dirLight.shadow.camera.bottom = -dCam;
    this.dirLight.shadow.bias = -0.0006;
    this.scene.add(this.dirLight);
    this.scene.add(this.dirLight.target);

    // Uniforms shared with GPU wind-parting instanced grass & water shaders
    this.shaderUniforms = {
      uTime: { value: 0 },
      uPlayerPos: { value: new THREE.Vector3(0, 0, 22) }
    };

    // Player / Expedition state
    this.player = {
      x: 0,
      y: getTerrainHeight(0, 22),
      z: 22,
      vy: 0,
      onGround: true,
      facingYaw: Math.PI,
      walkCycle: 0,
      bikeMode: "foot", // "foot" | "mach" | "acro"
      wheelieAmount: 0,
      stepAccumDist: 0,
      encounterGraceSteps: 3
    };
    this.stepsLeft = 500;
    this.feederStepsLeft = 0;
    this.activeFeederBiome = null;
    this.currentBiome = "savanna";
    this.expeditionActive = false;
    this.inBattle = false;
    this.hintCooldown = 0;

    // Input state (Keyboard + Canvas Virtual Thumbstick)
    this.keys = new Set();
    this.joystickVec = { x: 0, y: 0 };

    // Build 3D World Geometry, 5 Biomes, Particles & Chibi Trainer
    this.encounterZones = [];
    this.feederMeshes = [];
    this.magmaLights = [];
    this.particleSystems = [];
    this.waterMeshes = [];

    this._buildTerrainMesh();
    this._buildWaterAndMagmaPlanes();
    this._buildInstancedGrassAndEncounterPatches();
    this._buildBiomePropsAndObstacles();
    this._buildBiomeParticles();
    this._buildChibiTrainer({ gender: "girl" });

    // Position initial camera immediately without jump
    this._snapCameraImmediate();
  }

  resize(width, height) {
    const w = Math.max(320, Math.floor(width));
    const h = Math.max(220, Math.floor(height));
    this.viewportW = w;
    this.viewportH = h;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  setStudentLook(user = {}) {
    if (this.trainerGroup) {
      this.scene.remove(this.trainerGroup);
    }
    this._buildChibiTrainer(user);
    this._syncTrainerTransform(0);
  }

  resetForExpedition({ steps = 500 } = {}) {
    this.stepsLeft = steps;
    this.feederStepsLeft = 0;
    this.activeFeederBiome = null;
    this.player.x = 0;
    this.player.z = 22;
    this.player.y = getTerrainHeight(0, 22);
    this.player.vy = 0;
    this.player.onGround = true;
    this.player.facingYaw = Math.PI;
    this.player.bikeMode = "foot";
    this.player.stepAccumDist = 0;
    this.player.encounterGraceSteps = 3;
    this.expeditionActive = true;
    this.inBattle = false;
    this.battleFocusPoint = null;
    this.cameraTargetZoom = 1.0;
    this.currentBiome = "savanna";
    this._syncBikeVisibility();
    this._snapCameraImmediate();
  }

  setExpeditionActive(flag) {
    this.expeditionActive = Boolean(flag);
  }

  setBattleCameraFocus(focusVec3OrNull, { isDramatic = false } = {}) {
    if (focusVec3OrNull) {
      this.inBattle = true;
      this.battleFocusPoint = focusVec3OrNull.clone();
      this.cameraTargetZoom = isDramatic ? 0.50 : 0.56;
    } else {
      this.inBattle = false;
      this.battleFocusPoint = null;
      this.cameraTargetZoom = 1.0;
      this.player.encounterGraceSteps = 3;
    }
  }

  setJoystickVector(nx, ny) {
    this.joystickVec.x = Math.max(-1, Math.min(1, Number(nx) || 0));
    this.joystickVec.y = Math.max(-1, Math.min(1, Number(ny) || 0));
  }

  cycleBikeMode() {
    const order = ["foot", "mach", "acro"];
    const next = order[(order.indexOf(this.player.bikeMode) + 1) % order.length];
    this.player.bikeMode = next;
    this._syncBikeVisibility();
    if (next !== "foot") {
      this.audio?.playBikeBell();
    } else {
      this.audio?.playStep();
    }
    return next;
  }

  setBikeMode(mode) {
    if (!["foot", "mach", "acro"].includes(mode)) return this.player.bikeMode;
    this.player.bikeMode = mode;
    this._syncBikeVisibility();
    if (mode !== "foot") this.audio?.playBikeBell();
    return mode;
  }

  triggerHopOrFeeder() {
    if (!this.expeditionActive || this.inBattle) return;

    // Check if standing near any 3D Pokeblock Feeder
    for (const f of this.feederMeshes) {
      const dist = Math.hypot(this.player.x - f.spot.x, this.player.z - f.spot.z);
      if (dist <= 3.6) {
        this.activatePokeblockFeeder(f.spot.biome);
        return;
      }
    }

    if (this.player.onGround) {
      const isAcro = this.player.bikeMode === "acro";
      this.player.vy = isAcro ? 7.6 : 5.4;
      this.player.onGround = false;
      if (isAcro) {
        this.player.wheelieAmount = 1.0;
        this.audio?.playAcroWheelie();
      } else {
        this.audio?.playHop();
      }
    }
  }

  activatePokeblockFeeder(biomeId = null) {
    const targetBiome = biomeId || this.currentBiome;
    this.feederStepsLeft = 25;
    this.activeFeederBiome = targetBiome;
    this.audio?.playFeederPlace();
    this.onFeederActivated({ biome: targetBiome, stepsLeft: 25 });
  }

  _snapCameraImmediate() {
    this.cameraFocus.set(this.player.x, this.player.y + 0.65, this.player.z);
    this.cameraDesiredFocus.copy(this.cameraFocus);
    this.cameraZoom = this.cameraTargetZoom;
    this._applyFixedOverheadCamera();
  }

  _applyFixedOverheadCamera() {
    const offX = this.baseCameraOffset.x * this.cameraZoom;
    const offY = this.baseCameraOffset.y * this.cameraZoom;
    const offZ = this.baseCameraOffset.z * this.cameraZoom;
    this.camera.position.set(
      this.cameraFocus.x + offX,
      this.cameraFocus.y + offY,
      this.cameraFocus.z + offZ
    );
    // Always look parallel along the exact same fixed overhead vector (ZERO rotation!)
    this.camera.lookAt(this.cameraFocus.x, this.cameraFocus.y, this.cameraFocus.z);
  }

  _buildTerrainMesh() {
    const segs = 124;
    const size = WORLD_HALF * 2 + 12;
    const geo = new THREE.PlaneGeometry(size, size, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const cSavanna = new THREE.Color(0x469c4b);
    const cWetlands = new THREE.Color(0x2d5e4e);
    const cCrater = new THREE.Color(0x302629);
    const cLagoon = new THREE.Color(0xe2c785); // warm coral-sand shelf
    const cRuins = new THREE.Color(0x434d6e);
    const cPath = new THREE.Color(0xc2a878);
    const cMud = new THREE.Color(0x6e4726);
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i += 1) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const vy = getTerrainHeight(vx, vz);
      pos.setY(i, vy);

      // Compute smooth distance-weighted biome vertex color
      let wSav = 1 / (0.15 + Math.pow(Math.hypot(vx - 0, vz - 20) / 20, 2.4));
      let wWet = 1 / (0.15 + Math.pow(Math.hypot(vx - -26, vz - 8) / 18, 2.4));
      let wCra = 1 / (0.15 + Math.pow(Math.hypot(vx - 26, vz - 8) / 18, 2.4));
      let wLag = 1 / (0.15 + Math.pow(Math.hypot(vx - -24, vz - -22) / 19, 2.4));
      let wRui = 1 / (0.15 + Math.pow(Math.hypot(vx - 22, vz - -24) / 19, 2.4));
      const sum = wSav + wWet + wCra + wLag + wRui;
      wSav /= sum;
      wWet /= sum;
      wCra /= sum;
      wLag /= sum;
      wRui /= sum;

      tmp.setRGB(
        cSavanna.r * wSav + cWetlands.r * wWet + cCrater.r * wCra + cLagoon.r * wLag + cRuins.r * wRui,
        cSavanna.g * wSav + cWetlands.g * wWet + cCrater.g * wCra + cLagoon.g * wLag + cRuins.g * wRui,
        cSavanna.b * wSav + cWetlands.b * wWet + cCrater.b * wCra + cLagoon.b * wLag + cRuins.b * wRui
      );

      // Stone/sand footpath connecting central hub outward to all 5 biomes
      const pathDist = Math.min(
        Math.abs(vx) + Math.max(0, vz - 26),
        Math.abs(vz - 8 + vx * 0.22) * 0.95,
        Math.abs(vz + 14 - vx * 0.15) * 0.95
      );
      if (pathDist < 1.85 && vy > -0.1) {
        tmp.lerp(cPath, (1 - pathDist / 1.85) * 0.65);
      }

      // Tint Mach Bike mud slopes rich earthy mud-brown with traction ridges
      for (const s of MACH_SLOPES) {
        if (vx >= s.xMin - 0.6 && vx <= s.xMax + 0.6 && vz >= s.zMin && vz <= s.zMax) {
          tmp.lerp(cMud, 0.78);
        }
      }

      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }

    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.88,
      metalness: 0.04
    });
    this.terrainMesh = new THREE.Mesh(geo, mat);
    this.terrainMesh.receiveShadow = true;
    this.scene.add(this.terrainMesh);
  }

  _buildWaterAndMagmaPlanes() {
    // 1. Wetlands Caustic Ripple Water Shader Plane
    const wetGeo = new THREE.CircleGeometry(15.5, 40);
    wetGeo.rotateX(-Math.PI / 2);
    const wetMat = new THREE.ShaderMaterial({
      transparent: true,
      uniforms: {
        uTime: this.shaderUniforms.uTime,
        uDeep: { value: new THREE.Color(0x134e4a) },
        uCaustic: { value: new THREE.Color(0x5eead4) }
      },
      vertexShader: `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          p.y += sin(p.x * 1.6 + uTime * 2.1) * 0.03 + cos(p.z * 1.4 + uTime * 1.7) * 0.03;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uDeep;
        uniform vec3 uCaustic;
        varying vec2 vUv;
        void main() {
          vec2 p = vUv * 14.0;
          float c1 = sin(p.x + sin(p.y + uTime * 1.4));
          float c2 = cos(p.y * 1.3 - cos(p.x * 1.1 - uTime * 1.2));
          float net = smoothstep(0.45, 0.95, (c1 * c2) * 0.5 + 0.5);
          vec3 col = mix(uDeep, uCaustic, net * 0.48);
          float edge = smoothstep(0.5, 0.36, length(vUv - 0.5));
          gl_FragColor = vec4(col, 0.78 * edge);
        }
      `
    });
    const wetWater = new THREE.Mesh(wetGeo, wetMat);
    wetWater.position.set(-26, -0.14, 8);
    this.scene.add(wetWater);

    // 2. Crystal Tide Coral Lagoon Rolling Ocean Wave Crests Shader Plane
    const lagGeo = new THREE.PlaneGeometry(32, 30, 44, 44);
    lagGeo.rotateX(-Math.PI / 2);
    const lagMat = new THREE.ShaderMaterial({
      transparent: true,
      uniforms: {
        uTime: this.shaderUniforms.uTime,
        uTurquoise: { value: new THREE.Color(0x06b6d4) },
        uDeepSea: { value: new THREE.Color(0x0284c7) },
        uFoam: { value: new THREE.Color(0xe0f2fe) }
      },
      vertexShader: `
        uniform float uTime;
        varying vec2 vUv;
        varying float vCrest;
        void main() {
          vUv = uv;
          vec3 p = position;
          float wave = sin(p.x * 0.75 + p.z * 0.55 + uTime * 2.4) * 0.11
                     + cos(p.z * 1.2 - uTime * 1.9) * 0.05;
          p.y += wave;
          vCrest = smoothstep(0.06, 0.14, wave);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uTurquoise;
        uniform vec3 uDeepSea;
        uniform vec3 uFoam;
        varying vec2 vUv;
        varying float vCrest;
        void main() {
          float radial = length(vUv - 0.5) * 2.0;
          vec3 base = mix(uTurquoise, uDeepSea, clamp(radial * 0.7, 0.0, 1.0));
          float shimmer = sin(vUv.x * 40.0 + uTime * 3.0) * cos(vUv.y * 36.0 - uTime * 2.4);
          vec3 col = mix(base, uFoam, clamp(vCrest * 0.75 + max(0.0, shimmer) * 0.22, 0.0, 1.0));
          float alpha = smoothstep(1.02, 0.68, radial) * 0.80;
          gl_FragColor = vec4(col, alpha);
        }
      `
    });
    const lagWater = new THREE.Mesh(lagGeo, lagMat);
    lagWater.position.set(-24, -0.10, -22);
    this.scene.add(lagWater);

    // 3. Scorched Obsidian Crater Emissive Magma Fissures + Warm Point Lights
    const fissureSpots = [
      { x: 25, z: 9, sx: 4.5, sz: 1.5, rot: 0.4 },
      { x: 31, z: 14, sx: 3.8, sz: 1.2, rot: -0.6 },
      { x: 22, z: 2, sx: 3.4, sz: 1.1, rot: 0.9 }
    ];
    const magmaMat = new THREE.MeshStandardMaterial({
      color: 0xff4500,
      emissive: 0xff6a00,
      emissiveIntensity: 2.2,
      roughness: 0.25
    });
    this.magmaMat = magmaMat;

    fissureSpots.forEach((f, idx) => {
      const mGeo = new THREE.PlaneGeometry(f.sx, f.sz, 8, 2);
      mGeo.rotateX(-Math.PI / 2);
      const mesh = new THREE.Mesh(mGeo, magmaMat);
      mesh.position.set(f.x, getTerrainHeight(f.x, f.z) + 0.06, f.z);
      mesh.rotation.y = f.rot;
      this.scene.add(mesh);

      if (idx < 2) {
        const pt = new THREE.PointLight(0xff6b2b, 2.6, 13, 1.6);
        pt.position.set(f.x, mesh.position.y + 1.1, f.z);
        this.scene.add(pt);
        this.magmaLights.push({ light: pt, baseIntensity: 2.6, phase: idx * 2.1 });
      }
    });
  }

  _buildInstancedGrassAndEncounterPatches() {
    // Define rich encounter patches across all 5 biomes + all 6 Bike Enclaves!
    const patches = [
      // Savanna main patches + Acro enclave
      { biome: "savanna", x: -7, z: 24, r: 4.6, enclave: false, color: 0x22c55e },
      { biome: "savanna", x: 6.5, z: 16, r: 4.4, enclave: false, color: 0x16a34a },
      { biome: "savanna", x: -1.5, z: 30, r: 4.8, enclave: false, color: 0x22c55e },
      { biome: "savanna", x: 12.5, z: 33, r: 4.4, enclave: true, color: 0x4ade80 },

      // Wetlands reed patches + Mach slope enclave
      { biome: "wetlands", x: -21, z: 12, r: 4.3, enclave: false, color: 0x14b8a6 },
      { biome: "wetlands", x: -30, z: 3, r: 4.5, enclave: false, color: 0x0d9488 },
      { biome: "wetlands", x: -24, z: 16, r: 3.9, enclave: false, color: 0x2dd4bf },
      { biome: "wetlands", x: -34, z: 23, r: 4.5, enclave: true, color: 0x5eead4 },

      // Crater ash-grass & ember patches + Acro enclave
      { biome: "crater", x: 20, z: 12, r: 4.2, enclave: false, color: 0xd97706 },
      { biome: "crater", x: 29, z: 6, r: 4.4, enclave: false, color: 0xea580c },
      { biome: "crater", x: 25, z: 17, r: 4.0, enclave: false, color: 0xf59e0b },
      { biome: "crater", x: 35, z: -6.5, r: 4.3, enclave: true, color: 0xfb923c },

      // Lagoon sea-kelp & coral-tuft patches + Mach enclave
      { biome: "lagoon", x: -18, z: -24, r: 4.4, enclave: false, color: 0x06b6d4 },
      { biome: "lagoon", x: -28, z: -16, r: 4.3, enclave: false, color: 0x22d3ee },
      { biome: "lagoon", x: -23, z: -28, r: 4.3, enclave: false, color: 0x38bdf8 },
      { biome: "lagoon", x: -33.5, z: -33.5, r: 4.4, enclave: true, color: 0x67e8f9 },

      // Ruins silver-fern & rune-tuft patches + Acro & Mach enclaves
      { biome: "ruins", x: 16, z: -20, r: 4.2, enclave: false, color: 0x818cf8 },
      { biome: "ruins", x: 25, z: -18, r: 4.3, enclave: false, color: 0xa78bfa },
      { biome: "ruins", x: 22, z: -28, r: 4.2, enclave: false, color: 0x60a5fa },
      { biome: "ruins", x: 15, z: -35.5, r: 4.3, enclave: true, color: 0xc084fc },
      { biome: "ruins", x: 31, z: -35, r: 4.5, enclave: true, color: 0xe879f9 }
    ];
    this.encounterZones = patches;

    // Build 4,400 wind-animated & player-parting 3D grass/foliage blades in ONE draw call via InstancedMesh!
    const bladeCount = 4400;
    const bladeGeo = new THREE.ConeGeometry(0.14, 0.92, 4);
    bladeGeo.translate(0, 0.46, 0);

    const bladeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.72,
      metalness: 0.05
    });

    bladeMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = this.shaderUniforms.uTime;
      shader.uniforms.uPlayerPos = this.shaderUniforms.uPlayerPos;
      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          `#include <common>
           uniform float uTime;
           uniform vec3 uPlayerPos;`
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
           vec4 wp = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
           float tip = clamp(position.y / 0.92, 0.0, 1.0);
           float wind = sin(uTime * 2.6 + wp.x * 0.55 + wp.z * 0.45) * 0.18 * tip;
           transformed.x += wind;
           transformed.z += cos(uTime * 2.1 + wp.z * 0.6) * 0.10 * tip;
           vec2 diff = wp.xz - uPlayerPos.xz;
           float dist = length(diff);
           if (dist < 1.85 && dist > 0.001) {
             float push = (1.0 - dist / 1.85) * 0.62 * tip;
             vec2 dir = diff / dist;
             transformed.x += dir.x * push;
             transformed.z += dir.y * push;
             transformed.y -= push * 0.25;
           }`
        );
    };

    const instGrass = new THREE.InstancedMesh(bladeGeo, bladeMat, bladeCount);
    instGrass.castShadow = false;
    instGrass.receiveShadow = true;

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    let idx = 0;
    const perPatch = Math.floor(bladeCount / patches.length);

    for (const p of patches) {
      for (let j = 0; j < perPatch && idx < bladeCount; j += 1) {
        const ang = (j * 2.399963) % (Math.PI * 2);
        const rad = Math.sqrt((j + 0.5) / perPatch) * p.r;
        const gx = p.x + Math.cos(ang) * rad + Math.sin(j * 7.1) * 0.22;
        const gz = p.z + Math.sin(ang) * rad + Math.cos(j * 5.3) * 0.22;
        const gy = getTerrainHeight(gx, gz);

        dummy.position.set(gx, gy - 0.03, gz);
        dummy.rotation.set(0, (j * 1.7) % (Math.PI * 2), 0);
        const sc = 0.78 + ((j * 13) % 10) * 0.05 + (p.enclave ? 0.18 : 0);
        dummy.scale.set(sc, sc, sc);
        dummy.updateMatrix();
        instGrass.setMatrixAt(idx, dummy.matrix);

        color.setHex(p.color);
        color.offsetHSL(((j % 5) - 2) * 0.015, 0, ((j % 7) - 3) * 0.02);
        instGrass.setColorAt(idx, color);
        idx += 1;
      }
    }

    instGrass.count = idx;
    instGrass.instanceMatrix.needsUpdate = true;
    if (instGrass.instanceColor) instGrass.instanceColor.needsUpdate = true;
    this.scene.add(instGrass);
  }

  _buildBiomePropsAndObstacles() {
    const dummy = new THREE.Object3D();

    // 1. Savanna & Wetlands Swaying 3D Trees (Instanced trunks + canopies)
    const treeCoords = [
      [-11, 15], [10, 13], [-13, 32], [8, 28], [-6, 36], [16, 22],
      [-18, 18], [-33, 13], [-28, -3], [-18, -1], [-36, 4], [2, 11]
    ];
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.9 });
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0x2e8b57, roughness: 0.75 });
    const trunkInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.28, 0.42, 2.2, 7), trunkMat, treeCoords.length);
    const canopyInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1.55, 1), canopyMat, treeCoords.length);
    trunkInst.castShadow = true;
    canopyInst.castShadow = true;
    canopyInst.receiveShadow = true;

    treeCoords.forEach(([tx, tz], i) => {
      const ty = getTerrainHeight(tx, tz);
      dummy.position.set(tx, ty + 1.05, tz);
      dummy.rotation.set(0, i * 0.8, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tx, ty + 2.65, tz);
      dummy.scale.set(1.1, 0.92 + (i % 3) * 0.12, 1.1);
      dummy.updateMatrix();
      canopyInst.setMatrixAt(i, dummy.matrix);
    });
    this.scene.add(trunkInst, canopyInst);

    // 2. Wetlands Floating 3D Lotus Pads & Pink Blossoms (InstancedMesh)
    const padCount = 26;
    const padGeo = new THREE.CylinderGeometry(0.75, 0.75, 0.06, 12);
    const padMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.65 });
    const padInst = new THREE.InstancedMesh(padGeo, padMat, padCount);
    const flowerInst = new THREE.InstancedMesh(
      new THREE.ConeGeometry(0.24, 0.32, 6),
      new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0x831843, emissiveIntensity: 0.25 }),
      12
    );
    let fIdx = 0;
    for (let i = 0; i < padCount; i += 1) {
      const ang = i * 2.4;
      const rad = 2.2 + (i % 7) * 1.65;
      const lx = -26 + Math.cos(ang) * rad;
      const lz = 8 + Math.sin(ang) * rad;
      dummy.position.set(lx, -0.10, lz);
      dummy.rotation.set(0, ang, 0);
      const s = 0.7 + (i % 4) * 0.2;
      dummy.scale.set(s, 1, s);
      dummy.updateMatrix();
      padInst.setMatrixAt(i, dummy.matrix);
      if (i % 2 === 0 && fIdx < 12) {
        dummy.position.set(lx, 0.06, lz);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        flowerInst.setMatrixAt(fIdx, dummy.matrix);
        fIdx += 1;
      }
    }
    this.scene.add(padInst, flowerInst);

    // 3. Scorched Obsidian Crater Jagged 3D Basalt Cliffs & Spires (InstancedMesh)
    const basaltSpots = [
      [19, 3, 1.4], [33, 12, 1.9], [36, 4, 2.2], [27, 21, 1.7],
      [38, 17, 2.4], [21, 20, 1.5], [32, -11, 2.0], [39, -5, 2.3]
    ];
    const basaltInst = new THREE.InstancedMesh(
      new THREE.ConeGeometry(1.1, 3.6, 5),
      new THREE.MeshStandardMaterial({ color: 0x1e1b24, roughness: 0.65, metalness: 0.22 }),
      basaltSpots.length
    );
    basaltInst.castShadow = true;
    basaltSpots.forEach(([bx, bz, sc], i) => {
      const by = getTerrainHeight(bx, bz);
      dummy.position.set(bx, by + 1.4 * sc, bz);
      dummy.rotation.set((i % 3 - 1) * 0.12, i * 1.1, ((i + 1) % 3 - 1) * 0.1);
      dummy.scale.set(sc * 0.9, sc, sc * 0.9);
      dummy.updateMatrix();
      basaltInst.setMatrixAt(i, dummy.matrix);
    });
    this.scene.add(basaltInst);

    // 4. Crystal Tide Coral Lagoon 3D Coral Formations & Underwater Light Shafts
    const coralSpots = [
      [-20, -18, 0xf43f5e], [-27, -24, 0xf59e0b], [-22, -31, 0xa855f7],
      [-31, -21, 0xec4899], [-16, -27, 0x22d3ee], [-26, -14, 0xfb7185],
      [-29, -29, 0xfacc15], [-19, -14, 0x34d399]
    ];
    const coralInst = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(0.85, 1),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 }),
      coralSpots.length
    );
    const cTmp = new THREE.Color();
    coralSpots.forEach(([cx, cz, hex], i) => {
      const cy = getTerrainHeight(cx, cz);
      dummy.position.set(cx, cy + 0.45, cz);
      dummy.rotation.set(i * 0.4, i * 0.9, 0);
      dummy.scale.set(1.1, 0.85 + (i % 3) * 0.3, 1.1);
      dummy.updateMatrix();
      coralInst.setMatrixAt(i, dummy.matrix);
      cTmp.setHex(hex);
      coralInst.setColorAt(i, cTmp);
    });
    if (coralInst.instanceColor) coralInst.instanceColor.needsUpdate = true;
    this.scene.add(coralInst);

    // Slanted Underwater Light Shafts in Lagoon
    const shaftMat = new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    [[-23, -21], [-27, -25], [-19, -24]].forEach(([sx, sz]) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(1.9, 6.5, 12, 1, true), shaftMat);
      cone.position.set(sx, 2.6, sz);
      cone.rotation.z = -0.26;
      cone.rotation.x = 0.18;
      this.scene.add(cone);
    });

    // 5. Moonlit Sky Pillar Ruins Weathered 3D Stone Pillars with Glowing Cyan Runic Carvings
    const pillarSpots = [
      [14, -17], [28, -17], [14, -27], [28, -27],
      [20, -23], [24, -31], [34, -24], [11, -33]
    ];
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 });
    const runeMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x06b6d4,
      emissiveIntensity: 2.1,
      roughness: 0.3
    });
    pillarSpots.forEach(([px, pz], idx) => {
      const py = getTerrainHeight(px, pz);
      const h = idx % 3 === 0 ? 4.2 : 2.9;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.68, h, 8), stoneMat);
      col.position.set(px, py + h * 0.5, pz);
      col.castShadow = true;
      col.receiveShadow = true;
      this.scene.add(col);

      const runeBand = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.28, 8), runeMat);
      runeBand.position.set(px, py + h * 0.58, pz);
      this.scene.add(runeBand);
    });

    // 6. Acro Bike 3D White Stepping-Stone Rails
    const railMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45, metalness: 0.1 });
    const railTrimMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.45 });
    for (const r of ACRO_RAILS) {
      const cx = (r.xMin + r.xMax) * 0.5;
      const steps = 7;
      for (let s = 0; s < steps; s += 1) {
        const sz = r.zMin + ((s + 0.5) / steps) * (r.zMax - r.zMin);
        const sy = getTerrainHeight(cx, sz) + 0.58;
        const block = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.28, 0.72), railMat);
        block.position.set(cx, sy, sz);
        block.castShadow = true;
        block.receiveShadow = true;
        this.scene.add(block);

        const trim = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.16), railTrimMat);
        trim.position.set(cx, sy + 0.15, sz);
        this.scene.add(trim);
      }
    }

    // 7. Mach Bike Steep Mud Slope Wooden Rungs / Markers
    const rungMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.9 });
    for (const s of MACH_SLOPES) {
      const cx = (s.xMin + s.xMax) * 0.5;
      for (let k = 0; k < 5; k += 1) {
        const sz = s.zMin + ((k + 0.5) / 5) * (s.zMax - s.zMin);
        const sy = getTerrainHeight(cx, sz) + 0.04;
        const plank = new THREE.Mesh(new THREE.BoxGeometry((s.xMax - s.xMin) * 0.78, 0.08, 0.26), rungMat);
        plank.position.set(cx, sy, sz);
        this.scene.add(plank);
      }
    }

    // 8. Five 3D Pokeblock Feeders (1 per biome) with glowing aroma ring
    const standMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.75 });
    const trayMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.4 });
    for (const spot of FEEDER_SPOTS) {
      const grp = new THREE.Group();
      const fy = getTerrainHeight(spot.x, spot.z);
      grp.position.set(spot.x, fy, spot.z);

      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.95, 8), standMat);
      post.position.y = 0.47;
      post.castShadow = true;
      grp.add(post);

      const tray = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.18, 0.95), trayMat);
      tray.position.y = 0.98;
      tray.castShadow = true;
      grp.add(tray);

      // Colorful 3D Pokeblock cubes inside tray
      [0xef4444, 0x3b82f6, 0xec4899, 0x22c55e].forEach((hex, idx) => {
        const cube = new THREE.Mesh(
          new THREE.BoxGeometry(0.2, 0.2, 0.2),
          new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.35 })
        );
        cube.position.set((idx % 2 === 0 ? -0.2 : 0.2), 1.14, idx < 2 ? -0.2 : 0.2);
        cube.rotation.y = idx * 0.5;
        grp.add(cube);
      });

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(1.1, 1.45, 24),
        new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.35, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.06;
      grp.add(ring);

      this.scene.add(grp);
      this.feederMeshes.push({ spot, group: grp, ring });
    }
  }

  _buildBiomeParticles() {
    const makeSystem = ({ count, center, spread, yMin, yMax, colorHex, size, vy, drift }) => {
      const positions = new Float32Array(count * 3);
      const phases = new Float32Array(count);
      for (let i = 0; i < count; i += 1) {
        positions[i * 3] = center.x + (Math.random() - 0.5) * spread;
        positions[i * 3 + 1] = yMin + Math.random() * (yMax - yMin);
        positions[i * 3 + 2] = center.z + (Math.random() - 0.5) * spread;
        phases[i] = Math.random() * Math.PI * 2;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      const mat = new THREE.PointsMaterial({
        color: colorHex,
        size,
        transparent: true,
        opacity: 0.85,
        depthWrite: false
      });
      const pts = new THREE.Points(geo, mat);
      this.scene.add(pts);
      this.particleSystems.push({ pts, geo, phases, center, spread, yMin, yMax, vy, drift });
    };

    // Savanna: fluttering golden butterflies + drifting white dandelion seeds
    makeSystem({ count: 55, center: { x: 0, z: 20 }, spread: 32, yMin: 0.5, yMax: 3.6, colorHex: 0xfef08a, size: 0.24, vy: 0.08, drift: 0.9 });
    makeSystem({ count: 65, center: { x: 0, z: 20 }, spread: 34, yMin: 0.4, yMax: 4.2, colorHex: 0xffffff, size: 0.15, vy: 0.15, drift: 0.5 });

    // Wetlands: glowing lime-cyan fireflies + bayou mist motes
    makeSystem({ count: 70, center: { x: -26, z: 8 }, spread: 28, yMin: 0.3, yMax: 3.2, colorHex: 0xa3e635, size: 0.24, vy: 0.05, drift: 0.7 });

    // Crater: rising orange ember sparks + falling volcanic ash
    makeSystem({ count: 80, center: { x: 26, z: 8 }, spread: 28, yMin: 0.2, yMax: 5.5, colorHex: 0xff6b2b, size: 0.22, vy: 1.15, drift: 0.45 });
    makeSystem({ count: 60, center: { x: 26, z: 8 }, spread: 28, yMin: 0.5, yMax: 6.0, colorHex: 0x9ca3af, size: 0.16, vy: -0.45, drift: 0.35 });

    // Lagoon: sparkling sea-spray droplets
    makeSystem({ count: 70, center: { x: -24, z: -22 }, spread: 28, yMin: 0.2, yMax: 3.0, colorHex: 0xe0f2fe, size: 0.2, vy: 0.32, drift: 0.65 });

    // Ruins: arcane cyan/violet dust motes + starry night canopy above Ruins
    makeSystem({ count: 85, center: { x: 22, z: -24 }, spread: 30, yMin: 0.4, yMax: 5.5, colorHex: 0x38bdf8, size: 0.22, vy: 0.18, drift: 0.55 });
    makeSystem({ count: 110, center: { x: 22, z: -26 }, spread: 44, yMin: 9.0, yMax: 16.0, colorHex: 0xe2e8f0, size: 0.26, vy: 0.0, drift: 0.05 });
  }

  _buildChibiTrainer(user = {}) {
    const grp = new THREE.Group();
    const isBoy = (user.gender || "girl") === "boy";
    const hairHex = HAIR_HEX_BY_ID[user.equipped_hair] || (isBoy ? 0x1e293b : 0x451a03);
    const outfitId = String(user.equipped_outfit || "");
    const torsoHex = outfitId.includes("crimson")
      ? 0xdc2626
      : outfitId.includes("gold") || user.hasEmperorCrown
        ? 0xd97706
        : isBoy
          ? 0x0284c7
          : 0xdb2777;

    // Grounded contact shadow under trainer
    const shMat = new THREE.MeshBasicMaterial({ color: 0x050814, transparent: true, opacity: 0.42, depthWrite: false });
    const sh = new THREE.Mesh(new THREE.CircleGeometry(0.58, 16), shMat);
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.03;
    grp.add(sh);

    this.trainerRig = new THREE.Group();
    grp.add(this.trainerRig);

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xffdbb5, roughness: 0.65 });
    const torsoMat = new THREE.MeshStandardMaterial({ color: torsoHex, roughness: 0.55 });
    const legMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
    const hairMat = new THREE.MeshStandardMaterial({ color: hairHex, roughness: 0.5 });

    // Legs
    this.leftLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.26, 4, 8), legMat);
    this.leftLeg.position.set(-0.14, 0.28, 0);
    this.leftLeg.castShadow = true;
    this.rightLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.26, 4, 8), legMat);
    this.rightLeg.position.set(0.14, 0.28, 0);
    this.rightLeg.castShadow = true;
    this.trainerRig.add(this.leftLeg, this.rightLeg);

    // Torso & Backpack
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.34, 4, 10), torsoMat);
    torso.position.y = 0.72;
    torso.castShadow = true;
    this.trainerRig.add(torso);

    const pack = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.38, 0.2),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.6 })
    );
    pack.position.set(0, 0.75, 0.22);
    pack.castShadow = true;
    this.trainerRig.add(pack);

    // Optional Cape
    if (user.equipped_accessory && user.equipped_accessory !== "cape_none") {
      const cape = new THREE.Mesh(
        new THREE.PlaneGeometry(0.56, 0.68),
        new THREE.MeshStandardMaterial({ color: 0x7c3aed, side: THREE.DoubleSide, roughness: 0.5 })
      );
      cape.position.set(0, 0.68, 0.31);
      cape.rotation.x = 0.22;
      this.trainerRig.add(cape);
    }

    // Arms
    this.leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.26, 4, 8), skinMat);
    this.leftArm.position.set(-0.33, 0.74, 0);
    this.rightArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.26, 4, 8), skinMat);
    this.rightArm.position.set(0.33, 0.74, 0);
    this.trainerRig.add(this.leftArm, this.rightArm);

    // Chibi Head, Eyes & Hair/Safari Hat
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 12), skinMat);
    head.position.y = 1.24;
    head.castShadow = true;
    this.trainerRig.add(head);

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), eyeMat);
    eyeL.position.set(-0.11, 1.24, -0.31);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.11;
    this.trainerRig.add(eyeL, eyeR);

    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
    hairCap.position.y = 1.26;
    hairCap.castShadow = true;
    this.trainerRig.add(hairCap);

    // Emerald Safari Visor Cap or Golden Emperor Crown
    if (user.hasEmperorCrown) {
      const crown = new THREE.Mesh(
        new THREE.CylinderGeometry(0.26, 0.22, 0.18, 6),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xb45309, emissiveIntensity: 0.4, metalness: 0.65, roughness: 0.25 })
      );
      crown.position.y = 1.62;
      this.trainerRig.add(crown);
    } else {
      const brim = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.06, 0.26),
        new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.5 })
      );
      brim.position.set(0, 1.41, -0.26);
      this.trainerRig.add(brim);
    }

    // 3D Mach Bike & Acro Bike sub-groups attached beneath chibi trainer
    this.bikeGroup = new THREE.Group();
    const wheelGeo = new THREE.TorusGeometry(0.24, 0.06, 8, 16);
    wheelGeo.rotateY(Math.PI / 2);
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 });
    this.frontWheel = new THREE.Mesh(wheelGeo, tireMat);
    this.frontWheel.position.set(0, 0.26, -0.44);
    this.rearWheel = new THREE.Mesh(wheelGeo, tireMat);
    this.rearWheel.position.set(0, 0.26, 0.44);

    this.bikeFrameMat = new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.45, roughness: 0.35 });
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.92, 8), this.bikeFrameMat);
    bar.rotation.x = Math.PI / 2;
    bar.position.set(0, 0.42, 0);

    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.56, 8), this.bikeFrameMat);
    handle.rotation.z = Math.PI / 2;
    handle.position.set(0, 0.68, -0.36);

    this.bikeGroup.add(this.frontWheel, this.rearWheel, bar, handle);
    this.trainerRig.add(this.bikeGroup);

    this.trainerGroup = grp;
    this.scene.add(this.trainerGroup);
    this._syncBikeVisibility();
  }

  _syncBikeVisibility() {
    if (!this.bikeGroup) return;
    const mode = this.player.bikeMode;
    this.bikeGroup.visible = mode !== "foot";
    if (mode === "mach") {
      this.bikeFrameMat.color.setHex(0xef4444); // Crimson Mach Bike
    } else if (mode === "acro") {
      this.bikeFrameMat.color.setHex(0x22d3ee); // Cyan-Lime Acro Stunt Bike
    }
  }

  _emitHint(msg) {
    if (this.hintCooldown <= 0) {
      this.hintCooldown = 1.8;
      this.onHintMessage(msg);
    }
  }

  _canMoveTo(nx, nz) {
    if (nx < -WORLD_HALF || nx > WORLD_HALF || nz < -WORLD_HALF || nz > WORLD_HALF) {
      return false;
    }

    // Check Acro Bike White Stepping-Stone Rails: require Acro Bike!
    for (const r of ACRO_RAILS) {
      if (nx >= r.xMin && nx <= r.xMax && nz >= r.zMin && nz <= r.zMax) {
        if (this.player.bikeMode !== "acro") {
          this._emitHint("White Stepping-Stone Rail! Press [B] or Bike button for ACRO BIKE to cross!");
          return false;
        }
      }
    }

    // Check Mach Bike Steep Mud / Sandbar Slopes: require Mach Bike while climbing up!
    for (const s of MACH_SLOPES) {
      if (nx >= s.xMin && nx <= s.xMax && nz >= s.zMin && nz <= s.zMax) {
        const climbingUp = s.climbDirZ > 0 ? nz > this.player.z : nz < this.player.z;
        if (climbingUp && this.player.bikeMode !== "mach") {
          this._emitHint("Steep Mud Slope! Switch to MACH BIKE [B] for turbo speed to climb!");
          return false;
        }
      }
    }

    return true;
  }

  _syncTrainerTransform(dt, isMoving = false, speedRatio = 1) {
    if (!this.trainerGroup) return;
    const onBike = this.player.bikeMode !== "foot";
    this.trainerGroup.position.set(this.player.x, this.player.y, this.player.z);
    this.trainerGroup.rotation.y = this.player.facingYaw;

    // Acro wheelie pitch tilt
    if (this.player.bikeMode === "acro") {
      const targetWheelie = !this.player.onGround || isMoving ? 0.28 : 0.14;
      this.player.wheelieAmount += (targetWheelie - this.player.wheelieAmount) * Math.min(1, dt * 10);
    } else {
      this.player.wheelieAmount *= Math.max(0, 1 - dt * 10);
    }
    this.trainerRig.rotation.x = this.player.wheelieAmount;
    this.trainerRig.position.y = onBike ? 0.14 : 0;

    if (isMoving) {
      this.player.walkCycle += dt * (onBike ? 15 * speedRatio : 10);
      const sw = Math.sin(this.player.walkCycle);
      this.leftLeg.rotation.x = sw * (onBike ? 0.55 : 0.65);
      this.rightLeg.rotation.x = -sw * (onBike ? 0.55 : 0.65);
      this.leftArm.rotation.x = onBike ? -0.45 : -sw * 0.55;
      this.rightArm.rotation.x = onBike ? -0.45 : sw * 0.55;
      if (onBike) {
        this.frontWheel.rotation.x -= dt * 14 * speedRatio;
        this.rearWheel.rotation.x -= dt * 14 * speedRatio;
      }
    } else {
      this.leftLeg.rotation.x *= 0.85;
      this.rightLeg.rotation.x *= 0.85;
      this.leftArm.rotation.x = onBike ? -0.45 : this.leftArm.rotation.x * 0.85;
      this.rightArm.rotation.x = onBike ? -0.45 : this.rightArm.rotation.x * 0.85;
    }
  }

  _checkStepAndEncounter(distMoved) {
    this.player.stepAccumDist += distMoved;
    if (this.player.stepAccumDist < 1.65) return;
    this.player.stepAccumDist -= 1.65;

    this.stepsLeft = Math.max(0, this.stepsLeft - 1);
    if (this.feederStepsLeft > 0) {
      this.feederStepsLeft = Math.max(0, this.feederStepsLeft - 1);
      if (this.feederStepsLeft === 0) {
        this.activeFeederBiome = null;
      }
    }

    // Check if standing inside an encounter tall-grass / coral / rune patch
    let hitZone = null;
    for (const z of this.encounterZones) {
      if (Math.hypot(this.player.x - z.x, this.player.z - z.z) <= z.r) {
        hitZone = z;
        break;
      }
    }

    if (hitZone) {
      this.audio?.playGrassRustle();
    } else if (this.player.bikeMode === "foot") {
      this.audio?.playStep();
    }

    this.onStepChanged({
      stepsLeft: this.stepsLeft,
      feederStepsLeft: this.feederStepsLeft,
      activeFeederBiome: this.activeFeederBiome
    });

    if (this.stepsLeft <= 0) return;

    if (this.player.encounterGraceSteps > 0) {
      this.player.encounterGraceSteps -= 1;
      return;
    }

    if (hitZone) {
      const enclaveStatus = isInsideBikeEnclave(this.player.x, this.player.z);
      const isEnclave = Boolean(hitZone.enclave || enclaveStatus.enclave);
      const feederActive = this.feederStepsLeft > 0;
      const encounterChance = isEnclave ? 0.34 : feederActive ? 0.28 : 0.22;
      if (Math.random() < encounterChance) {
        this.player.encounterGraceSteps = 4;
        this.onEncounterTriggered({
          biome: hitZone.biome,
          isEnclave,
          feederActive
        });
      }
    }
  }

  update(dtSec) {
    const dt = Math.min(0.05, Math.max(0.001, dtSec));
    this.shaderUniforms.uTime.value += dt;
    if (this.hintCooldown > 0) this.hintCooldown = Math.max(0, this.hintCooldown - dt);

    // 1. Player Movement (when actively exploring)
    let moveX = this.joystickVec.x;
    let moveZ = this.joystickVec.y;
    if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) moveZ -= 1;
    if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) moveZ += 1;
    if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) moveX -= 1;
    if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) moveX += 1;

    let isMoving = false;
    const speedMult =
      this.player.bikeMode === "mach" ? 1.88 : this.player.bikeMode === "acro" ? 1.28 : 1.0;

    if (this.expeditionActive && !this.inBattle && this.stepsLeft > 0) {
      const mag = Math.hypot(moveX, moveZ);
      if (mag > 0.08) {
        isMoving = true;
        const nxDir = moveX / Math.max(1, mag);
        const nzDir = moveZ / Math.max(1, mag);
        const baseSpeed = 6.2 * speedMult;
        const candX = this.player.x + nxDir * baseSpeed * dt;
        const candZ = this.player.z + nzDir * baseSpeed * dt;

        let prevX = this.player.x;
        let prevZ = this.player.z;
        if (this._canMoveTo(candX, candZ)) {
          this.player.x = candX;
          this.player.z = candZ;
        } else if (this._canMoveTo(candX, this.player.z)) {
          this.player.x = candX;
        } else if (this._canMoveTo(this.player.x, candZ)) {
          this.player.z = candZ;
        }

        // Smooth yaw turn toward travel vector
        const targetYaw = Math.atan2(-nxDir, -nzDir);
        let diff = targetYaw - this.player.facingYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.player.facingYaw += diff * Math.min(1, dt * 14);

        const moved = Math.hypot(this.player.x - prevX, this.player.z - prevZ);
        if (moved > 0.0001) {
          this._checkStepAndEncounter(moved);
        }
      }
    }

    // Vertical hop & terrain snap (keep player elevated smoothly on Acro white rails too!)
    let groundY = getTerrainHeight(this.player.x, this.player.z);
    for (const r of ACRO_RAILS) {
      if (this.player.x >= r.xMin && this.player.x <= r.xMax && this.player.z >= r.zMin && this.player.z <= r.zMax) {
        groundY += 0.72;
      }
    }

    if (!this.player.onGround || this.player.y > groundY + 0.02) {
      this.player.vy -= 18.5 * dt;
      this.player.y += this.player.vy * dt;
      if (this.player.y <= groundY) {
        this.player.y = groundY;
        this.player.vy = 0;
        this.player.onGround = true;
      }
    } else {
      this.player.y = groundY;
    }

    this.shaderUniforms.uPlayerPos.value.set(this.player.x, this.player.y, this.player.z);
    this._syncTrainerTransform(dt, isMoving, speedMult);

    // 2. Biome Detection & Smooth Lighting / Fog / Sky Transitions
    const detectedBiome = getBiomeAtPosition(this.player.x, this.player.z);
    if (detectedBiome !== this.currentBiome) {
      this.currentBiome = detectedBiome;
      this.onBiomeChanged(detectedBiome);
    }

    const bMeta = SAFARI_BIOME_BY_ID[this.currentBiome] || SAFARI_BIOME_BY_ID.savanna;
    const blend = 1 - Math.exp(-3.2 * dt);
    this.skyColor.lerp(new THREE.Color(bMeta.skyHex), blend);
    this.fog.color.lerp(new THREE.Color(bMeta.fogHex), blend);
    this.fog.density += (bMeta.fogDensity - this.fog.density) * blend;
    this.dirLight.color.lerp(new THREE.Color(bMeta.sunHex), blend);
    const targetSunInt = this.currentBiome === "ruins" ? 1.05 : this.currentBiome === "crater" ? 1.25 : 1.55;
    this.dirLight.intensity += (targetSunInt - this.dirLight.intensity) * blend;

    // 3. Pulse Crater Magma PointLights & Pokeblock Feeder Aroma Rings
    const t = this.shaderUniforms.uTime.value;
    for (const ml of this.magmaLights) {
      ml.light.intensity = ml.baseIntensity + Math.sin(t * 4.2 + ml.phase) * 0.55;
    }
    if (this.magmaMat) {
      this.magmaMat.emissiveIntensity = 1.9 + Math.sin(t * 3.5) * 0.45;
    }
    for (const fm of this.feederMeshes) {
      const isActive = this.feederStepsLeft > 0 && this.activeFeederBiome === fm.spot.biome;
      const sc = isActive ? 1.35 + Math.sin(t * 4) * 0.2 : 1.0;
      fm.ring.scale.set(sc, sc, 1);
      fm.ring.material.opacity = isActive ? 0.78 : 0.3;
    }

    // 4. Update 3D Particle Systems across all 5 Biomes
    for (const ps of this.particleSystems) {
      const arr = ps.geo.attributes.position.array;
      for (let i = 0; i < ps.phases.length; i += 1) {
        const i3 = i * 3;
        const ph = ps.phases[i];
        arr[i3] += Math.sin(t * 1.4 + ph) * ps.drift * dt;
        arr[i3 + 1] += ps.vy * dt + Math.cos(t * 1.9 + ph) * 0.08 * dt;
        arr[i3 + 2] += Math.cos(t * 1.3 + ph) * ps.drift * dt;
        if (arr[i3 + 1] > ps.yMax) arr[i3 + 1] = ps.yMin;
        if (arr[i3 + 1] < ps.yMin) arr[i3 + 1] = ps.yMax;
      }
      ps.geo.attributes.position.needsUpdate = true;
    }

    // 5. Fixed Single-Angle Overhead Camera Smooth Damped Follow & Encounter Zoom
    if (this.battleFocusPoint) {
      this.cameraDesiredFocus.copy(this.battleFocusPoint);
    } else {
      this.cameraDesiredFocus.set(this.player.x, this.player.y + 0.65, this.player.z);
    }
    const camLerp = 1 - Math.exp(-7.2 * dt);
    this.cameraFocus.lerp(this.cameraDesiredFocus, camLerp);
    this.cameraZoom += (this.cameraTargetZoom - this.cameraZoom) * (1 - Math.exp(-5.8 * dt));
    this._applyFixedOverheadCamera();

    // Keep Directional Sun/Moon Shadow Frustum tightly centered around active camera focus
    this.dirLight.target.position.copy(this.cameraFocus);
    this.dirLight.position.set(
      this.cameraFocus.x + 13,
      this.cameraFocus.y + 24,
      this.cameraFocus.z + 11
    );
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.renderer.dispose();
  }
}
