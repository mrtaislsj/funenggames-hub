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

    // 3D Turf Clearing Ring under Wild Pokemon
    const turfGeo = new THREE.CylinderGeometry(1.65, 1.8, 0.12, 24);
    this.turfMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.8 });
    this.turfDisc = new THREE.Mesh(turfGeo, this.turfMat);
    this.turfDisc.receiveShadow = true;
    this.stageGroup.add(this.turfDisc);

    // Animated GitHub GIF Sprite Billboard mounted on the wild turf clearing
    this.wildBillboard = new SafariGifBillboard({ overlayLayer });
    this.wildBillboard.group.position.set(0, 0.08, 0);
    this.stageGroup.add(this.wildBillboard.group);

    // 3D Emerald Camo Safari Ball Mesh
    this.ballGroup = this._build3DSafariBall();
    this.ballGroup.visible = false;
    this.world.scene.add(this.ballGroup);

    // 3D Capture Beam Flash Sphere
    this.beamFlash = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 14, 12),
      new THREE.MeshBasicMaterial({ color: 0xff4d6d, transparent: true, opacity: 0, depthWrite: false })
    );
    this.beamFlash.visible = false;
    this.world.scene.add(this.beamFlash);

    // 3D Faceted Pokeblock Cube Mesh
    this.pokeblockMat = new THREE.MeshStandardMaterial({
      color: 0xec4899,
      emissive: 0xec4899,
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.25
    });
    this.pokeblockMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), this.pokeblockMat);
    this.pokeblockMesh.visible = false;
    this.pokeblockMesh.castShadow = true;
    this.world.scene.add(this.pokeblockMesh);

    // 3D Star-Burst Celebration Particles
    this.burstParticles = [];
    const starGeo = new THREE.OctahedronGeometry(0.13, 0);
    const starColors = [0xfacc15, 0x38bdf8, 0x4ade80, 0xf472b6, 0xffffff];
    for (let i = 0; i < 36; i += 1) {
      const m = new THREE.Mesh(
        starGeo,
        new THREE.MeshBasicMaterial({ color: starColors[i % starColors.length] })
      );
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
    const topGeo = new THREE.SphereGeometry(0.24, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);
    const topMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.35, metalness: 0.15 });
    const top = new THREE.Mesh(topGeo, topMat);
    top.castShadow = true;

    const botGeo = new THREE.SphereGeometry(0.24, 16, 10, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5);
    const botMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
    const bot = new THREE.Mesh(botGeo, botMat);
    bot.castShadow = true;

    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.246, 0.246, 0.05, 16),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 })
    );
    const button = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.07, 0.06, 12),
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.2 })
    );
    button.rotation.x = Math.PI / 2;
    button.position.z = 0.23;
    this.ballButtonMat = button.material;

    grp.add(top, bot, band, button);
    return grp;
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

    // Tint clearing turf to match biome
    const turfColors = {
      savanna: 0x2e7d32,
      wetlands: 0x115e59,
      crater: 0x44403c,
      lagoon: 0xd4b483,
      ruins: 0x334155
    };
    this.turfMat.color.setHex(turfColors[encounter.biome] || 0x2e7d32);

    this.stageGroup.position.copy(this.wildAnchor);
    this.stageGroup.visible = true;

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

    const shinyPrefix = encounter.isShiny ? "SHINY " : "";
    const enclaveTag = encounter.isEnclave ? " (Hidden Bike Enclave!)" : "";
    this.onBattleMessage(
      `Wild ${shinyPrefix}${encounter.name} (#${encounter.dexId} - ${encounter.rarityMeta.label}) appeared${enclaveTag}!`
    );

    this.busy = false;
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

  _resolveWildEnemyTurn() {
    if (!this.active || !this.encounter) return;
    const { fleeRate } = this.getEffectiveRates();

    if (this.eatingTurns > 0) {
      this.eatingTurns -= 1;
      // Much lower chance to flee while happily munching Pokeblock
      if (Math.random() < fleeRate * 0.45) {
        this._triggerWildFlee();
        return;
      }
      this.onBattleMessage(`${this.encounter.name} is busy eating the Pokeblock!`);
      this.busy = false;
      return;
    }

    if (Math.random() < fleeRate) {
      this._triggerWildFlee();
      return;
    }

    const hint =
      fleeRate >= 0.32
        ? `${this.encounter.name} looks skittish and ready to bolt!`
        : `${this.encounter.name} is watching you carefully.`;
    this.onBattleMessage(hint);
    this.busy = false;
  }

  _triggerWildFlee() {
    this.busy = true;
    this.audio?.playFlee();
    this.onBattleMessage(`Wild ${this.encounter.name} fled into the reserve!`);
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
          }
        }
      } else if (q.phase === "wobble") {
        q.t += dt * 1.55;
        if (q.t < 0.55) {
          const swing = Math.sin((q.t / 0.55) * Math.PI * 2) * 0.45 * (q.currentShake % 2 === 0 ? -1 : 1);
          this.ballGroup.rotation.z = swing;
          this.ballButtonMat.emissive.setHex(0xff3b5c);
        } else {
          this.ballGroup.rotation.z = 0;
          this.ballButtonMat.emissive.setHex(0xffffff);
        }
        if (q.t >= 1.0) {
          if (q.currentShake < q.shakesToPerform) {
            q.currentShake += 1;
            q.t = 0;
            this.audio?.playBallWobble(q.currentShake);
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
            if (this.active) this._resolveWildEnemyTurn();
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
