#!/usr/bin/env node
/* ==========================================================================
   tools/balance-sim.js — Monte-Carlo balance verifier for the 30-Q, 7-Boss
   Proofreading Gauntlet (Boss 5 Hard · Boss 6 Very Hard · Boss 7 Near Impossible)
   ========================================================================== */
"use strict";
const C = require("../js/combat-engine.js");
const RUNS = Number(process.argv[2] || 350);

const PROFILES = {
  casual: { prayAcc: 0.58, react: [0.5, 1.15], eatAt: 0.5, flick: false },
  good: { prayAcc: 0.8, react: [0.38, 0.88], eatAt: 0.55, flick: false },
  expert: { prayAcc: 0.94, react: [0.25, 0.58], eatAt: 0.62, flick: true }
};

function simBattle(player, bossDef, prof, rng, ambush) {
  const pending = [];
  let reEquipAt = -1;
  const battle = new C.Battle(player, bossDef, {
    rng,
    ambush,
    onEvent(type, d) {
      if (type === "telegraph" && bossDef.prayersEnabled) {
        const react = prof.react[0] + rng() * (prof.react[1] - prof.react[0]);
        const right = d.style.prayer;
        let choice = right;
        if (!right) choice = battle.s.prayer;
        else if (rng() > prof.prayAcc) {
          const opts = ["melee", "magic", "ranged", null].filter((x) => x !== right);
          choice = opts[Math.floor(rng() * opts.length)];
        }
        pending.push({ at: battle.time + react, prayer: choice });
      }
      if (type === "disarm") reEquipAt = battle.time + 0.7 + rng() * 0.7;
    }
  });
  battle.attack();
  const dt = 0.05;
  let guard = 0;
  while (!battle.over && guard++ < 22000) {
    for (let i = pending.length - 1; i >= 0; i--) {
      if (battle.time >= pending[i].at) {
        const want = pending[i].prayer;
        if (battle.s.prayer !== want) battle.setPrayer(want);
        pending.splice(i, 1);
      }
    }
    if (prof.flick && !battle.boss.telegraph && battle.s.prayer && !pending.length) battle.setPrayer(battle.s.prayer);
    if (reEquipAt > 0 && battle.time >= reEquipAt) {
      battle.reEquip();
      reEquipAt = -1;
    }
    const w = battle.weapon;
    if (w.spec && player.spec >= w.spec.cost && !battle.s.specQueued) battle.toggleSpec();
    if (player.prayer < 20 && bossDef.prayersEnabled) battle.drinkPrayer();

    const tp = battle.telegraphProgress();
    let threat = 15;
    if (tp) {
      const a = tp.attack;
      const st = C.STYLES[a.style];
      const prayed = st.prayer && battle.s.prayer === st.prayer;
      threat = prayed ? Math.ceil(a.max * (1 - a.protect)) + 6 : a.max;
    }
    if (battle.boss.enraged) threat += 7;
    if (player.hp <= Math.max(threat + 2, player.maxHp * prof.eatAt * 0.65)) {
      if (player.hp <= threat - 8 || player.hp < 44) battle.comboEat();
      else battle.quickEat();
    } else if (player.hp < player.maxHp * prof.eatAt && !tp) battle.quickEat();
    battle.update(dt);
  }
  return battle;
}

function simRun(prof, correctMask, seed) {
  const rng = C.mulberry32(seed);
  const player = C.makePlayer();
  let correct = 0;
  let lives = 2;
  const tierCorrect = [0, 0, 0, 0, 0, 0, 0];
  let beaten = 0;
  for (let q = 0; q < 30; q++) {
    const tier = Math.floor(q / 5) + 1;
    if (correctMask[q]) {
      correct++;
      C.rollLoot(tier, tierCorrect[tier]++, rng).forEach((id) => C.Inventory.add(player.inventory, id));
      player.weaponId = C.weaponForCorrect(correct).id;
    }
    if ((q + 1) % 5 === 0) {
      const bossList = q === 29 ? [C.BOSSES[5], C.BOSSES[6]] : [C.BOSSES[(q + 1) / 5 - 1]];
      for (let bi = 0; bi < bossList.length; bi++) {
        const def = bossList[bi];
        let ambush = bi === 1;
        for (;;) {
          const b = simBattle(player, def, prof, rng, ambush);
          if (b.result === "win") {
            beaten++;
            break;
          }
          lives--;
          if (lives <= 0) return beaten;
          player.hp = player.maxHp;
          player.prayer = player.maxPrayer;
          player.spec = 100;
          if (!C.Inventory.hasFood(player.inventory)) {
            C.Inventory.add(player.inventory, "lobster");
            C.Inventory.add(player.inventory, "lobster");
          }
          ambush = false;
        }
        player.spec = Math.min(100, player.spec + 25);
        if (!(q === 29 && bi === 0)) {
          player.hp = player.maxHp;
          player.prayer = player.maxPrayer;
        }
      }
    }
  }
  return beaten;
}

function mask(nc, seed) {
  const rng = C.mulberry32(seed * 7 + 3);
  const m = new Array(30).fill(true);
  let miss = 30 - nc;
  while (miss > 0) {
    const i = Math.min(29, Math.floor(Math.pow(rng(), 0.7) * 30));
    if (m[i]) {
      m[i] = false;
      miss--;
    }
  }
  return m;
}

const NAMES = ["B1:Veld", "B2:Elv", "B3:Krk", "B4:Chs", "B5:Sire", "B6:Grdr", "B7:JAD"];
console.log("runs/cell:", RUNS);
for (const [pn, prof] of Object.entries(PROFILES)) {
  for (const nc of [30, 26, 22, 16]) {
    const reach = [0, 0, 0, 0, 0, 0, 0];
    for (let r = 0; r < RUNS; r++) {
      const b = simRun(prof, mask(nc, r), 1000 + r * 37 + nc);
      for (let k = 0; k < b; k++) reach[k]++;
    }
    console.log(
      pn.padEnd(6),
      String(nc).padStart(2) + "/30 |",
      reach.map((x, i) => NAMES[i] + " " + ((100 * x) / RUNS).toFixed(0).padStart(3) + "%").join("  ")
    );
  }
}
