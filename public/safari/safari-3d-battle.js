// Exact Pokemon Emerald 3D Safari Battle Stage & Physics Engine
// Stages wild encounters directly inside the zoomed-in 3D clearing:
// 1. Throw Safari Ball: Parabolic 3D Safari Ball arc, capture beam flash, 3 ground physics wobbles, 3D star-burst celebration
// 2. Throw Pokeblock: Tosses a 3D faceted Pokeblock cube; checks hidden Emerald Nature to reduce flee rate & boost catch odds
// 3. Go Near: Steps the 3D chibi trainer closer (doubling catch rate and flee rate)
// 4. Run: Smoothly zooms fixed overhead camera back out to 3D exploration
// Strictly ZERO emojis and ZERO SVG.

import * as THREE from "three";
import { SafariGifBillboard } from "./safari-gif-billboard.js";
import { getTerrainHeight } from "./safari-3d-world.js";
import { POKEBLOCK_TYPES } from "./safari-roster.js";
import { PARTICLE_TILES, getContactShadowTexture, getSafariBallCamoTexture } from "./safari-textures.js";
import { boulderGeometry, fernGeometry } from "./safari-assets.js";

const CLEARING_TUFTS = 44;
const BIOME_BOULDER_TINT = { savanna: 0xffffff, wetlands: 0xd1fae5, crater: 0x6b5a5a, lagoon: 0xfff7e0, ruins: 0xdbe4ff };

function starGeometry() {
  const s = new THREE.Shape();
  for (let i = 0; i <= 10; i += 1) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const r = i % 2 === 0 ? 0.16 : 0.07;
    if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 1 });
  g.center();
  return g;
}

export class Safari3DBattle {
  constructor({ world, overlayLayer, audio, onBattleMessage, onBattleEnded, onCatchConfirmed }) {
    this.world = world;
    this.audio = audio;
    this.onBattleMessage = onBattleMessage || (() => {});
    this.onBattleEnded = onBattleEnded || (() => {});
    this.onCatchConfirmed = onCatchConfirmed || (async () => ({}));

    this.stageGroup = new THREE.Group();
    this.stageGroup.visible = false;
    this.world.scene.add(this.stageGroup);

    // Big-production biome battle diorama: trampled clearing decal, dense ring of swaying
    // tall grass, biome boulders & ferns, rarity-tinted rim light and floating motes.
    this.clearingDecal = new THREE.Mesh(
      new THREE.PlaneGeometry(3.6, 3.6),
      new THREE.MeshBasicMaterial({ map: getContactShadowTexture(), transparent: true, opacity: 0.45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
    );
    this.clearingDecal.rotation.x = -Math.PI / 2;
    this.clearingDecal.position.y = 0.04;
    this.clearingDecal.renderOrder = 1;
    this.stageGroup.add(this.clearingDecal);

    const assets = this.world.assets;
    this.clearingGrass = new THREE.InstancedMesh(assets.grassGeo, assets.grassMat, CLEARING_TUFTS);
    this.clearingGrass.frustumCulled = false;
    this.clearingGrass.receiveShadow = true;
    this.world.scene.add(this.clearingGrass);
    this.clearingGrass.visible = false;

    this.clearingBoulderMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 });
    this.clearingBoulders = new THREE.InstancedMesh(boulderGeometry(true, 12), this.clearingBoulderMat, 3);
    this.clearingBoulders.castShadow = true;
    this.clearingBoulders.receiveShadow = true;
    this.clearingBoulders.frustumCulled = false;
    this.clearingBoulders.visible = false;
    this.world.scene.add(this.clearingBoulders);
    this.clearingFerns = new THREE.InstancedMesh(fernGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }), 6);
    this.clearingFerns.frustumCulled = false;
    this.clearingFerns.visible = false;
    this.world.scene.add(this.clearingFerns);

    this.rimLight = new THREE.SpotLight(0xffffff, 0, 14, 0.65, 0.6, 1.4);
    this.world.scene.add(this.rimLight);
    this.world.scene.add(this.rimLight.target);
    this.moteTimer = 0;

    // Animated GitHub GIF Sprite Billboard mounted on the wild turf clearing
    this.wildBillboard = new SafariGifBillboard({ overlayLayer });
    this.wildBillboard.group.position.set(0, 0.08, 0);
    this.stageGroup.add(this.wildBillboard.group);

    // 3D Emerald Camo Safari Ball Mesh
    this.ballGroup = this._build3DSafariBall();
    this.ballGroup.visible = false;
    this.world.scene.add(this.ballGroup);

    // 3D Capture Beam Flash Sphere
    const beamMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    beamMat.color.setRGB(3.2, 0.7, 1.0);
    this.beamFlash = new THREE.Mesh(new THREE.SphereGeometry(0.95, 20, 16), beamMat);
    this.beamFlash.visible = false;
    this.world.scene.add(this.beamFlash);

    // Faceted translucent crystal Pokeblock cube with a glowing inner core
    const pbShape = new THREE.Shape();
    const hs = 0.11;
    pbShape.moveTo(-hs, -hs);
    pbShape.lineTo(hs, -hs);
    pbShape.lineTo(hs, hs);
    pbShape.lineTo(-hs, hs);
    pbShape.closePath();
    const pbGeo = new THREE.ExtrudeGeometry(pbShape, { depth: 0.22, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 1 });
    pbGeo.center();
    this.pokeblockMat = new THREE.MeshPhysicalMaterial({
      color: 0xec4899,
      emissive: 0xec4899,
      emissiveIntensity: 0.55,
      roughness: 0.06,
      metalness: 0.0,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      transparent: true,
      opacity: 0.82,
      flatShading: true
    });
    this.pokeblockMesh = new THREE.Mesh(pbGeo, this.pokeblockMat);
    this.pokeblockCoreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), this.pokeblockCoreMat);
    this.pokeblockMesh.add(core);
    this.pokeblockMesh.visible = false;
    this.pokeblockMesh.castShadow = true;
    this.world.scene.add(this.pokeblockMesh);

    // Golden 3D star-burst celebration
    this.burstParticles = [];
    const starGeo = starGeometry();
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd34d, emissive: 0xffb300, emissiveIntensity: 2.6, roughness: 0.25, metalness: 0.6 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4c2, emissiveIntensity: 2.2, roughness: 0.3 });
    for (let i = 0; i < 36; i += 1) {
      const m = new THREE.Mesh(starGeo, i % 4 === 0 ? whiteMat : goldMat);
      m.visible = false;
      this.world.scene.add(m);
      this.burstParticles.push({
        mesh: m,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0
      });
    }

    this.active = false;
    this.busy = false;
    this.encounter = null;
    this.trainerAnchor = new THREE.Vector3();
    this.wildAnchor = new THREE.Vector3();
    this.nearSteps = 0;
    this.pokeblockCatchBonus = 0;
    this.pokeblockFleeMult = 1.0;
    this.eatingTurns = 0;
    this.ballsUsedThisFight = 0;
    this.animQueue = null;
  }

  _build3DSafariBall() {
    const grp = new THREE.Group();
    // Metallic clear-coated shells: camo-green top / pearl-white bottom (one UV-mapped sphere)
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 32, 20),
      new THREE.MeshPhysicalMaterial({ map: getSafariBallCamoTexture(), roughness: 0.28, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 })
    );
    shell.castShadow = true;
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.243, 0.022, 10, 40),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.5 })
    );
    band.rotation.x = Math.PI / 2;
    const latchRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.085, 0.05, 24),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.6 })
    );
    latchRing.rotation.x = Math.PI / 2;
    latchRing.position.z = 0.225;
    const button = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 0.06, 20),
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.4, roughness: 0.2 })
    );
    button.rotation.x = Math.PI / 2;
    button.position.z = 0.245;
    this.ballButtonMat = button.material;
    grp.add(shell, band, latchRing, button);
    return grp;
  }

  _layoutClearing(encounter) {
    const wx = this.wildAnchor.x;
    const wy = this.wildAnchor.y;
    const wz = this.wildAnchor.z;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    const p = new THREE.Vector3();
    const tint = {
      savanna: [0.46, 0.8, 0.3], wetlands: [0.34, 0.72, 0.56], crater: [0.82, 0.58, 0.3], lagoon: [0.3, 0.78, 0.66], ruins: [0.66, 0.74, 0.84]
    }[encounter.biome] || [0.46, 0.8, 0.3];
    const c = new THREE.Color();
    for (let i = 0; i < CLEARING_TUFTS; i += 1) {
      // Dense ring behind & beside the Pokemon; leave the camera-facing front open.
      const a = Math.PI * 0.5 + (i / CLEARING_TUFTS) * Math.PI * 2;
      const front = Math.sin(a) > 0.55;
      const r = (front ? 2.6 : 1.55) + Math.random() * 0.9;
      const x = wx + Math.cos(a) * r;
      const z = wz + Math.sin(a) * r;
      p.set(x, getTerrainHeight(x, z) - 0.03, z);
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.random() * Math.PI);
      const sc = (front ? 0.7 : 1.15) + Math.random() * 0.4;
      s.set(sc, sc, sc);
      m.compose(p, q, s);
      this.clearingGrass.setMatrixAt(i, m);
      const v = 0.85 + Math.random() * 0.3;
      c.setRGB(tint[0] * v, tint[1] * v, tint[2] * v);
      this.clearingGrass.setColorAt(i, c);
    }
    this.clearingGrass.instanceMatrix.needsUpdate = true;
    if (this.clearingGrass.instanceColor) this.clearingGrass.instanceColor.needsUpdate = true;
    this.clearingGrass.visible = true;

    const bt = new THREE.Color(BIOME_BOULDER_TINT[encounter.biome] || 0xffffff);
    for (let i = 0; i < 3; i += 1) {
      const a = -Math.PI * 0.5 + (i - 1) * 0.95;
      const x = wx + Math.cos(a) * 2.4;
      const z = wz + Math.sin(a) * 2.4;
      p.set(x, getTerrainHeight(x, z) - 0.1, z);
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), i * 2.1);
      const sc = 0.45 + i * 0.18;
      s.set(sc, sc, sc);
      m.compose(p, q, s);
      this.clearingBoulders.setMatrixAt(i, m);
      this.clearingBoulders.setColorAt(i, bt);
    }
    this.clearingBoulders.instanceMatrix.needsUpdate = true;
    if (this.clearingBoulders.instanceColor) this.clearingBoulders.instanceColor.needsUpdate = true;
    this.clearingBoulders.visible = true;

    for (let i = 0; i < 6; i += 1) {
      const a = -Math.PI * 0.5 + (i - 2.5) * 0.55;
      const x = wx + Math.cos(a) * 1.8;
      const z = wz + Math.sin(a) * 1.8;
      p.set(x, getTerrainHeight(x, z), z);
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), i * 1.3);
      const sc = 0.8 + Math.random() * 0.5;
      s.set(sc, sc, sc);
      m.compose(p, q, s);
      this.clearingFerns.setMatrixAt(i, m);
    }
    this.clearingFerns.instanceMatrix.needsUpdate = true;
    this.clearingFerns.visible = true;

    const isDramatic = encounter.isShiny || encounter.rarity === "apex" || encounter.rarity === "epic";
    this.rimLight.color.set(encounter.isShiny ? "#fde047" : encounter.rarityMeta?.color || "#ffffff");
    this.rimLight.position.set(wx - 1.2, wy + 3.4, wz - 3.2);
    this.rimLight.target.position.set(wx, wy + 0.9, wz);
    this.rimLight.intensity = isDramatic ? 46 : 22;
    this.world.setBattleStagePosition?.(this.wildAnchor);
  }

  _hideClearing() {
    this.clearingGrass.visible = false;
    this.clearingBoulders.visible = false;
    this.clearingFerns.visible = false;
    this.rimLight.intensity = 0;
    this.world.setBattleStagePosition?.(null);
  }

  _emitFx(pool, opts) {
    this.world.fx?.[pool]?.emit(opts);
  }

  async startEncounter(encounter) {
    this.encounter = encounter;
    this.active = true;
    this.busy = true;
    this.nearSteps = 0;
    this.pokeblockCatchBonus = 0;
    this.pokeblockFleeMult = 1.0;
    this.eatingTurns = 0;
    this.ballsUsedThisFight = 0;
    this.pokeblockMesh.visible = false;
    this.ballGroup.visible = false;

    // Stage clearing offset neatly North-East of trainer so both are framed cleanly under the fixed ~50 deg camera!
    const px = this.world.player.x;
    const pz = this.world.player.z;
    const wx = Math.max(-42, Math.min(42, px + 2.5));
    const wz = Math.max(-42, Math.min(42, pz - 2.6));
    const wy = getTerrainHeight(wx, wz);

    this.trainerAnchor.set(px, this.world.player.y, pz);
    this.wildAnchor.set(wx, wy, wz);

    // Face trainer toward the wild Pokemon
    this.world.player.facingYaw = Math.atan2(-(wx - px), -(wz - pz));

    this.stageGroup.position.copy(this.wildAnchor);
    this.stageGroup.visible = true;
    this._layoutClearing(encounter);

    const isDramatic = encounter.isShiny || encounter.rarity === "apex" || encounter.rarity === "epic";
    const midFocus = new THREE.Vector3(
      (px + wx) * 0.5,
      Math.max(this.world.player.y, wy) + 0.75,
      (pz + wz) * 0.5
    );
    this.world.setBattleCameraFocus(midFocus, { isDramatic });

    const worldScale = encounter.rarity === "apex" ? 1.32 : encounter.rarity === "epic" ? 1.16 : 1.0;
    await this.wildBillboard.setPokemon({
      dexId: encounter.dexId,
      isShiny: encounter.isShiny,
      rarity: encounter.rarity,
      worldScale
    });

    this.audio?.startBattleBgm({ isIntense: isDramatic });
    this.audio?.playPokemonCry(encounter.dexId, encounter.isShiny);

    this.busy = false;
    const shinyPrefix = encounter.isShiny ? "SHINY " : "";
    const enclaveTag = encounter.isEnclave ? " (Hidden Bike Enclave!)" : "";
    this.onBattleMessage(
      `Wild ${shinyPrefix}${encounter.name} appeared${enclaveTag}!`
    );
  }

  getEffectiveRates() {
    if (!this.encounter) return { catchRate: 0.3, fleeRate: 0.1 };
    const nearCatchMult = this.nearSteps === 0 ? 1.0 : Math.pow(2, 1) * (1 + (this.nearSteps - 1) * 0.25);
    const nearFleeMult = this.nearSteps === 0 ? 1.0 : Math.pow(2, 1) * (1 + (this.nearSteps - 1) * 0.28);

    const catchRate = Math.max(
      0.05,
      Math.min(0.94, this.encounter.baseCatchRate * nearCatchMult + this.pokeblockCatchBonus)
    );
    const fleeRate = Math.max(
      0.02,
      Math.min(0.82, this.encounter.baseFleeRate * nearFleeMult * this.pokeblockFleeMult)
    );
    return { catchRate, fleeRate };
  }

  _trainerCurrentPos() {
    const t = this.nearSteps * 0.2;
    return new THREE.Vector3().lerpVectors(this.trainerAnchor, this.wildAnchor, Math.min(0.56, t));
  }

  /**
   * Action 1: Parabolic 3D Safari Ball throw -> beam flash -> 3 wobbles -> capture star-burst or break-free
   */
  throwSafariBall({ ballsRemainingBeforeThrow }) {
    if (!this.active || this.busy || !this.encounter) return false;
    if (ballsRemainingBeforeThrow <= 0) {
      this.onBattleMessage("Out of Safari Balls!");
      return false;
    }

    this.busy = true;
    this.ballsUsedThisFight += 1;
    const { catchRate } = this.getEffectiveRates();
    const isCaught = Math.random() < catchRate;
    const shakesToPerform = isCaught ? 3 : Math.floor(Math.random() * 3); // 0, 1, or 2 shakes on fail; 3 on catch

    const startPos = this._trainerCurrentPos().add(new THREE.Vector3(0, 1.15, 0));
    const hitPos = this.wildAnchor.clone().add(new THREE.Vector3(0, 1.25, 0));
    const groundPos = this.wildAnchor.clone().add(new THREE.Vector3(0, 0.32, 0));

    this.ballGroup.position.copy(startPos);
    this.ballGroup.rotation.set(0, 0, 0);
    this.ballGroup.visible = true;
    this.ballButtonMat.color.setHex(0xffffff);
    this.ballButtonMat.emissive.setHex(0xffffff);

    this.audio?.playBallThrow();
    this.onBattleMessage(`Threw a Safari Ball at ${this.encounter.name}!`);

    this.animQueue = {
      kind: "ball",
      phase: "arc",
      t: 0,
      startPos,
      hitPos,
      groundPos,
      isCaught,
      shakesToPerform,
      currentShake: 0
    };
    return true;
  }

  /**
   * Action 2: Tosses a 3D faceted Pokeblock cube & evaluates hidden Emerald Nature
   */
  throwPokeblock(blockId = "pink") {
    if (!this.active || this.busy || !this.encounter) return false;
    this.busy = true;
    const block = POKEBLOCK_TYPES.find((b) => b.id === blockId) || POKEBLOCK_TYPES[2];
    const startPos = this._trainerCurrentPos().add(new THREE.Vector3(0, 1.05, 0));
    const landPos = this.wildAnchor.clone().add(new THREE.Vector3(-0.65, 0.28, 0.55));

    this.pokeblockMat.color.set(block.color);
    this.pokeblockMat.emissive.set(block.color);
    this.pokeblockCoreMat.color.set(block.color).multiplyScalar(2.6);
    this.pokeblockMesh.position.copy(startPos);
    this.pokeblockMesh.visible = true;

    this.audio?.playPokeblockToss();
    this.onBattleMessage(`Tossed a ${block.name} (${block.flavor.toUpperCase()})!`);

    this.animQueue = {
      kind: "pokeblock",
      t: 0,
      block,
      startPos,
      landPos
    };
    return true;
  }

  /**
   * Action 3: Steps the 3D chibi trainer closer — doubling catch rate and flee rate
   */
  stepCloser() {
    if (!this.active || this.busy || !this.encounter) return false;
    if (this.nearSteps >= 3) {
      this.onBattleMessage("You are already as close as you can get!");
      return false;
    }
    this.busy = true;
    const fromPos = this._trainerCurrentPos();
    this.nearSteps += 1;
    const toPos = this._trainerCurrentPos();

    this.audio?.playGoNear();
    for (let i = 0; i < 5; i += 1) {
      const a = Math.random() * Math.PI * 2;
      this._emitFx("normal", { x: fromPos.x, y: fromPos.y + 0.08, z: fromPos.z, vx: Math.cos(a) * 0.8, vy: 0.5, vz: Math.sin(a) * 0.8, life: 0.6, size: 0.3, sizeEnd: 0.7, color: [0.8, 0.74, 0.6], tile: PARTICLE_TILES.dust, drag: 3, alpha: 0.7 });
    }
    this.onBattleMessage(`Crept closer to ${this.encounter.name}! Catch odds UP, skittishness UP!`);

    this.animQueue = {
      kind: "near",
      t: 0,
      fromPos,
      toPos
    };
    return true;
  }

  /**
   * Action 4: Smoothly zooms fixed overhead camera back out to 3D exploration
   */
  runAway() {
    if (!this.active || this.busy) return;
    this.audio?.playFlee();
    this._endEncounter({ outcome: "ran" });
  }

  _spawnCaptureBurst(origin) {
    this.world.addCameraShake?.(0.14);
    this._emitFx("glow", { x: origin.x, y: origin.y + 0.2, z: origin.z, life: 0.45, size: 4.2, sizeEnd: 0.4, color: [3.0, 2.3, 0.9], tile: PARTICLE_TILES.orb });
    for (let i = 0; i < 40; i += 1) {
      const th = Math.random() * Math.PI * 2;
      const sp = 1.5 + Math.random() * 3.5;
      this._emitFx("glow", { x: origin.x, y: origin.y, z: origin.z, vx: Math.cos(th) * sp, vy: 1.5 + Math.random() * 3.5, vz: Math.sin(th) * sp, life: 0.9 + Math.random() * 0.5, size: 0.28, sizeEnd: 0.02, color: [2.8, 2.1, 0.7], tile: PARTICLE_TILES.star, gravity: 4, drag: 1.2 });
    }
    for (let i = 0; i < this.burstParticles.length; i += 1) {
      const p = this.burstParticles[i];
      const theta = (i / this.burstParticles.length) * Math.PI * 2 + Math.random() * 0.3;
      const spd = 2.2 + Math.random() * 3.4;
      p.mesh.position.copy(origin);
      p.mesh.visible = true;
      p.vx = Math.cos(theta) * spd;
      p.vy = 2.6 + Math.random() * 3.2;
      p.vz = Math.sin(theta) * spd;
      p.life = 1.05;
    }
  }

  _resolveWildEnemyTurn({ afterBall = false } = {}) {
    if (!this.active || !this.encounter) return;
    const { fleeRate } = this.getEffectiveRates();
    // Emerald-style: a Pokemon that just burst out of a Safari Ball is agitated, so every
    // failed ball carries a clear chance that it flees on the spot.
    const turnFlee = afterBall ? Math.min(0.85, fleeRate * 1.35 + 0.06) : fleeRate;

    if (this.eatingTurns > 0) {
      this.eatingTurns -= 1;
      // Much lower chance to flee while happily munching Pokeblock
      if (Math.random() < turnFlee * 0.45) {
        this._triggerWildFlee(afterBall);
        return;
      }
      this.busy = false;
      this.onBattleMessage(`${this.encounter.name} is busy eating the Pokeblock!`);
      return;
    }

    if (Math.random() < turnFlee) {
      this._triggerWildFlee(afterBall);
      return;
    }

    this.busy = false;
    const hint =
      fleeRate >= 0.32
        ? `${this.encounter.name} looks skittish and ready to bolt!`
        : `${this.encounter.name} is watching you carefully.`;
    this.onBattleMessage(hint);
  }

  _triggerWildFlee(afterBall = false) {
    this.busy = true;
    this.audio?.playFlee();
    for (let i = 0; i < 12; i += 1) {
      const a = Math.random() * Math.PI * 2;
      this._emitFx("normal", { x: this.wildAnchor.x, y: this.wildAnchor.y + 0.1, z: this.wildAnchor.z, vx: Math.cos(a) * 2, vy: 0.8, vz: Math.sin(a) * 2, life: 0.8, size: 0.45, sizeEnd: 1.1, color: [0.85, 0.8, 0.7], tile: PARTICLE_TILES.dust, drag: 2.5, alpha: 0.8 });
    }
    this.onBattleMessage(afterBall ? `${this.encounter.name} broke free... and fled!` : `Wild ${this.encounter.name} fled into the reserve!`);
    this.animQueue = { kind: "flee_out", t: 0 };
  }

  async _finalizeServerCatch() {
    const enc = this.encounter;
    const used = Math.max(1, this.ballsUsedThisFight);
    this.ballsUsedThisFight = 0;
    const serverRes = await this.onCatchConfirmed({
      dexId: enc.dexId,
      isShiny: enc.isShiny,
      ballsUsed: used,
      encounter: enc
    });
    this._endEncounter({ outcome: "caught", encounter: enc, serverRes });
  }

  _endEncounter(payload) {
    this.active = false;
    this.busy = false;
    this.animQueue = null;
    this.ballGroup.visible = false;
    this.beamFlash.visible = false;
    this.pokeblockMesh.visible = false;
    this.wildBillboard.hide();
    this.stageGroup.visible = false;
    this._hideClearing();

    // Restore trainer to original tile and smoothly zoom camera back out
    this.world.player.x = this.trainerAnchor.x;
    this.world.player.z = this.trainerAnchor.z;
    this.world.player.y = getTerrainHeight(this.trainerAnchor.x, this.trainerAnchor.z);
    this.world.setBattleCameraFocus(null);
    this.audio?.startBiomeBgm(this.world.currentBiome);

    this.onBattleEnded(payload);
  }

  update(dtSec) {
    const dt = Math.min(0.05, Math.max(0.001, dtSec));

    // Update 3D capture burst stars
    for (const p of this.burstParticles) {
      if (p.life > 0) {
        p.life -= dt;
        p.vy -= 7.8 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.rotation.x += dt * 7;
        p.mesh.rotation.y += dt * 9;
        const s = Math.max(0.01, p.life);
        p.mesh.scale.setScalar(s);
        if (p.life <= 0) p.mesh.visible = false;
      }
    }

    if (!this.active) return;

    this.wildBillboard.update(dt, this.world.camera, this.world.viewportW || 800, this.world.viewportH || 450);

    // Floating atmospheric motes around the clearing (rarity-tinted)
    this.moteTimer -= dt;
    if (this.moteTimer <= 0 && this.encounter) {
      this.moteTimer = 0.12;
      const col = new THREE.Color(this.encounter.isShiny ? "#fde047" : this.encounter.rarityMeta?.color || "#a7f3d0");
      const a = Math.random() * Math.PI * 2;
      const r = 0.8 + Math.random() * 1.6;
      this._emitFx("glow", { x: this.wildAnchor.x + Math.cos(a) * r, y: this.wildAnchor.y + 0.2, z: this.wildAnchor.z + Math.sin(a) * r, vy: 0.5 + Math.random() * 0.5, life: 1.8, size: 0.14, sizeEnd: 0.04, color: [col.r * 2, col.g * 2, col.b * 2], tile: PARTICLE_TILES.orb });
    }

    if (this.pokeblockMesh.visible) {
      this.pokeblockMesh.rotation.y += dt * 3.5;
    }

    const q = this.animQueue;
    if (!q) return;

    if (q.kind === "ball") {
      if (q.phase === "arc") {
        q.t = Math.min(1, q.t + dt * 2.1);
        this.ballGroup.position.lerpVectors(q.startPos, q.hitPos, q.t);
        this.ballGroup.position.y += 2.6 * 4 * q.t * (1 - q.t);
        this.ballGroup.rotation.x -= dt * 16;
        this._emitFx("glow", { x: this.ballGroup.position.x, y: this.ballGroup.position.y, z: this.ballGroup.position.z, vx: (Math.random() - 0.5) * 0.3, vy: (Math.random() - 0.5) * 0.3, vz: (Math.random() - 0.5) * 0.3, life: 0.4, size: 0.2, sizeEnd: 0.02, color: [0.9, 2.4, 1.2], tile: PARTICLE_TILES.star });
        if (q.t >= 1) {
          q.phase = "beam";
          q.t = 0;
          this.beamFlash.position.copy(q.hitPos);
          this.beamFlash.visible = true;
          this.audio?.playBallBeam();
        }
      } else if (q.phase === "beam") {
        q.t = Math.min(1, q.t + dt * 3.1);
        this.wildBillboard.setCaptureShrink(1 - q.t);
        this.beamFlash.scale.setScalar(0.5 + Math.sin(q.t * Math.PI) * 1.15);
        this.beamFlash.material.opacity = Math.sin(q.t * Math.PI) * 0.85;
        if (q.t >= 1) {
          this.beamFlash.visible = false;
          q.phase = "drop";
          q.t = 0;
        }
      } else if (q.phase === "drop") {
        q.t = Math.min(1, q.t + dt * 2.4);
        // Damped bounce drop onto the 3D turf
        const bounce = Math.abs(Math.sin(q.t * Math.PI * 2.5)) * (1 - q.t) * 0.65;
        this.ballGroup.position.x = q.groundPos.x;
        this.ballGroup.position.z = q.groundPos.z;
        this.ballGroup.position.y = THREE.MathUtils.lerp(q.hitPos.y, q.groundPos.y, Math.min(1, q.t * 1.35)) + bounce;
        this.ballGroup.rotation.set(0, 0, 0);
        if (Math.abs(q.t - 0.42) < 0.04 || Math.abs(q.t - 0.78) < 0.04) {
          this.audio?.playBallBounce();
        }
        if (q.t >= 1) {
          this.ballGroup.position.copy(q.groundPos);
          if (q.shakesToPerform === 0) {
            q.phase = "break_free";
            q.t = 0;
            this.audio?.playBreakFree();
          } else {
            q.phase = "wobble";
            q.t = 0;
            q.currentShake = 1;
            this.audio?.playBallWobble(1);
            this.world.addCameraShake?.(0.05);
          }
        }
      } else if (q.phase === "wobble") {
        q.t += dt * 1.55;
        if (q.t < 0.55) {
          const swing = Math.sin((q.t / 0.55) * Math.PI * 2) * 0.45 * (q.currentShake % 2 === 0 ? -1 : 1);
          this.ballGroup.rotation.z = swing;
          this.ballButtonMat.emissive.setHex(0xff3b5c);
          this.ballButtonMat.emissiveIntensity = 2.4 + q.currentShake * 0.8;
        } else {
          this.ballGroup.rotation.z = 0;
          this.ballButtonMat.emissive.setHex(0xffffff);
          this.ballButtonMat.emissiveIntensity = 0.4;
        }
        if (q.t >= 1.0) {
          if (q.currentShake < q.shakesToPerform) {
            q.currentShake += 1;
            q.t = 0;
            this.audio?.playBallWobble(q.currentShake);
            this.world.addCameraShake?.(0.04 + q.currentShake * 0.02);
          } else if (q.isCaught) {
            q.phase = "captured";
            q.t = 0;
            this.ballButtonMat.color.setHex(0xfde047);
            this.ballButtonMat.emissive.setHex(0xfacc15);
            this._spawnCaptureBurst(this.ballGroup.position.clone().add(new THREE.Vector3(0, 0.25, 0)));
            this.audio?.playCaptureFanfare();
            this.onBattleMessage(`Gotcha! ${this.encounter.name} was caught!`);
          } else {
            q.phase = "break_free";
            q.t = 0;
            this.audio?.playBreakFree();
          }
        }
      } else if (q.phase === "captured") {
        q.t += dt;
        if (q.t >= 1.75) {
          this.animQueue = null;
          void this._finalizeServerCatch();
        }
      } else if (q.phase === "break_free") {
        q.t = Math.min(1, q.t + dt * 3.4);
        this.wildBillboard.setCaptureShrink(q.t);
        if (q.t === 1) {
          this.ballGroup.visible = false;
          this.animQueue = null;
          this.onBattleMessage(`Oh no! ${this.encounter.name} broke free!`);
          setTimeout(() => {
            if (this.active) this._resolveWildEnemyTurn({ afterBall: true });
          }, 380);
        }
      }
    } else if (q.kind === "pokeblock") {
      q.t = Math.min(1, q.t + dt * 2.5);
      this.pokeblockMesh.position.lerpVectors(q.startPos, q.landPos, q.t);
      this.pokeblockMesh.position.y += 1.5 * 4 * q.t * (1 - q.t);
      this.pokeblockMesh.rotation.x += dt * 10;
      if (q.t >= 1) {
        this.animQueue = null;
        const nat = this.encounter.nature;
        const burst = (tile, n, color) => {
          for (let i = 0; i < n; i += 1) {
            const a = Math.random() * Math.PI * 2;
            this._emitFx("normal", { x: q.landPos.x, y: q.landPos.y + 0.6, z: q.landPos.z, vx: Math.cos(a) * 0.9, vy: 1.6 + Math.random() * 1.2, vz: Math.sin(a) * 0.9, life: 1.3, size: 0.32, sizeEnd: 0.22, color, tile, gravity: 0.6, drag: 1.2 });
          }
        };
        if (nat.likes === q.block.flavor) burst(PARTICLE_TILES.heart, 9, [2.0, 0.55, 1.1]);
        else if (nat.dislikes !== q.block.flavor) burst(PARTICLE_TILES.note, 5, [0.9, 1.6, 2.0]);
        else burst(PARTICLE_TILES.dust, 4, [0.7, 0.7, 0.7]);
        if (nat.likes === q.block.flavor) {
          this.pokeblockCatchBonus = Math.min(0.32, this.pokeblockCatchBonus + 0.18);
          this.pokeblockFleeMult *= 0.35;
          this.eatingTurns = 3;
          this.audio?.playFeederPlace();
          this.onBattleMessage(
            `${this.encounter.name} (${nat.id} Nature) LOVES ${q.block.flavor} Pokeblocks! Ecstatic!`
          );
        } else if (nat.dislikes === q.block.flavor) {
          this.pokeblockCatchBonus = Math.min(0.32, this.pokeblockCatchBonus + 0.02);
          this.pokeblockFleeMult *= 0.85;
          this.eatingTurns = 1;
          this.onBattleMessage(
            `${this.encounter.name} (${nat.id} Nature) sniffed the ${q.block.flavor} Pokeblock cautiously.`
          );
        } else {
          this.pokeblockCatchBonus = Math.min(0.32, this.pokeblockCatchBonus + 0.10);
          this.pokeblockFleeMult *= 0.55;
          this.eatingTurns = 2;
          this.onBattleMessage(
            `${this.encounter.name} (${nat.id} Nature) happily ate the ${q.block.name}!`
          );
        }
        setTimeout(() => {
          if (this.active) this._resolveWildEnemyTurn();
        }, 480);
      }
    } else if (q.kind === "near") {
      q.t = Math.min(1, q.t + dt * 3.4);
      const cur = new THREE.Vector3().lerpVectors(q.fromPos, q.toPos, q.t);
      this.world.player.x = cur.x;
      this.world.player.z = cur.z;
      this.world.player.y = getTerrainHeight(cur.x, cur.z);
      if (q.t >= 1) {
        this.animQueue = null;
        this._resolveWildEnemyTurn();
      }
    } else if (q.kind === "flee_out") {
      q.t = Math.min(1, q.t + dt * 2.2);
      this.wildBillboard.setCaptureShrink(1 - q.t);
      if (q.t >= 1) {
        this._endEncounter({ outcome: "fled", encounter: this.encounter });
      }
    }
  }

  dispose() {
    this.wildBillboard.dispose();
  }
}
