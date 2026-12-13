// HD-2D 3D Diorama Renderer & EffectComposer World for DEFEND! (Padless War Council Overhaul)
// - Enlarged 62 x 44 padless tabletop at a locked ~52 deg overhead angle (never rotates)
// - Smooth bounded pan (drag / one-finger) and zoom (wheel / pinch / HUD buttons)
// - Multi-jointed articulated AoE2 x OSRS miniatures, Royal Paladin Hero Champion with Canvas nameplate & golden cape,
//   and 7 unique Map-Specific Enemy Factions + Wave 15 Final Bosses
// - 4-stage destructible Castle Keep with Active Keep Garrison (4 corner watchtower archers, rooftop Scorpions,
//   courtyard/battlement Trebuchet, GLSL portcullis shockwaves) and 1-hour rebuild timber scaffolding
// - Wave 15 Campaign Victory 3D Fireworks & Golden Coin Shower celebration
// Strictly ZERO Emojis and ZERO SVG.

import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { getKeepGarrisonConfig } from "./defend-units.js";
import {
  generateMapProps,
  getMapById,
  getMapHeight,
  getMapRoadDist,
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
  createPortcullisShockwaveMaterial,
  getContactShadowTexture,
  getDefendTerrainTextureArrays,
  getOsrsGoldTrimMaterial,
  updateDragonShimmer
} from "./defend-textures.js";
import {
  buildBridgeMesh,
  buildDestructibleCitadel,
  buildSpawnGate,
  buildWindmillMesh,
  createDefendMaterialBank,
  createDressingGeometries
} from "./defend-models.js";
import { buildParachuteSoldierMesh, buildTroopMesh } from "./defend-models-troops.js";
import { buildInvaderMesh } from "./defend-models-enemies.js";
import { configureDefendMaterialQuality, initDefendMaterials, updateMaterialAnimations } from "./defend-materials.js";
import { beginDeath, createAnimState, stepDeathAnimation, stepUnitAnimation } from "./defend-animations.js";

const MAX_DYING_UNITS = 28;

function hashId(id) {
  const s = String(id || "");
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

const QUALITY_TIERS = {
  high: { id: "high", composer: true, bloom: true, dprCap: 2, shadowMap: 2048, samples: 4, tiltShift: true, shafts: true, inkOutlines: true },
  medium: { id: "medium", composer: true, bloom: true, dprCap: 1.5, shadowMap: 1024, samples: 0, tiltShift: true, shafts: true, inkOutlines: true },
  low: { id: "low", composer: false, bloom: false, dprCap: 1.25, shadowMap: 1024, samples: 0, tiltShift: false, shafts: false, inkOutlines: false }
};
const TIER_ORDER = ["high", "medium", "low"];
const CAM_PITCH = Math.atan2(42, 32.8); // ~52.0 deg
const MIN_ZOOM = 0.8;
const MAX_ZOOM = 2.8;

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
    uBand: { value: 0.24 },
    uBlur: { value: 4.0 },
    uVignette: { value: 0.46 },
    uSaturation: { value: 1.1 },
    uLift: { value: new THREE.Vector3(0.01, 0.01, 0.02) },
    uGain: { value: new THREE.Vector3(1.03, 1.0, 0.97) },
    uTiltOn: { value: 1.0 },
    uDanger: { value: 0.0 }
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
    uniform float uDanger;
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
      float vig = clamp(1.0 - dot(q, q) * uVignette, 0.0, 1.0);
      col *= vig;
      col = mix(col, col * vec3(1.25, 0.72, 0.68), uDanger * (1.0 - vig) * 1.6);
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }`
};

const _m4 = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();
const _dir = new THREE.Vector3();
const _zAxis = new THREE.Vector3(0, 0, 1);

function makePool(geo, mat, cap, { colored = false } = {}) {
  const im = new THREE.InstancedMesh(geo, mat, cap);
  im.count = 0;
  im.frustumCulled = false;
  if (colored) im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
  return im;
}

export class Defend3DWorld {
  constructor({ canvas } = {}) {
    this.canvas = canvas;
    this.tierId = guessInitialTier();
    this.tier = QUALITY_TIERS[this.tierId];

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1, this.tier.dprCap, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    configureDefendTextureQuality({ anisotropy: Math.min(8, this.renderer.capabilities.getMaxAnisotropy()), terrainSize: 256 });
    configureDefendMaterialQuality({ anisotropy: Math.min(4, this.renderer.capabilities.getMaxAnisotropy()) });
    initDefendMaterials();

    this.scene = new THREE.Scene();
    this.fog = new THREE.FogExp2(0xbfe7ff, 0.006);
    this.scene.fog = this.fog;
    this.scene.background = this.fog.color;

    this.camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.5, 220);
    this.baseCamOffset = new THREE.Vector3(0, 42, 32.8);
    this.camFocus = new THREE.Vector3(0, 0.3, 0);
    this.camTargetFocus = new THREE.Vector3(0, 0.3, 0);
    this.camZoom = 1.0;
    this.userZoom = 1.0;
    this.camShake = 0;
    this.bossDollyTimer = 0;
    this.bossFocusPos = new THREE.Vector3();

    this.hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x2e6437, 0.85);
    this.scene.add(this.hemiLight);
    this.dirLight = new THREE.DirectionalLight(0xfff4cf, 1.65);
    this.dirLight.position.set(26, 44, 22);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.set(this.tier.shadowMap, this.tier.shadowMap);
    Object.assign(this.dirLight.shadow.camera, { near: 4, far: 120, left: -36, right: 36, top: 27, bottom: -27 });
    this.dirLight.shadow.bias = -0.0005;
    this.dirLight.shadow.normalBias = 0.04;
    this.scene.add(this.dirLight, this.dirLight.target);

    this.pointLights = [];
    for (let i = 0; i < 5; i += 1) {
      const pl = new THREE.PointLight(0xfff3c4, 0, 10, 2);
      this.scene.add(pl);
      this.pointLights.push(pl);
    }
    this.alarmLight = this.pointLights[4];

    this.sharedUniforms = {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(26, 44, 22).normalize() },
      uSunColor: { value: new THREE.Color(0xfff4cf) },
      uSkyColor: { value: new THREE.Color(0x9cd8ff) }
    };
    this.bank = createDefendMaterialBank(this.sharedUniforms);
    this.dressGeos = createDressingGeometries();
    this.contactTex = getContactShadowTexture();

    this.mapGroup = new THREE.Group();
    this.entityGroup = new THREE.Group();
    this.vfxGroup = new THREE.Group();
    this.scene.add(this.mapGroup, this.entityGroup, this.vfxGroup);

    this.map = null;
    this.bannerColor = "#38bdf8";
    this.worldPhase = "active";
    this.windmills = [];
    this.spawnGates = [];
    this.lightShafts = [];
    this.citadel = null;
    this.citadelStage = -1;
    this.citadelRatio = 1;
    this.repairTimer = 0;
    this.archerDrawTimer = 0;
    this.scorpionRecoilTimer = 0;
    this.trebuchetSwingTimer = 0;
    this.celebrationTimer = 0;
    this._fireworkAcc = 0;
    this.flames = [];
    this.invaderMeshes = new Map();
    this.allyMeshes = new Map();
    this.dyingUnits = [];
    this._animFrame = { dt: 0, t: 0, moving: false, speed: 0, fwd: 0, yawRate: 0, strike: false, windup: 0, cooldown: 1, hit: false, victory: false, engaged: false, pack: 1, garrison: 0 };
    this.parachutes = [];
    this.debris = [];
    this.coins = [];
    this.smoke = [];
    this.embers = [];
    this.stones = [];
    this.bolts = [];
    this.rings = [];
    this.shockwaves = [];
    this.starfalls = [];
    this.staticAo = [];

    this._initPools();

    this.width = 800;
    this.height = 450;
    this.composer = null;
    this.dioramaPass = null;
    this.sampleStart = 0;
    this.sampleFrames = 0;
    this.warmupUntil = 0;
    this.tierLocked = false;
    this._applyQualityTier();
    this._bindInput();
  }

  /* ----------------------------------------------------------------------- */
  /* Instanced pools                                                         */
  /* ----------------------------------------------------------------------- */

  _initPools() {
    const arrowMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.2 });
    this.arrowInst = makePool(this.dressGeos.arrow, arrowMat, 260);
    this.boulderInst = makePool(this.dressGeos.boulder3d, this.bank.stone, 80);
    this.gearInst = makePool(this.dressGeos.gear, this.bank.brass, 180);
    this.springInst = makePool(this.dressGeos.spring, this.bank.iron, 120);
    const starMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: new THREE.Color(0xfacc15),
      emissiveIntensity: 1.65,
      roughness: 0.28
    });
    this.starInst = makePool(this.dressGeos.star, starMat, 300, { colored: true });
    this.coinInst = makePool(this.dressGeos.coin, getOsrsGoldTrimMaterial(), 220);
    const smokeMat = new THREE.MeshStandardMaterial({
      color: 0x4b5563,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      roughness: 1
    });
    this.smokeInst = makePool(this.dressGeos.smoke, smokeMat, 140);
    const emberMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.4, 0.35) });
    this.emberInst = makePool(this.dressGeos.ember, emberMat, 120);
    this.stoneInst = makePool(this.dressGeos.stoneChunk, this.bank.stone, 70);
    const aoGeo = new THREE.PlaneGeometry(1.1, 1.1);
    aoGeo.rotateX(-Math.PI / 2);
    this.aoInst = makePool(
      aoGeo,
      new THREE.MeshBasicMaterial({ map: this.contactTex, transparent: true, depthWrite: false, opacity: 0.72 }),
      360
    );
    for (const im of [
      this.arrowInst,
      this.boulderInst,
      this.gearInst,
      this.springInst,
      this.starInst,
      this.coinInst,
      this.smokeInst,
      this.emberInst,
      this.stoneInst,
      this.aoInst
    ]) {
      this.scene.add(im);
    }
    this.boulderInst.castShadow = true;
    this.coinInst.castShadow = true;
  }

  /* ----------------------------------------------------------------------- */
  /* Input: drag pan, pinch & wheel zoom                                     */
  /* ----------------------------------------------------------------------- */

  _bindInput() {
    this.pointers = new Map();
    this.panning = false;
    this.pinchDist = 0;
    this.downPos = null;

    this._onDown = (e) => {
      this.canvas.setPointerCapture?.(e.pointerId);
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pointers.size === 1) {
        this.downPos = { x: e.clientX, y: e.clientY };
        this.panning = false;
        this.canvas.style.cursor = "grabbing";
      } else if (this.pointers.size === 2) {
        const [a, b] = [...this.pointers.values()];
        this.pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
        this.panning = true;
      }
    };
    this._onMove = (e) => {
      const prev = this.pointers.get(e.pointerId);
      if (!prev) {
        if (e.pointerType === "mouse") this.canvas.style.cursor = "grab";
        return;
      }
      const cur = { x: e.clientX, y: e.clientY };
      if (this.pointers.size === 1) {
        if (!this.panning && this.downPos && Math.hypot(cur.x - this.downPos.x, cur.y - this.downPos.y) > 5) {
          this.panning = true;
        }
        if (this.panning) this._panByPixels(cur.x - prev.x, cur.y - prev.y);
      } else if (this.pointers.size === 2) {
        this.pointers.set(e.pointerId, cur);
        const [a, b] = [...this.pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (this.pinchDist > 0) this.setZoom(this.userZoom * (d / this.pinchDist));
        this.pinchDist = d;
        return;
      }
      this.pointers.set(e.pointerId, cur);
    };
    this._onUp = (e) => {
      this.pointers.delete(e.pointerId);
      if (this.pointers.size === 0) {
        this.panning = false;
        this.downPos = null;
        this.canvas.style.cursor = "grab";
      }
      this.pinchDist = 0;
    };
    this._onWheel = (e) => {
      e.preventDefault();
      this.setZoom(this.userZoom * Math.exp(-e.deltaY * 0.0015));
    };
    this.canvas.addEventListener("pointerdown", this._onDown);
    this.canvas.addEventListener("pointermove", this._onMove);
    this.canvas.addEventListener("pointerup", this._onUp);
    this.canvas.addEventListener("pointercancel", this._onUp);
    this.canvas.addEventListener("wheel", this._onWheel, { passive: false });
  }

  _panByPixels(dx, dy) {
    const dist = (this.baseCamOffset.length() * this._aspectScale()) / Math.max(0.5, this.camZoom);
    const wpp = (2 * dist * Math.tan(THREE.MathUtils.degToRad(this.camera.fov * 0.5))) / Math.max(1, this.height);
    this.camTargetFocus.x -= dx * wpp;
    this.camTargetFocus.z -= (dy * wpp) / Math.sin(CAM_PITCH);
    this._clampFocus();
  }

  _clampFocus() {
    const slackX = MAP_HALF_X * (1 - 0.55 / this.userZoom);
    const slackZ = MAP_HALF_Z * (1 - 0.55 / this.userZoom);
    this.camTargetFocus.x = THREE.MathUtils.clamp(this.camTargetFocus.x, -Math.max(0, slackX), Math.max(0, slackX));
    this.camTargetFocus.z = THREE.MathUtils.clamp(this.camTargetFocus.z, -Math.max(0, slackZ), Math.max(0, slackZ));
  }

  setZoom(z) {
    this.userZoom = THREE.MathUtils.clamp(z, MIN_ZOOM, MAX_ZOOM);
    this._clampFocus();
  }

  adjustZoom(factor) {
    this.setZoom(this.userZoom * factor);
  }

  resetView() {
    this.userZoom = 1.0;
    this.camTargetFocus.set(0, 0.3, 0);
  }

  focusCitadel() {
    if (!this.map) return;
    this.setZoom(Math.max(this.userZoom, 1.8));
    this.camTargetFocus.set(this.map.citadel.x - 2, 0.6, this.map.citadel.z);
    this._clampFocus();
  }

  /* ----------------------------------------------------------------------- */
  /* Composer & quality tiers                                                */
  /* ----------------------------------------------------------------------- */

  _disposeComposer() {
    if (!this.composer) return;
    for (const p of this.composer.passes) p.dispose?.();
    this.composer.renderTarget1?.dispose();
    this.composer.renderTarget2?.dispose();
    this.composer = null;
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
      this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(this.width, this.height), 0.58, 0.42, 1.42));
    }
    this.composer.addPass(new OutputPass());
    this.dioramaPass = new ShaderPass(DioramaTiltShiftShader);
    this.dioramaPass.uniforms.uTiltOn.value = this.tier.tiltShift ? 1 : 0;
    this.composer.addPass(this.dioramaPass);
    this.dioramaPass.uniforms.uResolution.value.set(this.width * pr, this.height * pr);
  }

  _syncInkOutlineQuality() {
    for (const ch of this.entityGroup.children) this._applyUnitQuality(ch);
  }

  // Per-tier unit LOD: ink outlines (medium/high), unit shadows + micro-detail meshes (hidden on low tier).
  _applyUnitQuality(root) {
    const low = this.tierId === "low";
    const ink = Boolean(this.tier.inkOutlines);
    root.traverse((o) => {
      if (!o.isMesh) return;
      if (o.userData.isInkOutline) {
        o.visible = ink;
        return;
      }
      if (o.userData.unitShadow !== undefined) o.castShadow = low ? false : o.userData.unitShadow;
      if (o.userData.lodDetail) o.visible = !low;
    });
  }

  _applyQualityTier() {
    const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
    this.renderer.setPixelRatio(Math.min(dpr, this.tier.dprCap, 2));
    this.renderer.setSize(this.width, this.height, false);
    if (this.dirLight.shadow.mapSize.x !== this.tier.shadowMap) {
      this.dirLight.shadow.mapSize.set(this.tier.shadowMap, this.tier.shadowMap);
      this.dirLight.shadow.map?.dispose();
      this.dirLight.shadow.map = null;
    }
    if (this.tier.composer) this._buildComposer();
    else this._disposeComposer();
    for (const s of this.lightShafts) s.visible = this.tier.shafts;
    this._syncInkOutlineQuality();
    this.warmupUntil = performance.now() + 1800;
    this.sampleStart = 0;
    this.sampleFrames = 0;
  }

  _monitorFps(now) {
    if (this.tierLocked || now < this.warmupUntil) return;
    if (typeof document !== "undefined" && document.hidden) {
      this.sampleStart = 0;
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
      if ((this.sampleFrames * 1000) / elapsed < 48) {
        const idx = TIER_ORDER.indexOf(this.tierId);
        if (idx >= TIER_ORDER.length - 1) {
          this.tierLocked = true;
          return;
        }
        this.tierId = TIER_ORDER[idx + 1];
        this.tier = QUALITY_TIERS[this.tierId];
        this._applyQualityTier();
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
      const pr = this.renderer.getPixelRatio();
      this.dioramaPass?.uniforms.uResolution.value.set(this.width * pr, this.height * pr);
    }
  }

  /* ----------------------------------------------------------------------- */
  /* Map construction (Zero Build Pads)                                      */
  /* ----------------------------------------------------------------------- */

  _clearGroup(group) {
    while (group.children.length) {
      const ch = group.children.pop();
      ch.traverse((o) => {
        if (o.geometry && !o.geometry.userData?.shared) o.geometry.dispose();
      });
    }
  }

  loadMap(mapId, className = "4A", bannerColor = "#38bdf8") {
    this.map = getMapById(mapId);
    this.bannerColor = bannerColor;
    const map = this.map;
    for (const g of [this.mapGroup, this.entityGroup, this.vfxGroup]) this._clearGroup(g);
    this.invaderMeshes.clear();
    this.allyMeshes.clear();
    this.dyingUnits = [];
    this.windmills = [];
    this.spawnGates = [];
    this.lightShafts = [];
    this.flames = [];
    this.staticAo = [];
    this.parachutes = [];
    this.debris = [];
    this.coins = [];
    this.smoke = [];
    this.embers = [];
    this.stones = [];
    this.bolts = [];
    this.rings = [];
    this.shockwaves = [];
    this.starfalls = [];
    this.citadelStage = -1;
    this.celebrationTimer = 0;

    this.fog.color.setHex(map.fogHex);
    this.fog.density = map.fogDensity * 0.62;
    this.scene.background = this.fog.color;
    this.hemiLight.color.setHex(map.hemiSky);
    this.hemiLight.groundColor.setHex(map.hemiGround);
    this.hemiLight.intensity = map.isNight ? 0.68 : 0.88;
    this.dirLight.color.setHex(map.sunColor);
    this.dirLight.intensity = map.isNight ? 1.05 : 1.68;
    this.sharedUniforms.uSunColor.value.setHex(map.sunColor);
    this.sharedUniforms.uSkyColor.value.setHex(map.skyHex);

    // 1. Sculpted terrain
    const segX = this.tierId === "low" ? 124 : 180;
    const segZ = this.tierId === "low" ? 88 : 128;
    const w = MAP_HALF_X * 2 + 4;
    const d = MAP_HALF_Z * 2 + 4;
    const geo = new THREE.PlaneGeometry(w, d, segX, segZ);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const count = pos.count;
    const heights = new Float32Array(count);
    const roads = new Float32Array(count);
    for (let i = 0; i < count; i += 1) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      roads[i] = getMapRoadDist(map.id, x, z);
      heights[i] = getMapHeight(map.id, x, z, roads[i]);
      pos.setY(i, heights[i]);
    }
    const cols = segX + 1;
    const cellX = w / segX;
    const cellZ = d / segZ;
    const sa = new Float32Array(count * 4);
    const sb = new Float32Array(count * 4);
    for (let i = 0; i < count; i += 1) {
      const cx = i % cols;
      const cz = Math.floor(i / cols);
      const hl = heights[cz * cols + Math.max(0, cx - 1)];
      const hr = heights[cz * cols + Math.min(segX, cx + 1)];
      const hu = heights[Math.max(0, cz - 1) * cols + cx];
      const hd = heights[Math.min(segZ, cz + 1) * cols + cx];
      const slope = Math.hypot((hr - hl) / (2 * cellX), (hd - hu) / (2 * cellZ));
      const sw = getMapSplatWeights(map.id, pos.getX(i), pos.getZ(i), heights[i], slope, roads[i]);
      sa.set([sw[0], sw[1], sw[2], sw[3]], i * 4);
      sb.set([sw[4], sw[5], sw[6], sw[7]], i * 4);
    }
    geo.setAttribute("aSplatA", new THREE.BufferAttribute(sa, 4));
    geo.setAttribute("aSplatB", new THREE.BufferAttribute(sb, 4));
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    const terrain = new THREE.Mesh(
      geo,
      createDefendTerrainMaterial({
        arrays: getDefendTerrainTextureArrays(),
        shared: this.sharedUniforms,
        texScale: 0.36,
        waterLevel: WATER_LEVEL,
        hasWater: map.hasWater
      })
    );
    terrain.receiveShadow = true;
    terrain.castShadow = this.tierId !== "low";
    this.mapGroup.add(terrain);

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, 2.2, d + 0.8), this.bank.timber);
    plinth.position.y = -1.45;
    plinth.receiveShadow = true;
    this.mapGroup.add(plinth);

    // 2. GLSL water
    if (map.hasWater) {
      const N = 160;
      const data = new Uint8Array(N * N * 4);
      for (let j = 0; j < N; j += 1) {
        for (let i = 0; i < N; i += 1) {
          const wx = -w * 0.5 + ((i + 0.5) / N) * w;
          const wz = -d * 0.5 + ((j + 0.5) / N) * d;
          const dep = Math.max(0, Math.min(1, (WATER_LEVEL - getMapHeight(map.id, wx, wz)) / 1.5));
          data[(j * N + i) * 4] = dep * 255;
          data[(j * N + i) * 4 + 3] = 255;
        }
      }
      const depthTex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
      depthTex.magFilter = THREE.LinearFilter;
      depthTex.minFilter = THREE.LinearFilter;
      depthTex.needsUpdate = true;
      const wGeo = new THREE.PlaneGeometry(w, d, 1, 1);
      wGeo.rotateX(-Math.PI / 2);
      const water = new THREE.Mesh(
        wGeo,
        createDefendWaterMaterial({
          shared: this.sharedUniforms,
          depthTex,
          rect: { x: -w * 0.5, z: -d * 0.5, w, d },
          deepHex: map.theme === "cavern" ? 0x0f5e6e : 0x0a4d5c,
          shallowHex: map.theme === "cavern" ? 0x5eead4 : 0x2dd4bf
        })
      );
      water.position.y = WATER_LEVEL;
      water.renderOrder = 3;
      this.mapGroup.add(water);
    }

    for (const mz of map.magmaZones || []) {
      const mMesh = new THREE.Mesh(new THREE.CircleGeometry(mz.r, 28), createDefendMagmaMaterial(this.sharedUniforms));
      mMesh.rotation.x = -Math.PI / 2;
      mMesh.position.set(mz.x, getMapHeight(map.id, mz.x, mz.z) + 0.1, mz.z);
      this.mapGroup.add(mMesh);
    }

    // 3. Destructible Castle Keep + Active Garrison
    const citY = getMapHeight(map.id, map.citadel.x, map.citadel.z);
    this.citadel = buildDestructibleCitadel(className, bannerColor, this.sharedUniforms, this.bank);
    this.citadel.position.set(map.citadel.x, citY, map.citadel.z);
    this.mapGroup.add(this.citadel);
    this.citadelBase = this.citadel.position.clone();
    this._pushAo(map.citadel.x, citY + 0.03, map.citadel.z, 7.6);
    const flameMat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      color: new THREE.Color(2.6, 1.7, 1.1),
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    for (const [fx, fy, fz] of this.citadel.userData.flameAnchors) {
      const f = new THREE.Mesh(this.dressGeos.flame, flameMat);
      f.position.set(fx, fy, fz);
      f.visible = false;
      this.citadel.add(f);
      this.flames.push(f);
    }

    for (const sg of map.spawnGates) {
      const gate = buildSpawnGate(this.bank);
      gate.position.set(sg.x, getMapHeight(map.id, sg.x, sg.z), sg.z);
      this.mapGroup.add(gate);
      this.spawnGates.push(gate);
    }
    for (const br of map.bridges || []) {
      const b = buildBridgeMesh(br, this.bank);
      b.position.set(br.x, 0.05, br.z);
      this.mapGroup.add(b);
    }
    for (const wm of map.windmills || []) {
      const wy = getMapHeight(map.id, wm.x, wm.z);
      const mesh = buildWindmillMesh(this.bank);
      mesh.position.set(wm.x, wy, wm.z);
      this.mapGroup.add(mesh);
      this.windmills.push(mesh);
      this._pushAo(wm.x, wy + 0.03, wm.z, 2.4);
    }

    // 4. Instanced dressing
    const props = generateMapProps(map.id);
    this._instanced(this.dressGeos.trunk, this.bank.timber, props.trees, true);
    this._instanced(this.dressGeos.canopy, this.bank.leaf, props.trees, true);
    for (const t of props.trees) this._pushAo(t.x, t.y + 0.02, t.z, 1.4 * t.scale);
    this._instanced(this.dressGeos.bamboo, this.bank.bamboo, props.bamboos, true);
    this._instanced(this.dressGeos.crystal, this.bank.crystal, props.crystals, true);
    this._instanced(this.dressGeos.ruinCol, this.bank.stone, props.ruins, true);
    this._instanced(this.dressGeos.boulder, this.bank.stone, props.boulders, true);
    this._instanced(this.dressGeos.wildflower, this.bank.leaf, props.wildflowers, false);
    this._instanced(this.dressGeos.pebble, this.bank.stone, props.pebbles, false);
    this._instanced(this.dressGeos.fence, this.bank.timber, props.fences, true);
    this._instanced(this.dressGeos.lantern, this.bank.stone, props.lanterns, true);

    // 5. Light shafts & point lights
    const shaftMat = createLightShaftMaterial(this.sharedUniforms, map.isNight ? 0x818cf8 : 0xfff3c4, map.isNight ? 0.2 : 0.24);
    for (const [sx, sz] of [
      [-14, -6],
      [0, 4],
      [14, -3]
    ]) {
      const sh = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 20), shaftMat);
      sh.position.set(sx, 8.5, sz);
      sh.rotation.set(0, 0.25, -0.35);
      sh.visible = this.tier.shafts;
      this.mapGroup.add(sh);
      this.lightShafts.push(sh);
    }
    const emitters = [
      { x: map.citadel.x - 3.8, y: citY + 2.2, z: map.citadel.z, color: 0xffb347, intensity: 3.0 },
      { x: map.spawnGates[0].x, y: 2.0, z: map.spawnGates[0].z, color: 0xf43f5e, intensity: 2.4 }
    ];
    if (map.magmaZones?.[0]) {
      emitters.push({ x: map.magmaZones[0].x, y: 1.0, z: map.magmaZones[0].z, color: 0xf97316, intensity: 3.0 });
    } else if (props.crystals?.[0]) {
      emitters.push({ x: props.crystals[0].x, y: 1.4, z: props.crystals[0].z, color: 0x22d3ee, intensity: 2.4 });
    }
    this.pointLights.forEach((pl, i) => {
      if (i === 4) return;
      const em = emitters[i];
      pl.intensity = em ? em.intensity : 0;
      if (em) {
        pl.position.set(em.x, em.y, em.z);
        pl.color.setHex(em.color);
      }
    });
    this.alarmLight.position.set(map.citadel.x, citY + 4, map.citadel.z);
    this.alarmLight.color.setHex(0xff2a2a);
    this.alarmLight.intensity = 0;

    this.resetView();
    this.camFocus.copy(this.camTargetFocus);
    this.camZoom = this.userZoom;
    this.updateCitadelVisuals(1, true);
    this._updateCamera(1);
  }

  _pushAo(x, y, z, r) {
    _pos.set(x, y, z);
    _quat.identity();
    _scale.set(r, 1, r);
    this.staticAo.push(new THREE.Matrix4().compose(_pos, _quat, _scale));
  }

  _instanced(geo, mat, list, castShadow) {
    if (!list || !list.length) return;
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    im.castShadow = castShadow;
    im.receiveShadow = true;
    list.forEach((it, i) => {
      const s = it.scale || 1;
      _pos.set(it.x, it.y, it.z);
      _euler.set(0, it.rotY || 0, 0);
      _quat.setFromEuler(_euler);
      _scale.set(s, s, s);
      im.setMatrixAt(i, _m4.compose(_pos, _quat, _scale));
    });
    im.instanceMatrix.needsUpdate = true;
    this.mapGroup.add(im);
  }

  /* ----------------------------------------------------------------------- */
  /* War Council Armory -> Active Keep Garrison & World Phase                */
  /* ----------------------------------------------------------------------- */

  syncArmory(armory) {
    if (!this.citadel) return;
    const cfg = getKeepGarrisonConfig(armory);
    const u = this.citadel.userData;
    const hideGarrison = this.worldPhase === "rebuilding";
    u.watchtowerArchers?.forEach((arch, idx) => {
      arch.g.visible = !hideGarrison && idx < cfg.watchtowerArchers;
    });
    u.rooftopScorpions?.forEach((sc, idx) => {
      sc.visible = !hideGarrison && idx < cfg.rooftopScorpions;
    });
    if (u.rooftopTrebuchet) {
      u.rooftopTrebuchet.visible = !hideGarrison && Boolean(cfg.courtyardTrebuchet);
    }
    if (u.portcullisRuneRing) {
      u.portcullisRuneRing.visible = !hideGarrison;
      u.portcullisRuneRing.material.opacity = cfg.portcullisCooldown < 9 ? 0.68 : 0.4;
    }
  }

  setWorldPhase(phase, armory = null) {
    const next = ["active", "rebuilding", "grace_period", "victory"].includes(phase) ? phase : "active";
    const changed = this.worldPhase !== next;
    this.worldPhase = next;
    if (next === "rebuilding") {
      this.updateCitadelVisuals(0, true);
      if (this.citadel) this.citadel.userData.scaffold.visible = true;
    } else if (changed && next === "grace_period") {
      this.updateCitadelVisuals(1, true);
      this.triggerRepair();
    } else if (changed && next === "victory") {
      this.triggerVictoryCelebration();
    } else if (this.citadel && this.repairTimer <= 0) {
      this.citadel.userData.scaffold.visible = false;
    }
    if (armory) this.syncArmory(armory);
  }

  triggerVictoryCelebration() {
    this.celebrationTimer = Math.max(this.celebrationTimer, 11.0);
    this._spawnCoinShower(65);
    if (this.citadelBase) {
      this._spawnFireworkBurst(this.citadelBase.x - 2, this.citadelBase.y + 8.5, this.citadelBase.z, 0xfacc15);
      this._spawnFireworkBurst(this.citadelBase.x - 6, this.citadelBase.y + 7.5, this.citadelBase.z - 5, 0x38bdf8);
      this._spawnFireworkBurst(this.citadelBase.x - 6, this.citadelBase.y + 7.5, this.citadelBase.z + 5, 0xf43f5e);
    }
  }

  /* ----------------------------------------------------------------------- */
  /* 4-Stage Destructible Citadel & Rebuilding Scaffolding                   */
  /* ----------------------------------------------------------------------- */

  updateCitadelVisuals(ratio, force = false) {
    this.citadelRatio = Math.max(0, Math.min(1, ratio));
    const stage = this.worldPhase === "rebuilding" ? 3 : this.citadelRatio > 0.75 ? 0 : this.citadelRatio > 0.5 ? 1 : this.citadelRatio > 0.25 ? 2 : 3;
    if (!this.citadel || (!force && stage === this.citadelStage)) return;
    const prevStage = this.citadelStage;
    this.citadelStage = stage;
    const u = this.citadel.userData;
    u.crenFull.visible = stage === 0;
    u.crenChipped.visible = stage === 1;
    u.crenRuined.visible = stage >= 2;
    u.beams.visible = stage >= 2;
    u.decalsLight.visible = stage >= 1;
    u.decalsHeavy.visible = stage >= 2;
    u.breachWall.visible = stage < 3;
    u.breachRubble.visible = stage === 3;
    u.goldTrim.visible = stage <= 1;
    u.nwRoof.rotation.set(stage >= 2 ? 0.45 : 0, 0, stage >= 2 ? -0.35 : 0);
    u.nwRoof.position.y = stage >= 2 ? 3.95 : 4.3;
    const tattered = stage >= 2;
    u.bannerMat.map = tattered ? u.tatteredTex : u.intactTex;
    u.bannerMat.needsUpdate = true;
    for (const b of u.banners) {
      b.rotation.z = tattered ? 0.55 : 0;
      b.scale.y = tattered ? 0.82 : 1;
    }
    const showFlames = stage === 3 && this.worldPhase === "active";
    for (const f of this.flames) f.visible = showFlames;
    if (prevStage >= 0 && stage > prevStage && this.worldPhase === "active") {
      this.camShake = Math.max(this.camShake, 0.6);
      this._spawnStones(10);
    }
  }

  triggerRepair() {
    this.repairTimer = 4.5;
    if (this.citadel) this.citadel.userData.scaffold.visible = true;
  }

  _spawnStones(n) {
    if (!this.citadel) return;
    const c = this.citadelBase;
    for (let i = 0; i < n; i += 1) {
      this.stones.push({
        x: c.x - 3 + Math.random() * 6,
        y: c.y + 3.5 + Math.random() * 1.2,
        z: c.z - 3 + Math.random() * 6,
        vx: (Math.random() - 0.5) * 3,
        vy: 1 + Math.random() * 2,
        vz: (Math.random() - 0.5) * 3,
        r: Math.random() * 6,
        life: 0,
        max: 1.6 + Math.random() * 0.6
      });
    }
  }

  _updateCitadel(dt) {
    if (!this.citadel) return;
    const u = this.citadel.userData;
    const t = this.sharedUniforms.uTime.value;
    const stage = this.citadelStage;
    const rebuilding = this.worldPhase === "rebuilding";

    // Smoke emission rates per stage
    const rate = rebuilding ? 1.2 : [0, 1.6, 4.5, 7][stage] || 0;
    const anchors = u.smokeAnchors.slice(0, rebuilding ? 2 : [0, 1, 3, 4][stage] || 0);
    if (rate > 0 && anchors.length) {
      this._smokeAcc = (this._smokeAcc || 0) + dt * rate * anchors.length;
      while (this._smokeAcc >= 1) {
        this._smokeAcc -= 1;
        const a = anchors[Math.floor(Math.random() * anchors.length)];
        this.smoke.push({
          x: this.citadelBase.x + a[0] + (Math.random() - 0.5) * 0.5,
          y: this.citadelBase.y + a[1],
          z: this.citadelBase.z + a[2] + (Math.random() - 0.5) * 0.5,
          vx: 0.35 + Math.random() * 0.25,
          vy: 1.1 + Math.random() * 0.6,
          life: 0,
          max: 3.2 + Math.random() * 1.6,
          s: (stage >= 2 ? 0.8 : 0.5) + Math.random() * 0.3
        });
      }
    }
    if (stage >= 2 && !rebuilding) {
      this._emberAcc = (this._emberAcc || 0) + dt * (stage === 3 ? 18 : 7);
      while (this._emberAcc >= 1) {
        this._emberAcc -= 1;
        const a = u.flameAnchors[Math.floor(Math.random() * u.flameAnchors.length)];
        this.embers.push({
          x: this.citadelBase.x + a[0],
          y: this.citadelBase.y + a[1] + 0.3,
          z: this.citadelBase.z + a[2],
          vx: (Math.random() - 0.5) * 1.2 + 0.4,
          vy: 1.5 + Math.random() * 1.8,
          vz: (Math.random() - 0.5) * 1.2,
          life: 0,
          max: 1.2 + Math.random() * 1.0
        });
      }
    }
    for (let i = 0; i < this.flames.length; i += 1) {
      const f = this.flames[i];
      if (!f.visible) continue;
      const k = 0.85 + 0.25 * Math.sin(t * 13 + i * 1.7) + 0.1 * Math.sin(t * 23 + i);
      f.scale.set(k * 1.1, k * (1.1 + 0.25 * Math.sin(t * 9 + i)), k * 1.1);
      f.rotation.y = t * 0.8 + i;
    }
    u.torches.forEach((tc, i) => tc.scale.setScalar(0.9 + 0.2 * Math.sin(t * 11 + i * 2.1)));

    // Active Keep Garrison animations
    this.archerDrawTimer = Math.max(0, this.archerDrawTimer - dt);
    u.watchtowerArchers?.forEach((a, i) => {
      if (!a.g.visible) return;
      const pull = this.archerDrawTimer > 0 ? 0.38 * Math.sin((this.archerDrawTimer * 6 + i) * Math.PI) : 0;
      a.rightArm.rotation.x = -1.18 - pull;
      a.elbowR.rotation.x = -0.2 - pull * 0.7;
    });
    this.scorpionRecoilTimer = Math.max(0, this.scorpionRecoilTimer - dt);
    u.rooftopScorpions?.forEach((sc, i) => {
      if (!sc.visible) return;
      sc.rotation.y = -Math.PI / 2 + Math.sin(t * 1.1 + i * 1.8) * 0.18;
      if (sc.userData.arm) sc.userData.arm.position.z = -this.scorpionRecoilTimer * 0.45;
    });
    this.trebuchetSwingTimer = Math.max(0, this.trebuchetSwingTimer - dt);
    if (u.rooftopTrebuchet?.visible && u.rooftopTrebuchet.userData.arm) {
      const sw = this.trebuchetSwingTimer / 0.85;
      u.rooftopTrebuchet.userData.arm.rotation.x = -0.5 + Math.sin(sw * Math.PI) * 2.1;
    }
    if (u.portcullisRuneRing?.visible) {
      u.portcullisRuneRing.rotation.z = t * 0.8;
    }

    // Critical alarm light (active invasion only)
    const criticalActive = stage === 3 && this.worldPhase === "active";
    this.alarmLight.intensity = criticalActive ? 2.5 + 2.0 * Math.sin(t * 6) : 0;
    if (this.dioramaPass) {
      this.dioramaPass.uniforms.uDanger.value = criticalActive ? 0.5 + 0.3 * Math.sin(t * 6) : 0;
    }

    // Rebuilding scaffolding, swinging builder hammers & golden hammer sparks
    const showScaffold = rebuilding || this.repairTimer > 0;
    u.scaffold.visible = showScaffold;
    if (showScaffold) {
      if (this.repairTimer > 0) this.repairTimer = Math.max(0, this.repairTimer - dt);
      u.builderHammers?.forEach((hm, i) => {
        hm.rotation.z = Math.sin(t * 8.5 + i * 2.1) * 0.75;
      });
      this._sparkAcc = (this._sparkAcc || 0) + dt * (rebuilding ? 11 : 15);
      while (this._sparkAcc >= 1) {
        this._sparkAcc -= 1;
        const a = u.hammerAnchors[Math.floor(Math.random() * u.hammerAnchors.length)];
        this.debris.push({
          kind: "star",
          x: this.citadelBase.x + a[0],
          y: this.citadelBase.y + a[1],
          z: this.citadelBase.z + a[2],
          vx: -0.8 - Math.random() * 1.4,
          vy: 1.5 + Math.random() * 2.1,
          vz: (Math.random() - 0.5) * 2,
          rx: 0,
          ry: 0,
          life: 0,
          maxLife: 0.55,
          color: 0xfacc15,
          small: true
        });
      }
    }
  }

  /* ----------------------------------------------------------------------- */
  /* Sim sync (Multi-Jointed Miniatures & Royal Paladin Champion)            */
  /* ----------------------------------------------------------------------- */

  syncSimState(sim, dt) {
    if (!sim || !this.map) return;
    const t = this.sharedUniforms.uTime.value;
    this.syncArmory(sim.armory);

    // Invaders (7 map-specific factions as articulated alien / robot rigs)
    const liveInv = new Set();
    const F = this._animFrame;
    for (const inv of sim.invaders) {
      liveInv.add(inv.id);
      let rec = this.invaderMeshes.get(inv.id);
      if (!rec) {
        const mesh = buildInvaderMesh(inv, this.bank);
        this._applyUnitQuality(mesh);
        this.entityGroup.add(mesh);
        rec = { mesh, unit: inv, anim: createAnimState(hashId(inv.id)), px: inv.x, pz: inv.z, pyaw: inv.yaw, speed: 0, yawRate: 0, prevAtk: inv.atkTimer, prevFlash: 0 };
        this.invaderMeshes.set(inv.id, rec);
      }
      rec.unit = inv;
      const m = rec.mesh;
      const bob = inv.flying ? Math.sin(t * 4.5 + inv.dist) * 0.14 : 0;
      m.position.set(inv.x, inv.y + bob, inv.z);
      m.rotation.y = inv.yaw;
      this._fillMotion(F, rec, inv.x, inv.z, inv.yaw, dt, t);
      F.moving = !inv.attacking && !(inv.stunTimer > 0) && rec.speed > 0.08;
      F.strike = inv.atkTimer > rec.prevAtk + 0.05;
      rec.prevAtk = inv.atkTimer;
      const W = Math.min(0.6, (inv.cooldown || 1) * 0.6);
      F.windup = inv.attacking && inv.atkTimer > 0 && inv.atkTimer < W ? 1 - inv.atkTimer / W : 0;
      F.cooldown = inv.cooldown || 1;
      F.hit = inv.hitFlash > rec.prevFlash + 0.01;
      rec.prevFlash = inv.hitFlash;
      F.engaged = Boolean(inv.attacking);
      F.victory = false;
      F.pack = 1;
      F.garrison = 0;
      stepUnitAnimation(m, rec.anim, F);
      const ud = m.userData;
      if (ud.flightBase) {
        const ground = getMapHeight(this.map.id, inv.x, inv.z);
        const sc = m.scale.y || 1;
        const lift = Math.max(0.05, (m.position.y - ground) / sc);
        ud.flightBase.position.y = -lift;
        if (ud.stem) ud.stem.scale.y = Math.max(0.01, lift - 0.15);
      }
    }
    for (const [id, rec] of this.invaderMeshes.entries()) {
      if (!liveInv.has(id)) {
        if (rec.unit?.killed && this.worldPhase === "active") this._startDying(rec);
        else this.entityGroup.remove(rec.mesh);
        this.invaderMeshes.delete(id);
      }
    }

    // Allied troops, siege engines & Royal Paladin Hero Champion (articulated miniature rigs)
    const liveAlly = new Set();
    for (const a of sim.allies) {
      liveAlly.add(a.id);
      const key = `${a.isChampion ? "CHAMP" : a.stats.lineId}:${a.stats.metalTier}:${a.stats.weaponId || ""}:${a.stats.ageIndex || 0}:${a.championLabel || ""}`;
      let rec = this.allyMeshes.get(a.id);
      if (!rec || rec.key !== key) {
        if (rec) this.entityGroup.remove(rec.mesh);
        const mesh = buildTroopMesh(a.stats, this.bank, {
          championLabel: a.championLabel,
          bannerColor: this.bannerColor,
          seed: hashId(a.id)
        });
        this._applyUnitQuality(mesh);
        this.entityGroup.add(mesh);
        rec = {
          mesh,
          key,
          unit: a,
          anim: createAnimState(hashId(a.id)),
          px: rec ? rec.px : a.x,
          pz: rec ? rec.pz : a.z,
          pyaw: a.yaw,
          speed: 0,
          yawRate: 0,
          prevSwing: a.swing || 0,
          prevFlash: 0,
          lastStrikeT: -99
        };
        this.allyMeshes.set(a.id, rec);
      }
      rec.unit = a;
      const m = rec.mesh;
      const celebrateHop = this.worldPhase === "victory" ? Math.abs(Math.sin(t * 5.5 + a.walkPhase)) * 0.22 : 0;
      m.position.set(a.x, a.y + celebrateHop, a.z);
      m.rotation.y = a.yaw;
      this._fillMotion(F, rec, a.x, a.z, a.yaw, dt, t);
      const cd = a.stats.cooldown || 1;
      F.moving = Boolean(a.moving) && rec.speed > 0.05;
      F.strike = (a.swing || 0) > rec.prevSwing + 0.3;
      rec.prevSwing = a.swing || 0;
      if (F.strike) rec.lastStrikeT = t;
      const engaged = !a.moving && t - rec.lastStrikeT < cd + 0.6;
      const W = Math.min(0.5, cd * 0.55);
      F.windup = engaged && a.atkTimer > 0 && a.atkTimer < W ? 1 - a.atkTimer / W : 0;
      F.cooldown = cd;
      F.hit = (a.hitFlash || 0) > rec.prevFlash + 0.01;
      rec.prevFlash = a.hitFlash || 0;
      F.engaged = engaged;
      F.victory = this.worldPhase === "victory";
      F.pack = a.pack ?? 1;
      F.garrison = a.garrison?.length || 0;
      stepUnitAnimation(m, rec.anim, F);
    }
    for (const [id, rec] of this.allyMeshes.entries()) {
      if (!liveAlly.has(id)) {
        const u = rec.unit;
        if (u && !u.garrisoned && u.hp <= 0 && this.worldPhase !== "rebuilding") this._startDying(rec);
        else this.entityGroup.remove(rec.mesh);
        this.allyMeshes.delete(id);
      }
    }

    // Instanced projectiles
    let ac = 0;
    let bc = 0;
    for (const p of sim.projectiles) {
      _pos.set(p.x, p.y, p.z);
      if (p.kind === "boulder" || p.kind === "stone") {
        if (bc >= 80) continue;
        _euler.set(p.t * 9, p.t * 7, 0);
        _quat.setFromEuler(_euler);
        _scale.setScalar(p.kind === "stone" ? 0.28 : p.aoe > 2.3 ? 1.35 : 1.0);
        this.boulderInst.setMatrixAt(bc++, _m4.compose(_pos, _quat, _scale));
      } else if (p.kind !== "bullet") {
        if (ac >= 260) continue;
        _dir.set(p.x - (p.px ?? p.sx), p.y - (p.py ?? p.sy), p.z - (p.pz ?? p.sz));
        if (_dir.lengthSq() < 1e-6) _dir.set(p.tx - p.sx, p.ty - p.sy, p.tz - p.sz);
        _quat.setFromUnitVectors(_zAxis, _dir.normalize());
        const s = p.kind === "bolt" ? 1.7 : p.kind === "javelin" ? 1.35 : 1;
        _scale.set(s, s, s);
        this.arrowInst.setMatrixAt(ac++, _m4.compose(_pos, _quat, _scale));
      }
    }
    this.arrowInst.count = ac;
    this.arrowInst.instanceMatrix.needsUpdate = true;
    this.boulderInst.count = bc;
    this.boulderInst.instanceMatrix.needsUpdate = true;

    // Contact AO discs
    let ao = 0;
    for (const mtx of this.staticAo) {
      if (ao >= 360) break;
      this.aoInst.setMatrixAt(ao++, mtx);
    }
    const pushDyn = (x, z, s) => {
      if (ao >= 360) return;
      _pos.set(x, getMapHeight(this.map.id, x, z) + 0.03, z);
      _quat.identity();
      _scale.set(s, 1, s);
      this.aoInst.setMatrixAt(ao++, _m4.compose(_pos, _quat, _scale));
    };
    for (const inv of sim.invaders) pushDyn(inv.x, inv.z, inv.isFinalBoss ? 3.2 : inv.isBoss ? 2.6 : inv.type === "siege_walker" ? 1.7 : 0.95);
    for (const a of sim.allies) {
      pushDyn(a.x, a.z, a.isChampion ? 1.9 : a.stats.mount === "elephant" ? 2.0 : a.stats.role === "siege" ? 1.8 : a.stats.mount ? 1.3 : 0.78);
    }
    this.aoInst.count = ao;
    this.aoInst.instanceMatrix.needsUpdate = true;
  }

  _fillMotion(F, rec, x, z, yaw, dt, t) {
    const dx = x - rec.px;
    const dz = z - rec.pz;
    rec.px = x;
    rec.pz = z;
    let dist = Math.hypot(dx, dz);
    if (dist > 3) dist = 0;
    const fwd = dist > 0 ? dx * Math.sin(yaw) + dz * Math.cos(yaw) : 0;
    const spd = dt > 0 ? dist / dt : 0;
    rec.speed += (spd - rec.speed) * Math.min(1, dt * 10);
    let dyaw = yaw - rec.pyaw;
    while (dyaw > Math.PI) dyaw -= Math.PI * 2;
    while (dyaw < -Math.PI) dyaw += Math.PI * 2;
    rec.pyaw = yaw;
    const yr = dt > 0 ? dyaw / dt : 0;
    rec.yawRate += (Math.max(-6, Math.min(6, yr)) - rec.yawRate) * Math.min(1, dt * 6);
    F.dt = dt;
    F.t = t;
    F.speed = rec.speed;
    F.fwd = dist > 3 ? 0 : fwd;
    F.yawRate = rec.yawRate;
  }

  _startDying(rec) {
    beginDeath(rec.mesh, rec.anim);
    this.dyingUnits.push(rec);
    while (this.dyingUnits.length > MAX_DYING_UNITS) {
      const old = this.dyingUnits.shift();
      this.entityGroup.remove(old.mesh);
    }
  }

  _updateDying(dt) {
    if (!this.dyingUnits.length) return;
    this.dyingUnits = this.dyingUnits.filter((rec) => {
      const done = stepDeathAnimation(rec.mesh, rec.anim, dt);
      if (done) this.entityGroup.remove(rec.mesh);
      return !done;
    });
  }

  _spawnSparks(x, y, z, n = 8, color = 0xfff1b8) {
    for (let i = 0; i < n; i += 1) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.6 + Math.random() * 2.6;
      this.debris.push({
        kind: "star",
        x,
        y,
        z,
        vx: Math.cos(ang) * spd,
        vy: 1.2 + Math.random() * 2.4,
        vz: Math.sin(ang) * spd,
        rx: 0,
        ry: 0,
        life: 0,
        maxLife: 0.32 + Math.random() * 0.2,
        color,
        small: true
      });
    }
  }

  clearSimEntities() {
    for (const r of this.invaderMeshes.values()) this.entityGroup.remove(r.mesh);
    for (const r of this.allyMeshes.values()) this.entityGroup.remove(r.mesh);
    for (const r of this.dyingUnits) this.entityGroup.remove(r.mesh);
    this.invaderMeshes.clear();
    this.allyMeshes.clear();
    this.dyingUnits = [];
    this.arrowInst.count = 0;
    this.boulderInst.count = 0;
  }

  /* ----------------------------------------------------------------------- */
  /* Sim events -> VFX (Portcullis Shockwave, Fireworks & Coin Shower)       */
  /* ----------------------------------------------------------------------- */

  _spawnBurst(x, y, z, isBoss) {
    const count = isBoss ? 44 : 14;
    const palette = [0xfacc15, 0x38bdf8, 0xf472b6, 0x4ade80];
    for (let i = 0; i < count; i += 1) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (1.5 + Math.random() * 3.5) * (isBoss ? 1.5 : 1);
      this.debris.push({
        kind: i % 3 === 0 ? "gear" : i % 3 === 1 ? "spring" : "star",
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
        color: palette[i % palette.length]
      });
    }
  }

  _spawnFireworkBurst(x, y, z, primaryHex = 0xfacc15) {
    const palette = [primaryHex, 0xfef08a, 0x38bdf8, 0xf43f5e, 0x4ade80, 0xc084fc];
    for (let i = 0; i < 34; i += 1) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const spd = 4.0 + Math.random() * 4.8;
      this.debris.push({
        kind: "star",
        x,
        y,
        z,
        vx: Math.sin(phi) * Math.cos(theta) * spd,
        vy: Math.cos(phi) * spd + 2.5,
        vz: Math.sin(phi) * Math.sin(theta) * spd,
        rx: Math.random() * 6,
        ry: Math.random() * 6,
        life: 0,
        maxLife: 1.35 + Math.random() * 0.5,
        color: palette[i % palette.length],
        noBounce: true
      });
    }
  }

  _spawnCoinShower(count = 45) {
    const cx = this.citadelBase ? this.citadelBase.x - 4 : 12;
    const cz = this.citadelBase ? this.citadelBase.z : 0;
    for (let i = 0; i < count && this.coins.length < 220; i += 1) {
      this.coins.push({
        x: cx + (Math.random() - 0.5) * 26,
        y: 12 + Math.random() * 9,
        z: cz + (Math.random() - 0.5) * 18,
        vx: (Math.random() - 0.5) * 1.4,
        vy: -1.5 - Math.random() * 2.5,
        vz: (Math.random() - 0.5) * 1.4,
        rx: Math.random() * 6,
        ry: Math.random() * 6,
        life: 0,
        maxLife: 3.6 + Math.random() * 1.4
      });
    }
  }

  _spawnPortcullisShockwave(x, y, z) {
    const geo = new THREE.PlaneGeometry(1, 1);
    geo.rotateX(-Math.PI / 2);
    const mat = createPortcullisShockwaveMaterial();
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y + 0.12, z);
    this.vfxGroup.add(m);
    this.shockwaves.push({ mesh: m, mat, life: 0, maxLife: 0.68, maxRadius: 14.0 });
    this.camShake = Math.max(this.camShake, 0.35);
  }

  _spawnBolt(points, colorHex) {
    if (!points || points.length < 2) return;
    const pts = [];
    for (let i = 0; i < points.length - 1; i += 1) {
      const a = points[i];
      const b = points[i + 1];
      pts.push(new THREE.Vector3(a.x, a.y, a.z));
      pts.push(
        new THREE.Vector3(
          (a.x + b.x) * 0.5 + (Math.random() - 0.5) * 0.5,
          (a.y + b.y) * 0.5 + 0.4,
          (a.z + b.z) * 0.5 + (Math.random() - 0.5) * 0.5
        )
      );
      pts.push(new THREE.Vector3(b.x, b.y, b.z));
    }
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 1 })
    );
    this.vfxGroup.add(line);
    this.bolts.push({ line, life: 0, maxLife: 0.22 });
  }

  _spawnRing(x, y, z, radius, colorHex) {
    if (this.rings.length > 40) return;
    const geo = new THREE.RingGeometry(0.18, 0.32, 24);
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false })
    );
    mesh.position.set(x, y + 0.08, z);
    this.vfxGroup.add(mesh);
    this.rings.push({ mesh, target: Math.max(1.5, radius * 3), life: 0, maxLife: 0.42 });
  }

  _puff(x, y, z, n = 3) {
    for (let i = 0; i < n; i += 1) {
      this.smoke.push({
        x: x + (Math.random() - 0.5) * 0.4,
        y,
        z: z + (Math.random() - 0.5) * 0.4,
        vx: (Math.random() - 0.5) * 0.4,
        vy: 0.6 + Math.random() * 0.5,
        life: 0,
        max: 0.9 + Math.random() * 0.4,
        s: 0.32
      });
    }
  }

  processSimEvents(events = []) {
    for (const ev of events) {
      switch (ev.type) {
        case "bot_gear_burst":
          this._spawnBurst(ev.x, ev.y, ev.z, ev.isBoss);
          if (ev.isBoss) this.camShake = ev.isFinalBoss ? 1.2 : 0.9;
          break;
        case "soldier_parachute": {
          const para = buildParachuteSoldierMesh(Boolean(ev.isChampion));
          para.position.set(ev.x, ev.y, ev.z);
          this.vfxGroup.add(para);
          this.parachutes.push({ mesh: para, sx: ev.x, sz: ev.z, life: 0, maxLife: 2.4 });
          break;
        }
        case "champion_rally":
          this._spawnRing(ev.x, ev.y, ev.z, 1.8, 0xfacc15);
          break;
        case "portcullis_shockwave":
          this._spawnPortcullisShockwave(ev.x, ev.y, ev.z);
          break;
        case "keep_scorpion_fire":
          this.scorpionRecoilTimer = 0.45;
          break;
        case "keep_trebuchet_fire":
          this.trebuchetSwingTimer = 0.85;
          break;
        case "campaign_victory":
          this.triggerVictoryCelebration();
          break;
        case "chain_lightning":
          this._spawnBolt(ev.points, ev.color || 0xfacc15);
          break;
        case "plasma_shot":
          this._spawnBolt([ev.from, ev.to], ev.color || 0xc084fc);
          break;
        case "boulder_impact":
          this._spawnRing(ev.x, ev.y, ev.z, ev.radius || 2, 0xd6a77a);
          this._puff(ev.x, ev.y + 0.2, ev.z, 4);
          this.camShake = Math.max(this.camShake, 0.18);
          break;
        case "cannon_puff":
          this._puff(ev.x, ev.y, ev.z, 2);
          break;
        case "shield_deflect":
          this._spawnSparks(ev.x, ev.y, ev.z, 9, 0xfff1b8);
          break;
        case "crit_spark":
          this._spawnSparks(ev.x, ev.y, ev.z, 6, 0xfacc15);
          break;
        case "projectile_fired":
          if (ev.lineId === "hand_cannoneer") this._puff(ev.x, ev.y, ev.z, 2);
          if (ev.kind === "boulder" || ev.kind === "bolt") {
            this._puff(ev.x, ev.y, ev.z, ev.kind === "boulder" ? 3 : 1);
            this._spawnSparks(ev.x, ev.y, ev.z, 4, 0xffb347);
          }
          break;
        case "starfall": {
          const meteor = new THREE.Mesh(this.dressGeos.star, this.bank.glowViolet);
          meteor.scale.setScalar(2.6);
          meteor.position.set(ev.x - 2, ev.y + 12, ev.z - 1.5);
          this.vfxGroup.add(meteor);
          this.starfalls.push({ mesh: meteor, tx: ev.x, ty: ev.y + 0.2, tz: ev.z, r: ev.radius, life: 0, maxLife: 0.4 });
          break;
        }
        case "windmill_gust":
          this._spawnRing(-4, 1.0, 0, 14, 0xdbeafe);
          break;
        case "garrison":
        case "ungarrison":
          this._spawnRing(ev.x, ev.y, ev.z, 0.8, 0x4ade80);
          break;
        case "ally_spawn":
          this._spawnRing(ev.x, ev.y, ev.z, 0.6, 0x38bdf8);
          break;
        case "boss_arrival":
          this.bossDollyTimer = ev.isFinalBoss ? 3.2 : 2.5;
          this.bossFocusPos.set(ev.x * 0.6, ev.y + 0.9, ev.z * 0.6);
          this.camShake = ev.isFinalBoss ? 0.95 : 0.7;
          break;
        case "citadel_hit":
          this.camShake = Math.max(this.camShake, ev.ratio < 0.5 ? 0.55 : 0.25);
          if (ev.ratio <= 0.5) this._spawnStones(3);
          if (this.citadel) this.citadelHitKick = 0.25;
          break;
        case "citadel_volley":
          this.archerDrawTimer = 0.5;
          break;
        default:
          break;
      }
    }
  }

  /* ----------------------------------------------------------------------- */
  /* Per-frame VFX                                                           */
  /* ----------------------------------------------------------------------- */

  _updateVfx(dt) {
    const t = this.sharedUniforms.uTime.value;
    for (const wm of this.windmills) wm.userData.sailGroup.rotation.z += dt * 1.45;
    for (const sg of this.spawnGates) sg.userData.portalRing.rotation.x += dt * 2.2;

    //Ongoing Wave 15 Campaign Victory fireworks & coin shower
    if (this.celebrationTimer > 0 || this.worldPhase === "victory") {
      if (this.celebrationTimer > 0) this.celebrationTimer = Math.max(0, this.celebrationTimer - dt);
      this._fireworkAcc += dt * (this.celebrationTimer > 0 ? 1.8 : 0.7);
      while (this._fireworkAcc >= 1) {
        this._fireworkAcc -= 1;
        const fx = (Math.random() - 0.3) * 28;
        const fz = (Math.random() - 0.5) * 18;
        const hues = [0xfacc15, 0x38bdf8, 0xf43f5e, 0x4ade80, 0xc084fc];
        this._spawnFireworkBurst(fx, 7.5 + Math.random() * 4.5, fz, hues[Math.floor(Math.random() * hues.length)]);
        this._spawnCoinShower(12);
      }
    }

    // Parachuting soldiers float home to the Keep
    const cx = this.map?.citadel?.x ?? 20;
    const cz = this.map?.citadel?.z ?? 0;
    this.parachutes = this.parachutes.filter((p) => {
      p.life += dt;
      const k = Math.min(1, p.life / p.maxLife);
      p.mesh.position.set(p.sx + (cx - p.sx) * k, 1.2 + Math.sin(k * Math.PI) * 4.2, p.sz + (cz - p.sz) * k);
      p.mesh.rotation.z = Math.sin(p.life * 4) * 0.14;
      if (k >= 1) this.vfxGroup.remove(p.mesh);
      return k < 1;
    });

    // Gears, springs & stars (including fireworks)
    let gc = 0;
    let sc = 0;
    let stc = 0;
    this.debris = this.debris.filter((d) => {
      d.life += dt;
      if (d.life >= d.maxLife) return false;
      d.vy -= (d.noBounce ? 6.2 : 11.5) * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.z += d.vz * dt;
      if (!d.noBounce && d.y < 0.15) {
        d.y = 0.15;
        d.vy = Math.abs(d.vy) * 0.5;
      }
      d.rx += dt * 7;
      d.ry += dt * 9;
      const fade = 1 - d.life / d.maxLife;
      _pos.set(d.x, d.y, d.z);
      _euler.set(d.rx, d.ry, 0);
      _quat.setFromEuler(_euler);
      _scale.setScalar(Math.max(0.08, fade * (d.small ? 0.4 : d.noBounce ? 1.35 : 1)));
      _m4.compose(_pos, _quat, _scale);
      if (d.kind === "gear" && gc < 180) this.gearInst.setMatrixAt(gc++, _m4);
      else if (d.kind === "spring" && sc < 120) this.springInst.setMatrixAt(sc++, _m4);
      else if (d.kind === "star" && stc < 300) {
        this.starInst.setColorAt(stc, _color.setHex(d.color));
        this.starInst.setMatrixAt(stc++, _m4);
      }
      return true;
    });
    this.gearInst.count = gc;
    this.springInst.count = sc;
    this.starInst.count = stc;
    for (const im of [this.gearInst, this.springInst, this.starInst]) im.instanceMatrix.needsUpdate = true;
    if (this.starInst.instanceColor) this.starInst.instanceColor.needsUpdate = true;

    // Golden Coin Shower
    let cc = 0;
    this.coins = this.coins.filter((c) => {
      c.life += dt;
      if (c.life >= c.maxLife || cc >= 220) return false;
      c.vy -= 9.5 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.z += c.vz * dt;
      const gy = this.map ? getMapHeight(this.map.id, c.x, c.z) + 0.22 : 0.22;
      if (c.y < gy) {
        c.y = gy;
        c.vy = Math.abs(c.vy) * 0.52;
        c.vx *= 0.78;
        c.vz *= 0.78;
      }
      c.rx += dt * 8.5;
      c.ry += dt * 11;
      const fade = c.life > c.maxLife - 0.6 ? Math.max(0.05, (c.maxLife - c.life) / 0.6) : 1;
      _pos.set(c.x, c.y, c.z);
      _euler.set(c.rx, c.ry, 0);
      _quat.setFromEuler(_euler);
      _scale.setScalar(1.15 * fade);
      this.coinInst.setMatrixAt(cc++, _m4.compose(_pos, _quat, _scale));
      return true;
    });
    this.coinInst.count = cc;
    this.coinInst.instanceMatrix.needsUpdate = true;

    // Portcullis arcane GLSL shockwaves
    this.shockwaves = this.shockwaves.filter((sw) => {
      sw.life += dt;
      const k = Math.min(1, sw.life / sw.maxLife);
      if (k >= 1) {
        this.vfxGroup.remove(sw.mesh);
        sw.mesh.geometry.dispose();
        sw.mat.dispose();
        return false;
      }
      sw.mat.uniforms.uProgress.value = k;
      const rad = 1.5 + k * sw.maxRadius;
      sw.mesh.scale.set(rad, 1, rad);
      return true;
    });

    // Smoke
    let smc = 0;
    this.smoke = this.smoke.filter((p) => {
      p.life += dt;
      if (p.life >= p.max || smc >= 140) return false;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy *= 1 - dt * 0.3;
      const k = p.life / p.max;
      _pos.set(p.x, p.y, p.z);
      _euler.set(0, p.life, 0);
      _quat.setFromEuler(_euler);
      _scale.setScalar(p.s * (0.6 + k * 1.8) * (1 - Math.max(0, k - 0.75) * 3));
      this.smokeInst.setMatrixAt(smc++, _m4.compose(_pos, _quat, _scale));
      return true;
    });
    this.smokeInst.count = smc;
    this.smokeInst.instanceMatrix.needsUpdate = true;

    // Embers
    let ec = 0;
    this.embers = this.embers.filter((p) => {
      p.life += dt;
      if (p.life >= p.max || ec >= 120) return false;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.vy -= 0.6 * dt;
      _pos.set(p.x + Math.sin(t * 5 + p.max * 10) * 0.08, p.y, p.z);
      _quat.identity();
      _scale.setScalar(1 - p.life / p.max);
      this.emberInst.setMatrixAt(ec++, _m4.compose(_pos, _quat, _scale));
      return true;
    });
    this.emberInst.count = ec;
    this.emberInst.instanceMatrix.needsUpdate = true;

    // Falling stone chunks
    let stn = 0;
    const groundY = this.citadelBase ? this.citadelBase.y + 0.2 : 0.2;
    this.stones = this.stones.filter((s) => {
      s.life += dt;
      if (s.life >= s.max || stn >= 70) return false;
      s.vy -= 12 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      if (s.y < groundY) {
        s.y = groundY;
        s.vy = Math.abs(s.vy) * 0.3;
        s.vx *= 0.6;
        s.vz *= 0.6;
      }
      s.r += dt * 5;
      _pos.set(s.x, s.y, s.z);
      _euler.set(s.r, s.r * 0.7, 0);
      _quat.setFromEuler(_euler);
      _scale.setScalar(1);
      this.stoneInst.setMatrixAt(stn++, _m4.compose(_pos, _quat, _scale));
      return true;
    });
    this.stoneInst.count = stn;
    this.stoneInst.instanceMatrix.needsUpdate = true;

    this.bolts = this.bolts.filter((b) => {
      b.life += dt;
      if (b.life >= b.maxLife) {
        this.vfxGroup.remove(b.line);
        b.line.geometry.dispose();
        b.line.material.dispose();
        return false;
      }
      b.line.material.opacity = 1 - b.life / b.maxLife;
      return true;
    });

    this.rings = this.rings.filter((r) => {
      r.life += dt;
      const k = r.life / r.maxLife;
      if (k >= 1) {
        this.vfxGroup.remove(r.mesh);
        r.mesh.geometry.dispose();
        r.mesh.material.dispose();
        return false;
      }
      r.mesh.scale.setScalar(1 + k * r.target);
      r.mesh.material.opacity = 0.88 * (1 - k);
      return true;
    });

    this.starfalls = this.starfalls.filter((s) => {
      s.life += dt;
      const k = Math.min(1, s.life / s.maxLife);
      s.mesh.position.set(s.tx - 2 * (1 - k), s.ty + (1 - k) * 12, s.tz - 1.5 * (1 - k));
      s.mesh.rotation.y += dt * 12;
      if (k >= 1) {
        this._spawnRing(s.tx, s.ty, s.tz, s.r || 3, 0x818cf8);
        this.vfxGroup.remove(s.mesh);
        return false;
      }
      return true;
    });

    if (this.citadel && this.citadelBase) {
      this.citadelHitKick = Math.max(0, (this.citadelHitKick || 0) - dt);
      const k = this.citadelHitKick * (this.citadelStage >= 2 ? 0.25 : 0.1);
      this.citadel.position.set(
        this.citadelBase.x + (Math.random() - 0.5) * k,
        this.citadelBase.y,
        this.citadelBase.z + (Math.random() - 0.5) * k
      );
    }
  }

  _aspectScale() {
    return this.camera.aspect < 1.6 ? 1.6 / Math.max(0.9, this.camera.aspect) : 1.0;
  }

  _updateCamera(dt) {
    if (this.bossDollyTimer > 0) this.bossDollyTimer = Math.max(0, this.bossDollyTimer - dt);
    const boss = this.bossDollyTimer > 0;
    const focus = boss ? this.bossFocusPos : this.camTargetFocus;
    const zoom = boss ? Math.max(1.55, this.userZoom) : this.userZoom;
    const k = 1 - Math.exp(-7 * dt);
    this.camFocus.lerp(focus, k);
    this.camZoom += (zoom - this.camZoom) * k;
    const inv = this._aspectScale() / Math.max(0.5, this.camZoom);
    this.camShake = Math.max(0, this.camShake - dt * 2.6);
    const sx = (Math.random() - 0.5) * this.camShake * 0.4;
    const sy = (Math.random() - 0.5) * this.camShake * 0.3;
    this.camera.position.set(
      this.camFocus.x + this.baseCamOffset.x * inv + sx,
      this.camFocus.y + this.baseCamOffset.y * inv + sy,
      this.camFocus.z + this.baseCamOffset.z * inv
    );
    this.camera.lookAt(this.camFocus);
    if (this.dioramaPass) {
      const pr = this.renderer.getPixelRatio();
      this.dioramaPass.uniforms.uBand.value = boss ? 0.13 : 0.24 + Math.min(0.12, (this.camZoom - 1) * 0.06);
      this.dioramaPass.uniforms.uBlur.value = (boss ? 6.5 : 4.0) * pr;
    }
  }

  render(dt) {
    this.sharedUniforms.uTime.value += dt;
    updateDragonShimmer(this.sharedUniforms.uTime.value);
    updateMaterialAnimations(this.sharedUniforms.uTime.value);
    this._updateDying(dt);
    this._updateCitadel(dt);
    this._updateVfx(dt);
    this._updateCamera(dt);
    this._monitorFps(performance.now());
    if (this.composer) this.composer.render(dt);
    else this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.canvas.removeEventListener("pointerdown", this._onDown);
    this.canvas.removeEventListener("pointermove", this._onMove);
    this.canvas.removeEventListener("pointerup", this._onUp);
    this.canvas.removeEventListener("pointercancel", this._onUp);
    this.canvas.removeEventListener("wheel", this._onWheel);
    this._disposeComposer();
    for (const g of [this.mapGroup, this.entityGroup, this.vfxGroup]) this._clearGroup(g);
    this.renderer.dispose();
  }
}
