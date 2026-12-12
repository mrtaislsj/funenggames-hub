// HD-2D 3D Diorama Renderer & EffectComposer World Orchestrator for DEFEND!
// - Single-angle ~52 deg overhead tabletop camera (non-rotating, aspect-adaptive for iPads & desktops)
// - Spring-damped inspection zoom on build pads/relic pedestals & Boss arrival dolly zoom
// - EffectComposer: RenderPass -> selective UnrealBloomPass -> OutputPass -> Diorama Tilt-Shift + Grade ShaderPass
// - Automatic 3-tier FPS monitor (high / medium / low) + document.hidden pause
// - THREE.InstancedMesh for foliage, pebbles, contact AO discs, projectiles, and bouncing gears/springs/stars
// Strictly ZERO Emojis and ZERO SVG.

import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import {
  generateMapProps,
  getMapById,
  getMapHeight,
  getMapSplatWeights,
  MAP_HALF_X,
  MAP_HALF_Z,
  WATER_LEVEL
} from "./defend-maps.js";
import {
  configureDefendTextureQuality,
  createDefendMagmaMaterial,
  createDefendTerrainMaterial,
  createDefendWaterMaterial,
  createLightShaftMaterial,
  getContactShadowTexture,
  getDefendTerrainTextureArrays
} from "./defend-textures.js";
import {
  buildBridgeMesh,
  buildBuildPadMesh,
  buildClassCitadel,
  buildClockworkKnightMesh,
  buildDefendItemModel,
  buildInvaderMesh,
  buildParachuteKnightMesh,
  buildRelicPedestalMesh,
  buildSpawnGate,
  buildWindmillMesh,
  createDefendMaterialBank,
  createDressingGeometries
} from "./defend-models.js";

const QUALITY_TIERS = {
  high: { id: "high", composer: true, bloom: true, dprCap: 2, shadowMap: 2048, samples: 4, tiltShift: true, shafts: true },
  medium: { id: "medium", composer: true, bloom: true, dprCap: 1.5, shadowMap: 1024, samples: 0, tiltShift: true, shafts: true },
  low: { id: "low", composer: false, bloom: false, dprCap: 1.25, shadowMap: 1024, samples: 0, tiltShift: false, shafts: false }
};
const TIER_ORDER = ["high", "medium", "low"];

function guessInitialTier() {
  if (typeof navigator === "undefined") return "medium";
  const touch = (navigator.maxTouchPoints || 0) > 1;
  const ua = navigator.userAgent || "";
  const mobile = /iPad|iPhone|Android|Mobile/i.test(ua) || (touch && /Macintosh/i.test(ua));
  const cores = navigator.hardwareConcurrency || 4;
  if (mobile) return cores >= 6 ? "medium" : "low";
  return cores >= 4 ? "high" : "medium";
}

const DioramaTiltShiftShader = {
  uniforms: {
    tDiffuse: { value: null },
    uResolution: { value: new THREE.Vector2(1, 1) },
    uFocusY: { value: 0.5 },
    uBand: { value: 0.22 },
    uBlur: { value: 4.5 },
    uVignette: { value: 0.48 },
    uSaturation: { value: 1.1 },
    uLift: { value: new THREE.Vector3(0.01, 0.01, 0.02) },
    uGain: { value: new THREE.Vector3(1.03, 1.0, 0.97) },
    uTiltOn: { value: 1.0 }
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    uniform float uFocusY;
    uniform float uBand;
    uniform float uBlur;
    uniform float uVignette;
    uniform float uSaturation;
    uniform vec3 uLift;
    uniform vec3 uGain;
    uniform float uTiltOn;
    varying vec2 vUv;
    void main() {
      float dist = abs(vUv.y - uFocusY);
      float amt = smoothstep(uBand, uBand + 0.28, dist) * uBlur * uTiltOn;
      vec3 col;
      if (amt < 0.05) {
        col = texture2D(tDiffuse, vUv).rgb;
      } else {
        vec3 acc = vec3(0.0);
        for (int i = 0; i < 12; i++) {
          float fi = float(i);
          float r = sqrt((fi + 0.5) / 12.0);
          float a = fi * 2.39996;
          vec2 off = vec2(cos(a), sin(a)) * r * amt / uResolution;
          acc += texture2D(tDiffuse, vUv + off).rgb;
        }
        col = acc / 12.0;
      }
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(l), col, uSaturation);
      col = col * uGain + uLift * (1.0 - col);
      col += mix(vec3(-0.005, 0.0, 0.012), vec3(0.012, 0.006, -0.009), smoothstep(0.2, 0.8, l));
      vec2 q = (vUv - 0.5) * vec2(1.0, 1.12);
      col *= clamp(1.0 - dot(q, q) * uVignette, 0.0, 1.0);
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }`
};

const _mat4 = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();

export class Defend3DWorld {
  constructor({ canvas, onSelectSlot = null, onHoverSlot = null } = {}) {
    this.canvas = canvas;
    this.onSelectSlot = onSelectSlot || (() => {});
    this.onHoverSlot = onHoverSlot || (() => {});

    this.tierId = guessInitialTier();
    this.tier = QUALITY_TIERS[this.tierId];

    // 1. Renderer
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1, this.tier.dprCap, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    configureDefendTextureQuality({
      anisotropy: Math.min(8, this.renderer.capabilities.getMaxAnisotropy()),
      terrainSize: 256
    });

    // 2. Scene & Locked ~52 deg Tabletop Diorama Camera
    this.scene = new THREE.Scene();
    this.fog = new THREE.FogExp2(0xbfe7ff, 0.0085);
    this.scene.fog = this.fog;
    this.scene.background = this.fog.color;

    this.camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.5, 160);
    // atan2(25.6, 20.0) = 52.00 deg overhead tabletop wargame pitch
    this.baseCamOffset = new THREE.Vector3(0, 25.6, 20.0);
    this.camFocus = new THREE.Vector3(0, 0.3, 0);
    this.camTargetFocus = new THREE.Vector3(0, 0.3, 0);
    this.camZoom = 1.0;
    this.camTargetZoom = 1.0;
    this.camShake = 0;
    this.bossDollyTimer = 0;
    this.bossFocusPos = new THREE.Vector3();

    // 3. Lights
    this.hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x2e6437, 0.85);
    this.scene.add(this.hemiLight);
    this.dirLight = new THREE.DirectionalLight(0xfff4cf, 1.65);
    this.dirLight.position.set(16, 28, 14);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.set(this.tier.shadowMap, this.tier.shadowMap);
    this.dirLight.shadow.camera.near = 4;
    this.dirLight.shadow.camera.far = 75;
    this.dirLight.shadow.camera.left = -22;
    this.dirLight.shadow.camera.right = 22;
    this.dirLight.shadow.camera.top = 18;
    this.dirLight.shadow.camera.bottom = -18;
    this.dirLight.shadow.bias = -0.0005;
    this.dirLight.shadow.normalBias = 0.03;
    this.scene.add(this.dirLight);
    this.scene.add(this.dirLight.target);

    this.pointLights = [];
    for (let i = 0; i < 4; i += 1) {
      const pl = new THREE.PointLight(0xfff3c4, 0, 7, 2);
      this.scene.add(pl);
      this.pointLights.push(pl);
    }

    // Shared GLSL uniforms
    this.sharedUniforms = {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(16, 28, 14).normalize() },
      uSunColor: { value: new THREE.Color(0xfff4cf) },
      uSkyColor: { value: new THREE.Color(0x9cd8ff) }
    };

    this.bank = createDefendMaterialBank(this.sharedUniforms);
    this.dressGeos = createDressingGeometries();
    this.contactTex = getContactShadowTexture();

    // Scene containers
    this.mapGroup = new THREE.Group();
    this.scene.add(this.mapGroup);
    this.structureGroup = new THREE.Group();
    this.scene.add(this.structureGroup);
    this.entityGroup = new THREE.Group();
    this.scene.add(this.entityGroup);
    this.vfxGroup = new THREE.Group();
    this.scene.add(this.vfxGroup);

    // Dynamic state caches
    this.map = null;
    this.selectedSlotId = null;
    this.padMeshes = new Map();
    this.pedestalMeshes = new Map();
    this.pickables = [];
    this.windmills = [];
    this.spawnGates = [];
    this.citadelMesh = null;
    this.lightShafts = [];

    this.builtMap = new Map(); // slotId -> { key, mesh }
    this.invaderMeshes = new Map();
    this.knightMeshes = new Map();
    this.parachutes = [];
    this.debris = [];
    this.bolts = [];
    this.rings = [];
    this.starfalls = [];

    // Instanced pools for projectiles, gears, springs, stars & contact shadows
    this._initInstancedPools();

    // Post-FX composer
    this.width = 800;
    this.height = 450;
    this.composer = null;
    this.bloom = null;
    this.dioramaPass = null;
    this.sampleStart = 0;
    this.sampleFrames = 0;
    this.warmupUntil = 0;
    this.tierLocked = false;
    this._applyQualityTier(true);

    // Raycaster & pointer listeners
    this.raycaster = new THREE.Raycaster();
    this.pointerNdc = new THREE.Vector2();
    this._bindPointerEvents();
  }

  _initInstancedPools() {
    const bubbleMat = new THREE.MeshPhysicalMaterial({
      color: 0x67e8f9,
      roughness: 0.08,
      metalness: 0.1,
      transparent: true,
      opacity: 0.78,
      emissive: new THREE.Color(0x22d3ee),
      emissiveIntensity: 0.6
    });
    this.bubbleInst = new THREE.InstancedMesh(this.dressGeos.bubble, bubbleMat, 80);
    this.bubbleInst.count = 0;
    this.bubbleInst.frustumCulled = false;
    this.scene.add(this.bubbleInst);

    this.acornInst = new THREE.InstancedMesh(this.dressGeos.acorn, this.bank.brass, 60);
    this.acornInst.count = 0;
    this.acornInst.frustumCulled = false;
    this.scene.add(this.acornInst);

    this.gearInst = new THREE.InstancedMesh(this.dressGeos.gear, this.bank.brass, 160);
    this.gearInst.count = 0;
    this.gearInst.frustumCulled = false;
    this.scene.add(this.gearInst);

    this.springInst = new THREE.InstancedMesh(this.dressGeos.spring, this.bank.iron, 120);
    this.springInst.count = 0;
    this.springInst.frustumCulled = false;
    this.scene.add(this.springInst);

    const starMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: new THREE.Color(0xfacc15),
      emissiveIntensity: 1.6,
      roughness: 0.25
    });
    this.starInst = new THREE.InstancedMesh(this.dressGeos.star, starMat, 160);
    this.starInst.count = 0;
    this.starInst.frustumCulled = false;
    this.scene.add(this.starInst);

    const aoGeo = new THREE.PlaneGeometry(1.1, 1.1);
    aoGeo.rotateX(-Math.PI / 2);
    const aoMat = new THREE.MeshBasicMaterial({
      map: this.contactTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.72
    });
    this.aoInst = new THREE.InstancedMesh(aoGeo, aoMat, 220);
    this.aoInst.count = 0;
    this.aoInst.frustumCulled = false;
    this.scene.add(this.aoInst);
    this.staticAoMatrices = [];
  }

  _bindPointerEvents() {
    const getHitSlot = (evt) => {
      const rect = this.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      this.pointerNdc.x = ((evt.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNdc.y = -((evt.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointerNdc, this.camera);
      const hits = this.raycaster.intersectObjects(this.pickables, false);
      return hits.length > 0 ? hits[0].object.userData.slotId : null;
    };

    this._onPointerDown = (evt) => {
      const slotId = getHitSlot(evt);
      this.onSelectSlot(slotId);
    };
    this._onPointerMove = (evt) => {
      const slotId = getHitSlot(evt);
      this.canvas.style.cursor = slotId ? "pointer" : "default";
      this.onHoverSlot(slotId);
    };
    this.canvas.addEventListener("pointerdown", this._onPointerDown);
    this.canvas.addEventListener("pointermove", this._onPointerMove);
  }

  _disposeComposer() {
    if (!this.composer) return;
    for (const p of this.composer.passes) p.dispose?.();
    this.composer.renderTarget1?.dispose();
    this.composer.renderTarget2?.dispose();
    this.composer = null;
    this.bloom = null;
    this.dioramaPass = null;
  }

  _buildComposer() {
    this._disposeComposer();
    const pr = this.renderer.getPixelRatio();
    const rt = new THREE.WebGLRenderTarget(Math.max(1, this.width * pr), Math.max(1, this.height * pr), {
      type: THREE.HalfFloatType,
      samples: this.tier.samples
    });
    this.composer = new EffectComposer(this.renderer, rt);
    this.composer.setPixelRatio(pr);
    this.composer.setSize(this.width, this.height);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    if (this.tier.bloom) {
      this.bloom = new UnrealBloomPass(new THREE.Vector2(this.width, this.height), 0.58, 0.42, 1.42);
      this.composer.addPass(this.bloom);
    }
    this.composer.addPass(new OutputPass());
    this.dioramaPass = new ShaderPass(DioramaTiltShiftShader);
    this.dioramaPass.uniforms.uTiltOn.value = this.tier.tiltShift ? 1 : 0;
    this.composer.addPass(this.dioramaPass);
    this._syncDioramaRes();
  }

  _syncDioramaRes() {
    if (!this.dioramaPass) return;
    const pr = this.renderer.getPixelRatio();
    this.dioramaPass.uniforms.uResolution.value.set(this.width * pr, this.height * pr);
  }

  _applyQualityTier(initial = false) {
    const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
    this.renderer.setPixelRatio(Math.min(dpr, this.tier.dprCap, 2));
    this.renderer.setSize(this.width, this.height, false);
    if (this.dirLight.shadow.mapSize.x !== this.tier.shadowMap) {
      this.dirLight.shadow.mapSize.set(this.tier.shadowMap, this.tier.shadowMap);
      if (this.dirLight.shadow.map) {
        this.dirLight.shadow.map.dispose();
        this.dirLight.shadow.map = null;
      }
    }
    if (this.tier.composer) this._buildComposer();
    else this._disposeComposer();
    for (const s of this.lightShafts) s.visible = this.tier.shafts;
    this.warmupUntil = performance.now() + 1800;
    this.sampleStart = 0;
    this.sampleFrames = 0;
    if (!initial && this.map) {
      // Keep running smoothly
    }
  }

  _stepDownTier() {
    const idx = TIER_ORDER.indexOf(this.tierId);
    if (idx >= TIER_ORDER.length - 1) {
      this.tierLocked = true;
      return;
    }
    this.tierId = TIER_ORDER[idx + 1];
    this.tier = QUALITY_TIERS[this.tierId];
    this._applyQualityTier(false);
  }

  _monitorFps(now) {
    if (this.tierLocked || now < this.warmupUntil || document.hidden) {
      if (document.hidden) this.sampleStart = 0;
      return;
    }
    if (!this.sampleStart) {
      this.sampleStart = now;
      this.sampleFrames = 0;
      return;
    }
    this.sampleFrames += 1;
    const elapsed = now - this.sampleStart;
    if (elapsed >= 3000) {
      const fps = (this.sampleFrames * 1000) / elapsed;
      if (fps < 48) {
        this._stepDownTier();
      } else {
        this.tierLocked = true;
      }
    }
  }

  setSize(w, h) {
    this.width = Math.max(240, w);
    this.height = Math.max(180, h);
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.width, this.height, false);
    if (this.composer) {
      this.composer.setPixelRatio(this.renderer.getPixelRatio());
      this.composer.setSize(this.width, this.height);
    }
    this._syncDioramaRes();
  }

  _clearGroup(group) {
    while (group.children.length > 0) {
      const ch = group.children.pop();
      ch.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose?.();
      });
    }
  }

  loadMap(mapId, className = "4A") {
    this.map = getMapById(mapId);
    const map = this.map;
    this._clearGroup(this.mapGroup);
    this._clearGroup(this.structureGroup);
    this._clearGroup(this.entityGroup);
    this._clearGroup(this.vfxGroup);
    this.padMeshes.clear();
    this.pedestalMeshes.clear();
    this.builtMap.clear();
    this.invaderMeshes.clear();
    this.knightMeshes.clear();
    this.pickables = [];
    this.windmills = [];
    this.spawnGates = [];
    this.lightShafts = [];
    this.staticAoMatrices = [];

    // Update atmosphere & lighting
    this.fog.color.setHex(map.fogHex);
    this.fog.density = map.fogDensity;
    this.scene.background = this.fog.color;
    this.hemiLight.color.setHex(map.hemiSky);
    this.hemiLight.groundColor.setHex(map.hemiGround);
    this.hemiLight.intensity = map.isNight ? 0.65 : 0.88;
    this.dirLight.color.setHex(map.sunColor);
    this.dirLight.intensity = map.isNight ? 1.05 : 1.68;
    this.sharedUniforms.uSunColor.value.setHex(map.sunColor);
    this.sharedUniforms.uSkyColor.value.setHex(map.skyHex);

    // 1. Sculpted Multi-Tier Terrain Mesh
    const segX = this.tierId === "low" ? 96 : 136;
    const segZ = this.tierId === "low" ? 68 : 96;
    const w = MAP_HALF_X * 2 + 4;
    const d = MAP_HALF_Z * 2 + 4;
    const geo = new THREE.PlaneGeometry(w, d, segX, segZ);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const sa = new Float32Array(pos.count * 4);
    const sb = new Float32Array(pos.count * 4);
    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, getMapHeight(map.id, x, z));
      const sw = getMapSplatWeights(map.id, x, z);
      sa[i * 4] = sw[0];
      sa[i * 4 + 1] = sw[1];
      sa[i * 4 + 2] = sw[2];
      sa[i * 4 + 3] = sw[3];
      sb[i * 4] = sw[4];
      sb[i * 4 + 1] = sw[5];
      sb[i * 4 + 2] = sw[6];
      sb[i * 4 + 3] = sw[7];
    }
    geo.setAttribute("aSplatA", new THREE.BufferAttribute(sa, 4));
    geo.setAttribute("aSplatB", new THREE.BufferAttribute(sb, 4));
    geo.computeVertexNormals();
    geo.computeBoundingSphere();

    const arrays = getDefendTerrainTextureArrays();
    const terrainMat = createDefendTerrainMaterial({
      arrays,
      shared: this.sharedUniforms,
      texScale: 0.44,
      waterLevel: WATER_LEVEL,
      hasWater: map.hasWater
    });
    const terrainMesh = new THREE.Mesh(geo, terrainMat);
    terrainMesh.receiveShadow = true;
    terrainMesh.castShadow = this.tierId !== "low";
    this.mapGroup.add(terrainMesh);

    // Tabletop diorama wooden plinth skirt around the battlefield
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.6, 1.8, d + 0.6),
      this.bank.timber
    );
    plinth.position.y = -1.25;
    plinth.receiveShadow = true;
    this.mapGroup.add(plinth);

    // 2. Custom GLSL Water (Rivers, Moats, Crystal/Bamboo Pools)
    if (map.hasWater) {
      const N = 128;
      const depthData = new Uint8Array(N * N * 4);
      for (let j = 0; j < N; j += 1) {
        for (let i = 0; i < N; i += 1) {
          const wx = -w * 0.5 + ((i + 0.5) / N) * w;
          const wz = -d * 0.5 + ((j + 0.5) / N) * d;
          const dep = Math.max(0, Math.min(1, (WATER_LEVEL - getMapHeight(map.id, wx, wz)) / 1.5));
          const k = (j * N + i) * 4;
          depthData[k] = dep * 255;
          depthData[k + 3] = 255;
        }
      }
      const depthTex = new THREE.DataTexture(depthData, N, N, THREE.RGBAFormat);
      depthTex.magFilter = THREE.LinearFilter;
      depthTex.minFilter = THREE.LinearFilter;
      depthTex.needsUpdate = true;
      const wGeo = new THREE.PlaneGeometry(w, d, 1, 1);
      wGeo.rotateX(-Math.PI / 2);
      const wMat = createDefendWaterMaterial({
        shared: this.sharedUniforms,
        depthTex,
        rect: { x: -w * 0.5, z: -d * 0.5, w, d },
        deepHex: map.theme === "cavern" ? 0x0f5e6e : 0x0a4d5c,
        shallowHex: map.theme === "cavern" ? 0x5eead4 : 0x2dd4bf
      });
      const wMesh = new THREE.Mesh(wGeo, wMat);
      wMesh.position.y = WATER_LEVEL;
      wMesh.renderOrder = 3;
      this.mapGroup.add(wMesh);
    }

    // 3. Magma Fissure Pools (Mount Ember Pass)
    for (const mz of map.magmaZones || []) {
      const mMesh = new THREE.Mesh(new THREE.CircleGeometry(mz.r, 24), createDefendMagmaMaterial(this.sharedUniforms));
      mMesh.rotation.x = -Math.PI / 2;
      mMesh.position.set(mz.x, getMapHeight(map.id, mz.x, mz.z) + 0.1, mz.z);
      this.mapGroup.add(mMesh);
    }

    // 4. Class Citadel, Spawn Gates, Bridges & Windmills
    const citY = getMapHeight(map.id, map.citadel.x, map.citadel.z);
    this.citadelMesh = buildClassCitadel(className || map.className, map.bannerColor, this.sharedUniforms, this.bank);
    this.citadelMesh.position.set(map.citadel.x, citY, map.citadel.z);
    this.mapGroup.add(this.citadelMesh);
    this._pushStaticAo(map.citadel.x, citY + 0.03, map.citadel.z, 3.8);

    for (const sg of map.spawnGates) {
      const gy = getMapHeight(map.id, sg.x, sg.z);
      const gate = buildSpawnGate(this.sharedUniforms, this.bank);
      gate.position.set(sg.x, gy, sg.z);
      this.mapGroup.add(gate);
      this.spawnGates.push(gate);
    }

    for (const br of map.bridges || []) {
      const bMesh = buildBridgeMesh(br, this.bank);
      bMesh.position.set(br.x, 0.05, br.z);
      this.mapGroup.add(bMesh);
    }

    for (const wm of map.windmills || []) {
      const wy = getMapHeight(map.id, wm.x, wm.z);
      const wMesh = buildWindmillMesh(this.bank);
      wMesh.position.set(wm.x, wy, wm.z);
      this.mapGroup.add(wMesh);
      this.windmills.push(wMesh);
      this._pushStaticAo(wm.x, wy + 0.03, wm.z, 1.8);
    }

    // 5. Build Pads & 9 Citadel Relic Pedestals (Raycast Pickable)
    for (const pad of map.pads) {
      const py = getMapHeight(map.id, pad.x, pad.z);
      const pm = buildBuildPadMesh(pad, this.bank);
      pm.position.set(pad.x, py, pad.z);
      this.mapGroup.add(pm);
      this.padMeshes.set(pad.id, pm);

      const hit = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 0.95, 0.8, 10),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hit.position.set(pad.x, py + 0.35, pad.z);
      hit.userData.slotId = pad.id;
      this.mapGroup.add(hit);
      this.pickables.push(hit);
      this._pushStaticAo(pad.x, py + 0.02, pad.z, 1.2);
    }

    for (const ped of map.relicPedestals) {
      const py = getMapHeight(map.id, ped.x, ped.z);
      const pm = buildRelicPedestalMesh(this.bank);
      pm.position.set(ped.x, py, ped.z);
      this.mapGroup.add(pm);
      this.pedestalMeshes.set(ped.id, pm);

      const hit = new THREE.Mesh(
        new THREE.CylinderGeometry(0.7, 0.7, 0.95, 10),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hit.position.set(ped.x, py + 0.45, ped.z);
      hit.userData.slotId = ped.id;
      this.mapGroup.add(hit);
      this.pickables.push(hit);
      this._pushStaticAo(ped.x, py + 0.02, ped.z, 0.9);
    }

    // 6. Instanced World Dressing
    const props = generateMapProps(map.id);
    this._addInstancedProp(this.dressGeos.trunk, this.bank.timber, props.trees, true);
    this._addInstancedProp(this.dressGeos.canopy, this.bank.leaf, props.trees, true);
    for (const t of props.trees) this._pushStaticAo(t.x, t.y + 0.02, t.z, 1.3 * t.scale);
    this._addInstancedProp(this.dressGeos.bamboo, this.bank.bamboo, props.bamboos, true);
    this._addInstancedProp(this.dressGeos.crystal, this.bank.crystal, props.crystals, true);
    this._addInstancedProp(this.dressGeos.ruinCol, this.bank.stone, props.ruins, true);
    this._addInstancedProp(this.dressGeos.boulder, this.bank.stone, props.boulders, true);
    this._addInstancedProp(this.dressGeos.wildflower, this.bank.leaf, props.wildflowers, false);
    this._addInstancedProp(this.dressGeos.pebble, this.bank.stone, props.pebbles, false);
    this._addInstancedProp(this.dressGeos.fence, this.bank.timber, props.fences, true);
    this._addInstancedProp(this.dressGeos.lantern, this.bank.stone, props.lanterns, true);

    // 7. Volumetric Sunbeam / Moonbeam Shafts & Point Lights
    const shaftColor = map.isNight ? 0x818cf8 : 0xfff3c4;
    const shaftMat = createLightShaftMaterial(this.sharedUniforms, shaftColor, map.isNight ? 0.2 : 0.24);
    for (const [sx, sz] of [
      [-6, -3],
      [2, 2],
      [10, -1]
    ]) {
      const sh = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 14), shaftMat);
      sh.position.set(sx, 6.2, sz);
      sh.rotation.z = -0.35;
      sh.rotation.y = 0.25;
      sh.visible = this.tier.shafts;
      this.mapGroup.add(sh);
      this.lightShafts.push(sh);
    }

    // Warm point lights on Citadel, portals, or magma
    const emitters = [
      { x: map.citadel.x - 1.5, y: citY + 2.0, z: map.citadel.z, color: map.bannerHex, intensity: 2.2 },
      { x: map.spawnGates[0].x, y: 1.5, z: map.spawnGates[0].z, color: 0xf43f5e, intensity: 1.8 }
    ];
    if (map.magmaZones?.[0]) {
      emitters.push({ x: map.magmaZones[0].x, y: 0.8, z: map.magmaZones[0].z, color: 0xf97316, intensity: 2.4 });
    } else if (props.crystals?.[0]) {
      emitters.push({ x: props.crystals[0].x, y: 1.2, z: props.crystals[0].z, color: 0x22d3ee, intensity: 2.0 });
    }
    this.pointLights.forEach((pl, i) => {
      const em = emitters[i];
      if (em) {
        pl.position.set(em.x, em.y, em.z);
        pl.color.setHex(em.color);
        pl.intensity = em.intensity;
      } else {
        pl.intensity = 0;
      }
    });

    this.selectSlot(null);
    this._snapCameraImmediate();
  }

  _pushStaticAo(x, y, z, radius = 1.0) {
    _pos.set(x, y, z);
    _quat.identity();
    _scale.set(radius, 1, radius);
    _mat4.compose(_pos, _quat, _scale);
    this.staticAoMatrices.push(_mat4.clone());
  }

  _addInstancedProp(geo, mat, list, castShadow) {
    if (!list || list.length === 0) return;
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    im.castShadow = castShadow;
    im.receiveShadow = true;
    for (let i = 0; i < list.length; i += 1) {
      const it = list[i];
      const s = it.scale || 1;
      _pos.set(it.x, it.y, it.z);
      _euler.set(0, it.rotY || 0, 0);
      _quat.setFromEuler(_euler);
      _scale.set(s, s, s);
      _mat4.compose(_pos, _quat, _scale);
      im.setMatrixAt(i, _mat4);
    }
    im.instanceMatrix.needsUpdate = true;
    this.mapGroup.add(im);
  }

  selectSlot(slotId) {
    this.selectedSlotId = slotId;
    if (!this.map) return;

    if (!slotId) {
      this.camTargetFocus.set(0, 0.3, 0);
      this.camTargetZoom = 1.0;
    } else {
      const slot = this.map.padsById[slotId] || this.map.pedestalsById[slotId];
      if (slot) {
        // Gentle build-pad inspection zoom
        this.camTargetFocus.set(slot.x * 0.45, 0.4, slot.z * 0.45);
        this.camTargetZoom = 1.22;
      }
    }

    for (const [id, pm] of this.padMeshes.entries()) {
      const ring = pm.userData.highlightRing;
      if (ring) {
        ring.material.opacity = id === slotId ? 0.95 : 0.42;
        ring.scale.setScalar(id === slotId ? 1.24 : 1.0);
      }
    }
    for (const [id, pm] of this.pedestalMeshes.entries()) {
      const ring = pm.userData.highlightRing;
      if (ring) {
        ring.material.opacity = id === slotId ? 0.95 : 0.35;
        ring.scale.setScalar(id === slotId ? 1.25 : 1.0);
      }
    }
  }

  syncStructures(grid = [], relics = []) {
    if (!this.map) return;
    const wanted = new Map();

    for (const item of grid || []) {
      const pad = this.map.padsById[item.padId];
      if (!pad) continue;
      wanted.set(pad.id, {
        slotId: pad.id,
        itemId: item.towerType,
        level: item.level || 1,
        x: pad.x,
        y: getMapHeight(this.map.id, pad.x, pad.z),
        z: pad.z
      });
    }
    for (const rel of relics || []) {
      const ped = this.map.pedestalsById[rel.pedestalId];
      if (!ped) continue;
      wanted.set(ped.id, {
        slotId: ped.id,
        itemId: rel.itemId,
        level: rel.level || 1,
        x: ped.x,
        y: getMapHeight(this.map.id, ped.x, ped.z),
        z: ped.z
      });
    }

    // Remove stale
    for (const [slotId, rec] of this.builtMap.entries()) {
      const w = wanted.get(slotId);
      if (!w || w.key !== `${w.itemId}:${w.level}`) {
        this.structureGroup.remove(rec.mesh);
        this.builtMap.delete(slotId);
      }
    }

    // Add or update
    for (const [slotId, w] of wanted.entries()) {
      const key = `${w.itemId}:${w.level}`;
      const existing = this.builtMap.get(slotId);
      if (existing && existing.key === key) continue;
      const mesh = buildDefendItemModel(w.itemId, w.level, this.sharedUniforms, this.bank);
      mesh.position.set(w.x, w.y, w.z);
      this.structureGroup.add(mesh);
      this.builtMap.set(slotId, { key, mesh, itemId: w.itemId });
    }
  }

  _snapCameraImmediate() {
    this.camFocus.copy(this.camTargetFocus);
    this.camZoom = this.camTargetZoom;
    this._updateCamera(1);
  }

  _updateCamera(dt) {
    if (this.bossDollyTimer > 0) {
      this.bossDollyTimer = Math.max(0, this.bossDollyTimer - dt);
    }

    const activeFocus = this.bossDollyTimer > 0 ? this.bossFocusPos : this.camTargetFocus;
    const activeZoom = this.bossDollyTimer > 0 ? 1.52 : this.camTargetZoom;

    const k = 1 - Math.exp(-6.5 * dt);
    this.camFocus.lerp(activeFocus, k);
    this.camZoom += (activeZoom - this.camZoom) * k;

    // Aspect-adaptive framing for iPads (4:3) vs wide desktops (16:9)
    const aspectScale = this.camera.aspect < 1.55 ? 1.55 / Math.max(0.95, this.camera.aspect) : 1.0;
    const invZoom = aspectScale / Math.max(0.8, this.camZoom);

    this.camShake = Math.max(0, this.camShake - dt * 2.8);
    const sx = (Math.random() - 0.5) * this.camShake * 0.35;
    const sy = (Math.random() - 0.5) * this.camShake * 0.25;

    this.camera.position.set(
      this.camFocus.x + this.baseCamOffset.x * invZoom + sx,
      this.camFocus.y + this.baseCamOffset.y * invZoom + sy,
      this.camFocus.z + this.baseCamOffset.z * invZoom
    );
    this.camera.lookAt(this.camFocus.x, this.camFocus.y, this.camFocus.z);

    if (this.dioramaPass) {
      this.dioramaPass.uniforms.uBand.value = this.bossDollyTimer > 0 ? 0.12 : 0.22;
      this.dioramaPass.uniforms.uBlur.value = (this.bossDollyTimer > 0 ? 6.8 : 4.5) * this.renderer.getPixelRatio();
    }
  }

  _spawnBurst(x, y, z, isBoss = false) {
    const count = isBoss ? 38 : 16;
    const starPalette = [0xfacc15, 0x38bdf8, 0xf472b6, 0x4ade80];
    for (let i = 0; i < count; i += 1) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (1.5 + Math.random() * 3.5) * (isBoss ? 1.45 : 1.0);
      const kind = i % 3 === 0 ? "gear" : i % 3 === 1 ? "spring" : "star";
      this.debris.push({
        kind,
        x,
        y: y + 0.2,
        z,
        vx: Math.cos(ang) * spd,
        vy: 2.6 + Math.random() * 3.8,
        vz: Math.sin(ang) * spd,
        rx: Math.random() * 6,
        ry: Math.random() * 6,
        life: 0,
        maxLife: 0.95 + Math.random() * 0.55,
        color: starPalette[i % starPalette.length]
      });
    }
  }

  _spawnBolt(points, colorHex = 0xc084fc) {
    if (!points || points.length < 2) return;
    const pts = [];
    for (let i = 0; i < points.length - 1; i += 1) {
      const a = points[i];
      const b = points[i + 1];
      pts.push(new THREE.Vector3(a.x, a.y, a.z));
      pts.push(new THREE.Vector3((a.x + b.x) * 0.5 + (Math.random() - 0.5) * 0.4, (a.y + b.y) * 0.5 + 0.35, (a.z + b.z) * 0.5 + (Math.random() - 0.5) * 0.4));
      pts.push(new THREE.Vector3(b.x, b.y, b.z));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 1 });
    const line = new THREE.Line(geo, mat);
    this.vfxGroup.add(line);
    this.bolts.push({ line, life: 0, maxLife: 0.22 });
  }

  _spawnRing(x, y, z, radius, colorHex) {
    const geo = new THREE.RingGeometry(0.18, 0.32, 24);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y + 0.08, z);
    this.vfxGroup.add(mesh);
    this.rings.push({ mesh, targetScale: Math.max(1.5, radius * 3.0), life: 0, maxLife: 0.42 });
  }

  _spawnStarfall(x, y, z) {
    const meteor = new THREE.Mesh(this.dressGeos.star, this.bank.glowViolet);
    meteor.scale.setScalar(2.4);
    meteor.position.set(x - 1.5, y + 9.0, z - 1.0);
    this.vfxGroup.add(meteor);
    this.starfalls.push({ mesh: meteor, tx: x, ty: y + 0.2, tz: z, life: 0, maxLife: 0.38 });
  }

  processSimEvents(events = []) {
    for (const ev of events) {
      if (ev.type === "bot_gear_burst") {
        this._spawnBurst(ev.x, ev.y, ev.z, ev.isBoss);
        if (ev.isBoss) this.camShake = 0.85;
      } else if (ev.type === "knight_parachute") {
        const para = buildParachuteKnightMesh(this.bank);
        para.position.set(ev.x, ev.y, ev.z);
        this.vfxGroup.add(para);
        this.parachutes.push({ mesh: para, startX: ev.x, startZ: ev.z, life: 0, maxLife: 2.2 });
      } else if (ev.type === "rune_zap") {
        this._spawnBolt([ev.from, ev.to], ev.color || 0xc084fc);
      } else if (ev.type === "chain_lightning") {
        this._spawnBolt(ev.points, ev.color || 0xfacc15);
      } else if (ev.type === "bubble_pop") {
        this._spawnRing(ev.x, ev.y, ev.z, ev.radius || 2.1, 0x38bdf8);
      } else if (ev.type === "acorn_blast") {
        this._spawnRing(ev.x, ev.y, ev.z, ev.radius || 2.4, 0xfacc15);
        this.camShake = Math.max(this.camShake, 0.25);
      } else if (ev.type === "aegis_pulse") {
        this._spawnRing(ev.x, ev.y, ev.z, (ev.radius || 4.0) * 0.7, 0x67e8f9);
      } else if (ev.type === "discord_stun") {
        this._spawnRing(ev.x, ev.y, ev.z, ev.radius || 4.5, 0xf43f5e);
        this.camShake = Math.max(this.camShake, 0.45);
      } else if (ev.type === "starfall") {
        this._spawnStarfall(ev.x, ev.y, ev.z);
      } else if (ev.type === "windmill_gust") {
        this._spawnRing(0, 1.0, 0, 10, 0xdbeafe);
      } else if (ev.type === "boss_arrival") {
        this.bossDollyTimer = 2.4;
        this.bossFocusPos.set(ev.x * 0.65, ev.y + 0.8, ev.z * 0.65);
        this.camShake = 0.7;
      } else if (ev.type === "citadel_hit") {
        this.camShake = Math.max(this.camShake, 0.42);
      }
    }
  }

  syncSimState(sim, dt) {
    if (!sim || !this.map) return;

    // 1. Animate turrets aiming at targets
    for (const t of sim.towers) {
      const rec = this.builtMap.get(t.padId);
      if (!rec) continue;
      const m = rec.mesh;
      if (m.userData.turret) {
        m.userData.turret.rotation.y = t.yaw;
      }
      if (m.userData.barrel) {
        m.userData.barrel.position.z = -t.recoil * 0.16;
      }
      if (m.userData.arm) {
        m.userData.arm.rotation.x = t.recoil * 0.85;
      }
    }

    // 2. Sync Invaders
    const liveInvIds = new Set();
    for (const inv of sim.invaders) {
      liveInvIds.add(inv.id);
      let mesh = this.invaderMeshes.get(inv.id);
      if (!mesh) {
        mesh = buildInvaderMesh(inv.type, this.bank);
        this.entityGroup.add(mesh);
        this.invaderMeshes.set(inv.id, mesh);
      }
      const hoverBob = inv.flying ? Math.sin(this.sharedUniforms.uTime.value * 4.5 + inv.dist) * 0.12 : 0;
      mesh.position.set(inv.x, inv.y + hoverBob, inv.z);
      mesh.rotation.y = inv.yaw;
      if (inv.hitFlash > 0) {
        mesh.scale.setScalar(1.08);
      } else {
        mesh.scale.setScalar(1.0);
      }
      if (mesh.userData.wheelL) {
        mesh.userData.wheelL.rotation.x += dt * 10;
        mesh.userData.wheelR.rotation.x += dt * 10;
        mesh.userData.antenna.rotation.z = Math.sin(this.sharedUniforms.uTime.value * 9) * 0.18;
      }
      if (mesh.userData.rim) {
        mesh.userData.rim.rotation.z += dt * 4;
      }
      if (mesh.userData.legL) {
        const stride = Math.sin(inv.dist * 3.5) * 0.35;
        mesh.userData.legL.rotation.x = stride;
        mesh.userData.legR.rotation.x = -stride;
      }
      if (mesh.userData.armL) {
        const punch = Math.sin(this.sharedUniforms.uTime.value * 5 + inv.dist) * 0.3;
        mesh.userData.armL.rotation.x = punch;
        mesh.userData.armR.rotation.x = -punch;
      }
      if (mesh.userData.radar) {
        mesh.userData.radar.rotation.y += dt * 3.5;
      }
    }
    for (const [id, mesh] of this.invaderMeshes.entries()) {
      if (!liveInvIds.has(id)) {
        this.entityGroup.remove(mesh);
        this.invaderMeshes.delete(id);
      }
    }

    // 3. Sync Clockwork Knights
    const liveKnightIds = new Set();
    for (const kn of sim.knights) {
      liveKnightIds.add(kn.id);
      let mesh = this.knightMeshes.get(kn.id);
      if (!mesh) {
        mesh = buildClockworkKnightMesh(this.bank);
        this.entityGroup.add(mesh);
        this.knightMeshes.set(kn.id, mesh);
      }
      mesh.position.set(kn.x, kn.y, kn.z);
      mesh.rotation.y = kn.yaw;
      const stride = Math.sin(kn.walkPhase) * 0.42;
      mesh.userData.legL.rotation.x = stride;
      mesh.userData.legR.rotation.x = -stride;
      mesh.userData.backKey.rotation.z += dt * 4.5;
      mesh.userData.swordArm.rotation.x = kn.swingTimer > 0 ? -Math.sin((kn.swingTimer / 0.32) * Math.PI) * 1.35 : -0.2;
    }
    for (const [id, mesh] of this.knightMeshes.entries()) {
      if (!liveKnightIds.has(id)) {
        this.entityGroup.remove(mesh);
        this.knightMeshes.delete(id);
      }
    }

    // 4. Instanced Projectiles (Bubbles & Golden Acorns)
    let bCount = 0;
    let aCount = 0;
    for (const p of sim.projectiles) {
      _pos.set(p.x, p.y, p.z);
      _euler.set(p.progress * 8, p.progress * 10, 0);
      _quat.setFromEuler(_euler);
      _scale.setScalar(1.0);
      _mat4.compose(_pos, _quat, _scale);
      if (p.kind === "bubble" && bCount < 80) {
        this.bubbleInst.setMatrixAt(bCount++, _mat4);
      } else if (p.kind === "catapult" && aCount < 60) {
        this.acornInst.setMatrixAt(aCount++, _mat4);
      }
    }
    this.bubbleInst.count = bCount;
    this.bubbleInst.instanceMatrix.needsUpdate = true;
    this.acornInst.count = aCount;
    this.acornInst.instanceMatrix.needsUpdate = true;

    // 5. Contact AO Shadow Discs (static + moving units)
    let aoCount = 0;
    for (let i = 0; i < this.staticAoMatrices.length && aoCount < 220; i += 1) {
      this.aoInst.setMatrixAt(aoCount++, this.staticAoMatrices[i]);
    }
    for (const inv of sim.invaders) {
      if (aoCount >= 220) break;
      const gy = getMapHeight(this.map.id, inv.x, inv.z);
      _pos.set(inv.x, gy + 0.03, inv.z);
      _quat.identity();
      _scale.setScalar(inv.isBoss ? 2.2 : 0.9);
      _mat4.compose(_pos, _quat, _scale);
      this.aoInst.setMatrixAt(aoCount++, _mat4);
    }
    for (const kn of sim.knights) {
      if (aoCount >= 220) break;
      _pos.set(kn.x, kn.y + 0.03, kn.z);
      _quat.identity();
      _scale.setScalar(0.7);
      _mat4.compose(_pos, _quat, _scale);
      this.aoInst.setMatrixAt(aoCount++, _mat4);
    }
    this.aoInst.count = aoCount;
    this.aoInst.instanceMatrix.needsUpdate = true;
  }

  _updateVfx(dt) {
    // Windmills, spawn gates, structure spinners
    for (const wm of this.windmills) {
      if (wm.userData.sailGroup) wm.userData.sailGroup.rotation.z += dt * 1.45;
    }
    for (const sg of this.spawnGates) {
      if (sg.userData.portalRing) sg.userData.portalRing.rotation.x += dt * 2.2;
    }
    for (const rec of this.builtMap.values()) {
      const m = rec.mesh;
      if (m.userData.spinner) {
        m.userData.spinner.rotation.y += dt * 2.1;
      }
      if (m.userData.orb) {
        m.userData.orb.position.y = 1.24 + Math.sin(this.sharedUniforms.uTime.value * 3.5) * 0.08;
      }
    }

    // Parachute Knight rescues floating safely back toward Class Citadel
    const citX = this.map?.citadel?.x ?? 12;
    const citZ = this.map?.citadel?.z ?? 0;
    const nextPara = [];
    for (const pr of this.parachutes) {
      pr.life += dt;
      const t = Math.min(1, pr.life / pr.maxLife);
      pr.mesh.position.x = pr.startX + (citX - pr.startX) * t;
      pr.mesh.position.z = pr.startZ + (citZ - pr.startZ) * t;
      pr.mesh.position.y = 1.2 + Math.sin(t * Math.PI) * 3.6;
      pr.mesh.rotation.z = Math.sin(pr.life * 4) * 0.14;
      if (t >= 1) {
        this.vfxGroup.remove(pr.mesh);
      } else {
        nextPara.push(pr);
      }
    }
    this.parachutes = nextPara;

    // Bouncing 3D gears, coiled springs & confetti stars
    let gCount = 0;
    let spCount = 0;
    let stCount = 0;
    const aliveDebris = [];
    for (const d of this.debris) {
      d.life += dt;
      if (d.life >= d.maxLife) continue;
      d.vy -= 11.5 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.z += d.vz * dt;
      if (d.y < 0.15) {
        d.y = 0.15;
        d.vy = Math.abs(d.vy) * 0.52;
      }
      d.rx += dt * 7;
      d.ry += dt * 9;
      const fade = 1 - d.life / d.maxLife;
      _pos.set(d.x, d.y, d.z);
      _euler.set(d.rx, d.ry, 0);
      _quat.setFromEuler(_euler);
      _scale.setScalar(Math.max(0.1, fade));
      _mat4.compose(_pos, _quat, _scale);

      if (d.kind === "gear" && gCount < 160) {
        this.gearInst.setMatrixAt(gCount++, _mat4);
      } else if (d.kind === "spring" && spCount < 120) {
        this.springInst.setMatrixAt(spCount++, _mat4);
      } else if (d.kind === "star" && stCount < 160) {
        _color.setHex(d.color);
        this.starInst.setColorAt(stCount, _color);
        this.starInst.setMatrixAt(stCount++, _mat4);
      }
      aliveDebris.push(d);
    }
    this.debris = aliveDebris;
    this.gearInst.count = gCount;
    this.gearInst.instanceMatrix.needsUpdate = true;
    this.springInst.count = spCount;
    this.springInst.instanceMatrix.needsUpdate = true;
    this.starInst.count = stCount;
    this.starInst.instanceMatrix.needsUpdate = true;
    if (this.starInst.instanceColor) this.starInst.instanceColor.needsUpdate = true;

    // Lightning bolts
    const aliveBolts = [];
    for (const b of this.bolts) {
      b.life += dt;
      if (b.life >= b.maxLife) {
        this.vfxGroup.remove(b.line);
        b.line.geometry.dispose();
        b.line.material.dispose();
      } else {
        b.line.material.opacity = 1 - b.life / b.maxLife;
        aliveBolts.push(b);
      }
    }
    this.bolts = aliveBolts;

    // Splash / Shockwave rings
    const aliveRings = [];
    for (const r of this.rings) {
      r.life += dt;
      const t = r.life / r.maxLife;
      if (t >= 1) {
        this.vfxGroup.remove(r.mesh);
        r.mesh.geometry.dispose();
        r.mesh.material.dispose();
      } else {
        r.mesh.scale.setScalar(1 + t * r.targetScale);
        r.mesh.material.opacity = 0.88 * (1 - t);
        aliveRings.push(r);
      }
    }
    this.rings = aliveRings;

    // Starfall meteors (4C)
    const aliveStars = [];
    for (const sf of this.starfalls) {
      sf.life += dt;
      const t = Math.min(1, sf.life / sf.maxLife);
      sf.mesh.position.y = sf.ty + (1 - t) * 9.0;
      sf.mesh.rotation.y += dt * 12;
      if (t >= 1) {
        this._spawnRing(sf.tx, sf.ty, sf.tz, 2.5, 0x818cf8);
        this.vfxGroup.remove(sf.mesh);
      } else {
        aliveStars.push(sf);
      }
    }
    this.starfalls = aliveStars;
  }

  render(dt) {
    this.sharedUniforms.uTime.value += dt;
    this._updateVfx(dt);
    this._updateCamera(dt);
    this._monitorFps(performance.now());

    if (this.composer) {
      this.composer.render(dt);
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  dispose() {
    this.canvas.removeEventListener("pointerdown", this._onPointerDown);
    this.canvas.removeEventListener("pointermove", this._onPointerMove);
    this._disposeComposer();
    this._clearGroup(this.mapGroup);
    this._clearGroup(this.structureGroup);
    this._clearGroup(this.entityGroup);
    this._clearGroup(this.vfxGroup);
    this.renderer.dispose();
  }
}
