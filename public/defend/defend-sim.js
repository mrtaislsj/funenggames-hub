// Pure JS Autonomous Auto-Battler Simulation for DEFEND! (ZERO Three.js, ZERO DOM, ZERO Emojis, ZERO SVG).
// Zero troop micro-control: players build/upgrade 15 items with Bonds and watch the autonomous battle unfold.

import {
  computeEffectiveMaxCitadelHp,
  DEFEND_ITEMS_BY_ID,
  generateWaveRoster,
  INVADER_ARCHETYPES
} from "./defend-units.js";
import { getMapById, getMapHeight } from "./defend-maps.js";

function computePolylineDistances(pts) {
  const cum = [0];
  let total = 0;
  for (let i = 1; i < pts.length; i += 1) {
    total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    cum.push(total);
  }
  return { pts, cum, total };
}

function samplePolylineAtDist(poly, dist) {
  const { pts, cum, total } = poly;
  const d = Math.max(0, Math.min(total, dist));
  for (let i = 1; i < cum.length; i += 1) {
    if (d <= cum[i] || i === cum.length - 1) {
      const span = Math.max(1e-5, cum[i] - cum[i - 1]);
      const t = Math.max(0, Math.min(1, (d - cum[i - 1]) / span));
      const ax = pts[i - 1][0];
      const az = pts[i - 1][1];
      const bx = pts[i][0];
      const bz = pts[i][1];
      return {
        x: ax + (bx - ax) * t,
        z: az + (bz - az) * t,
        yaw: Math.atan2(bx - ax, bz - az)
      };
    }
  }
  return { x: pts[0][0], z: pts[0][1], yaw: Math.PI / 2 };
}

function projectPointToPolylineDist(poly, px, pz) {
  const { pts, cum } = poly;
  let bestD2 = 1e9;
  let bestS = 0;
  for (let i = 1; i < pts.length; i += 1) {
    const ax = pts[i - 1][0];
    const az = pts[i - 1][1];
    const bx = pts[i][0];
    const bz = pts[i][1];
    const dx = bx - ax;
    const dz = bz - az;
    const len2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / len2));
    const cx = ax + dx * t;
    const cz = az + dz * t;
    const d2 = (px - cx) * (px - cx) + (pz - cz) * (pz - cz);
    if (d2 < bestD2) {
      bestD2 = d2;
      bestS = cum[i - 1] + Math.sqrt(len2) * t;
    }
  }
  return bestS;
}

export class DefendBattleSim {
  constructor({ mapId = "windmill_highlands", waveNumber = 1, grid = [], relics = [], citadelHp = 100, maxCitadelHp = 100 } = {}) {
    this.mapId = mapId;
    this.map = getMapById(mapId);
    this.waveNumber = Math.max(1, Math.round(Number(waveNumber) || 1));
    this.lanes = this.map.lanes.map(computePolylineDistances);
    this.airLane = computePolylineDistances(this.map.airLane);

    this.grid = [];
    this.relics = [];
    this.relicMap = {};
    this.towers = [];
    this.walls = [];
    this.knights = [];
    this.invaders = [];
    this.projectiles = [];
    this.events = [];

    this._nextEntityId = 1;
    this._hitCounter = 0;
    this._chronosTimer = 0;
    this._discordCooldown = 0;
    this._windmillTimer = 0;
    this._starfallTimer = 0;
    this._bossArrived = false;

    this.elapsed = 0;
    this.status = "running"; // running | victory | defeat
    this.roster = generateWaveRoster(this.waveNumber);
    this._spawnCursor = 0;

    this.maxCitadelHp = Math.max(50, Math.round(Number(maxCitadelHp) || computeEffectiveMaxCitadelHp(100, relics)));
    this.citadelHp = Math.max(1, Math.min(this.maxCitadelHp, Math.round(Number(citadelHp) || this.maxCitadelHp)));

    this.syncLoadout(grid, relics);
  }

  _emit(type, data = {}) {
    this.events.push({ type, ...data });
  }

  consumeEvents() {
    if (this.events.length === 0) return [];
    const out = this.events;
    this.events = [];
    return out;
  }

  _getRelicInfo(itemId) {
    const entry = this.relicMap[itemId];
    if (!entry) return null;
    const def = DEFEND_ITEMS_BY_ID[itemId];
    if (!def) return null;
    return {
      def,
      level: Math.max(1, Math.min(3, Number(entry.level) || 1)),
      idx: Math.max(0, Math.min(2, (Number(entry.level) || 1) - 1)),
      stacks: Math.max(0, Math.min(10, Number(entry.stacks) || 0))
    };
  }

  _getToughnessParams() {
    const sov = this._getRelicInfo("sovereignty");
    const thebes = this._getRelicInfo("thebes");
    const hpMult = sov ? 1 + sov.def.stats.toughnessBonus[sov.idx] : 1;
    const regenPerSec = sov ? sov.def.stats.regenPerSec[sov.idx] : 0;
    const dr = thebes ? Math.min(0.45, thebes.stacks * thebes.def.stats.drPctPerStack[thebes.idx]) : 0;
    return { hpMult, regenPerSec, dr };
  }

  syncLoadout(grid = [], relics = []) {
    this.grid = Array.isArray(grid) ? grid.map((g) => ({ ...g })) : [];
    this.relics = Array.isArray(relics) ? relics.map((r) => ({ ...r })) : [];
    this.relicMap = {};
    for (const r of this.relics) {
      if (r && r.itemId) this.relicMap[r.itemId] = r;
    }

    const nextMaxCit = computeEffectiveMaxCitadelHp(100, this.relics);
    if (nextMaxCit > this.maxCitadelHp) {
      this.citadelHp += nextMaxCit - this.maxCitadelHp;
    }
    this.maxCitadelHp = nextMaxCit;
    this.citadelHp = Math.min(this.maxCitadelHp, this.citadelHp);

    const { hpMult } = this._getToughnessParams();
    const prevWallsByPad = Object.fromEntries(this.walls.map((w) => [w.padId, w]));
    const prevTowersByPad = Object.fromEntries(this.towers.map((t) => [t.padId, t]));

    this.walls = [];
    this.towers = [];

    for (const item of this.grid) {
      const pad = this.map.padsById[item.padId];
      const def = DEFEND_ITEMS_BY_ID[item.towerType];
      if (!pad || !def) continue;
      const level = Math.max(1, Math.min(3, Number(item.level) || 1));
      const idx = level - 1;
      const y = getMapHeight(this.mapId, pad.x, pad.z);

      if (item.towerType === "wall") {
        const baseHp = Math.round(def.stats.maxHp[idx] * hpMult);
        const prev = prevWallsByPad[pad.id];
        const laneIdx = Math.min(this.lanes.length - 1, pad.laneIndex ?? 0);
        const laneDist = projectPointToPolylineDist(this.lanes[laneIdx], pad.x, pad.z);
        this.walls.push({
          id: prev?.id || `wall_${pad.id}`,
          padId: pad.id,
          x: pad.x,
          y,
          z: pad.z,
          level,
          laneIdx,
          laneDist,
          hp: prev ? Math.min(baseHp, prev.hp + Math.max(0, baseHp - prev.maxHp)) : baseHp,
          maxHp: baseHp,
          shield: prev ? prev.shield : 0,
          alive: prev ? prev.alive : true,
          burnTick: 0
        });
      } else {
        const prev = prevTowersByPad[pad.id];
        const mod = this.map.modifier;
        const rangeMult = pad.highGround && mod?.id === "high_ground_range" ? mod.rangeMult || 1.25 : 1;
        this.towers.push({
          id: prev?.id || `tower_${pad.id}`,
          padId: pad.id,
          type: item.towerType,
          level,
          idx,
          x: pad.x,
          y,
          z: pad.z,
          highGround: Boolean(pad.highGround),
          rangeMult,
          cooldownTimer: prev ? prev.cooldownTimer : 0.25,
          recoil: 0,
          yaw: Math.PI / 2,
          auraPulse: 0
        });
      }
    }
  }

  _spawnInvader(spec) {
    const arch = INVADER_ARCHETYPES[spec.type] || INVADER_ARCHETYPES.scout;
    const laneIdx = arch.flying ? 0 : Math.min(this.lanes.length - 1, spec.laneIndex || 0);
    const poly = arch.flying ? this.airLane : this.lanes[laneIdx];
    const p = samplePolylineAtDist(poly, 0);
    const y = arch.flying ? Math.max(0.85, getMapHeight(this.mapId, p.x, p.z) + 1.35) : getMapHeight(this.mapId, p.x, p.z);

    let speed = arch.speed;
    if (arch.id === "scout" && this.map.modifier?.id === "bamboo_scout_slow") {
      speed *= this.map.modifier.scoutSpeedMult || 0.8;
    }

    const maxHp = Math.round(arch.hp * spec.hpScale);
    const inv = {
      id: `inv_${this._nextEntityId++}`,
      type: arch.id,
      name: arch.name,
      isBoss: Boolean(arch.isBoss),
      flying: Boolean(arch.flying),
      laneIdx,
      dist: 0,
      maxDist: poly.total,
      x: p.x,
      y,
      z: p.z,
      yaw: p.yaw,
      radius: arch.radius,
      baseSpeed: speed,
      hp: maxHp,
      maxHp,
      armor: arch.armor,
      citadelDmg: arch.citadelDmg,
      wallDps: arch.wallDps,
      slowPct: 0,
      slowTimer: 0,
      isoSlowPct: 0,
      isoSlowTimer: 0,
      stunTimer: 0,
      hitFlash: 0,
      attackTimer: 0,
      alive: true
    };
    this.invaders.push(inv);

    if (inv.isBoss && !this._bossArrived) {
      this._bossArrived = true;
      this._emit("boss_arrival", { id: inv.id, x: inv.x, y: inv.y, z: inv.z, name: inv.name, waveNumber: this.waveNumber });
    }
  }

  _applyDamageToInvader(inv, rawDmg, { armorPierce = false, isMagic = false, isDirectPhysical = false, sourceX = 0, sourceZ = 0 } = {}) {
    if (!inv || !inv.alive) return 0;
    let dmg = Math.max(1, rawDmg);

    // Rod of Tahuti Beacon: amplifies magic / rune / starfall / lightning damage (+execute below 50% HP)
    const tahuti = this._getRelicInfo("rod_tahuti");
    if (isMagic && tahuti) {
      const belowHalf = inv.hp <= inv.maxHp * 0.5;
      const amp = belowHalf ? tahuti.def.stats.executeAmp[tahuti.idx] : tahuti.def.stats.baseAmp[tahuti.idx];
      dmg *= 1 + amp;
    }

    // Qin's Sais Forge: % Max HP shred on Knights & physical cannon/catapult direct hits
    const qins = this._getRelicInfo("qins_sais");
    if (isDirectPhysical && qins) {
      const pct = qins.def.stats.maxHpPct[qins.idx];
      const rawShred = inv.maxHp * pct;
      const cap = inv.isBoss ? qins.def.stats.bossCap[qins.idx] : 999;
      dmg += Math.min(cap, rawShred);
    }

    const effectiveArmor = armorPierce ? 0 : inv.armor;
    const finalDmg = Math.max(1, dmg - effectiveArmor);
    inv.hp -= finalDmg;
    inv.hitFlash = 0.16;

    // Gem of Isolation slow on magic/catapult hits
    if (isMagic) {
      const gem = this._getRelicInfo("gem_isolation");
      if (gem) {
        inv.isoSlowPct = Math.max(inv.isoSlowPct, gem.def.stats.slowPct[gem.idx]);
        inv.isoSlowTimer = Math.max(inv.isoSlowTimer, gem.def.stats.slowSec);
      }
    }

    // Odysseus' Bow: every 4th hit triggers golden chain lightning across 4 targets
    this._hitCounter += 1;
    const ody = this._getRelicInfo("odysseus_bow");
    if (ody && this._hitCounter % ody.def.stats.everyNHits === 0) {
      this._triggerOdysseusChain(inv, ody);
    }

    if (inv.hp <= 0) {
      inv.hp = 0;
      inv.alive = false;
      this._emit("bot_gear_burst", { x: inv.x, y: inv.y + 0.4, z: inv.z, isBoss: inv.isBoss });
    }
    return finalDmg;
  }

  _triggerOdysseusChain(originInv, ody) {
    let baseBolt = ody.def.stats.damage[ody.idx];
    const tahuti = this._getRelicInfo("rod_tahuti");
    if (tahuti) {
      baseBolt *= 1 + tahuti.def.stats.baseAmp[tahuti.idx];
    }
    const chainPoints = [{ x: originInv.x, y: originInv.y + 0.6, z: originInv.z }];
    const hitIds = new Set([originInv.id]);
    let cur = originInv;

    for (let b = 0; b < ody.def.stats.bounces; b += 1) {
      let best = null;
      let bestDist = ody.def.stats.bounceRange;
      for (const cand of this.invaders) {
        if (!cand.alive || hitIds.has(cand.id)) continue;
        const d = Math.hypot(cand.x - cur.x, cand.z - cur.z);
        if (d <= bestDist) {
          bestDist = d;
          best = cand;
        }
      }
      if (!best) break;
      hitIds.add(best.id);
      best.hp -= baseBolt;
      best.hitFlash = 0.16;
      if (best.hp <= 0) {
        best.hp = 0;
        best.alive = false;
        this._emit("bot_gear_burst", { x: best.x, y: best.y + 0.4, z: best.z, isBoss: best.isBoss });
      }
      chainPoints.push({ x: best.x, y: best.y + 0.6, z: best.z });
      cur = best;
    }

    if (chainPoints.length >= 2) {
      this._emit("chain_lightning", { points: chainPoints, color: 0xfacc15 });
    }
  }

  _damageAlly(ally, rawDmg) {
    if (!ally || !ally.alive) return;
    const { dr } = this._getToughnessParams();
    let rem = Math.max(0.5, rawDmg * (1 - dr));
    if (ally.shield > 0) {
      const absorbed = Math.min(ally.shield, rem);
      ally.shield -= absorbed;
      rem -= absorbed;
    }
    if (rem > 0) {
      ally.hp -= rem;
    }
    if (ally.hp <= 0) {
      ally.hp = 0;
      ally.alive = false;
      if (ally.towerId) {
        this._emit("knight_parachute", { x: ally.x, y: ally.y + 0.5, z: ally.z });
      }
    } else if (ally.hp / ally.maxHp < 0.35) {
      this._maybeTriggerMantleOfDiscord(ally.x, ally.z);
    }
  }

  _damageCitadel(amount) {
    this.citadelHp = Math.max(0, this.citadelHp - amount);
    this._emit("citadel_hit", {
      x: this.map.citadel.x,
      y: getMapHeight(this.mapId, this.map.citadel.x, this.map.citadel.z) + 1.2,
      z: this.map.citadel.z,
      citadelHp: this.citadelHp
    });
    if (this.citadelHp > 0 && this.citadelHp / this.maxCitadelHp < 0.35) {
      this._maybeTriggerMantleOfDiscord(this.map.citadel.x, this.map.citadel.z);
    }
    if (this.citadelHp <= 0 && this.status === "running") {
      this.status = "defeat";
      this._emit("wave_defeat", { waveNumber: this.waveNumber });
    }
  }

  _maybeTriggerMantleOfDiscord(cx, cz) {
    const discord = this._getRelicInfo("mantle_discord");
    if (!discord || this._discordCooldown > 0) return;
    this._discordCooldown = discord.def.stats.cooldownSec[discord.idx];
    const r = discord.def.stats.stunRadius;
    const stunSec = discord.def.stats.stunSec[discord.idx];
    for (const inv of this.invaders) {
      if (!inv.alive) continue;
      if (Math.hypot(inv.x - cx, inv.z - cz) <= r) {
        inv.stunTimer = Math.max(inv.stunTimer, stunSec);
      }
    }
    this._emit("discord_stun", { x: cx, y: getMapHeight(this.mapId, cx, cz) + 0.3, z: cz, radius: r });
  }

  _stepTowers(dt) {
    const chronos = this._getRelicInfo("chronos_pendant");
    const cdrMult = chronos ? 1 - chronos.def.stats.cdrPct[chronos.idx] : 1;

    // Chronos Time Surge pulse every 10s
    if (chronos) {
      this._chronosTimer += dt;
      if (this._chronosTimer >= chronos.def.stats.surgeInterval) {
        this._chronosTimer -= chronos.def.stats.surgeInterval;
        const shave = chronos.def.stats.surgeShaveSec[chronos.idx];
        for (const t of this.towers) {
          t.cooldownTimer = Math.max(0, t.cooldownTimer - shave);
        }
      }
    }

    for (const t of this.towers) {
      t.recoil = Math.max(0, t.recoil - dt * 4.5);
      t.cooldownTimer -= dt;
      const def = DEFEND_ITEMS_BY_ID[t.type];
      if (!def) continue;

      if (t.type === "barracks") {
        const activeKnights = this.knights.filter((k) => k.alive && k.towerId === t.id).length;
        const maxKnights = def.stats.maxKnights[t.idx];
        if (activeKnights < maxKnights && t.cooldownTimer <= 0) {
          t.cooldownTimer = def.stats.spawnInterval[t.idx] * cdrMult;
          const { hpMult } = this._getToughnessParams();
          const kMaxHp = Math.round(def.stats.knightHp[t.idx] * hpMult);
          // Pick closest lane point to barracks
          let bestLane = 0;
          let bestS = 0;
          let bestD = 1e9;
          for (let li = 0; li < this.lanes.length; li += 1) {
            const s = projectPointToPolylineDist(this.lanes[li], t.x, t.z);
            const pt = samplePolylineAtDist(this.lanes[li], s);
            const d = Math.hypot(pt.x - t.x, pt.z - t.z);
            if (d < bestD) {
              bestD = d;
              bestLane = li;
              bestS = s;
            }
          }
          const rallyPt = samplePolylineAtDist(this.lanes[bestLane], Math.max(0.5, bestS - 0.6));
          this.knights.push({
            id: `kn_${this._nextEntityId++}`,
            towerId: t.id,
            laneIdx: bestLane,
            x: t.x,
            y: t.y,
            z: t.z,
            homeX: rallyPt.x,
            homeZ: rallyPt.z,
            yaw: rallyPt.yaw,
            hp: kMaxHp,
            maxHp: kMaxHp,
            shield: 0,
            dmg: def.stats.knightDmg[t.idx],
            attackTimer: 0,
            swingTimer: 0,
            walkPhase: 0,
            alive: true
          });
        }
        continue;
      }

      if (t.type === "aegis") {
        if (t.cooldownTimer <= 0) {
          t.cooldownTimer = def.stats.pulseInterval[t.idx] * cdrMult;
          const domeR = def.stats.domeRadius[t.idx];
          const grant = def.stats.shieldGrant[t.idx];
          const cap = def.stats.maxShieldCap[t.idx];
          for (const w of this.walls) {
            if (w.alive && Math.hypot(w.x - t.x, w.z - t.z) <= domeR) {
              w.shield = Math.min(cap, w.shield + grant);
            }
          }
          for (const k of this.knights) {
            if (k.alive && Math.hypot(k.x - t.x, k.z - t.z) <= domeR) {
              k.shield = Math.min(cap, k.shield + grant);
            }
          }
          t.auraPulse = 1.0;
          this._emit("aegis_pulse", { x: t.x, y: t.y + 0.5, z: t.z, radius: domeR });
        }
        continue;
      }

      if (t.cooldownTimer > 0) continue;

      const range = def.stats.range[t.idx] * t.rangeMult;
      // Target furthest along lane inside range
      let target = null;
      let bestProgress = -1;
      for (const inv of this.invaders) {
        if (!inv.alive) continue;
        const d = Math.hypot(inv.x - t.x, inv.z - t.z);
        const prog = inv.dist / Math.max(1, inv.maxDist);
        if (d <= range && prog > bestProgress) {
          bestProgress = prog;
          target = inv;
        }
      }
      if (!target) continue;

      t.yaw = Math.atan2(target.x - t.x, target.z - t.z);
      t.cooldownTimer = def.stats.cooldown[t.idx] * cdrMult;
      t.recoil = 1.0;

      if (t.type === "rune") {
        const baseDmg = def.stats.damage[t.idx];
        this._applyDamageToInvader(target, baseDmg, { armorPierce: true, isMagic: true });
        this._emit("rune_zap", {
          from: { x: t.x, y: t.y + 1.1, z: t.z },
          to: { x: target.x, y: target.y + 0.6, z: target.z },
          color: 0xc084fc
        });

        // Map 3D Crystal Cavern: Magic Rune chains to +1 extra nearby robot
        if (this.map.modifier?.id === "crystal_rune_chain") {
          let chainTarget = null;
          let bestD = 4.6;
          for (const cand of this.invaders) {
            if (!cand.alive || cand.id === target.id) continue;
            const dc = Math.hypot(cand.x - target.x, cand.z - target.z);
            if (dc <= bestD) {
              bestD = dc;
              chainTarget = cand;
            }
          }
          if (chainTarget) {
            this._applyDamageToInvader(chainTarget, baseDmg * (this.map.modifier.chainMult || 0.65), {
              armorPierce: true,
              isMagic: true
            });
            this._emit("chain_lightning", {
              points: [
                { x: target.x, y: target.y + 0.6, z: target.z },
                { x: chainTarget.x, y: chainTarget.y + 0.6, z: chainTarget.z }
              ],
              color: 0x2dd4bf
            });
          }
        }
      } else if (t.type === "bubble" || t.type === "catapult") {
        let splashRadius = def.stats.splashRadius[t.idx];
        if (this.map.modifier?.id === "drawbridge_choke") {
          const bridgeX = this.map.moatX ?? 5.4;
          if (Math.abs(target.x - bridgeX) < 3.4) {
            splashRadius *= this.map.modifier.chokeSplashMult || 1.2;
          }
        }
        this.projectiles.push({
          id: `proj_${this._nextEntityId++}`,
          kind: t.type,
          level: t.level,
          idx: t.idx,
          x: t.x,
          y: t.y + 0.9,
          z: t.z,
          startX: t.x,
          startY: t.y + 0.9,
          startZ: t.z,
          targetId: target.id,
          targetX: target.x,
          targetY: target.y + 0.4,
          targetZ: target.z,
          progress: 0,
          speed: t.type === "bubble" ? 2.5 : 1.65,
          arcHeight: t.type === "bubble" ? 0.85 : 2.3,
          damage: def.stats.damage[t.idx],
          splashRadius,
          slowPct: def.stats.slowPct || 0,
          slowSec: def.stats.slowSec || 0,
          knockbackDist: def.stats.knockbackDist ? def.stats.knockbackDist[t.idx] : 0
        });
        this._emit("projectile_fired", { kind: t.type, x: t.x, y: t.y + 0.9, z: t.z });
      }
    }
  }

  _stepProjectiles(dt) {
    const aliveProj = [];
    for (const p of this.projectiles) {
      const target = this.invaders.find((inv) => inv.alive && inv.id === p.targetId);
      if (target) {
        p.targetX = target.x;
        p.targetY = target.y + 0.4;
        p.targetZ = target.z;
      }
      p.progress += dt * p.speed;
      const t = Math.min(1, p.progress);
      p.x = p.startX + (p.targetX - p.startX) * t;
      p.z = p.startZ + (p.targetZ - p.startZ) * t;
      p.y = p.startY + (p.targetY - p.startY) * t + Math.sin(t * Math.PI) * p.arcHeight;

      if (p.progress >= 1) {
        for (const inv of this.invaders) {
          if (!inv.alive) continue;
          const d = Math.hypot(inv.x - p.targetX, inv.z - p.targetZ);
          if (d <= p.splashRadius) {
            const isPrimary = inv.id === p.targetId;
            this._applyDamageToInvader(inv, p.damage * (isPrimary ? 1 : 0.7), {
              isMagic: p.kind === "catapult",
              isDirectPhysical: isPrimary
            });
            if (p.kind === "bubble" && p.slowPct > 0) {
              inv.slowPct = Math.max(inv.slowPct, p.slowPct);
              inv.slowTimer = Math.max(inv.slowTimer, p.slowSec);
            }
            if (p.kind === "catapult" && p.knockbackDist > 0 && !inv.flying) {
              const kb = inv.isBoss ? p.knockbackDist * 0.25 : p.knockbackDist;
              inv.dist = Math.max(0, inv.dist - kb);
              const pt = samplePolylineAtDist(this.lanes[inv.laneIdx], inv.dist);
              inv.x = pt.x;
              inv.z = pt.z;
              inv.y = getMapHeight(this.mapId, inv.x, inv.z);
            }
          }
        }
        this._emit(p.kind === "bubble" ? "bubble_pop" : "acorn_blast", {
          x: p.targetX,
          y: p.targetY,
          z: p.targetZ,
          radius: p.splashRadius
        });
      } else {
        aliveProj.push(p);
      }
    }
    this.projectiles = aliveProj;
  }

  _stepAlliesAndAuras(dt) {
    const { regenPerSec } = this._getToughnessParams();
    const mail = this._getRelicInfo("mystical_mail");

    for (const w of this.walls) {
      if (!w.alive) continue;
      if (regenPerSec > 0 && w.hp < w.maxHp) {
        w.hp = Math.min(w.maxHp, w.hp + regenPerSec * dt);
      }
      if (mail) {
        w.burnTick += dt;
        const r = mail.def.stats.auraRadius[mail.idx];
        const dps = mail.def.stats.dps[mail.idx];
        for (const inv of this.invaders) {
          if (inv.alive && Math.hypot(inv.x - w.x, inv.z - w.z) <= r) {
            this._applyDamageToInvader(inv, dps * dt, { armorPierce: true });
          }
        }
      }
    }

    for (const k of this.knights) {
      if (!k.alive) continue;
      k.swingTimer = Math.max(0, k.swingTimer - dt);
      k.attackTimer = Math.max(0, k.attackTimer - dt);
      if (regenPerSec > 0 && k.hp < k.maxHp) {
        k.hp = Math.min(k.maxHp, k.hp + regenPerSec * dt);
      }
      if (mail) {
        const r = mail.def.stats.auraRadius[mail.idx];
        const dps = mail.def.stats.dps[mail.idx];
        for (const inv of this.invaders) {
          if (inv.alive && Math.hypot(inv.x - k.x, inv.z - k.z) <= r) {
            this._applyDamageToInvader(inv, dps * dt, { armorPierce: true });
          }
        }
      }

      // Find nearest ground invader within 3.6m of rally point
      let target = null;
      let bestD = 3.6;
      for (const inv of this.invaders) {
        if (!inv.alive || inv.flying) continue;
        const dRally = Math.hypot(inv.x - k.homeX, inv.z - k.homeZ);
        if (dRally <= bestD) {
          bestD = dRally;
          target = inv;
        }
      }

      const goalX = target ? target.x : k.homeX;
      const goalZ = target ? target.z : k.homeZ;
      const dx = goalX - k.x;
      const dz = goalZ - k.z;
      const dist = Math.hypot(dx, dz);

      if (target && dist <= 0.95) {
        k.yaw = Math.atan2(dx, dz);
        if (k.attackTimer <= 0) {
          k.attackTimer = 0.85;
          k.swingTimer = 0.32;
          this._applyDamageToInvader(target, k.dmg, { isDirectPhysical: true });
          this._emit("knight_clash", { x: k.x, y: k.y + 0.5, z: k.z });
        }
      } else if (dist > 0.12) {
        const move = Math.min(dist, 2.5 * dt);
        k.x += (dx / dist) * move;
        k.z += (dz / dist) * move;
        k.y = getMapHeight(this.mapId, k.x, k.z);
        k.yaw = Math.atan2(dx, dz);
        k.walkPhase += dt * 9.0;
      }
    }

    this.knights = this.knights.filter((k) => k.alive);
  }

  _stepMapModifiers(dt) {
    const mod = this.map.modifier;
    if (!mod) return;

    if (mod.id === "windmill_gust") {
      this._windmillTimer += dt;
      if (this._windmillTimer >= (mod.intervalSec || 9)) {
        this._windmillTimer -= mod.intervalSec || 9;
        const push = mod.pushbackDist || 1.45;
        let hitAny = false;
        for (const inv of this.invaders) {
          if (!inv.alive || inv.flying) continue;
          const amt = inv.isBoss ? push * 0.3 : push;
          inv.dist = Math.max(0, inv.dist - amt);
          const pt = samplePolylineAtDist(this.lanes[inv.laneIdx], inv.dist);
          inv.x = pt.x;
          inv.z = pt.z;
          inv.y = getMapHeight(this.mapId, inv.x, inv.z);
          hitAny = true;
        }
        if (hitAny) {
          this._emit("windmill_gust", { x: 0, y: 1.5, z: 0 });
        }
      }
    }

    if (mod.id === "starlight_starfall") {
      const runeTowers = this.towers.filter((t) => t.type === "rune");
      if (runeTowers.length > 0 && this.invaders.some((i) => i.alive)) {
        this._starfallTimer += dt;
        if (this._starfallTimer >= (mod.intervalSec || 6.5)) {
          this._starfallTimer -= mod.intervalSec || 6.5;
          for (const rt of runeTowers) {
            const target = this.invaders.find((i) => i.alive);
            if (!target) break;
            const r = mod.radius || 2.5;
            const dmg = (mod.baseDamage || 42) * (1 + (rt.level - 1) * 0.45);
            for (const inv of this.invaders) {
              if (inv.alive && Math.hypot(inv.x - target.x, inv.z - target.z) <= r) {
                this._applyDamageToInvader(inv, dmg, { armorPierce: true, isMagic: true });
              }
            }
            this._emit("starfall", { x: target.x, y: target.y, z: target.z, radius: r });
          }
        }
      }
    }
  }

  _stepInvaders(dt) {
    for (const inv of this.invaders) {
      if (!inv.alive) continue;
      inv.hitFlash = Math.max(0, inv.hitFlash - dt);
      inv.attackTimer = Math.max(0, inv.attackTimer - dt);

      if (inv.slowTimer > 0) {
        inv.slowTimer -= dt;
        if (inv.slowTimer <= 0) inv.slowPct = 0;
      }
      if (inv.isoSlowTimer > 0) {
        inv.isoSlowTimer -= dt;
        if (inv.isoSlowTimer <= 0) inv.isoSlowPct = 0;
      }
      if (inv.stunTimer > 0) {
        inv.stunTimer -= dt;
        continue;
      }

      // Ground bots check blocking Brick Wall or engaged Clockwork Knight
      let blockerWall = null;
      let blockerKnight = null;
      if (!inv.flying) {
        for (const w of this.walls) {
          if (!w.alive || w.laneIdx !== inv.laneIdx) continue;
          if (Math.abs(inv.dist - w.laneDist) < 0.72 || Math.hypot(inv.x - w.x, inv.z - w.z) < 0.95) {
            blockerWall = w;
            break;
          }
        }
        if (!blockerWall) {
          for (const k of this.knights) {
            if (!k.alive) continue;
            if (Math.hypot(inv.x - k.x, inv.z - k.z) < 0.9) {
              blockerKnight = k;
              break;
            }
          }
        }
      }

      if (blockerWall) {
        this._damageAlly(blockerWall, inv.wallDps * dt);
        continue;
      }
      if (blockerKnight) {
        const meleeDps = Math.max(14, inv.wallDps * 0.65);
        this._damageAlly(blockerKnight, meleeDps * dt);
        continue;
      }

      const combinedSlow = Math.min(0.68, 1 - (1 - inv.slowPct) * (1 - inv.isoSlowPct));
      const moveSpeed = inv.baseSpeed * (1 - combinedSlow);
      inv.dist = Math.min(inv.maxDist, inv.dist + moveSpeed * dt);

      const poly = inv.flying ? this.airLane : this.lanes[inv.laneIdx];
      const pt = samplePolylineAtDist(poly, inv.dist);
      inv.x = pt.x;
      inv.z = pt.z;
      inv.yaw = pt.yaw;
      inv.y = inv.flying ? Math.max(0.85, getMapHeight(this.mapId, inv.x, inv.z) + 1.35) : getMapHeight(this.mapId, inv.x, inv.z);

      if (inv.dist >= inv.maxDist - 0.15) {
        if (inv.isBoss) {
          // Megabot stands at the Citadel gate firing heavy periodic salvos
          if (inv.attackTimer <= 0) {
            inv.attackTimer = 1.6;
            this._damageCitadel(Math.round(inv.citadelDmg * 0.38));
          }
        } else {
          inv.alive = false;
          this._emit("bot_gear_burst", { x: inv.x, y: inv.y + 0.5, z: inv.z, isBoss: false });
          this._damageCitadel(inv.citadelDmg);
        }
      }
    }

    this.invaders = this.invaders.filter((inv) => inv.alive);
  }

  step(rawDt) {
    if (this.status !== "running") return this.status;
    const dt = Math.min(0.05, Math.max(0, Number(rawDt) || 0));
    if (dt <= 0) return this.status;

    this.elapsed += dt;
    this._discordCooldown = Math.max(0, this._discordCooldown - dt);

    while (this._spawnCursor < this.roster.spawns.length && this.elapsed >= this.roster.spawns[this._spawnCursor].delaySec) {
      this._spawnInvader(this.roster.spawns[this._spawnCursor]);
      this._spawnCursor += 1;
    }

    this._stepTowers(dt);
    this._stepProjectiles(dt);
    this._stepAlliesAndAuras(dt);
    this._stepMapModifiers(dt);
    this._stepInvaders(dt);

    if (
      this.status === "running" &&
      this._spawnCursor >= this.roster.spawns.length &&
      this.invaders.length === 0
    ) {
      this.status = "victory";
      this._emit("wave_victory", { waveNumber: this.waveNumber });
    }
    return this.status;
  }

  getSnapshot() {
    return {
      status: this.status,
      waveNumber: this.waveNumber,
      citadelHp: Math.ceil(this.citadelHp),
      maxCitadelHp: this.maxCitadelHp,
      activeInvaders: this.invaders.length,
      remainingSpawns: this.roster.spawns.length - this._spawnCursor,
      boss: this.invaders.find((i) => i.isBoss && i.alive) || null
    };
  }
}
