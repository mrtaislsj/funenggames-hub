// Pure JS Padless 15-Wave AoE2 x OSRS Auto-Battler for DEFEND! (ZERO Three.js, ZERO DOM, ZERO Emojis, ZERO SVG).
// - Zero build pads: troops & the Weekly Top-Contributor Royal Paladin Hero rally directly from the Ally Keep Gatehouse.
// - Active Keep Garrison Defenses: 4 corner watchtower archers, rooftop Scorpions, courtyard Trebuchets, and
//   arcane portcullis shockwaves when enemies breach the courtyard.
// - 7 Map-Specific Enemy Factions culminating in a Wave 15 Final Boss.
// - Supports 'active', 'rebuilding' (1h), 'grace_period' (5m rally), and 'victory' campaign phases.

import {
  AOE2_TROOP_CATEGORIES,
  computeChampionStats,
  computeUnitStats,
  getFactionEnemySpec,
  getKeepGarrisonConfig,
  getUnlockedLinesForCategory,
  getWaveHpScale,
  getWaveQuota,
  getWaveStartCumulative,
  MAX_CAMPAIGN_WAVES,
  normalizeArmoryState,
  pickInvaderTypeForWave
} from "./defend-units.js";
import { getMapById, getMapHeight } from "./defend-maps.js";

const MAX_ACTIVE_INVADERS = 42;
const CITADEL_GARRISON_CAP = 6;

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

const PROJECTILE_SPEED = { arrow: 19, javelin: 15, bullet: 42, stone: 15, bolt: 23, boulder: 11.5 };
const PROJECTILE_ARC = { arrow: 0.9, javelin: 1.1, bullet: 0, stone: 0.7, bolt: 0.22, boulder: 4.6 };

export class DefendBattleSim {
  constructor({
    mapId = "river_valley",
    waveNumber = 1,
    armory = null,
    grid = null,
    champion = null,
    phase = "active",
    citadelHp = 100,
    maxCitadelHp = 100,
    seed = 0
  } = {}) {
    this.mapId = mapId;
    this.map = getMapById(mapId);
    this.rand = mulberry32(seed || Math.floor(Math.random() * 1e9));
    this.lanes = this.map.lanes.map(buildPoly);
    this.airLane = buildPoly(this.map.airLane);

    this.citadel = {
      x: this.map.citadel.x,
      z: this.map.citadel.z,
      y: getMapHeight(mapId, this.map.citadel.x, this.map.citadel.z),
      gateX: this.map.keepGate.x,
      gateZ: this.map.keepGate.z,
      arrowTimer: 0.9,
      scorpionTimer: 1.5,
      trebuchetTimer: 3.2,
      shockwaveTimer: 0
    };
    this.maxCitadelHp = Math.max(1, Math.round(Number(maxCitadelHp) || 100));
    this.citadelHp = Math.max(0, Math.min(this.maxCitadelHp, Number(citadelHp) ?? this.maxCitadelHp));

    this.armory = normalizeArmoryState(armory ?? grid);
    this.garrisonCfg = getKeepGarrisonConfig(this.armory);
    this.championInfo = champion || null;

    this.spawners = {};
    this.allies = [];
    this.citadelGarrison = [];
    this.invaders = [];
    this.projectiles = [];
    this.events = [];

    this._id = 1;
    this.elapsed = 0;
    this.phase = "active";
    this.status = "running";
    this._heroCooldown = 0.6;
    this._laneCursor = 0;
    this._trebSpotCursor = 0;
    this._gustTimer = 0;
    this._starTimer = 0;

    this.setWave(waveNumber);
    this.syncLoadout(armory ?? grid, champion);
    this.setPhase(phase);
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
  /* Phase, Wave & Keep HP control                                           */
  /* ----------------------------------------------------------------------- */

  setPhase(nextPhase, { citadelHp = null } = {}) {
    const norm = ["active", "rebuilding", "grace_period", "victory"].includes(nextPhase) ? nextPhase : "active";
    const changed = this.phase !== norm;
    this.phase = norm;
    if (citadelHp !== null && citadelHp !== undefined) {
      this.setCitadelHp(citadelHp);
    }
    if (norm === "rebuilding") {
      this.citadelHp = 0;
      this.status = "rebuilding";
      for (const inv of this.invaders) inv.alive = false;
      this.invaders = [];
      this.projectiles = [];
      for (const u of this.allies) u.alive = false;
      this.allies = [];
      this.citadelGarrison = [];
    } else if (norm === "grace_period") {
      if (this.citadelHp <= 0) this.citadelHp = this.maxCitadelHp;
      this.status = "grace_period";
      for (const inv of this.invaders) inv.alive = false;
      this.invaders = [];
      this.projectiles = [];
    } else if (norm === "victory") {
      if (this.citadelHp <= 0) this.citadelHp = this.maxCitadelHp;
      this.status = "victory";
      for (const inv of this.invaders) inv.alive = false;
      this.invaders = [];
      this.projectiles = [];
    } else {
      if (this.citadelHp <= 0) this.citadelHp = this.maxCitadelHp;
      this.status = "running";
      if (changed) this.setWave(this.waveNumber);
    }
  }

  setWave(waveNumber, citadelHp = null) {
    this.waveNumber = Math.max(1, Math.min(MAX_CAMPAIGN_WAVES, Math.round(Number(waveNumber) || 1)));
    const start = getWaveStartCumulative(this.waveNumber);
    this.resolvedTotal = start;
    this.spawnedTotal = start + this.invaders.filter((i) => i.alive).length;
    this.spawnTimer = Math.min(this.spawnTimer ?? 1.0, 1.0);
    if (citadelHp !== null && citadelHp !== undefined) this.setCitadelHp(citadelHp);
  }

  setCitadelHp(hp, maxHp = null) {
    if (maxHp) this.maxCitadelHp = Math.max(1, Math.round(maxHp));
    const floor = this.phase === "rebuilding" ? 0 : 1;
    this.citadelHp = Math.max(floor, Math.min(this.maxCitadelHp, Number(hp) ?? this.maxCitadelHp));
  }

  resetAfterDefeat(waveNumber, citadelHp = 0) {
    this.setWave(waveNumber, citadelHp);
    this.setPhase("rebuilding", { citadelHp: 0 });
  }

  setChampion(champion = null) {
    const prevLogin = this.championInfo?.loginId || "";
    const nextLogin = champion?.loginId || "";
    this.championInfo = champion && champion.label ? champion : null;
    const hero = this.allies.find((u) => u.isChampion && u.alive);
    if (!this.championInfo && hero) {
      hero.alive = false;
    } else if (this.championInfo && hero) {
      hero.championLabel = this.championInfo.label;
      if (prevLogin !== nextLogin) hero.championLogin = nextLogin;
    }
  }

  getWaveProgress() {
    const w = Math.min(MAX_CAMPAIGN_WAVES, this.waveNumber);
    const start = getWaveStartCumulative(w);
    const quota = getWaveQuota(w);
    const defeated = this.phase === "victory" ? quota : Math.max(0, Math.min(quota, this.resolvedTotal - start));
    return { waveNumber: w, maxWaves: MAX_CAMPAIGN_WAVES, defeated, quota };
  }

  getSnapshot() {
    const prog = this.getWaveProgress();
    const hero = this.allies.find((u) => u.isChampion && u.alive) || null;
    return {
      status: this.status,
      phase: this.phase,
      ...prog,
      citadelHp: Math.ceil(this.citadelHp),
      maxCitadelHp: this.maxCitadelHp,
      activeInvaders: this.invaders.length,
      allies: this.allies.length,
      garrison: this.citadelGarrison.length,
      garrisonCfg: this.garrisonCfg,
      hero,
      boss: this.invaders.find((i) => i.isBoss && i.alive) || null
    };
  }

  /* ----------------------------------------------------------------------- */
  /* Padless War Council Armory & Keep Gatehouse Rally                       */
  /* ----------------------------------------------------------------------- */

  syncLoadout(armoryOrGrid = null, champion = undefined) {
    this.armory = normalizeArmoryState(armoryOrGrid);
    this.garrisonCfg = getKeepGarrisonConfig(this.armory);
    if (champion !== undefined) this.setChampion(champion);

    const metalTier = this.armory.metalTier;
    const weaponId = this.armory.activeWeapon;

    for (const cat of AOE2_TROOP_CATEGORIES) {
      const catState = this.armory.troops[cat.id];
      const tier = catState.tier;
      const unlocked = getUnlockedLinesForCategory(cat.id, tier);
      const prev = this.spawners[cat.id];
      const interval = Math.max(
        2.1,
        cat.baseInterval * (1 - 0.042 * (metalTier - 1) - 0.048 * Math.max(0, tier - 1))
      );
      this.spawners[cat.id] = {
        id: cat.id,
        tier,
        activeLine: catState.activeLine,
        unlocked,
        interval,
        timer: prev ? Math.min(prev.timer, interval) : 0.7 + AOE2_TROOP_CATEGORIES.indexOf(cat) * 0.6,
        cursor: prev ? prev.cursor : 0
      };
    }

    // Hot-upgrade all currently deployed allies and the Royal Paladin Champion
    const refreshUnit = (unit) => {
      if (unit.isChampion) {
        if (!this.championInfo) return false;
        const nextStats = computeChampionStats(metalTier, weaponId);
        const ratio = unit.maxHp > 0 ? unit.hp / unit.maxHp : 1;
        unit.stats = nextStats;
        unit.maxHp = nextStats.hp;
        unit.hp = Math.max(1, nextStats.hp * ratio);
        unit.championLabel = this.championInfo.label;
        return true;
      }
      const catId = unit.stats.category || "infantry";
      const catTier = this.armory.troops[catId]?.tier || 0;
      if (catTier <= 0) return false;
      const nextStats = computeUnitStats(unit.stats.lineId, metalTier, weaponId, catTier);
      const ratio = unit.maxHp > 0 ? unit.hp / unit.maxHp : 1;
      unit.stats = nextStats;
      unit.maxHp = nextStats.hp;
      unit.hp = Math.max(1, nextStats.hp * ratio);
      return true;
    };

    this.allies = this.allies.filter(refreshUnit);
    this.citadelGarrison = this.citadelGarrison.filter(refreshUnit);
  }

  _countLineUnits(lineId) {
    let n = 0;
    for (const u of this.allies) {
      if (!u.isChampion && u.stats.lineId === lineId) n += 1;
      for (const g of u.garrison || []) if (g.stats.lineId === lineId) n += 1;
    }
    for (const g of this.citadelGarrison) if (g.stats.lineId === lineId) n += 1;
    return n;
  }

  _pickNextLine(spawner) {
    if (!spawner.unlocked.length) return null;
    // Weight the active War Council selection 2x while still deploying unlocked companion lines
    const pool = [...spawner.unlocked];
    if (pool.includes(spawner.activeLine)) pool.push(spawner.activeLine);
    for (let k = 0; k < pool.length; k += 1) {
      const lineId = pool[(spawner.cursor + k) % pool.length];
      const st = computeUnitStats(lineId, this.armory.metalTier, this.armory.activeWeapon, spawner.tier);
      const cap = st.popCap + (spawner.tier >= 4 ? 1 : 0);
      if (this._countLineUnits(lineId) < cap) {
        spawner.cursor = (spawner.cursor + k + 1) % pool.length;
        return { lineId, stats: st };
      }
    }
    return null;
  }

  _stepRallySpawners(dt) {
    if (this.phase === "rebuilding") return;

    // 1. Weekly Top-Contributor Royal Paladin Champion
    if (this.championInfo && this.championInfo.label) {
      const aliveHero = this.allies.some((u) => u.isChampion && u.alive);
      if (!aliveHero) {
        this._heroCooldown -= dt;
        if (this._heroCooldown <= 0) {
          this._heroCooldown = 10.5;
          this._spawnChampion();
        }
      }
    }

    // 2. 4 War Council Troop Categories rallying from the Keep Gatehouse
    for (const cat of AOE2_TROOP_CATEGORIES) {
      const sp = this.spawners[cat.id];
      if (!sp || sp.tier <= 0) continue;
      sp.timer -= dt;
      if (sp.timer > 0) continue;
      const pick = this._pickNextLine(sp);
      if (!pick) {
        sp.timer = 1.1;
        continue;
      }
      sp.timer = sp.interval * (pick.stats.spawnMult || 1);
      this._spawnGatehouseAlly(pick.stats);
    }
  }

  _spawnChampion() {
    const st = computeChampionStats(this.armory.metalTier, this.armory.activeWeapon);
    const laneIdx = this._laneCursor % this.lanes.length;
    this._laneCursor += 1;
    const lane = this.lanes[laneIdx];
    const joinS = Math.max(0, lane.total - 2.4);
    const gx = this.citadel.gateX;
    const gz = this.citadel.gateZ;
    const hero = {
      id: `hero_${this._id++}`,
      isChampion: true,
      championLabel: this.championInfo.label,
      championLogin: this.championInfo.loginId || "",
      stats: st,
      hp: st.hp,
      maxHp: st.hp,
      x: gx,
      z: gz,
      y: getMapHeight(this.mapId, gx, gz),
      yaw: -Math.PI / 2,
      laneIdx,
      s: joinS,
      lateral: 0,
      mode: "joining",
      rangeMult: 1,
      atkTimer: 0.25,
      swing: 0,
      walkPhase: 0,
      moving: true,
      garrison: [],
      pack: 0,
      idleTimer: 0,
      retreating: false,
      alive: true
    };
    this.allies.push(hero);
    this._emit("champion_rally", { x: hero.x, y: hero.y, z: hero.z, label: hero.championLabel });
  }

  _spawnGatehouseAlly(st) {
    const laneIdx = this._laneCursor % this.lanes.length;
    this._laneCursor += 1;
    const lane = this.lanes[laneIdx];

    if (st.stationary) {
      const spots = this.map.keepTrebuchetSpots || [{ x: this.citadel.gateX - 1.5, z: -4.8 }];
      const spot = spots[this._trebSpotCursor % spots.length];
      this._trebSpotCursor += 1;
      const jitterX = (this.rand() - 0.5) * 0.9;
      const jitterZ = (this.rand() - 0.5) * 0.9;
      const tx = spot.x + jitterX;
      const tz = spot.z + jitterZ;
      const unit = {
        id: `al_${this._id++}`,
        isChampion: false,
        stats: st,
        hp: st.hp,
        maxHp: st.hp,
        x: tx,
        z: tz,
        y: getMapHeight(this.mapId, tx, tz),
        yaw: -Math.PI / 2,
        laneIdx,
        s: lane.total - 3,
        lateral: 0,
        mode: "stationary",
        rangeMult: 1,
        atkTimer: 0.6,
        swing: 0,
        walkPhase: 0,
        moving: false,
        garrison: [],
        pack: 0.2,
        idleTimer: 0,
        retreating: false,
        alive: true
      };
      this.allies.push(unit);
      this._emit("ally_spawn", { x: unit.x, y: unit.y, z: unit.z, role: st.role, lineId: st.lineId });
      return;
    }

    const lateral = (this.rand() * 2 - 1) * 1.15;
    const joinS = Math.max(0, lane.total - 2.5);
    const gx = this.citadel.gateX + (this.rand() - 0.5) * 0.8;
    const gz = this.citadel.gateZ + lateral * 0.7;
    const unit = {
      id: `al_${this._id++}`,
      isChampion: false,
      stats: st,
      hp: st.hp,
      maxHp: st.hp,
      x: gx,
      z: gz,
      y: getMapHeight(this.mapId, gx, gz),
      yaw: -Math.PI / 2,
      laneIdx,
      s: joinS,
      lateral,
      mode: "joining",
      rangeMult: this.map.modifier?.id === "high_ground_range" && st.role === "ranged" ? 1.15 : 1,
      atkTimer: 0.25 + this.rand() * 0.45,
      swing: 0,
      walkPhase: this.rand() * 6,
      moving: true,
      garrison: [],
      pack: 0,
      idleTimer: 0,
      retreating: false,
      alive: true
    };
    this.allies.push(unit);
    this._emit("ally_spawn", { x: unit.x, y: unit.y, z: unit.z, role: st.role, lineId: st.lineId });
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
  /* Map-Specific Enemy Faction Spawning (Waves 1 -> 15)                     */
  /* ----------------------------------------------------------------------- */

  _waveOfSpawnIndex(idx) {
    let w = 1;
    while (w < MAX_CAMPAIGN_WAVES && idx >= getWaveStartCumulative(w + 1)) w += 1;
    return w;
  }

  _spawnInvaders(dt) {
    if (this.phase !== "active") return;
    this.spawnTimer -= dt;
    if (this.spawnTimer > 0) return;

    const campaignCap = getWaveStartCumulative(MAX_CAMPAIGN_WAVES + 1);
    const waveHorizon = Math.min(campaignCap, getWaveStartCumulative(Math.min(MAX_CAMPAIGN_WAVES + 1, this.waveNumber + 2)));
    if (this.invaders.length >= MAX_ACTIVE_INVADERS || this.spawnedTotal >= waveHorizon) {
      this.spawnTimer = 0.45;
      return;
    }

    const squad = 1 + Math.floor(this.rand() * Math.min(3, 1 + this.waveNumber / 4));
    const laneIdx = Math.floor(this.rand() * this.lanes.length);
    for (let i = 0; i < squad && this.spawnedTotal < waveHorizon; i += 1) {
      const idx = this.spawnedTotal;
      const waveOf = this._waveOfSpawnIndex(idx);
      const slot = idx - getWaveStartCumulative(waveOf);
      const isFinalBossSlot = waveOf === MAX_CAMPAIGN_WAVES && slot === getWaveQuota(waveOf) - 1;
      const isVanguardBossSlot = (waveOf === 5 || waveOf === 10) && slot === 4;
      const type = isFinalBossSlot || isVanguardBossSlot ? "megabot" : pickInvaderTypeForWave(waveOf, this.rand);
      this._spawnInvader(type, waveOf, laneIdx, i);
      this.spawnedTotal += 1;
    }
    const base = Math.max(0.68, 2.35 - this.waveNumber * 0.075);
    this.spawnTimer = base * (0.72 + this.rand() * 0.55);
  }

  _spawnInvader(type, waveOf, laneIdx, squadIdx) {
    const spec = getFactionEnemySpec(this.mapId, type, waveOf);
    const scale = getWaveHpScale(waveOf) * (spec.hpMult || 1);
    const poly = spec.flying ? this.airLane : this.lanes[laneIdx];
    const lateral = spec.flying ? (this.rand() * 2 - 1) * 4.0 : (this.rand() * 2 - 1) * 0.95;
    const start = -squadIdx * 0.95;
    const p = samplePoly(poly, Math.max(0, start), lateral);
    let speed = spec.speed;
    if (type === "scout" && this.map.modifier?.id === "bamboo_scout_slow") {
      speed *= this.map.modifier.scoutSpeedMult;
    }
    const maxHp = Math.round(spec.hp * scale);
    const inv = {
      id: `inv_${this._id++}`,
      type: spec.id,
      name: spec.name,
      factionStyle: spec.factionStyle,
      factionName: spec.factionName,
      primaryHex: spec.primaryHex,
      secondaryHex: spec.secondaryHex,
      glowHex: spec.glowHex,
      isBoss: Boolean(spec.isBoss),
      isFinalBoss: Boolean(spec.isFinalBoss),
      flying: Boolean(spec.flying),
      heavy: Boolean(spec.heavy),
      ranged: Boolean(spec.ranged),
      waveOf,
      laneIdx: spec.flying ? -1 : laneIdx,
      dist: start,
      maxDist: poly.total,
      lateral,
      x: p.x,
      z: p.z,
      y: 0,
      yaw: p.yaw,
      radius: spec.isFinalBoss ? spec.radius * 1.18 : spec.radius,
      speed,
      hp: maxHp,
      maxHp,
      armor: spec.armor,
      dmg: spec.dmg * (1 + (waveOf - 1) * 0.08),
      cooldown: spec.cooldown,
      range: spec.range || 0,
      citadelDmg: spec.isFinalBoss ? spec.citadelDmg * 1.35 : spec.citadelDmg,
      atkTimer: 0,
      stunTimer: 0,
      walkPhase: this.rand() * 6,
      hitFlash: 0,
      attacking: false,
      alive: true
    };
    inv.y = this._invaderY(inv);
    this.invaders.push(inv);
    if (inv.isBoss) {
      this._emit("boss_arrival", {
        x: inv.x,
        y: inv.y,
        z: inv.z,
        waveNumber: waveOf,
        name: inv.name,
        isFinalBoss: inv.isFinalBoss
      });
    }
  }

  _invaderY(inv) {
    const g = getMapHeight(this.mapId, inv.x, inv.z);
    return inv.flying ? Math.max(1.1, g + 1.7) : g;
  }

  _resolveInvader(inv, killed) {
    if (!inv.alive) return;
    inv.alive = false;
    inv.killed = Boolean(killed);
    inv.hp = 0;
    this.resolvedTotal += 1;
    this._emit("bot_gear_burst", {
      x: inv.x,
      y: inv.y + 0.45,
      z: inv.z,
      isBoss: inv.isBoss,
      isFinalBoss: inv.isFinalBoss,
      killed
    });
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
    unit.hp -= Math.max(0.5, raw * (1 - armor / (armor + 32)));
    unit.hitFlash = 0.16;
    // Heavily armored shield-bearers deflect blows with a metallic spark burst (deterministic, throttled per unit)
    if (armor >= 14 && unit.stats.usesWeapon && !unit.stats.projectile && !(unit.deflectCd > this.elapsed)) {
      unit.deflectCd = this.elapsed + 0.6;
      this._emit("shield_deflect", { x: unit.x, y: unit.y + 0.75, z: unit.z });
    }
    if (unit.hp <= 0) {
      unit.alive = false;
      this._emit("soldier_parachute", {
        x: unit.x,
        y: unit.y + 0.65,
        z: unit.z,
        role: unit.stats.role,
        isChampion: Boolean(unit.isChampion)
      });
      for (const g of unit.garrison || []) this._ejectUnit(g, unit.x, unit.z, unit.laneIdx, unit.s);
      unit.garrison = [];
    }
  }

  _damageCitadel(amount) {
    if (this.phase !== "active" || this.status !== "running") return;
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
      const score = inv.dist / Math.max(1, inv.maxDist) - d * 0.01 + (inv.isBoss ? 0.25 : 0);
      if (score > bestScore) {
        bestScore = score;
        best = inv;
      }
    }
    return best;
  }

  /* ----------------------------------------------------------------------- */
  /* Allies & Keep March AI                                                  */
  /* ----------------------------------------------------------------------- */

  _moveLane(unit, goalS, speed, dt) {
    const poly = this.lanes[unit.laneIdx];
    const diff = goalS - unit.s;
    unit.moving = Math.abs(diff) > 0.06;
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

  _fireProjectile(unit, target, st, extra = {}) {
    const kind = st.projectile;
    const ox = extra.ox ?? unit.x;
    const oy = extra.oy ?? unit.y + (st.role === "siege" ? 1.45 : 1.05);
    const oz = extra.oz ?? unit.z;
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
      arc: (PROJECTILE_ARC[kind] ?? 0.8) * Math.min(1.65, 0.5 + dist / 14),
      damage: st.dmg,
      aoe,
      pierce: st.pierce || 0,
      canHitAir: st.canHitAir,
      groundOnly: st.groundOnly,
      knockback: st.knockback || 0,
      armorPierce: st.armorPierce || 0,
      bonusVs: st.bonusVs,
      homing: kind !== "boulder" && kind !== "bolt",
      fromCitadel: Boolean(extra.fromCitadel)
    };
    this.projectiles.push(proj);
    this._emit("projectile_fired", { kind, x: ox, y: oy, z: oz, lineId: st.lineId });
    return proj;
  }

  _meleeStrike(unit, target, st) {
    this._damageInvader(target, st.dmg, {
      armorPierce: st.armorPierce,
      bonusVs: st.bonusVs,
      crit: st.crit,
      critMult: st.critMult
    });
    const splash = st.trample || st.cleave;
    if (splash > 0) {
      for (const other of this.invaders) {
        if (!other.alive || other === target || other.flying) continue;
        if (Math.hypot(other.x - target.x, other.z - target.z) <= splash) {
          this._damageInvader(other, st.dmg * (st.trample ? 0.82 : 0.65), {
            armorPierce: st.armorPierce,
            bonusVs: st.bonusVs
          });
        }
      }
    }
    this._emit("melee_clash", {
      x: (unit.x + target.x) * 0.5,
      y: unit.y + 0.75,
      z: (unit.z + target.z) * 0.5,
      weapon: st.weaponId || st.lineId,
      role: st.role,
      isChampion: Boolean(unit.isChampion),
      trample: Boolean(st.trample)
    });
  }

  _stepAllies(dt) {
    if (this.phase === "rebuilding") return;
    const total = (li) => this.lanes[li].total;

    for (const unit of this.allies) {
      if (!unit.alive) continue;
      const st = unit.stats;
      unit.atkTimer -= dt;
      unit.swing = Math.max(0, unit.swing - dt * 3.2);
      unit.hitFlash = Math.max(0, (unit.hitFlash || 0) - dt);

      // Courtyard Trebuchet
      if (unit.mode === "stationary") {
        unit.moving = false;
        const target = this._findTarget(unit, st.range, { canHitAir: false, groundOnly: true, minRange: st.minRange });
        if (target) {
          unit.idleTimer = 0;
          unit.yaw = Math.atan2(target.x - unit.x, target.z - unit.z);
          unit.pack = Math.min(1, unit.pack + dt / 1.8);
          if (unit.pack >= 1 && unit.atkTimer <= 0) {
            unit.atkTimer = st.cooldown;
            unit.swing = 1;
            this._fireProjectile(unit, target, st);
            this._emit("trebuchet_launch", { x: unit.x, y: unit.y + 2, z: unit.z });
          }
        } else {
          unit.idleTimer += dt;
          if (unit.idleTimer > 6) unit.pack = Math.max(0.25, unit.pack - dt / 2.2);
        }
        continue;
      }

      // Rallying out of Keep Gatehouse onto lane
      if (unit.mode === "joining") {
        const p = samplePoly(this.lanes[unit.laneIdx], unit.s, unit.lateral);
        if (this._moveFree(unit, p.x, p.z, (st.speed || 2.2) * 1.1, dt) < 0.32) unit.mode = "lane";
        continue;
      }

      // Wounded infantry retreat into the Keep to heal and reinforce watchtowers
      if (
        unit.mode === "lane" &&
        !unit.isChampion &&
        st.garrisonable &&
        !unit.retreating &&
        unit.hp / unit.maxHp < 0.36 &&
        this.citadelGarrison.length < CITADEL_GARRISON_CAP
      ) {
        unit.retreating = true;
      }
      if (unit.retreating) {
        const end = total(unit.laneIdx) - 1.2;
        this._moveLane(unit, end, st.speed * 1.12, dt);
        if (unit.s >= end - 0.5) {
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
      const speed = st.speed * (1 + 0.28 * (unit.garrison?.length || 0));
      const aggro = isRanged ? range + 3.0 : 9.0;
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
          const goal = projectToPoly(this.lanes[unit.laneIdx], target.x, target.z).s + (isRanged ? 2.2 : 0.35);
          this._moveLane(unit, goal, speed, dt);
        }
      } else {
        // March outward along the road toward the enemy portal (grace_period holds defensive vanguard)
        const marchFrac = this.phase === "grace_period" ? Math.max(0.45, st.holdFrac) : Math.min(st.holdFrac, isRanged ? 0.44 : 0.16);
        this._moveLane(unit, marchFrac * total(unit.laneIdx), speed, dt);
      }

      // Battering Rams absorb nearby idle infantry for extra speed & armor
      if (st.ramGarrison && unit.garrison.length < st.ramGarrison) {
        for (const other of this.allies) {
          if (!other.alive || other === unit || other.isChampion || other.mode !== "lane" || other.retreating) continue;
          if (!other.stats.garrisonable) continue;
          if (Math.hypot(other.x - unit.x, other.z - unit.z) > 4.0) continue;
          if (this._findTarget(other, 3.0, {})) continue;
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
  /* Active Keep Garrison Defenses (Watchtowers, Scorpions, Portcullis)      */
  /* ----------------------------------------------------------------------- */

  _stepCitadel(dt) {
    if (this.phase === "rebuilding") return;

    // Heal & re-deploy garrisoned infantry
    const keep = [];
    for (const g of this.citadelGarrison) {
      g.hp = Math.min(g.maxHp, g.hp + g.maxHp * 0.12 * dt);
      if (g.hp >= g.maxHp) {
        g.alive = true;
        g.garrisoned = false;
        const li = g.laneIdx;
        const s = this.lanes[li].total - 2.0;
        const p = samplePoly(this.lanes[li], s, g.lateral);
        this._ejectUnit(g, p.x, p.z, li, s);
        this._emit("ungarrison", { x: p.x, y: g.y, z: p.z });
      } else {
        keep.push(g);
      }
    }
    this.citadelGarrison = keep;

    const cfg = this.garrisonCfg;
    const metalTier = this.armory.metalTier;

    // 1. Gatehouse Arcane Portcullis Shockwave when invaders breach courtyard
    this.citadel.shockwaveTimer = Math.max(0, this.citadel.shockwaveTimer - dt);
    if (this.citadel.shockwaveTimer <= 0 && this.invaders.length > 0) {
      const breached = this.invaders.some(
        (i) => i.alive && Math.hypot(i.x - this.citadel.gateX, i.z - this.citadel.gateZ) <= 5.0
      );
      if (breached) {
        this.citadel.shockwaveTimer = cfg.portcullisCooldown;
        let hitCount = 0;
        for (const inv of this.invaders) {
          if (!inv.alive) continue;
          const d = Math.hypot(inv.x - this.citadel.gateX, inv.z - this.citadel.gateZ);
          if (d <= 6.6) {
            this._damageInvader(inv, cfg.portcullisShockwaveDmg, { armorPierce: 0.75 });
            if (inv.alive && !inv.flying && !inv.isFinalBoss) {
              inv.dist = Math.max(0, inv.dist - (inv.isBoss ? 1.2 : 3.2));
              inv.stunTimer = Math.max(inv.stunTimer, 0.55);
            }
            hitCount += 1;
          }
        }
        this._emit("portcullis_shockwave", {
          x: this.citadel.gateX,
          y: this.citadel.y + 0.4,
          z: this.citadel.gateZ,
          hits: hitCount
        });
      }
    }

    // 2. 4 Corner Watchtower Archers (+ garrisoned infantry arrows)
    this.citadel.arrowTimer -= dt;
    if (this.citadel.arrowTimer <= 0) {
      this.citadel.arrowTimer = cfg.watchtowerDoubleVolley ? 1.05 : 1.45;
      const baseWatchtowers = Math.max(1, cfg.watchtowerArchers);
      const totalArrows = Math.min(10, baseWatchtowers * (cfg.watchtowerDoubleVolley ? 2 : 1) + this.citadelGarrison.length);
      const watchRange = 16.5 + cfg.watchtowerRangeBonus;
      const candidates = this.invaders
        .filter((i) => i.alive && Math.hypot(i.x - this.citadel.x, i.z - this.citadel.z) <= watchRange)
        .sort((a, b) => b.dist - a.dist);
      if (candidates.length) {
        const towerOffsets = [
          [-2.35, -2.15],
          [-2.35, 2.15],
          [2.35, -2.15],
          [2.35, 2.15]
        ];
        const arrowDmg = Math.round((11 + this.armory.troops.archers.tier * 3.5) * (1 + (metalTier - 1) * 0.25));
        const st = {
          projectile: "arrow",
          dmg: arrowDmg,
          canHitAir: true,
          aoe: 0,
          pierce: 0,
          armorPierce: 0.25,
          bonusVs: { air: 1.25 },
          role: "ranged",
          lineId: "keep_archer"
        };
        for (let a = 0; a < totalArrows; a += 1) {
          const target = candidates[a % candidates.length];
          const [ox, oz] = towerOffsets[a % towerOffsets.length];
          this._fireProjectile(this.citadel, target, st, {
            ox: this.citadel.x + ox,
            oy: this.citadel.y + 4.35,
            oz: this.citadel.z + oz,
            fromCitadel: true
          });
        }
        this._emit("citadel_volley", {
          x: this.citadel.x,
          y: this.citadel.y + 4.2,
          z: this.citadel.z,
          arrows: totalArrows
        });
      }
    }

    // 3. Rooftop Battlement Scorpions (Siege Tier >= 2)
    if (cfg.rooftopScorpions > 0) {
      this.citadel.scorpionTimer -= dt;
      if (this.citadel.scorpionTimer <= 0) {
        this.citadel.scorpionTimer = 2.25;
        const candidates = this.invaders
          .filter((i) => i.alive && Math.hypot(i.x - this.citadel.x, i.z - this.citadel.z) <= 21)
          .sort((a, b) => b.dist - a.dist);
        if (candidates.length) {
          const boltDmg = Math.round((24 + this.armory.troops.siege.tier * 5) * (1 + (metalTier - 1) * 0.28));
          const st = {
            projectile: "bolt",
            dmg: boltDmg,
            canHitAir: true,
            aoe: 0,
            pierce: 4,
            armorPierce: 0.45,
            bonusVs: { heavy: 1.25 },
            role: "siege",
            lineId: "keep_scorpion"
          };
          const mounts = [
            [-1.55, -1.35],
            [-1.55, 1.35]
          ];
          for (let s = 0; s < cfg.rooftopScorpions; s += 1) {
            const target = candidates[s % candidates.length];
            const [mx, mz] = mounts[s % mounts.length];
            this._fireProjectile(this.citadel, target, st, {
              ox: this.citadel.x + mx,
              oy: this.citadel.y + 3.4,
              oz: this.citadel.z + mz,
              fromCitadel: true
            });
          }
          this._emit("keep_scorpion_fire", { x: this.citadel.x - 1.5, y: this.citadel.y + 3.4, z: this.citadel.z });
        }
      }
    }

    // 4. Battlement / Courtyard Keep Trebuchet (Siege Tier >= 5)
    if (cfg.courtyardTrebuchet) {
      this.citadel.trebuchetTimer -= dt;
      if (this.citadel.trebuchetTimer <= 0) {
        this.citadel.trebuchetTimer = 4.9;
        const target = this._findTarget(this.citadel, 64, { canHitAir: false, groundOnly: true, minRange: 5 });
        if (target) {
          const trebDmg = Math.round(58 * (1 + (metalTier - 1) * 0.3));
          const st = {
            projectile: "boulder",
            dmg: trebDmg,
            canHitAir: false,
            groundOnly: true,
            aoe: 2.75,
            pierce: 0,
            armorPierce: 0.55,
            bonusVs: { heavy: 1.35 },
            role: "siege",
            lineId: "keep_trebuchet"
          };
          this._fireProjectile(this.citadel, target, st, {
            ox: this.citadel.x + 0.3,
            oy: this.citadel.y + 4.9,
            oz: this.citadel.z,
            fromCitadel: true
          });
          this._emit("keep_trebuchet_fire", { x: this.citadel.x + 0.3, y: this.citadel.y + 4.9, z: this.citadel.z });
        }
      }
    }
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
        if (d <= p.aoe) this._damageInvader(inv, p.damage * (d < p.aoe * 0.42 ? 1 : 0.65), opts);
      }
      this._emit("boulder_impact", { x: p.tx, y: p.ty, z: p.tz, radius: p.aoe });
      return;
    }
    if (p.pierce > 1) {
      const dx = p.tx - p.sx;
      const dz = p.tz - p.sz;
      const len = Math.hypot(dx, dz) || 1;
      const ex = p.tx + (dx / len) * 3.2;
      const ez = p.tz + (dz / len) * 3.2;
      const hits = this.invaders
        .filter((i) => i.alive && segPointDist(p.sx, p.sz, ex, ez, i.x, i.z) < 0.88)
        .slice(0, p.pierce);
      for (const inv of hits) this._damageInvader(inv, p.damage, opts);
      this._emit("bolt_pierce", { x: p.tx, y: p.ty, z: p.tz, hits: hits.length });
      return;
    }
    let target = this.invaders.find((i) => i.id === p.targetId && i.alive);
    if (!target) {
      target = this.invaders.find((i) => i.alive && Math.hypot(i.x - p.tx, i.z - p.tz) < 1.05 && (p.canHitAir || !i.flying));
    }
    if (!target) return;
    this._damageInvader(target, p.damage, opts);
    if (p.kind === "bullet") this._emit("cannon_puff", { x: target.x, y: target.y + 0.6, z: target.z });
    if (p.knockback > 0 && target.alive && !target.flying && !target.isBoss) {
      target.dist = Math.max(0, target.dist - p.knockback);
    }
    if (p.kind === "arrow" && this.map.modifier?.id === "crystal_rune_chain") {
      const chain = this.invaders.find((i) => i.alive && i !== target && Math.hypot(i.x - target.x, i.z - target.z) < 3.6);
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
    if (this.phase !== "active") return;
    for (const inv of this.invaders) {
      if (!inv.alive) continue;
      inv.hitFlash = Math.max(0, inv.hitFlash - dt);
      inv.atkTimer -= dt;
      inv.attacking = false;
      if (inv.stunTimer > 0) {
        inv.stunTimer -= dt;
        const poly = inv.flying ? this.airLane : this.lanes[inv.laneIdx];
        const p = samplePoly(poly, Math.max(0, inv.dist), inv.lateral * Math.min(1, (inv.maxDist - inv.dist) / 6));
        inv.x = p.x;
        inv.z = p.z;
        inv.y = this._invaderY(inv);
        continue;
      }

      let blocker = null;
      if (!inv.flying) {
        for (const u of this.allies) {
          if (!u.alive || u.stats.projectile || u.mode === "stationary" || u.mode === "joining" || u.retreating) continue;
          if (Math.hypot(u.x - inv.x, u.z - inv.z) < inv.radius + 0.72) {
            blocker = u;
            break;
          }
        }
      }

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
              to: { x: tgt.x, y: tgt.y + 0.6, z: tgt.z },
              color: inv.glowHex
            });
          }
        }
        continue;
      }

      if (inv.dist >= inv.maxDist - 0.35) {
        if (inv.isBoss || inv.type === "siege_walker") {
          inv.attacking = true;
          if (inv.atkTimer <= 0) {
            inv.atkTimer = inv.cooldown;
            this._damageCitadel(inv.citadelDmg);
            this._emit("plasma_shot", {
              from: { x: inv.x, y: inv.y + 2, z: inv.z },
              to: { x: this.citadel.x, y: this.citadel.y + 2.5, z: this.citadel.z },
              color: inv.glowHex
            });
          }
        } else {
          this._damageCitadel(inv.citadelDmg);
          this._resolveInvader(inv, false);
        }
        continue;
      }

      inv.dist = Math.min(inv.maxDist, inv.dist + inv.speed * dt);
      inv.walkPhase += dt * (4.5 + inv.speed * 2.1);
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
    if (this.phase !== "active") return;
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
    if (mod.id === "starlight_starfall" && this.armory.troops.archers.tier >= 1) {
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
            if (inv.alive && Math.hypot(inv.x - cx, inv.z - cz) <= mod.radius) {
              this._damageInvader(inv, dmg, { armorPierce: 1 });
            }
          }
          this._emit("starfall", { x: cx, y: best.y, z: cz, radius: mod.radius });
        }
      }
    }
  }

  /* ----------------------------------------------------------------------- */
  /* Wave Progression & Wave 15 Campaign Victory                             */
  /* ----------------------------------------------------------------------- */

  _checkWave() {
    if (this.phase !== "active") return;
    while (this.waveNumber <= MAX_CAMPAIGN_WAVES && this.resolvedTotal >= getWaveStartCumulative(this.waveNumber + 1)) {
      const cleared = this.waveNumber;
      if (cleared >= MAX_CAMPAIGN_WAVES) {
        this.phase = "victory";
        this.status = "victory";
        for (const inv of this.invaders) inv.alive = false;
        this.invaders = [];
        this.projectiles = [];
        this._emit("wave_cleared", {
          waveNumber: MAX_CAMPAIGN_WAVES,
          nextWave: MAX_CAMPAIGN_WAVES,
          campaignVictory: true
        });
        this._emit("campaign_victory", {
          waveNumber: MAX_CAMPAIGN_WAVES,
          bossName: this.map.finalBossName
        });
        return;
      }
      this.waveNumber += 1;
      this._emit("wave_cleared", { waveNumber: cleared, nextWave: this.waveNumber, campaignVictory: false });
    }
  }

  step(rawDt) {
    if (this.status === "defeat") return this.status;
    const dt = Math.min(0.05, Math.max(0, Number(rawDt) || 0));
    if (dt <= 0) return this.status;
    this.elapsed += dt;

    if (this.phase === "rebuilding") {
      return this.status;
    }

    this._spawnInvaders(dt);
    this._stepRallySpawners(dt);
    this._stepAllies(dt);
    this._stepCitadel(dt);
    this._stepProjectiles(dt);
    this._stepInvaders(dt);
    this._stepModifiers(dt);
    if (this.phase === "active" && this.status === "running") this._checkWave();
    return this.status;
  }
}
