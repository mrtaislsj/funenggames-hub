// HD-2D Safari Zone World Orchestrator (fixed single-angle ~50 deg overhead diorama camera).
// Public API is unchanged from the prototype so safari-ui.js and safari-3d-battle.js keep working.
// Internals: sculpted splat-shaded terrain (safari-terrain + safari-shaders + safari-textures),
// instanced high-craft assets (safari-assets), articulated trainer & bikes (safari-trainer),
// cinematic lighting + EffectComposer post-processing with automatic quality tiers (safari-postfx).
// Strictly ZERO emojis and ZERO SVG.

import * as THREE from "three";
import { SAFARI_BIOME_BY_ID, getWeeklySafariBiome } from "./safari-roster.js";
import {
  ENCOUNTER_PATCHES,
  SPAWN,
  WATER_LEVEL,
  WORLD_HALF,
  buildColliderIndex,
  evaluateMove,
  generateWorldLayout,
  getBiomeAtPosition,
  getSplatWeights,
  getTerrainHeight,
  getWalkHeight,
  getWaterProfile,
  isInsideAcroRail,
  isInsideBikeEnclave,
  setActiveBiome
} from "./safari-terrain.js";
import { configureTextureQuality, getTerrainTextureArrays, PARTICLE_TILES } from "./safari-textures.js";
import { createLagoonOceanMaterial, createTerrainMaterial, createWetlandWaterMaterial } from "./safari-shaders.js";
import { ParticlePool, buildSafariWorldAssets } from "./safari-assets.js";
import { createSafariTrainer } from "./safari-trainer.js";
import { QUALITY_TIERS, SafariPostFX, guessInitialTier } from "./safari-postfx.js";

export { getTerrainHeight, getBiomeAtPosition, isInsideBikeEnclave };

const GRASS_BY_TIER = { high: 9000, medium: 6000, low: 3200 };
const LIGHTS_BY_TIER = { high: 4, medium: 3, low: 2 };
const PARTICLES_BY_TIER = { high: 1, medium: 0.75, low: 0.45 };

const LEAF_TINT = {
  savanna: [0.55, 0.85, 0.3],
  wetlands: [0.4, 0.8, 0.6],
  crater: [0.9, 0.55, 0.25],
  lagoon: [0.4, 0.9, 0.8],
  ruins: [0.8, 0.85, 0.95]
};
const DUST_TINT = {
  savanna: [0.82, 0.74, 0.55],
  wetlands: [0.55, 0.5, 0.4],
  crater: [0.35, 0.32, 0.32],
  lagoon: [0.95, 0.92, 0.82],
  ruins: [0.8, 0.8, 0.78]
};

export class Safari3DWorld {
  constructor({ canvas, overlayLayer, audio, biome = null, onStepChanged, onBiomeChanged, onEncounterTriggered, onFeederActivated, onHintMessage }) {
    // Weekly rotation: the whole reserve is ONE biome. Must be set before any terrain query.
    this.activeBiome = setActiveBiome(biome || getWeeklySafariBiome(Date.now()));
    this.canvas = canvas;
    this.overlayLayer = overlayLayer;
    this.audio = audio;
    this.onStepChanged = onStepChanged || (() => {});
    this.onBiomeChanged = onBiomeChanged || (() => {});
    this.onEncounterTriggered = onEncounterTriggered || (() => {});
    this.onFeederActivated = onFeederActivated || (() => {});
    this.onHintMessage = onHintMessage || (() => {});

    this.initialTierId = guessInitialTier();
    const tier = QUALITY_TIERS[this.initialTierId];

    // 1. Renderer
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1, tier.dprCap, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    configureTextureQuality({ anisotropy: Math.min(8, this.renderer.capabilities.getMaxAnisotropy()), terrainSize: 256 });

    // 2. Scene, fog & fixed overhead camera (~50.2 deg pitch looking NNW, zero rotation)
    const bMeta0 = SAFARI_BIOME_BY_ID[this.activeBiome] || SAFARI_BIOME_BY_ID.savanna;
    this.scene = new THREE.Scene();
    this.skyColor = new THREE.Color(bMeta0.skyHex);
    this.fog = new THREE.FogExp2(bMeta0.fogHex, bMeta0.fogDensity * 0.85);
    this.scene.fog = this.fog;
    this.scene.background = this.fog.color;

    this.baseFov = 40;
    this.camera = new THREE.PerspectiveCamera(this.baseFov, 16 / 9, 0.5, 140);
    this.baseCameraOffset = new THREE.Vector3(3.2, 15.8, 12.8);
    this.cameraFocus = new THREE.Vector3(SPAWN.x, 0.5, SPAWN.z);
    this.cameraFocusVel = new THREE.Vector3();
    this.cameraDesiredFocus = new THREE.Vector3(SPAWN.x, 0.5, SPAWN.z);
    this.cameraZoom = 1.0;
    this.cameraZoomVel = 0;
    this.cameraTargetZoom = 1.0;
    this.battleFocusPoint = null;
    this.cameraShake = 0;
    this.cameraBob = 0;

    // 3. Lighting
    this.hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x2f5e38, 0.78);
    this.scene.add(this.hemiLight);
    this.dirLight = new THREE.DirectionalLight(0xfff3c4, 1.55);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.set(tier.shadowMap, tier.shadowMap);
    this.dirLight.shadow.camera.near = 2;
    this.dirLight.shadow.camera.far = 60;
    const dCam = 19;
    this.dirLight.shadow.camera.left = -dCam;
    this.dirLight.shadow.camera.right = dCam;
    this.dirLight.shadow.camera.top = dCam;
    this.dirLight.shadow.camera.bottom = -dCam;
    this.dirLight.shadow.bias = -0.0005;
    this.dirLight.shadow.normalBias = 0.03;
    this.scene.add(this.dirLight);
    this.scene.add(this.dirLight.target);

    this.pointLights = [];
    for (let i = 0; i < LIGHTS_BY_TIER[this.initialTierId]; i += 1) {
      const pl = new THREE.PointLight(0xffffff, 0, 8, 2);
      this.scene.add(pl);
      this.pointLights.push(pl);
    }
    this.lightAssignTimer = 0;
    this.assignedEmitters = [];

    // Shared uniforms (wind, parting, water, particles)
    this.shaderUniforms = {
      uTime: { value: 0 },
      uPlayerPos: { value: new THREE.Vector3(SPAWN.x, 0, SPAWN.z) },
      uBattlePos: { value: new THREE.Vector4(0, 0, 0, 0) },
      uSunDir: { value: new THREE.Vector3(0.5, 0.8, 0.4) },
      uSunColor: { value: new THREE.Color(0xfff3c4) },
      uSkyColor: { value: new THREE.Color(0x9fd8ff) },
      uPointScale: { value: 400 }
    };

    // Player / expedition state
    this.player = {
      x: SPAWN.x,
      y: getTerrainHeight(SPAWN.x, SPAWN.z),
      z: SPAWN.z,
      vy: 0,
      onGround: true,
      facingYaw: Math.PI,
      walkCycle: 0,
      bikeMode: "foot",
      wheelieAmount: 0,
      stepAccumDist: 0,
      encounterGraceSteps: 3
    };
    this.stepsLeft = 500;
    this.feederStepsLeft = 0;
    this.activeFeederBiome = null;
    this.currentBiome = this.activeBiome;
    this.expeditionActive = false;
    this.inBattle = false;
    this.hintCooldown = 0;
    this.keys = new Set();
    this.joystickVec = { x: 0, y: 0 };
    this.viewportW = 800;
    this.viewportH = 450;
    this._lastDt = 1 / 60;
    this._fxTimer = 0;
    this._moveBlend = 0;

    // 4. World content
    this.layout = generateWorldLayout();
    this.colliders = buildColliderIndex(this.layout.colliders);
    this.encounterZones = ENCOUNTER_PATCHES.map((p) => ({ ...p, biome: this.activeBiome }));
    this._buildTerrainMesh();
    this._buildWater();
    this.assets = buildSafariWorldAssets({
      scene: this.scene,
      shared: this.shaderUniforms,
      layout: this.layout,
      quality: { grassCount: GRASS_BY_TIER[this.initialTierId], particleScale: PARTICLES_BY_TIER[this.initialTierId] }
    });
    this.feederMeshes = this.assets.feeders;
    this.fx = {
      normal: new ParticlePool(this.scene, this.shaderUniforms, { capacity: 320 }),
      glow: new ParticlePool(this.scene, this.shaderUniforms, { capacity: 256, additive: true })
    };
    this._buildChibiTrainer({ gender: "girl" });

    // 5. Post-processing with automatic tiers
    this.postfx = new SafariPostFX({
      renderer: this.renderer,
      scene: this.scene,
      camera: this.camera,
      initialTier: this.initialTierId,
      onTierChanged: (t) => this._onTierChanged(t)
    });
    this.assets.setShaftsVisible(tier.shafts);

    this._snapCameraImmediate();
  }

  /* ----------------------------------------------------------------------- */
  /* Build                                                                   */
  /* ----------------------------------------------------------------------- */

  _buildTerrainMesh() {
    const segs = this.initialTierId === "high" ? 224 : this.initialTierId === "medium" ? 176 : 140;
    const size = WORLD_HALF * 2 + 16;
    const geo = new THREE.PlaneGeometry(size, size, segs, segs);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const sa = new Float32Array(pos.count * 4);
    const sb = new Float32Array(pos.count * 4);
    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, getTerrainHeight(x, z));
      const cx = Math.max(-WORLD_HALF - 4, Math.min(WORLD_HALF + 4, x));
      const cz = Math.max(-WORLD_HALF - 4, Math.min(WORLD_HALF + 4, z));
      const w = getSplatWeights(cx, cz);
      sa[i * 4] = w[0];
      sa[i * 4 + 1] = w[1];
      sa[i * 4 + 2] = w[2];
      sa[i * 4 + 3] = w[3];
      sb[i * 4] = w[4];
      sb[i * 4 + 1] = w[5];
      sb[i * 4 + 2] = w[6];
      sb[i * 4 + 3] = w[7];
    }
    geo.setAttribute("aSplatA", new THREE.BufferAttribute(sa, 4));
    geo.setAttribute("aSplatB", new THREE.BufferAttribute(sb, 4));
    geo.computeVertexNormals();
    geo.computeBoundingSphere();

    const arrays = getTerrainTextureArrays();
    this.terrainMat = createTerrainMaterial({
      arrays,
      shared: this.shaderUniforms,
      texScale: 0.34,
      lagoon: getWaterProfile() === "ocean" ? { x: 0, z: 0, r: 400 } : { x: 9999, z: 9999, r: 1 },
      waterLevel: WATER_LEVEL
    });
    this.terrain = new THREE.Mesh(geo, this.terrainMat);
    this.terrain.receiveShadow = true;
    this.terrain.castShadow = this.initialTierId !== "low";
    this.scene.add(this.terrain);

    const skirt = new THREE.Mesh(
      new THREE.PlaneGeometry(260, 260),
      new THREE.MeshStandardMaterial({ color: 0x2a4a26, roughness: 1 })
    );
    skirt.rotation.x = -Math.PI / 2;
    skirt.position.y = -0.9;
    skirt.receiveShadow = true;
    this.scene.add(skirt);
  }

  _makeDepthTexture(rect) {
    const N = 256;
    const data = new Uint8Array(N * N * 4);
    for (let j = 0; j < N; j += 1) {
      for (let i = 0; i < N; i += 1) {
        const x = rect.x + ((i + 0.5) / N) * rect.w;
        const z = rect.z + ((j + 0.5) / N) * rect.d;
        const depth = Math.max(0, Math.min(1, (WATER_LEVEL - getTerrainHeight(x, z)) / 1.6));
        const k = (j * N + i) * 4;
        data[k] = depth * 255;
        data[k + 1] = 0;
        data[k + 2] = 0;
        data[k + 3] = 255;
      }
    }
    const tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearFilter;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    return tex;
  }

  _buildWater() {
    this.waterMeshes = [];
    const kind = getWaterProfile();
    if (!kind) return;
    // One full-map water surface; the depth texture discards it everywhere the ground is dry.
    const half = WORLD_HALF + 8;
    const rect = { x: -half, z: -half, w: half * 2, d: half * 2 };
    const depthTex = this._makeDepthTexture(rect);
    const mat =
      kind === "ocean"
        ? createLagoonOceanMaterial({ shared: this.shaderUniforms, depthTex, rect })
        : createWetlandWaterMaterial({ shared: this.shaderUniforms, depthTex, rect });
    const segs = kind === "ocean" ? (this.initialTierId === "low" ? 80 : 160) : 1;
    const geo = new THREE.PlaneGeometry(rect.w, rect.d, segs, segs);
    geo.rotateX(-Math.PI / 2);
    const water = new THREE.Mesh(geo, mat);
    water.position.set(0, WATER_LEVEL, 0);
    water.renderOrder = 3;
    this.scene.add(water);
    this.waterMeshes.push(water);
  }

  _buildChibiTrainer(user = {}) {
    if (this.trainer) {
      this.scene.remove(this.trainer.group);
      this.trainer.dispose();
    }
    this.trainer = createSafariTrainer(user);
    this.trainerGroup = this.trainer.group;
    this.trainer.setBikeMode(this.player.bikeMode);
    this.scene.add(this.trainerGroup);
  }

  _onTierChanged(tier) {
    const s = tier.shadowMap;
    if (this.dirLight.shadow.mapSize.x !== s) {
      this.dirLight.shadow.mapSize.set(s, s);
      if (this.dirLight.shadow.map) {
        this.dirLight.shadow.map.dispose();
        this.dirLight.shadow.map = null;
      }
    }
    const base = QUALITY_TIERS[this.initialTierId].grassFraction;
    this.assets.setGrassFraction(tier.grassFraction / base);
    this.assets.setShaftsVisible(tier.shafts);
    this._syncPointScale();
  }

  _syncPointScale() {
    const pr = this.renderer.getPixelRatio();
    this.shaderUniforms.uPointScale.value = (this.viewportH * pr) / (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2));
  }

  /* ----------------------------------------------------------------------- */
  /* Public API (unchanged)                                                  */
  /* ----------------------------------------------------------------------- */

  resize(width, height) {
    const w = Math.max(320, Math.floor(width));
    const h = Math.max(220, Math.floor(height));
    this.viewportW = w;
    this.viewportH = h;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.postfx.setSize(w, h);
    this._syncPointScale();
  }

  setStudentLook(user = {}) {
    this._buildChibiTrainer(user);
    this._syncTrainerTransform(0);
  }

  resetForExpedition({ steps = 500 } = {}) {
    this.stepsLeft = steps;
    this.feederStepsLeft = 0;
    this.activeFeederBiome = null;
    this.player.x = SPAWN.x;
    this.player.z = SPAWN.z;
    this.player.y = getTerrainHeight(SPAWN.x, SPAWN.z);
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
    this.currentBiome = this.activeBiome;
    this.shaderUniforms.uBattlePos.value.w = 0;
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
      this.cameraTargetZoom = isDramatic ? 0.5 : 0.56;
      this.postfx.setBattleFocus(true, isDramatic);
    } else {
      this.inBattle = false;
      this.battleFocusPoint = null;
      this.cameraTargetZoom = 1.0;
      this.player.encounterGraceSteps = 3;
      this.shaderUniforms.uBattlePos.value.w = 0;
      this.postfx.setBattleFocus(false);
    }
  }

  setBattleStagePosition(vec3OrNull) {
    const u = this.shaderUniforms.uBattlePos.value;
    if (vec3OrNull) u.set(vec3OrNull.x, vec3OrNull.y, vec3OrNull.z, 1);
    else u.w = 0;
  }

  addCameraShake(amount = 0.08) {
    this.cameraShake = Math.min(0.35, this.cameraShake + amount);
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
    if (next !== "foot") this.audio?.playBikeBell();
    else this.audio?.playStep();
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
    for (const f of this.feederMeshes) {
      if (Math.hypot(this.player.x - f.spot.x, this.player.z - f.spot.z) <= 3.6) {
        this.activatePokeblockFeeder(this.activeBiome, f);
        return;
      }
    }
    if (this.player.onGround) {
      const isAcro = this.player.bikeMode === "acro";
      this.player.vy = isAcro ? 8.4 : 6.3;
      this.player.onGround = false;
      if (isAcro) {
        this.player.wheelieAmount = 1.0;
        this.audio?.playAcroWheelie();
      } else {
        this.audio?.playHop();
      }
    }
  }

  activatePokeblockFeeder(biomeId = null, feederRef = null) {
    const targetBiome = biomeId || this.activeBiome;
    this.feederStepsLeft = 25;
    this.activeFeederBiome = targetBiome;
    this.audio?.playFeederPlace();
    const f = feederRef || this.feederMeshes.find((ff) => ff.spot.biome === targetBiome) || this.feederMeshes[0];
    if (f) {
      const y = getTerrainHeight(f.spot.x, f.spot.z) + 1.8;
      for (let i = 0; i < 26; i += 1) {
        const a = (i / 26) * Math.PI * 2;
        this.fx.glow.emit({ x: f.spot.x, y, z: f.spot.z, vx: Math.cos(a) * 2.2, vy: 1.5 + Math.random() * 1.5, vz: Math.sin(a) * 2.2, life: 1.1, size: 0.35, sizeEnd: 0.05, color: [2.4, 1.0, 1.8], tile: PARTICLE_TILES.star, gravity: 2, drag: 1.5 });
      }
    }
    this.onFeederActivated({ biome: targetBiome, stepsLeft: 25 });
  }

  /* ----------------------------------------------------------------------- */
  /* Internals                                                               */
  /* ----------------------------------------------------------------------- */

  _snapCameraImmediate() {
    this.cameraFocus.set(this.player.x, this.player.y + 0.65, this.player.z);
    this.cameraDesiredFocus.copy(this.cameraFocus);
    this.cameraFocusVel.set(0, 0, 0);
    this.cameraZoom = this.cameraTargetZoom;
    this.cameraZoomVel = 0;
    this._applyFixedOverheadCamera(0);
  }

  _applyFixedOverheadCamera(t) {
    const z = this.cameraZoom;
    const shake = this.cameraShake;
    const sx = shake * (Math.sin(t * 61.3) * 0.6 + Math.sin(t * 37.1) * 0.4);
    const sy = shake * Math.sin(t * 53.7) * 0.5;
    const fx = this.cameraFocus.x + sx;
    const fy = this.cameraFocus.y + sy + this.cameraBob;
    const fz = this.cameraFocus.z;
    this.camera.position.set(fx + this.baseCameraOffset.x * z, fy + this.baseCameraOffset.y * z, fz + this.baseCameraOffset.z * z);
    // Translation only: always look along the identical fixed overhead vector (zero rotation).
    this.camera.lookAt(fx, fy, fz);
    const zoomT = THREE.MathUtils.clamp((1 - z) / 0.45, 0, 1);
    const fov = this.baseFov + zoomT * 6;
    if (Math.abs(this.camera.fov - fov) > 0.01) {
      this.camera.fov = fov;
      this.camera.updateProjectionMatrix();
      this._syncPointScale();
    }
  }

  _syncBikeVisibility() {
    this.trainer?.setBikeMode(this.player.bikeMode);
  }

  _emitHint(msg) {
    if (this.hintCooldown <= 0) {
      this.hintCooldown = 1.8;
      this.onHintMessage(msg);
    }
  }

  _canMoveTo(nx, nz) {
    const r = evaluateMove(this.player.x, this.player.z, nx, nz, this.player.bikeMode, this.colliders, {
      airborne: !this.player.onGround,
      playerY: this.player.y
    });
    if (r.ok) {
      if (r.ledgeHop) this._pendingLedgeHop = true;
      return true;
    }
    if (r.reason === "rail") this._emitHint("White Stepping-Stone Rail! Press [B] or Bike button for ACRO BIKE to cross!");
    else if (r.reason === "slope") this._emitHint("Steep Mud Slope! Switch to MACH BIKE [B] for turbo speed to climb!");
    else if (r.reason === "jump") this._emitHint("Elevated Hop Terrace! Press [SPACE] or HOP while moving to jump up!");
    else if (r.reason === "acro_jump") this._emitHint("High Vault Crag! Switch to ACRO BIKE [B] and press [SPACE] / HOP to bunny-hop up!");
    else if (r.reason === "ledge") this._emitHint("One-way ledge! Hop down from above, or walk around the end to climb back up.");
    else if (r.reason === "cliff") this._emitHint("Too steep to climb! Look for carved steps, a bike ramp/rail, or a hop crag.");
    return false;
  }

  _syncTrainerTransform(dt, isMoving = false, speedRatio = 1) {
    if (!this.trainerGroup) return { footfall: false };
    this.trainerGroup.position.set(this.player.x, this.player.y, this.player.z);
    this.trainerGroup.rotation.y = this.player.facingYaw;
    if (this.player.bikeMode === "acro") {
      const targetWheelie = !this.player.onGround || isMoving ? 0.28 : 0.14;
      this.player.wheelieAmount += (targetWheelie - this.player.wheelieAmount) * Math.min(1, dt * 10);
    } else {
      this.player.wheelieAmount *= Math.max(0, 1 - dt * 10);
    }
    if (isMoving && this.player.bikeMode === "foot") this.player.walkCycle += dt * 10.5;
    return this.trainer.update(Math.max(dt, 1e-4), {
      moving: isMoving,
      speedRatio,
      onGround: this.player.onGround,
      vy: this.player.vy,
      wheelie: this.player.wheelieAmount,
      facingYaw: this.player.facingYaw
    });
  }

  _emitLeafBurst(biome) {
    const tint = LEAF_TINT[biome] || LEAF_TINT.savanna;
    for (let i = 0; i < 8; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const sp = 0.8 + Math.random() * 1.6;
      const v = 0.85 + Math.random() * 0.3;
      this.fx.normal.emit({
        x: this.player.x + Math.cos(a) * 0.25,
        y: this.player.y + 0.4 + Math.random() * 0.3,
        z: this.player.z + Math.sin(a) * 0.25,
        vx: Math.cos(a) * sp,
        vy: 2.2 + Math.random() * 1.8,
        vz: Math.sin(a) * sp,
        life: 0.9 + Math.random() * 0.5,
        size: 0.2 + Math.random() * 0.12,
        color: [tint[0] * v, tint[1] * v, tint[2] * v],
        tile: PARTICLE_TILES.leaf,
        gravity: 5.5,
        drag: 1.4
      });
    }
  }

  _emitDust(count, spread, biome, sizeMul = 1) {
    const c = DUST_TINT[biome] || DUST_TINT.savanna;
    for (let i = 0; i < count; i += 1) {
      const a = Math.random() * Math.PI * 2;
      this.fx.normal.emit({
        x: this.player.x + Math.cos(a) * spread * 0.4,
        y: this.player.y + 0.08,
        z: this.player.z + Math.sin(a) * spread * 0.4,
        vx: Math.cos(a) * spread,
        vy: 0.5 + Math.random() * 0.4,
        vz: Math.sin(a) * spread,
        life: 0.55 + Math.random() * 0.25,
        size: 0.3 * sizeMul,
        sizeEnd: 0.75 * sizeMul,
        color: c,
        tile: PARTICLE_TILES.dust,
        drag: 3,
        alpha: 0.75
      });
    }
  }

  _checkStepAndEncounter(distMoved) {
    this.player.stepAccumDist += distMoved;
    if (this.player.stepAccumDist < 1.65) return;
    this.player.stepAccumDist -= 1.65;

    this.stepsLeft = Math.max(0, this.stepsLeft - 1);
    if (this.feederStepsLeft > 0) {
      this.feederStepsLeft = Math.max(0, this.feederStepsLeft - 1);
      if (this.feederStepsLeft === 0) this.activeFeederBiome = null;
    }

    let hitZone = null;
    for (const z of this.encounterZones) {
      if (Math.hypot(this.player.x - z.x, this.player.z - z.z) <= z.r) {
        hitZone = z;
        break;
      }
    }
    if (hitZone) {
      this.audio?.playGrassRustle();
      this._emitLeafBurst(hitZone.biome);
    } else if (this.player.bikeMode === "foot") {
      this.audio?.playStep();
    }

    this.onStepChanged({ stepsLeft: this.stepsLeft, feederStepsLeft: this.feederStepsLeft, activeFeederBiome: this.activeFeederBiome });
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
        this.onEncounterTriggered({ biome: this.activeBiome, isEnclave, feederActive });
      }
    }
  }

  _assignPointLights(t) {
    const emitters = this.assets.lightEmitters;
    const fx = this.cameraFocus.x;
    const fz = this.cameraFocus.z;
    if (this.lightAssignTimer <= 0) {
      this.lightAssignTimer = 0.25;
      this.assignedEmitters = emitters
        .map((e) => ({ e, d: Math.hypot(e.x - fx, e.z - fz) }))
        .filter((o) => o.d < 22)
        .sort((a, b) => a.d - b.d)
        .slice(0, this.pointLights.length)
        .map((o) => o.e);
    }
    for (let i = 0; i < this.pointLights.length; i += 1) {
      const pl = this.pointLights[i];
      const e = this.assignedEmitters[i];
      if (!e) {
        pl.intensity = 0;
        continue;
      }
      pl.position.set(e.x, e.y, e.z);
      pl.color.setHex(e.color);
      pl.distance = e.distance;
      let k = 1;
      if (e.magma) k = 0.8 + Math.sin(t * 4.2 + e.x) * 0.15 + Math.sin(t * 11.3 + e.z) * 0.08;
      else if (e.feeder) k = this.feederStepsLeft > 0 && this.activeFeederBiome === e.feeder ? 1.8 + Math.sin(t * 6) * 0.3 : 0.6;
      else k = 0.85 + Math.sin(t * 2.4 + e.x) * 0.12;
      pl.intensity = e.intensity * k;
    }
  }

  update(dtSec) {
    const dt = Math.min(0.05, Math.max(0.001, dtSec));
    this._lastDt = dt;
    this.shaderUniforms.uTime.value += dt;
    const t = this.shaderUniforms.uTime.value;
    if (this.hintCooldown > 0) this.hintCooldown = Math.max(0, this.hintCooldown - dt);
    this.lightAssignTimer -= dt;

    // 1. Movement
    let moveX = this.joystickVec.x;
    let moveZ = this.joystickVec.y;
    if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) moveZ -= 1;
    if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) moveZ += 1;
    if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) moveX -= 1;
    if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) moveX += 1;

    let isMoving = false;
    const speedMult = this.player.bikeMode === "mach" ? 1.88 : this.player.bikeMode === "acro" ? 1.28 : 1.0;
    if (this.expeditionActive && !this.inBattle && this.stepsLeft > 0) {
      const mag = Math.hypot(moveX, moveZ);
      if (mag > 0.08) {
        isMoving = true;
        const nxDir = moveX / Math.max(1, mag);
        const nzDir = moveZ / Math.max(1, mag);
        const baseSpeed = 6.2 * speedMult;
        const candX = this.player.x + nxDir * baseSpeed * dt;
        const candZ = this.player.z + nzDir * baseSpeed * dt;
        const prevX = this.player.x;
        const prevZ = this.player.z;
        this._pendingLedgeHop = false;
        if (this._canMoveTo(candX, candZ)) {
          this.player.x = candX;
          this.player.z = candZ;
        } else if (this._canMoveTo(candX, this.player.z)) {
          this.player.x = candX;
        } else if (this._canMoveTo(this.player.x, candZ)) {
          this.player.z = candZ;
        }
        if (this._pendingLedgeHop && this.player.onGround) {
          this.player.vy = 3.6;
          this.player.onGround = false;
          this.audio?.playHop();
        }
        const targetYaw = Math.atan2(-nxDir, -nzDir);
        let diff = targetYaw - this.player.facingYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.player.facingYaw += diff * Math.min(1, dt * 14);
        const moved = Math.hypot(this.player.x - prevX, this.player.z - prevZ);
        if (moved > 0.0001) this._checkStepAndEncounter(moved);
        else isMoving = false;
      }
    }

    // Vertical: hop / ledge drop / rail ride
    const groundY = getWalkHeight(this.player.x, this.player.z);
    const wasAirborne = !this.player.onGround;
    if (!this.player.onGround || this.player.y > groundY + 0.02) {
      this.player.vy -= 18.5 * dt;
      this.player.y += this.player.vy * dt;
      if (this.player.y <= groundY) {
        const stepUp = groundY - this.player.y;
        this.player.y = groundY;
        if (this.player.vy <= 0 || stepUp > 0.16) {
          this.player.vy = 0;
          this.player.onGround = true;
        }
      }
    } else {
      this.player.y = groundY;
    }
    if (wasAirborne && this.player.onGround) {
      this._emitDust(8, 1.6, this.currentBiome, 1);
      this.addCameraShake(0.03);
    }

    this.shaderUniforms.uPlayerPos.value.set(this.player.x, this.player.y, this.player.z);
    const res = this._syncTrainerTransform(dt, isMoving, speedMult);

    // Footfall dust, Mach mud spray, Acro rail sparks
    this._fxTimer -= dt;
    if (res?.footfall && this.player.onGround) this._emitDust(2, 0.6, this.currentBiome, 0.7);
    if (isMoving && this.player.onGround && this._fxTimer <= 0) {
      this._fxTimer = 0.045;
      const back = { x: Math.sin(this.player.facingYaw), z: Math.cos(this.player.facingYaw) };
      if (this.player.bikeMode === "mach") {
        for (let i = 0; i < 2; i += 1) {
          this.fx.normal.emit({
            x: this.player.x + back.x * 0.45,
            y: this.player.y + 0.15,
            z: this.player.z + back.z * 0.45,
            vx: back.x * 2.5 + (Math.random() - 0.5) * 1.4,
            vy: 1.8 + Math.random() * 1.4,
            vz: back.z * 2.5 + (Math.random() - 0.5) * 1.4,
            life: 0.5,
            size: 0.12 + Math.random() * 0.08,
            color: [0.36, 0.25, 0.15],
            tile: PARTICLE_TILES.orb,
            gravity: 9
          });
        }
      } else if (this.player.bikeMode === "acro" && isInsideAcroRail(this.player.x, this.player.z)) {
        this.fx.glow.emit({
          x: this.player.x + back.x * 0.35,
          y: this.player.y + 0.05,
          z: this.player.z + back.z * 0.35,
          vx: (Math.random() - 0.5) * 1.5,
          vy: 1 + Math.random(),
          vz: (Math.random() - 0.5) * 1.5,
          life: 0.4,
          size: 0.16,
          sizeEnd: 0.02,
          color: [0.6, 2.2, 2.6],
          tile: PARTICLE_TILES.star,
          gravity: 4
        });
      }
    }

    // 2. Biome lighting / fog transitions
    const detectedBiome = getBiomeAtPosition(this.player.x, this.player.z);
    if (detectedBiome !== this.currentBiome) {
      this.currentBiome = detectedBiome;
      this.onBiomeChanged(detectedBiome);
    }
    const bMeta = SAFARI_BIOME_BY_ID[this.currentBiome] || SAFARI_BIOME_BY_ID.savanna;
    const blend = 1 - Math.exp(-3.2 * dt);
    this.skyColor.lerp(new THREE.Color(bMeta.skyHex), blend);
    this.fog.color.lerp(new THREE.Color(bMeta.fogHex), blend);
    this.fog.density += (bMeta.fogDensity * 0.85 - this.fog.density) * blend;
    this.dirLight.color.lerp(new THREE.Color(bMeta.sunHex), blend);
    const targetSunInt = this.currentBiome === "ruins" ? 1.1 : this.currentBiome === "crater" ? 1.3 : 1.6;
    this.dirLight.intensity += (targetSunInt - this.dirLight.intensity) * blend;
    const targetHemi = this.currentBiome === "ruins" ? 0.62 : 0.78;
    this.hemiLight.intensity += (targetHemi - this.hemiLight.intensity) * blend;
    this.shaderUniforms.uSkyColor.value.copy(this.skyColor);
    this.shaderUniforms.uSunColor.value.copy(this.dirLight.color).multiplyScalar(this.dirLight.intensity * 0.7);

    // 3. Animated assets, lights, particles
    this.assets.update(t, { activeFeederBiome: this.activeFeederBiome, feederActive: this.feederStepsLeft > 0 });
    this._assignPointLights(t);
    this.fx.normal.update(dt);
    this.fx.glow.update(dt);

    // 4. Critically damped spring camera (translation only) + walk bob + shake
    if (this.battleFocusPoint) this.cameraDesiredFocus.copy(this.battleFocusPoint);
    else this.cameraDesiredFocus.set(this.player.x, this.player.y + 0.65, this.player.z);
    const w = 7.0;
    const ax = (this.cameraDesiredFocus.x - this.cameraFocus.x) * w * w - this.cameraFocusVel.x * 2 * w;
    const ay = (this.cameraDesiredFocus.y - this.cameraFocus.y) * w * w - this.cameraFocusVel.y * 2 * w;
    const az = (this.cameraDesiredFocus.z - this.cameraFocus.z) * w * w - this.cameraFocusVel.z * 2 * w;
    this.cameraFocusVel.x += ax * dt;
    this.cameraFocusVel.y += ay * dt;
    this.cameraFocusVel.z += az * dt;
    this.cameraFocus.addScaledVector(this.cameraFocusVel, dt);
    const wz = 5.2;
    const za = (this.cameraTargetZoom - this.cameraZoom) * wz * wz - this.cameraZoomVel * 2 * wz;
    this.cameraZoomVel += za * dt;
    this.cameraZoom += this.cameraZoomVel * dt;
    this._moveBlend += ((isMoving && this.player.bikeMode === "foot" && !this.inBattle ? 1 : 0) - this._moveBlend) * Math.min(1, dt * 6);
    this.cameraBob = Math.sin(this.player.walkCycle * 2) * 0.04 * this._moveBlend;
    this.cameraShake = Math.max(0, this.cameraShake - dt * 0.9);
    this._applyFixedOverheadCamera(t);

    // Sun shadow frustum tracks the camera focus
    this.dirLight.target.position.copy(this.cameraFocus);
    this.dirLight.position.set(this.cameraFocus.x + 13, this.cameraFocus.y + 24, this.cameraFocus.z + 11);
    this.shaderUniforms.uSunDir.value.set(13, 24, 11).normalize();
  }

  render() {
    this.postfx.render(this._lastDt);
  }

  dispose() {
    this.postfx.dispose();
    this.scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
    });
    this.renderer.dispose();
  }
}
