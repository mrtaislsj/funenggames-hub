// Pure JS Constant-Wave AoE2 x OSRS Auto-Battler for DEFEND! (ZERO Three.js, ZERO DOM, ZERO Emojis, ZERO SVG).
// - Enemy squads stream in continuously; clearing a wave quota seamlessly escalates to the next wave.
// - 4 AoE2 buildings autonomously spawn OSRS-equipped infantry, cavalry, archers, and siege engines.
// - Infantry garrison inside the Keep (to heal and add arrows) and inside Battering Rams (speed + armor).
// - Kid-friendly: bots burst into gears & stars; defeated soldiers parachute back to the Keep.

import {
  AOE2_BUILDINGS_BY_ID,
  computeUnitStats,
  getWaveHpScale,
  getWaveQuota,
  getWaveStartCumulative,
  INVADER_ARCHETYPES,
  pickInvaderTypeForWave
} from "./defend-units.js";
import { getMapById, getMapHeight } from "./defend-maps.js";

const MAX_ACTIVE_INVADERS = 40;
const CITADEL_GARRISON_CAP = 6;
const CLIFF_RANGE_MULT = 1.25;

function mulberry32(seed) {
  let a = seed >>> 0;
  return function rand() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildPoly(pts) {
  const cum = [0];
  let total = 0;
  for (let i = 1; i < pts.length; i += 1) {
    total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    cum.push(total);
  }
  return { pts, cum, total };
}

function samplePoly(poly, dist, lateral = 0) {
  const { pts, cum, total } = poly;
  const d = Math.max(0, Math.min(total, dist));
  let i = 1;
  while (i < cum.length - 1 && cum[i] < d) i += 1;
  const span = Math.max(1e-5, cum[i] - cum[i - 1]);
  const t = Math.max(0, Math.min(1, (d - cum[i - 1]) / span));
  const ax = pts[i - 1][0];
  const az = pts[i - 1][1];
  const bx = pts[i][0];
  const bz = pts[i][1];
  const dx = bx - ax;
  const dz = bz - az;
  const len = Math.hypot(dx, dz) || 1;
  return {
    x: ax + dx * t + (dz / len) * lateral,
    z: az + dz * t - (dx / len) * lateral,
    yaw: Math.atan2(dx, dz)
  };
}

function projectToPoly(poly, px, pz) {
  const { pts, cum } = poly;
  let bestD2 = 1e18;
  let bestS = 0;
  for (let i = 1; i < pts.length; i += 1) {
    const ax = pts[i - 1][0];
    const az = pts[i - 1][1];
    const dx = pts[i][0] - ax;
    const dz = pts[i][1] - az;
    const len2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / len2));
    const cx = ax + dx * t;
    const cz = az + dz * t;
    const d2 = (px - cx) ** 2 + (pz - cz) ** 2;
    if (d2 < bestD2) {
      bestD2 = d2;
      bestS = cum[i - 1] + Math.sqrt(len2) * t;
    }
  }
  return { s: bestS, dist: Math.sqrt(bestD2) };
}

function segPointDist(ax, az, bx, bz, px, pz) {
  const dx = bx - ax;
  const dz = bz - az;
  const len2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / len2));
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
}

const PROJECTILE_SPEED = { arrow: 18, javelin: 14, bullet: 42, stone: 15, bolt: 22, boulder: 11 };
const PROJECTILE_ARC = { arrow: 0.9, javelin: 1.1, bullet: 0, stone: 0.7, bolt: 0.25, boulder: 4.5 };

export class DefendBattleSim {
  constructor({ mapId = "river_valley", waveNumber = 1, grid = [], citadelHp = 100, maxCitadelHp = 100, seed = 0 } = {}) {
    this.mapId = mapId;
    this.map = getMapById(mapId);
    this.rand = mulberry32(seed || Math.floor(Math.random() * 1e9));
    this.lanes = this.map.lanes.map(buildPoly);
    this.airLane = buildPoly(this.map.airLane);

    this.citadel = {
      x: this.map.citadel.x,
      z: this.map.citadel.z,
      y: getMapHeight(mapId, this.map.citadel.x, this.map.citadel.z),
      arrowTimer: 1.0
    };
    this.maxCitadelHp = Math.max(1, Math.round(Number(maxCitadelHp) || 100));
    this.citadelHp = Math.max(1, Math.min(this.maxCitadelHp, Number(citadelHp) || this.maxCitadelHp));

    this.buildings = [];
    this.allies = [];
    this.citadelGarrison = [];
    this.invaders = [];
    this.projectiles = [];
    this.events = [];

    this._id = 1;
    this.elapsed = 0;
    this.status = "running";
    this._gustTimer = 0;
    this._starTimer = 0;

    this.setWave(waveNumber);
    this.syncLoadout(grid);
  }

  _emit(type, data = {}) {
    if (this.events.length < 400) this.events.push({ type, ...data });
  }

  consumeEvents() {
    if (this.events.length === 0) return [];
    const out = this.events;
    this.events = [];
    return out;
  }

  /* ----------------------------------------------------------------------- */
  /* Wave & state control                                                    */
  /* ----------------------------------------------------------------------- */

  setWave(waveNumber, citadelHp = null) {
    this.waveNumber = Math.max(1, Math.round(Number(waveNumber) || 1));
    const start = getWaveStartCumulative(this.waveNumber);
    this.resolvedTotal = start;
    this.spawnedTotal = start + this.invaders.filter((i) => i.alive).length;
    this.spawnTimer = Math.min(this.spawnTimer ?? 1.2, 1.2);
    this._bossAnnounced = new Set();
    if (citadelHp !== null && citadelHp !== undefined) this.setCitadelHp(citadelHp);
  }

  setCitadelHp(hp, maxHp = null) {
    if (maxHp) this.maxCitadelHp = Math.max(1, Math.round(maxHp));
    this.citadelHp = Math.max(1, Math.min(this.maxCitadelHp, Number(hp) || this.maxCitadelHp));
  }

  resetAfterDefeat(waveNumber, citadelHp) {
    for (const inv of this.invaders) inv.alive = false;
    this.invaders = [];
    this.projectiles = [];
    this.status = "running";
    this.setWave(waveNumber, citadelHp);
  }

  getWaveProgress() {
    const start = getWaveStartCumulative(this.waveNumber);
    const quota = getWaveQuota(this.waveNumber);
    return { waveNumber: this.waveNumber, defeated: Math.max(0, Math.min(quota, this.resolvedTotal - start)), quota };
  }

  getSnapshot() {
    const prog = this.getWaveProgress();
    return {
      status: this.status,
      ...prog,
      citadelHp: Math.ceil(this.citadelHp),
      maxCitadelHp: this.maxCitadelHp,
      activeInvaders: this.invaders.length,
      allies: this.allies.length,
      garrison: this.citadelGarrison.length,
      boss: this.invaders.find((i) => i.isBoss && i.alive) || null
    };
  }

  /* ----------------------------------------------------------------------- */
  /* Buildings & loadout sync                                                */
  /* ----------------------------------------------------------------------- */

  syncLoadout(grid = []) {
    const prev = Object.fromEntries(this.buildings.map((b) => [b.padId, b]));
    this.buildings = [];
    for (const entry of Array.isArray(grid) ? grid : []) {
      const pad = this.map.padsById[entry.padId];
      const def = AOE2_BUILDINGS_BY_ID[entry.buildingType];
      if (!pad || !def) continue;
      const lineId = def.lines.includes(entry.unitLine) ? entry.unitLine : def.lines[0];
      const stats = computeUnitStats(lineId, entry.metalTier || 1, entry.weaponType || "scimitar");
      const old = prev[pad.id];
      let laneIdx = 0;
      let bestD = 1e9;
      let joinS = 0;
      this.lanes.forEach((lp, li) => {
        const pr = projectToPoly(lp, pad.x, pad.z);
        if (pr.dist < bestD) {
          bestD = pr.dist;
          laneIdx = li;
          joinS = pr.s;
        }
      });
      this.buildings.push({
        padId: pad.id,
        type: def.id,
        lineId,
        metalTier: stats.metalTier,
        weaponId: entry.weaponType || "scimitar",
        stats,
        x: pad.x,
        z: pad.z,
        y: getMapHeight(this.mapId, pad.x, pad.z),
        highGround: Boolean(pad.highGround),
        laneIdx,
        joinS,
        spawnTimer: old ? old.spawnTimer : 1.5,
        interval: def.spawnInterval * stats.spawnMult * (1 - 0.05 * (stats.metalTier - 1))
      });
    }

    const byPad = Object.fromEntries(this.buildings.map((b) => [b.padId, b]));
    const refresh = (unit) => {
      const b = byPad[unit.padId];
      if (!b || b.lineId !== unit.stats.lineId) return false;
      if (b.metalTier !== unit.stats.metalTier || b.stats.weaponId !== unit.stats.weaponId) {
        const ratio = unit.hp / unit.maxHp;
        unit.stats = b.stats;
        unit.maxHp = b.stats.hp;
        unit.hp = Math.max(1, unit.maxHp * ratio);
      }
      return true;
    };
    this.allies = this.allies.filter((u) => {
      const keep = refresh(u);
      if (!keep) {
        for (const g of u.garrison || []) this._ejectUnit(g, u.x, u.z, u.laneIdx, u.s);
      }
      return keep;
    });
    this.citadelGarrison = this.citadelGarrison.filter(refresh);
  }

  _countBuildingUnits(padId) {
    let n = 0;
    for (const u of this.allies) {
      if (u.padId === padId) n += 1;
      for (const g of u.garrison || []) if (g.padId === padId) n += 1;
    }
    for (const g of this.citadelGarrison) if (g.padId === padId) n += 1;
    return n;
  }

  _stepBuildings(dt) {
    for (const b of this.buildings) {
      b.spawnTimer -= dt;
      if (b.spawnTimer > 0) continue;
      if (this._countBuildingUnits(b.padId) >= b.stats.popCap) {
        b.spawnTimer = 1.0;
        continue;
      }
      b.spawnTimer = b.interval;
      this._spawnAlly(b);
    }
  }

  _spawnAlly(b) {
    const st = b.stats;
    const perch = st.role === "ranged" && b.highGround;
    const ring = this.rand() * Math.PI * 2;
    const unit = {
      id: `al_${this._id++}`,
      padId: b.padId,
      stats: st,
      hp: st.hp,
      maxHp: st.hp,
      x: b.x + Math.cos(ring) * 0.9,
      z: b.z + Math.sin(ring) * 0.9,
      y: b.y,
      yaw: -Math.PI / 2,
      laneIdx: b.laneIdx,
      s: b.joinS,
      lateral: (this.rand() * 2 - 1) * 1.1,
      mode: st.stationary ? "stationary" : perch ? "perch" : "joining",
      perchX: b.x + Math.cos(ring) * 1.1,
      perchZ: b.z + Math.sin(ring) * 1.1,
      rangeMult: perch ? (this.map.modifier?.id === "high_ground_range" ? this.map.modifier.rangeMult : CLIFF_RANGE_MULT) : 1,
      atkTimer: 0.3 + this.rand() * 0.6,
      swing: 0,
      walkPhase: this.rand() * 6,
      moving: false,
      garrison: [],
      pack: 0,
      idleTimer: 0,
      retreating: false,
      alive: true
    };
    unit.y = getMapHeight(this.mapId, unit.x, unit.z);
    this.allies.push(unit);
    this._emit("ally_spawn", { x: unit.x, y: unit.y, z: unit.z, role: st.role });
  }

  _ejectUnit(unit, x, z, laneIdx, s) {
    unit.x = x;
    unit.z = z;
    unit.y = getMapHeight(this.mapId, x, z);
    unit.laneIdx = laneIdx;
    unit.s = s;
    unit.mode = "lane";
    unit.retreating = false;
    unit.alive = true;
    unit.garrisoned = false;
    this.allies.push(unit);
  }

  /* ----------------------------------------------------------------------- */
  /* Invader spawning (constant stream)                                      */
  /* ----------------------------------------------------------------------- */

  _waveOfSpawnIndex(idx) {
    let w = this.waveNumber;
    while (idx >= getWaveStartCumulative(w + 1)) w += 1;
    return w;
  }

  _spawnInvaders(dt) {
    this.spawnTimer -= dt;
    if (this.spawnTimer > 0) return;
    const aliveCount = this.invaders.length;
    const limit = getWaveStartCumulative(this.waveNumber + 2);
    if (aliveCount >= MAX_ACTIVE_INVADERS || this.spawnedTotal >= limit) {
      this.spawnTimer = 0.5;
      return;
    }
    const squad = 1 + Math.floor(this.rand() * Math.min(3, 1 + this.waveNumber / 4));
    const laneIdx = Math.floor(this.rand() * this.lanes.length);
    for (let i = 0; i < squad && this.spawnedTotal < limit; i += 1) {
      const idx = this.spawnedTotal;
      const waveOf = this._waveOfSpawnIndex(idx);
      const slot = idx - getWaveStartCumulative(waveOf);
      const isBoss = waveOf % 5 === 0 && slot === 3;
      const type = isBoss ? "megabot" : pickInvaderTypeForWave(waveOf, this.rand);
      this._spawnInvader(type, waveOf, laneIdx, i);
      this.spawnedTotal += 1;
    }
    const base = Math.max(0.7, 2.4 - this.waveNumber * 0.07);
    this.spawnTimer = base * (0.7 + this.rand() * 0.6);
  }

  _spawnInvader(type, waveOf, laneIdx, squadIdx) {
    const arch = INVADER_ARCHETYPES[type] || INVADER_ARCHETYPES.scout;
    const scale = getWaveHpScale(waveOf);
    const poly = arch.flying ? this.airLane : this.lanes[laneIdx];
    const lateral = arch.flying ? (this.rand() * 2 - 1) * 4 : (this.rand() * 2 - 1) * 0.9;
    const start = -squadIdx * 0.9;
    const p = samplePoly(poly, Math.max(0, start), lateral);
    let speed = arch.speed;
    if (type === "scout" && this.map.modifier?.id === "bamboo_scout_slow") speed *= this.map.modifier.scoutSpeedMult;
    const maxHp = Math.round(arch.hp * scale);
    const inv = {
      id: `inv_${this._id++}`,
      type: arch.id,
      name: arch.name,
      isBoss: Boolean(arch.isBoss),
      flying: Boolean(arch.flying),
      heavy: Boolean(arch.heavy),
      ranged: Boolean(arch.ranged),
      waveOf,
      laneIdx: arch.flying ? -1 : laneIdx,
      dist: start,
      maxDist: poly.total,
      lateral,
      x: p.x,
      z: p.z,
      y: 0,
      yaw: p.yaw,
      radius: arch.radius,
      speed,
      hp: maxHp,
      maxHp,
      armor: arch.armor,
      dmg: arch.dmg * (1 + (waveOf - 1) * 0.08),
      cooldown: arch.cooldown,
      range: arch.range || 0,
      citadelDmg: arch.citadelDmg,
      atkTimer: 0,
      stunTimer: 0,
      hitFlash: 0,
      attacking: false,
      alive: true
    };
    inv.y = this._invaderY(inv);
    this.invaders.push(inv);
    if (inv.isBoss) this._emit("boss_arrival", { x: inv.x, y: inv.y, z: inv.z, waveNumber: waveOf });
  }

  _invaderY(inv) {
    const g = getMapHeight(this.mapId, inv.x, inv.z);
    return inv.flying ? Math.max(1.0, g + 1.6) : g;
  }

  _resolveInvader(inv, killed) {
    if (!inv.alive) return;
    inv.alive = false;
    inv.hp = 0;
    this.resolvedTotal += 1;
    this._emit("bot_gear_burst", { x: inv.x, y: inv.y + 0.4, z: inv.z, isBoss: inv.isBoss, killed });
  }

  /* ----------------------------------------------------------------------- */
  /* Damage helpers                                                          */
  /* ----------------------------------------------------------------------- */

  _damageInvader(inv, raw, { armorPierce = 0, bonusVs = null, crit = 0, critMult = 1.75 } = {}) {
    if (!inv || !inv.alive) return 0;
    let mult = 1;
    if (bonusVs) {
      mult *= bonusVs[inv.type] || 1;
      if (inv.heavy) mult *= bonusVs.heavy || 1;
      if (inv.flying) mult *= bonusVs.air || 1;
    }
    let dmg = raw * mult;
    let isCrit = false;
    if (crit > 0 && this.rand() < crit) {
      dmg *= critMult;
      isCrit = true;
    }
    const eff = Math.max(1, dmg - inv.armor * (1 - Math.min(1, armorPierce)));
    inv.hp -= eff;
    inv.hitFlash = 0.15;
    if (isCrit) this._emit("crit_spark", { x: inv.x, y: inv.y + 0.8, z: inv.z });
    if (inv.hp <= 0) this._resolveInvader(inv, true);
    return eff;
  }

  _damageAlly(unit, raw) {
    if (!unit || !unit.alive) return;
    let armor = unit.stats.armor;
    if (unit.garrison && unit.garrison.length) armor += 12 * unit.garrison.length;
    unit.hp -= Math.max(0.5, raw * (1 - armor / (armor + 30)));
    if (unit.hp <= 0) {
      unit.alive = false;
      this._emit("soldier_parachute", { x: unit.x, y: unit.y + 0.6, z: unit.z, role: unit.stats.role });
      for (const g of unit.garrison || []) this._ejectUnit(g, unit.x, unit.z, unit.laneIdx, unit.s);
      unit.garrison = [];
    }
  }

  _damageCitadel(amount) {
    if (this.status !== "running") return;
    this.citadelHp = Math.max(0, this.citadelHp - amount);
    this._emit("citadel_hit", {
      x: this.citadel.x,
      y: this.citadel.y + 2,
      z: this.citadel.z,
      ratio: this.citadelHp / this.maxCitadelHp
    });
    if (this.citadelHp <= 0) {
      this.status = "defeat";
      this._emit("wave_defeat", { waveNumber: this.waveNumber });
    }
  }

  /* ----------------------------------------------------------------------- */
  /* Targeting                                                               */
  /* ----------------------------------------------------------------------- */

  _findTarget(unit, range, { canHitAir = false, groundOnly = false, minRange = 0 } = {}) {
    let best = null;
    let bestScore = -1e9;
    for (const inv of this.invaders) {
      if (!inv.alive) continue;
      if (inv.flying && (!canHitAir || groundOnly)) continue;
      const d = Math.hypot(inv.x - unit.x, inv.z - unit.z);
      if (d > range || d < minRange) continue;
      const score = inv.dist / Math.max(1, inv.maxDist) - d * 0.01 + (inv.isBoss ? 0.2 : 0);
      if (score > bestScore) {
        bestScore = score;
        best = inv;
      }
    }
    return best;
  }

  /* ----------------------------------------------------------------------- */
  /* Allies                                                                  */
  /* ----------------------------------------------------------------------- */

  _moveLane(unit, goalS, speed, dt) {
    const poly = this.lanes[unit.laneIdx];
    const diff = goalS - unit.s;
    unit.moving = Math.abs(diff) > 0.05;
    if (unit.moving) {
      unit.s += Math.sign(diff) * Math.min(Math.abs(diff), speed * dt);
      unit.walkPhase += dt * (6 + speed * 2.2);
    }
    const p = samplePoly(poly, unit.s, unit.lateral);
    unit.x = p.x;
    unit.z = p.z;
    unit.y = getMapHeight(this.mapId, p.x, p.z);
    if (unit.moving) unit.yaw = diff > 0 ? p.yaw : p.yaw + Math.PI;
  }

  _moveFree(unit, gx, gz, speed, dt) {
    const dx = gx - unit.x;
    const dz = gz - unit.z;
    const d = Math.hypot(dx, dz);
    unit.moving = d > 0.08;
    if (unit.moving) {
      const step = Math.min(d, speed * dt);
      unit.x += (dx / d) * step;
      unit.z += (dz / d) * step;
      unit.yaw = Math.atan2(dx, dz);
      unit.walkPhase += dt * (6 + speed * 2.2);
      unit.y = getMapHeight(this.mapId, unit.x, unit.z);
    }
    return d;
  }

  _fireProjectile(unit, target, st) {
    const kind = st.projectile;
    const ox = unit.x;
    const oy = unit.y + (st.role === "siege" ? 1.4 : 1.0);
    const oz = unit.z;
    const tx = target.x;
    const ty = target.y + (target.flying ? 0 : 0.5);
    const tz = target.z;
    const dist = Math.hypot(tx - ox, tz - oz);
    const dur = Math.max(0.08, dist / (PROJECTILE_SPEED[kind] || 16));
    let aoe = st.aoe || 0;
    if (aoe && this.map.modifier?.id === "drawbridge_choke" && this.map.moatX !== undefined && Math.abs(tx - this.map.moatX) < 5) {
      aoe *= this.map.modifier.chokeSplashMult;
    }
    const proj = {
      id: `pj_${this._id++}`,
      kind,
      sx: ox,
      sy: oy,
      sz: oz,
      x: ox,
      y: oy,
      z: oz,
      tx,
      ty,
      tz,
      targetId: target.id,
      t: 0,
      dur,
      arc: (PROJECTILE_ARC[kind] ?? 0.8) * Math.min(1.6, 0.5 + dist / 14),
      damage: st.dmg,
      aoe,
      pierce: st.pierce || 0,
      canHitAir: st.canHitAir,
      groundOnly: st.groundOnly,
      knockback: st.knockback || 0,
      armorPierce: st.armorPierce || 0,
      bonusVs: st.bonusVs,
      homing: kind !== "boulder" && kind !== "bolt",
      fromCitadel: false
    };
    this.projectiles.push(proj);
    this._emit("projectile_fired", { kind, x: ox, y: oy, z: oz, lineId: st.lineId });
    return proj;
  }

  _meleeStrike(unit, target, st) {
    this._damageInvader(target, st.dmg, { armorPierce: st.armorPierce, bonusVs: st.bonusVs, crit: st.crit, critMult: st.critMult });
    const splash = st.trample || st.cleave;
    if (splash > 0) {
      for (const other of this.invaders) {
        if (!other.alive || other === target || other.flying) continue;
        if (Math.hypot(other.x - target.x, other.z - target.z) <= splash) {
          this._damageInvader(other, st.dmg * (st.trample ? 0.8 : 0.6), { armorPierce: st.armorPierce, bonusVs: st.bonusVs });
        }
      }
    }
    this._emit("melee_clash", {
      x: (unit.x + target.x) * 0.5,
      y: unit.y + 0.7,
      z: (unit.z + target.z) * 0.5,
      weapon: st.weaponId || st.lineId,
      role: st.role,
      trample: Boolean(st.trample)
    });
  }

  _stepAllies(dt) {
    const total = (li) => this.lanes[li].total;
    for (const unit of this.allies) {
      if (!unit.alive) continue;
      const st = unit.stats;
      unit.atkTimer -= dt;
      unit.swing = Math.max(0, unit.swing - dt * 3.2);

      // Trebuchet: pack / unpack beside its workshop
      if (unit.mode === "stationary") {
        unit.moving = false;
        const target = this._findTarget(unit, st.range, { canHitAir: false, groundOnly: true, minRange: st.minRange });
        if (target) {
          unit.idleTimer = 0;
          unit.yaw = Math.atan2(target.x - unit.x, target.z - unit.z);
          unit.pack = Math.min(1, unit.pack + dt / 2.2);
          if (unit.pack >= 1 && unit.atkTimer <= 0) {
            unit.atkTimer = st.cooldown;
            unit.swing = 1;
            this._fireProjectile(unit, target, st);
            this._emit("trebuchet_launch", { x: unit.x, y: unit.y + 2, z: unit.z });
          }
        } else {
          unit.idleTimer += dt;
          if (unit.idleTimer > 6) unit.pack = Math.max(0, unit.pack - dt / 2.2);
        }
        continue;
      }

      // Joining the road from the building
      if (unit.mode === "joining") {
        const p = samplePoly(this.lanes[unit.laneIdx], unit.s, unit.lateral);
        if (this._moveFree(unit, p.x, p.z, st.speed || 2, dt) < 0.3) unit.mode = "lane";
        continue;
      }

      // Wounded infantry retreat & garrison inside the Keep
      if (unit.mode === "lane" && st.garrisonable && !unit.retreating && unit.hp / unit.maxHp < 0.4 && this.citadelGarrison.length < CITADEL_GARRISON_CAP) {
        unit.retreating = true;
      }
      if (unit.retreating) {
        const end = total(unit.laneIdx);
        this._moveLane(unit, end, st.speed * 1.1, dt);
        if (unit.s >= end - 0.6) {
          if (this.citadelGarrison.length < CITADEL_GARRISON_CAP) {
            unit.alive = false;
            unit.garrisoned = true;
            this.citadelGarrison.push(unit);
            this._emit("garrison", { into: "citadel", x: unit.x, y: unit.y, z: unit.z });
          } else {
            unit.retreating = false;
          }
        }
        continue;
      }

      const range = st.range * unit.rangeMult;
      const isRanged = Boolean(st.projectile);

      if (unit.mode === "perch") {
        this._moveFree(unit, unit.perchX, unit.perchZ, st.speed || 2, dt);
        const target = this._findTarget(unit, range, { canHitAir: st.canHitAir, groundOnly: st.groundOnly, minRange: st.minRange });
        if (target) {
          unit.yaw = Math.atan2(target.x - unit.x, target.z - unit.z);
          if (unit.atkTimer <= 0) {
            unit.atkTimer = st.cooldown;
            unit.swing = 1;
            for (let v = 0; v < st.volley; v += 1) this._fireProjectile(unit, target, st);
          }
        }
        continue;
      }

      // Lane combat AI
      const speed = st.speed * (1 + 0.28 * (unit.garrison?.length || 0));
      const aggro = isRanged ? range + 2.5 : 7.5;
      const target = isRanged
        ? this._findTarget(unit, aggro, { canHitAir: st.canHitAir, groundOnly: st.groundOnly, minRange: st.minRange })
        : this._findTarget(unit, aggro, { canHitAir: false });
      if (target) {
        const d = Math.hypot(target.x - unit.x, target.z - unit.z);
        const reach = isRanged ? range : st.range + target.radius;
        if (d <= reach) {
          unit.moving = false;
          unit.yaw = Math.atan2(target.x - unit.x, target.z - unit.z);
          if (unit.atkTimer <= 0) {
            unit.atkTimer = st.cooldown;
            unit.swing = 1;
            if (isRanged) {
              for (let v = 0; v < st.volley; v += 1) this._fireProjectile(unit, target, st);
            } else {
              this._meleeStrike(unit, target, st);
              if (st.lineId === "battering_ram") this._emit("ram_thump", { x: target.x, y: target.y, z: target.z });
            }
          }
        } else {
          const goal = projectToPoly(this.lanes[unit.laneIdx], target.x, target.z).s + (isRanged ? 2 : 0.4);
          this._moveLane(unit, goal, speed, dt);
        }
      } else {
        this._moveLane(unit, st.holdFrac * total(unit.laneIdx), speed, dt);
      }

      // Battering Rams absorb nearby idle infantry
      if (st.ramGarrison && unit.garrison.length < st.ramGarrison) {
        for (const other of this.allies) {
          if (!other.alive || other === unit || other.mode !== "lane" || other.retreating) continue;
          if (!other.stats.garrisonable) continue;
          if (Math.hypot(other.x - unit.x, other.z - unit.z) > 4) continue;
          if (this._findTarget(other, 3, {})) continue;
          other.alive = false;
          other.garrisoned = true;
          unit.garrison.push(other);
          this._emit("garrison", { into: "ram", x: unit.x, y: unit.y, z: unit.z });
          if (unit.garrison.length >= st.ramGarrison) break;
        }
      }
    }

    this.allies = this.allies.filter((u) => u.alive);
  }

  /* ----------------------------------------------------------------------- */
  /* Citadel garrison archers                                                */
  /* ----------------------------------------------------------------------- */

  _stepCitadel(dt) {
    const keep = [];
    for (const g of this.citadelGarrison) {
      g.hp = Math.min(g.maxHp, g.hp + g.maxHp * 0.1 * dt);
      if (g.hp >= g.maxHp) {
        g.alive = true;
        g.garrisoned = false;
        const li = g.laneIdx;
        const s = this.lanes[li].total - 1.5;
        const p = samplePoly(this.lanes[li], s, g.lateral);
        this._ejectUnit(g, p.x, p.z, li, s);
        this._emit("ungarrison", { x: p.x, y: g.y, z: p.z });
      } else {
        keep.push(g);
      }
    }
    this.citadelGarrison = keep;

    this.citadel.arrowTimer -= dt;
    if (this.citadel.arrowTimer > 0) return;
    this.citadel.arrowTimer = 1.5;
    const arrows = Math.min(7, 1 + this.citadelGarrison.length);
    const candidates = this.invaders
      .filter((i) => i.alive && Math.hypot(i.x - this.citadel.x, i.z - this.citadel.z) <= 14)
      .sort((a, b) => b.dist - a.dist);
    if (!candidates.length) return;
    const fakeShooter = { x: this.citadel.x - 1.2, y: this.citadel.y + 3.2, z: this.citadel.z };
    const st = { projectile: "arrow", dmg: 10, canHitAir: true, aoe: 0, pierce: 0, armorPierce: 0.2, bonusVs: null, role: "ranged", lineId: "keep" };
    for (let a = 0; a < arrows; a += 1) {
      const target = candidates[a % candidates.length];
      const proj = this._fireProjectile({ ...fakeShooter, y: fakeShooter.y - 1.0 }, target, st);
      proj.fromCitadel = true;
      proj.sx += (a % 3 - 1) * 0.8;
      proj.sz += (Math.floor(a / 3) - 1) * 1.2;
    }
    this._emit("citadel_volley", { x: this.citadel.x, y: this.citadel.y + 3, z: this.citadel.z, arrows });
  }

  /* ----------------------------------------------------------------------- */
  /* Projectiles                                                             */
  /* ----------------------------------------------------------------------- */

  _stepProjectiles(dt) {
    const alive = [];
    for (const p of this.projectiles) {
      if (p.homing) {
        const tgt = this.invaders.find((i) => i.id === p.targetId && i.alive);
        if (tgt) {
          p.tx = tgt.x;
          p.ty = tgt.y + (tgt.flying ? 0 : 0.5);
          p.tz = tgt.z;
        }
      }
      p.t += dt / p.dur;
      const t = Math.min(1, p.t);
      p.px = p.x;
      p.pz = p.z;
      p.py = p.y;
      p.x = p.sx + (p.tx - p.sx) * t;
      p.z = p.sz + (p.tz - p.sz) * t;
      p.y = p.sy + (p.ty - p.sy) * t + Math.sin(t * Math.PI) * p.arc;
      if (p.t < 1) {
        alive.push(p);
        continue;
      }
      this._impactProjectile(p);
    }
    this.projectiles = alive;
  }

  _impactProjectile(p) {
    const opts = { armorPierce: p.armorPierce, bonusVs: p.bonusVs };
    if (p.aoe > 0) {
      for (const inv of this.invaders) {
        if (!inv.alive || (inv.flying && p.groundOnly)) continue;
        const d = Math.hypot(inv.x - p.tx, inv.z - p.tz);
        if (d <= p.aoe) this._damageInvader(inv, p.damage * (d < p.aoe * 0.4 ? 1 : 0.65), opts);
      }
      this._emit("boulder_impact", { x: p.tx, y: p.ty, z: p.tz, radius: p.aoe });
      return;
    }
    if (p.pierce > 1) {
      const dx = p.tx - p.sx;
      const dz = p.tz - p.sz;
      const len = Math.hypot(dx, dz) || 1;
      const ex = p.tx + (dx / len) * 3;
      const ez = p.tz + (dz / len) * 3;
      const hits = this.invaders
        .filter((i) => i.alive && segPointDist(p.sx, p.sz, ex, ez, i.x, i.z) < 0.85)
        .slice(0, p.pierce);
      for (const inv of hits) this._damageInvader(inv, p.damage, opts);
      this._emit("bolt_pierce", { x: p.tx, y: p.ty, z: p.tz, hits: hits.length });
      return;
    }
    let target = this.invaders.find((i) => i.id === p.targetId && i.alive);
    if (!target) {
      target = this.invaders.find((i) => i.alive && Math.hypot(i.x - p.tx, i.z - p.tz) < 1.0 && (p.canHitAir || !i.flying));
    }
    if (!target) return;
    this._damageInvader(target, p.damage, opts);
    if (p.kind === "bullet") this._emit("cannon_puff", { x: target.x, y: target.y + 0.6, z: target.z });
    if (p.knockback > 0 && target.alive && !target.flying && !target.isBoss) {
      target.dist = Math.max(0, target.dist - p.knockback);
    }
    if (p.kind === "arrow" && this.map.modifier?.id === "crystal_rune_chain") {
      const chain = this.invaders.find((i) => i.alive && i !== target && Math.hypot(i.x - target.x, i.z - target.z) < 3.5);
      if (chain) {
        this._damageInvader(chain, p.damage * this.map.modifier.chainMult, opts);
        this._emit("chain_lightning", {
          points: [
            { x: target.x, y: target.y + 0.6, z: target.z },
            { x: chain.x, y: chain.y + 0.6, z: chain.z }
          ],
          color: 0x2dd4bf
        });
      }
    }
  }

  /* ----------------------------------------------------------------------- */
  /* Invaders                                                                */
  /* ----------------------------------------------------------------------- */

  _stepInvaders(dt) {
    for (const inv of this.invaders) {
      if (!inv.alive) continue;
      inv.hitFlash = Math.max(0, inv.hitFlash - dt);
      inv.atkTimer -= dt;
      inv.attacking = false;
      if (inv.stunTimer > 0) {
        inv.stunTimer -= dt;
        continue;
      }

      // Melee blockers (infantry, cavalry, rams) hold ground bots in place
      let blocker = null;
      if (!inv.flying) {
        for (const u of this.allies) {
          if (!u.alive || u.stats.projectile || u.mode === "stationary" || u.mode === "joining" || u.retreating) continue;
          if (Math.hypot(u.x - inv.x, u.z - inv.z) < inv.radius + 0.7) {
            blocker = u;
            break;
          }
        }
      }

      // Siege Walkers shell nearby soldiers from range
      let rangedTarget = null;
      if (inv.ranged && !blocker) {
        let bestD = inv.range;
        for (const u of this.allies) {
          if (!u.alive) continue;
          const d = Math.hypot(u.x - inv.x, u.z - inv.z);
          if (d < bestD) {
            bestD = d;
            rangedTarget = u;
          }
        }
      }

      if (blocker || rangedTarget) {
        const tgt = blocker || rangedTarget;
        inv.attacking = true;
        inv.yaw = Math.atan2(tgt.x - inv.x, tgt.z - inv.z);
        if (inv.atkTimer <= 0 && inv.dmg > 0) {
          inv.atkTimer = inv.cooldown;
          this._damageAlly(tgt, inv.dmg);
          if (rangedTarget) {
            this._emit("plasma_shot", {
              from: { x: inv.x, y: inv.y + 1.6, z: inv.z },
              to: { x: tgt.x, y: tgt.y + 0.6, z: tgt.z }
            });
          }
        }
        continue;
      }

      if (inv.dist >= inv.maxDist - 0.2) {
        if (inv.isBoss || inv.type === "siege_walker") {
          inv.attacking = true;
          if (inv.atkTimer <= 0) {
            inv.atkTimer = inv.cooldown;
            this._damageCitadel(inv.citadelDmg);
            this._emit("plasma_shot", {
              from: { x: inv.x, y: inv.y + 2, z: inv.z },
              to: { x: this.citadel.x, y: this.citadel.y + 2.5, z: this.citadel.z }
            });
          }
        } else {
          this._damageCitadel(inv.citadelDmg);
          this._resolveInvader(inv, false);
        }
        continue;
      }

      inv.dist = Math.min(inv.maxDist, inv.dist + inv.speed * dt);
      const poly = inv.flying ? this.airLane : this.lanes[inv.laneIdx];
      const p = samplePoly(poly, Math.max(0, inv.dist), inv.lateral * Math.min(1, (inv.maxDist - inv.dist) / 6));
      inv.x = p.x;
      inv.z = p.z;
      inv.yaw = p.yaw;
      inv.y = this._invaderY(inv);
    }
    this.invaders = this.invaders.filter((i) => i.alive);
  }

  /* ----------------------------------------------------------------------- */
  /* Map modifiers                                                           */
  /* ----------------------------------------------------------------------- */

  _stepModifiers(dt) {
    const mod = this.map.modifier;
    if (!mod) return;
    if (mod.id === "windmill_gust") {
      this._gustTimer += dt;
      if (this._gustTimer >= mod.intervalSec) {
        this._gustTimer = 0;
        let pushed = 0;
        for (const inv of this.invaders) {
          if (!inv.alive || inv.flying) continue;
          inv.dist = Math.max(0, inv.dist - (inv.isBoss ? mod.pushbackDist * 0.3 : mod.pushbackDist));
          pushed += 1;
        }
        if (pushed) this._emit("windmill_gust", { x: 0, y: 1.5, z: 0 });
      }
    }
    if (mod.id === "starlight_starfall" && this.buildings.some((b) => b.type === "archery_range")) {
      this._starTimer += dt;
      if (this._starTimer >= mod.intervalSec) {
        this._starTimer = 0;
        let best = null;
        let bestCount = 0;
        for (const inv of this.invaders) {
          if (!inv.alive) continue;
          const c = this.invaders.filter((o) => o.alive && Math.hypot(o.x - inv.x, o.z - inv.z) < mod.radius).length;
          if (c > bestCount) {
            bestCount = c;
            best = inv;
          }
        }
        if (best) {
          const dmg = mod.baseDamage * (1 + this.waveNumber * 0.08);
          const cx = best.x;
          const cz = best.z;
          for (const inv of this.invaders) {
            if (inv.alive && Math.hypot(inv.x - cx, inv.z - cz) <= mod.radius) this._damageInvader(inv, dmg, { armorPierce: 1 });
          }
          this._emit("starfall", { x: cx, y: best.y, z: cz, radius: mod.radius });
        }
      }
    }
  }

  /* ----------------------------------------------------------------------- */
  /* Main step                                                               */
  /* ----------------------------------------------------------------------- */

  _checkWave() {
    while (this.resolvedTotal >= getWaveStartCumulative(this.waveNumber + 1)) {
      const cleared = this.waveNumber;
      this.waveNumber += 1;
      this._emit("wave_cleared", { waveNumber: cleared, nextWave: this.waveNumber });
    }
  }

  step(rawDt) {
    if (this.status !== "running") return this.status;
    const dt = Math.min(0.05, Math.max(0, Number(rawDt) || 0));
    if (dt <= 0) return this.status;
    this.elapsed += dt;
    this._spawnInvaders(dt);
    this._stepBuildings(dt);
    this._stepAllies(dt);
    this._stepCitadel(dt);
    this._stepProjectiles(dt);
    this._stepInvaders(dt);
    this._stepModifiers(dt);
    if (this.status === "running") this._checkWave();
    return this.status;
  }
}
