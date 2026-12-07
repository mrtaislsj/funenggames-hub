/* ==========================================================================
   js/combat-engine.js — Trials of Gielinor: Grammar Gauntlet (7-Boss Core)
   --------------------------------------------------------------------------
   DOM-free combat simulation (100% English):
     • 7-tier weapon ladder scaled to 30 proofreading questions
     • 6-wave food & potion drop tables (16-slot backpack)
     • Eat-Delay & Shark → Karambwan Combo-Eat, Anglerfish overheal (121 HP)
     • Overhead Prayers (Protect from Melee / Magic / Missiles)
     • 7 Bosses:
         1. Bloodveld        (Easy Warm-up)
         2. Elvarg           (Easy-Medium · Unlocks Prayers)
         3. Kraken           (Medium · Melee/Magic Switching)
         4. Chaos Elemental  (Medium-Hard · Disarm & Scramble)
         5. Abyssal Sire     (3rd-to-Last · HARD · Enrage Scions + Poison)
         6. General Graardor (2nd-to-Last · VERY HARD · Enrage Sergeants)
         7. TzTok-Jad        (SURPRISE EXTRA BOSS · NEAR IMPOSSIBLE · Healers)
   ========================================================================== */
(function (root) {
  "use strict";
  const G = (root.Gielinor = root.Gielinor || {});

  const TICK = 0.6;
  const MAX_HP = 99;
  const MAX_PRAYER = 99;
  const ANGLER_CAP = 121;
  const INV_SIZE = 16;

  /* ------------------------------------------------------------------ *
   *  WEAPON LADDER (scaled across 30 questions)
   * ------------------------------------------------------------------ */
  const WEAPONS = [
    { id: "wooden_sword", name: "Wooden Training Sword", minCorrect: 0, maxHit: 6, speed: 3, accBonus: 0, spec: null, color: "#b6834c" },
    { id: "steel_scim", name: "Steel Scimitar", minCorrect: 3, maxHit: 13, speed: 3, accBonus: 0.02, spec: null, color: "#c8ccd2" },
    { id: "rune_scim", name: "Rune Scimitar", minCorrect: 8, maxHit: 21, speed: 3, accBonus: 0.04, spec: null, color: "#4fc3d9" },
    {
      id: "dds", name: "Dragon Dagger (p++)", minCorrect: 13, maxHit: 26, speed: 3, accBonus: 0.06, color: "#d6302a",
      spec: { cost: 25, name: "Puncture", desc: "Double-strike + inflicts poison ticks on boss" }
    },
    {
      id: "whip", name: "Abyssal Whip", minCorrect: 18, maxHit: 35, speed: 3, accBonus: 0.08, color: "#8c2332",
      spec: { cost: 50, name: "Crimson Lash", desc: "1.25× strike + siphons 6 HP" }
    },
    {
      id: "ags", name: "Armadyl Godsword", minCorrect: 22, maxHit: 47, speed: 4, accBonus: 0.1, color: "#f2c94c",
      spec: { cost: 50, name: "The Judgement", desc: "Jumping golden cleave 1.45× · high accuracy" }
    },
    {
      id: "claws", name: "Dragon Claws", minCorrect: 26, maxHit: 58, speed: 3, accBonus: 0.12, color: "#e0412f",
      spec: { cost: 50, name: "Slice and Dice", desc: "4 rapid hitsplats [X + X/2 + X/4 + X/4]" }
    }
  ];
  const FISTS = { id: "fists", name: "Bare Fists", maxHit: 3, speed: 3, accBonus: 0, spec: null, color: "#e0b48a" };

  /* ------------------------------------------------------------------ *
   *  FOOD & POTIONS
   * ------------------------------------------------------------------ */
  const ITEMS = {
    trout: { id: "trout", name: "Trout", kind: "food", heal: 7, tier: 1, value: 7 },
    lobster: { id: "lobster", name: "Lobster", kind: "food", heal: 12, tier: 1, value: 12 },
    swordfish: { id: "swordfish", name: "Swordfish", kind: "food", heal: 14, tier: 2, value: 14 },
    prayer_potion: { id: "prayer_potion", name: "Prayer Potion", kind: "potion", prayer: 30, doses: 2, tier: 2, value: 21 },
    shark: { id: "shark", name: "Shark", kind: "food", heal: 20, tier: 3, value: 20 },
    karambwan: { id: "karambwan", name: "Cooked Karambwan", kind: "combo", heal: 18, tier: 3, value: 19 },
    anglerfish: { id: "anglerfish", name: "Anglerfish", kind: "food", heal: 22, tier: 4, value: 24, overheal: ANGLER_CAP },
    sara_brew: { id: "sara_brew", name: "Saradomin Brew", kind: "potion", heal: 16, doses: 4, tier: 4, value: 42 },
    super_restore: { id: "super_restore", name: "Super Restore", kind: "potion", prayer: 35, doses: 2, tier: 4, value: 24 },
    burnt_shrimp: { id: "burnt_shrimp", name: "Burnt Shrimp", kind: "junk", value: 0 },
    ashes: { id: "ashes", name: "Ashes", kind: "junk", value: 0 }
  };

  /* ------------------------------------------------------------------ *
   *  PRAYERS & ATTACK STYLES
   * ------------------------------------------------------------------ */
  const PRAYERS = {
    melee: { id: "melee", name: "Protect from Melee", short: "Melee", icon: "protect_melee", key: "1", color: "#ff5a4f" },
    magic: { id: "magic", name: "Protect from Magic", short: "Magic", icon: "protect_magic", key: "2", color: "#4fa8ff" },
    ranged: { id: "ranged", name: "Protect from Missiles", short: "Missiles", icon: "protect_missiles", key: "3", color: "#58d66b" }
  };
  const STYLES = {
    melee: { label: "MELEE", color: "#ff4b3e", prayer: "melee" },
    magic: { label: "MAGIC", color: "#4fa8ff", prayer: "magic" },
    ranged: { label: "MISSILES", color: "#58d66b", prayer: "ranged" },
    typeless: { label: "SPECIAL", color: "#ff9f43", prayer: null }
  };

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function randInt(rng, lo, hi) {
    return lo + Math.floor(rng() * (hi - lo + 1));
  }
  function pickWeighted(rng, list) {
    let total = 0;
    for (const x of list) total += x.weight;
    let r = rng() * total;
    for (const x of list) {
      r -= x.weight;
      if (r <= 0) return x;
    }
    return list[list.length - 1];
  }

  const A = (o) => Object.assign({ acc: 0.8, protect: 1, telegraph: 1.2, min: 0, max: 0 }, o);

  /* ------------------------------------------------------------------ *
   *  7-BOSS LADDER
   *    Boss 5 (3rd-to-last): Abyssal Sire     — HARD
   *    Boss 6 (2nd-to-last): General Graardor — VERY HARD
   *    Boss 7 (Extra Boss):  TzTok-Jad        — NEAR IMPOSSIBLE (Surprise!)
   * ------------------------------------------------------------------ */
  const BOSSES = [
    {
      id: "bloodveld",
      order: 1,
      name: "Bloodveld",
      title: "Voracious Hound of the Slayer Crypt",
      sprite: "assets/bosses/bloodveld.webp",
      biome: "crypt",
      arena: "Slayer Tower Crypt",
      maxHp: 95,
      defence: 0.86,
      gap: 1.3,
      prayersEnabled: false,
      difficulty: "EASY · WARM-UP",
      secret: false,
      tips: [
        "Your hero attacks automatically once you press ATTACK [Space].",
        "Watch the wind-up bar: Acid Spit deals 11 damage — tap EAT [E] if your HP gets low!",
        "Eating standard food adds a 1-turn delay before your next swing, so heal only when needed."
      ],
      attacks: {
        lick: A({ id: "lick", name: "Tongue Lash", style: "melee", min: 4, max: 9, acc: 0.52, telegraph: 1.05, fx: "slash" }),
        spit: A({ id: "spit", name: "Acid Spit", style: "typeless", min: 11, max: 11, acc: 1, telegraph: 1.6, fx: "poison" })
      },
      choose(b) {
        return b.attackCount % 5 === 4 ? this.attacks.spit : this.attacks.lick;
      }
    },
    {
      id: "elvarg",
      order: 2,
      name: "Elvarg",
      title: "Dragon of Crandor Crater",
      sprite: "assets/bosses/elvarg.png",
      biome: "crandor",
      arena: "Crandor Volcanic Crater",
      maxHp: 155,
      defence: 0.8,
      gap: 1.05,
      prayersEnabled: true,
      difficulty: "EASY-MEDIUM",
      secret: false,
      tips: [
        "OVERHEAD PRAYERS UNLOCKED! Toggle Protect from Melee [1] for Claw Swipes and Protect from Magic [2] for Ember Breath!",
        "Active prayers drain Prayer Points — switch them on during wind-ups to conserve Prayer.",
        "Keep your HP healthy with Lobsters or Swordfish."
      ],
      attacks: {
        claw: A({ id: "claw", name: "Dragon Claw Swipe", style: "melee", min: 9, max: 16, acc: 0.68, protect: 1, telegraph: 1.25, fx: "slash" }),
        ember: A({ id: "ember", name: "Ember Breath", style: "magic", min: 16, max: 22, acc: 1, protect: 0.85, telegraph: 1.65, fx: "fire" })
      },
      choose(b) {
        return b.attackCount % 4 === 3 ? this.attacks.ember : this.attacks.claw;
      }
    },
    {
      id: "kraken",
      order: 3,
      name: "Kraken",
      title: "Terror of the Whirlpool Cove",
      sprite: "assets/bosses/kraken.webp",
      biome: "cove",
      arena: "Kraken Cove Whirlpool",
      maxHp: 220,
      defence: 0.76,
      gap: 0.95,
      prayersEnabled: true,
      difficulty: "MEDIUM",
      secret: false,
      tips: [
        "Read the colour! BLUE Water Surge = Protect from Magic [2]; RED Tentacle Slam = Protect from Melee [1].",
        "Unprotected Whirlpool Surge freezes you for 1 turn — keep Protect from Magic ready!",
        "Use your Dragon Dagger (p++) Special Attack [S] to poison the Kraken!"
      ],
      attacks: {
        surge: A({ id: "surge", name: "Water Surge", style: "magic", min: 13, max: 22, acc: 0.82, protect: 1, telegraph: 1.35, fx: "magic" }),
        slam: A({ id: "slam", name: "Tentacle Slam", style: "melee", min: 14, max: 23, acc: 0.78, protect: 1, telegraph: 1.35, fx: "slam" }),
        whirlpool: A({ id: "whirlpool", name: "Whirlpool Freeze", style: "magic", min: 14, max: 20, acc: 0.95, protect: 0.85, telegraph: 1.5, fx: "ice", effect: "freeze" })
      },
      choose(b, rng) {
        if (b.attackCount % 5 === 4) return this.attacks.whirlpool;
        return pickWeighted(rng, [
          { weight: 55, a: this.attacks.surge },
          { weight: 45, a: this.attacks.slam }
        ]).a;
      }
    },
    {
      id: "chaos_elemental",
      order: 4,
      name: "Chaos Elemental",
      title: "Anomaly of the Deep Wilderness",
      sprite: "assets/bosses/chaos_elemental.webp",
      biome: "wilderness",
      arena: "Deep Wilderness Obelisk",
      maxHp: 275,
      defence: 0.72,
      gap: 0.88,
      prayersEnabled: true,
      difficulty: "MEDIUM-HARD",
      secret: false,
      tips: [
        "All 3 combat styles appear! RED = Melee [1], BLUE = Magic [2], GREEN = Missiles [3].",
        "Purple Confusion Bolts scramble two slots in your backpack.",
        "Green Disarm Hex knocks off your weapon — TAP YOUR WEAPON CARD (or press [R]) immediately to re-equip!"
      ],
      attacks: {
        strikeMagic: A({ id: "strikeMagic", name: "Chaos Bolt (Magic)", style: "magic", min: 15, max: 25, acc: 0.82, protect: 1, telegraph: 1.35, fx: "magic" }),
        strikeRanged: A({ id: "strikeRanged", name: "Chaos Spine (Missiles)", style: "ranged", min: 15, max: 25, acc: 0.82, protect: 0.88, telegraph: 1.35, fx: "arrow" }),
        strikeMelee: A({ id: "strikeMelee", name: "Tentacle Whip (Melee)", style: "melee", min: 15, max: 25, acc: 0.82, protect: 1, telegraph: 1.35, fx: "slash" }),
        confusion: A({ id: "confusion", name: "Confusion Bolt", style: "magic", min: 7, max: 12, acc: 0.92, protect: 0.5, telegraph: 1.2, fx: "chaos", effect: "scramble" }),
        disarm: A({ id: "disarm", name: "Disarm Hex", style: "typeless", min: 6, max: 10, acc: 1, telegraph: 1.25, fx: "hex", effect: "disarm" })
      },
      choose(b, rng) {
        const n = b.attackCount;
        if (n > 0 && n % 6 === 4 && b.time - b.lastDisarm > 11) return this.attacks.disarm;
        if (n % 4 === 2) return this.attacks.confusion;
        return pickWeighted(rng, [
          { weight: 42, a: this.attacks.strikeMagic },
          { weight: 32, a: this.attacks.strikeRanged },
          { weight: 26, a: this.attacks.strikeMelee }
        ]).a;
      }
    },
    {
      id: "abyssal_sire",
      order: 5,
      name: "Abyssal Sire",
      title: "Broodlord of the Abyssal Nexus",
      sprite: "assets/bosses/abyssal_sire.webp",
      biome: "abyss",
      arena: "Abyssal Nexus Chasm",
      maxHp: 350,
      defence: 0.6,
      gap: 0.62,
      enragedGap: 0.34,
      enrageAt: 0.4,
      prayersEnabled: true,
      difficulty: "HARD · 3RD-TO-LAST",
      secret: false,
      tips: [
        "HARD FIGHT! Cycles all 3 styles rapidly — switch prayers on every single wind-up!",
        "Miasma Fumes (BLUE Magic) poison you for -5 HP/tick if not prayed; Respiratory Spike is GREEN Missiles.",
        "Below 40% HP the Sire ENRAGES and spawns Abyssal Scions that chip your HP through prayer!"
      ],
      attacks: {
        cleave: A({ id: "cleave", name: "Abyssal Cleave", style: "melee", min: 18, max: 32, acc: 0.88, protect: 0.9, telegraph: 1.24, fx: "slash" }),
        miasma: A({ id: "miasma", name: "Miasma Fumes", style: "magic", min: 22, max: 34, acc: 0.96, protect: 0.8, telegraph: 1.38, fx: "poison", effect: "poison" }),
        spike: A({ id: "spike", name: "Abyssal Spike", style: "ranged", min: 18, max: 30, acc: 0.9, protect: 0.85, telegraph: 1.28, fx: "arrow" })
      },
      minions: [
        { name: "Abyssal Scion", style: "melee", color: "#e04a4a" },
        { name: "Abyssal Spawn", style: "ranged", color: "#b16cf0" }
      ],
      choose(b, rng) {
        const last = b.lastAttackId;
        const list = [
          { weight: 38, a: this.attacks.cleave },
          { weight: 32, a: this.attacks.miasma },
          { weight: 30, a: this.attacks.spike }
        ].filter((x) => !(x.a.id === last && b.attackCount > 0));
        const picked = pickWeighted(rng, list).a;
        return b.enraged ? Object.assign({}, picked, { telegraph: Math.max(1.06, picked.telegraph - 0.14) }) : picked;
      }
    },
    {
      id: "graardor",
      order: 6,
      name: "General Graardor",
      title: "Supreme Warlord of the Stronghold",
      sprite: "assets/bosses/graardor.webp",
      biome: "bandos",
      arena: "Bandos Stronghold Throne",
      maxHp: 445,
      defence: 0.5,
      gap: 0.46,
      enragedGap: 0.24,
      enrageAt: 0.38,
      prayersEnabled: true,
      difficulty: "VERY HARD · 2ND-TO-LAST",
      secret: false,
      tips: [
        "VERY HARD! Colossal Smash hits up to 52 (Melee [1]); Ranged Shockwave hits up to 38 through wrong prayer (Missiles [3])!",
        "Below 38% HP Graardor ENRAGES and his 3 Stronghold Sergeants volley unprayable chip shots!",
        "Combo-Eat Shark + Karambwan [C] for an instant +38 HP heal with zero extra swing delay!"
      ],
      attacks: {
        smash: A({ id: "smash", name: "Colossal Smash", style: "melee", min: 22, max: 52, acc: 0.9, protect: 0.88, telegraph: 1.22, fx: "smash" }),
        shockwave: A({ id: "shockwave", name: "Ranged Shockwave", style: "ranged", min: 18, max: 38, acc: 0.95, protect: 0.76, telegraph: 1.22, fx: "shockwave" })
      },
      minions: [
        { name: "Sergeant Strongstack", style: "melee", color: "#ff6b5e" },
        { name: "Sergeant Steelwill", style: "magic", color: "#5fb2ff" },
        { name: "Sergeant Grimspike", style: "ranged", color: "#6ee07a" }
      ],
      choose(b, rng) {
        const a = pickWeighted(rng, [
          { weight: 54, a: this.attacks.smash },
          { weight: 46, a: this.attacks.shockwave }
        ]).a;
        return b.enraged ? Object.assign({}, a, { telegraph: 1.05 }) : a;
      }
    },
    {
      id: "tztok_jad",
      order: 7,
      name: "TzTok-Jad",
      title: "Magma Sovereign of the Fight Cave",
      sprite: "assets/bosses/tztok_jad.webp",
      biome: "volcano",
      arena: "TzHaar Magma Chamber",
      maxHp: 535,
      defence: 0.48,
      gap: 0.5,
      enragedGap: 0.3,
      enrageAt: 0.48,
      healerAmount: 9,
      prayersEnabled: true,
      difficulty: "SURPRISE EXTRA · NEAR IMPOSSIBLE",
      secret: true,
      tips: [
        "SURPRISE FINAL BOSS! Zero HP/Prayer restock after Graardor — survive with whatever supplies remain!",
        "MAGMA FIREBALL = Protect from Magic [2] (68 MAX HIT!). BOULDER STOMP = Protect from Missiles [3] (68 MAX HIT!).",
        "COLOSSAL BITE = Protect from Melee [1] (56 MAX HIT!). One missed prayer can end your run instantly!",
        "At 50% HP Yt-HurKot Healers emerge — healing Jad AND chipping you! Unload Dragon Claws Specs [S] + Combo-Eat [C]!"
      ],
      attacks: {
        fireball: A({ id: "fireball", name: "Magma Fireball (MAGIC!)", style: "magic", min: 38, max: 68, acc: 0.96, protect: 0.91, telegraph: 1.24, fx: "fire" }),
        stomp: A({ id: "stomp", name: "Boulder Stomp (MISSILES!)", style: "ranged", min: 38, max: 68, acc: 0.96, protect: 0.91, telegraph: 1.24, fx: "shockwave" }),
        bite: A({ id: "bite", name: "Colossal Bite (MELEE!)", style: "melee", min: 30, max: 56, acc: 0.92, protect: 0.92, telegraph: 1.18, fx: "bite" })
      },
      minions: [
        { name: "Yt-HurKot Healer", style: "melee", color: "#ff9d3b" },
        { name: "Yt-HurKot Healer", style: "melee", color: "#ff6a2b" }
      ],
      choose(b, rng) {
        const a = pickWeighted(rng, [
          { weight: 40, a: this.attacks.fireball },
          { weight: 40, a: this.attacks.stomp },
          { weight: 20, a: this.attacks.bite }
        ]).a;
        return b.enraged ? Object.assign({}, a, { telegraph: Math.max(1.04, a.telegraph - 0.14) }) : a;
      }
    }
  ];

  /* ------------------------------------------------------------------ *
   *  INVENTORY HELPERS
   * ------------------------------------------------------------------ */
  const Inventory = {
    make() {
      return new Array(INV_SIZE).fill(null);
    },
    count(inv, pred) {
      return inv.reduce((n, s) => n + (s && (!pred || pred(s)) ? 1 : 0), 0);
    },
    freeSlots(inv) {
      return inv.filter((s) => !s).length;
    },
    hasFood(inv) {
      return inv.some((s) => s && (ITEMS[s.id].heal || 0) > 0);
    },
    totalHealing(inv) {
      return inv.reduce((n, s) => {
        if (!s) return n;
        const it = ITEMS[s.id];
        return n + (it.heal || 0) * (s.doses || 1);
      }, 0);
    },
    add(inv, id) {
      const def = ITEMS[id];
      const item = def.doses ? { id, doses: def.doses } : { id };
      const free = inv.indexOf(null);
      if (free >= 0) {
        inv[free] = item;
        return { added: true, slot: free, replaced: null };
      }
      let worst = -1;
      let worstVal = Infinity;
      inv.forEach((s, i) => {
        const v = ITEMS[s.id].value * (s.doses ? s.doses / ITEMS[s.id].doses : 1);
        if (v < worstVal) {
          worstVal = v;
          worst = i;
        }
      });
      if (worst >= 0 && worstVal < def.value) {
        const replaced = inv[worst];
        inv[worst] = item;
        return { added: true, slot: worst, replaced };
      }
      return { added: false, slot: -1, replaced: null };
    }
  };

  function weaponForCorrect(correct) {
    let w = WEAPONS[0];
    for (const x of WEAPONS) if (correct >= x.minCorrect) w = x;
    return w;
  }
  function weaponById(id) {
    return WEAPONS.find((w) => w.id === id) || WEAPONS[0];
  }

  /* ------------------------------------------------------------------ *
   *  LOOT TABLES (6 waves across 30 questions)
   * ------------------------------------------------------------------ */
  function rollLoot(tier, tierCorrectIndex, rng) {
    rng = rng || Math.random;
    const items = [];
    switch (tier) {
      case 1:
        items.push("lobster");
        if (tierCorrectIndex % 2 === 1) items.push("trout");
        break;
      case 2:
        items.push("swordfish");
        if (tierCorrectIndex === 2) items.push("prayer_potion");
        break;
      case 3:
        items.push("swordfish");
        if (tierCorrectIndex % 2 === 0) items.push("shark");
        else if (tierCorrectIndex === 1) items.push("prayer_potion");
        break;
      case 4:
        items.push("shark");
        if (tierCorrectIndex % 2 === 0) items.push("karambwan");
        break;
      case 5:
        items.push("shark");
        if (tierCorrectIndex === 1 || tierCorrectIndex === 3) items.push("karambwan");
        if (tierCorrectIndex === 2) items.push("super_restore");
        break;
      default: // Wave 6 (before Graardor → Surprise Jad!)
        items.push("anglerfish");
        if (tierCorrectIndex === 1) items.push("sara_brew");
        else if (tierCorrectIndex === 3) items.push("karambwan");
        else if (tierCorrectIndex === 4) items.push("super_restore");
        break;
    }
    return items;
  }

  function makePlayer() {
    return {
      hp: MAX_HP,
      maxHp: MAX_HP,
      prayer: MAX_PRAYER,
      maxPrayer: MAX_PRAYER,
      spec: 100,
      weaponId: WEAPONS[0].id,
      inventory: Inventory.make()
    };
  }

  /* ------------------------------------------------------------------ *
   *  BATTLE INSTANCE
   * ------------------------------------------------------------------ */
  class Battle {
    constructor(player, bossDef, opts) {
      opts = opts || {};
      this.player = player;
      this.def = bossDef;
      this.rng = opts.rng || Math.random;
      this.onEvent = opts.onEvent || function () {};
      this.time = 0;
      this.over = false;
      this.result = null;

      this.boss = {
        hp: bossDef.maxHp,
        maxHp: bossDef.maxHp,
        attackCount: 0,
        telegraph: null,
        nextTelegraphAt: opts.ambush ? 0.9 : 2.0,
        enraged: false,
        poison: null,
        minionTimer: 2.1,
        healerTimer: 4.0,
        lastDisarm: -99,
        lastAttackId: null,
        time: 0
      };

      this.s = {
        auto: false,
        attackCd: 0.6,
        foodCd: 0,
        karamCd: 0,
        potionCd: 0,
        comboWindow: 0,
        specQueued: false,
        prayer: null,
        prayerDrain: 0,
        frozen: 0,
        poison: null,
        disarmed: false,
        scramble: null,
        overhealTimer: 0,
        lastHit: 0,
        stats: { dealt: 0, taken: 0, blocked: 0, eaten: 0, specs: 0, prayFlicks: 0, maxHit: 0 }
      };
    }

    emit(type, data) {
      this.onEvent(type, data || {});
    }

    get weapon() {
      return this.s.disarmed ? FISTS : weaponById(this.player.weaponId);
    }

    attack() {
      if (this.over) return;
      if (!this.s.auto) {
        this.s.auto = true;
        this.emit("auto", { on: true });
      }
    }

    toggleSpec() {
      if (this.over) return false;
      const w = this.weapon;
      if (!w.spec) {
        this.emit("log", {
          msg: this.s.disarmed ? "You have no weapon equipped!" : "Your " + w.name + " has no special attack.",
          cls: "warn"
        });
        return false;
      }
      if (this.s.specQueued) {
        this.s.specQueued = false;
        this.emit("specQueued", { on: false });
        return false;
      }
      if (this.player.spec < w.spec.cost) {
        this.emit("log", { msg: "Not enough special attack energy (" + w.spec.cost + "% needed).", cls: "warn" });
        return false;
      }
      this.s.specQueued = true;
      this.s.auto = true;
      this.emit("specQueued", { on: true });
      return true;
    }

    setPrayer(id) {
      if (this.over) return;
      if (!this.def.prayersEnabled) {
        this.emit("log", { msg: "Overhead prayers unlock starting at Boss 2 (Elvarg).", cls: "warn" });
        return;
      }
      if (id && this.player.prayer <= 0) {
        this.emit("log", { msg: "Out of Prayer points — drink a Prayer Potion or Super Restore!", cls: "warn" });
        return;
      }
      const next = this.s.prayer === id ? null : id;
      this.s.prayer = next;
      this.emit("prayer", { prayer: next });
    }

    reEquip() {
      if (!this.s.disarmed || this.over) return;
      this.s.disarmed = false;
      this.s.attackCd = Math.max(this.s.attackCd, TICK);
      this.emit("rearm", { weapon: weaponById(this.player.weaponId) });
    }

    useSlot(i) {
      if (this.over) return false;
      const inv = this.player.inventory;
      const slot = inv[i];
      if (!slot) return false;
      const it = ITEMS[slot.id];
      const p = this.player;
      const s = this.s;

      if (it.kind === "food") {
        if (s.foodCd > 0) return false;
        const cap = it.overheal ? Math.max(p.hp, it.overheal) : Math.max(p.hp, p.maxHp);
        const before = p.hp;
        p.hp = Math.min(cap, p.hp + it.heal);
        inv[i] = null;
        s.foodCd = 3 * TICK;
        s.comboWindow = TICK * 1.6;
        s.attackCd = Math.max(s.attackCd, 3 * TICK);
        s.stats.eaten++;
        this.emit("eat", { item: it, slot: i, heal: p.hp - before, combo: false, overheal: p.hp > p.maxHp });
        return true;
      }
      if (it.kind === "combo") {
        if (s.karamCd > 0) return false;
        const before = p.hp;
        p.hp = Math.min(Math.max(p.hp, p.maxHp), p.hp + it.heal);
        inv[i] = null;
        const combo = s.comboWindow > 0;
        s.karamCd = 3 * TICK;
        if (!combo) s.attackCd = Math.max(s.attackCd, 2 * TICK);
        s.stats.eaten++;
        this.emit("eat", { item: it, slot: i, heal: p.hp - before, combo });
        return true;
      }
      if (it.kind === "potion") {
        if (s.potionCd > 0) return false;
        s.potionCd = 2 * TICK;
        let heal = 0;
        let pray = 0;
        if (it.heal) {
          const before = p.hp;
          p.hp = Math.min(Math.max(p.hp, p.maxHp), p.hp + it.heal);
          heal = p.hp - before;
        }
        if (it.prayer) {
          const before = p.prayer;
          p.prayer = Math.min(p.maxPrayer, p.prayer + it.prayer);
          pray = p.prayer - before;
        }
        if (slot.doses && slot.doses > 1) slot.doses--;
        else inv[i] = null;
        this.emit("drink", { item: it, slot: i, heal, pray, dosesLeft: inv[i] ? inv[i].doses : 0 });
        return true;
      }
      this.emit("log", { msg: "Nothing interesting happens.", cls: "warn" });
      return false;
    }

    findSlot(pred) {
      const inv = this.player.inventory;
      let best = -1;
      let bestVal = -1;
      inv.forEach((s, i) => {
        if (!s) return;
        const it = ITEMS[s.id];
        if (pred(it, s)) {
          const v = it.heal || it.prayer || 0;
          if (v > bestVal) {
            bestVal = v;
            best = i;
          }
        }
      });
      return best;
    }

    quickEat() {
      if (this.over) return false;
      const s = this.s;
      const p = this.player;
      const deficit = Math.max(1, p.maxHp - p.hp);
      if (s.foodCd <= 0) {
        const inv = p.inventory;
        let pick = -1;
        let pickScore = Infinity;
        inv.forEach((sl, i) => {
          if (!sl) return;
          const it = ITEMS[sl.id];
          if (it.kind !== "food") return;
          const waste = Math.max(0, it.heal - deficit);
          const score = waste * 2 - it.heal;
          if (score < pickScore) {
            pickScore = score;
            pick = i;
          }
        });
        if (pick >= 0) return this.useSlot(pick);
      }
      if (s.karamCd <= 0) {
        const k = this.findSlot((it) => it.kind === "combo");
        if (k >= 0) return this.useSlot(k);
      }
      if (s.potionCd <= 0) {
        const b = this.findSlot((it) => it.kind === "potion" && it.heal);
        if (b >= 0) return this.useSlot(b);
      }
      if (!Inventory.hasFood(p.inventory)) {
        this.emit("log", { msg: "Your backpack is out of healing food!", cls: "bad" });
      }
      return false;
    }

    comboEat() {
      if (this.over) return false;
      const s = this.s;
      let did = false;
      const f = s.foodCd <= 0 ? this.findSlot((it) => it.kind === "food") : -1;
      if (f >= 0) did = this.useSlot(f) || did;
      const k = s.karamCd <= 0 ? this.findSlot((it) => it.kind === "combo") : -1;
      if (k >= 0) did = this.useSlot(k) || did;
      if (!did) {
        const b = s.potionCd <= 0 ? this.findSlot((it) => it.kind === "potion" && it.heal) : -1;
        if (b >= 0) did = this.useSlot(b) || did;
      }
      if (!did) this.emit("log", { msg: "No combo food ready right now!", cls: "warn" });
      return did;
    }

    drinkPrayer() {
      if (this.over || this.s.potionCd > 0) return false;
      const i = this.findSlot((it) => it.kind === "potion" && it.prayer);
      if (i < 0) {
        this.emit("log", { msg: "No Prayer Potions or Super Restores left.", cls: "warn" });
        return false;
      }
      return this.useSlot(i);
    }

    update(dt) {
      if (this.over) return;
      dt = Math.min(dt, 0.25);
      this.time += dt;
      this.boss.time = this.time;
      const s = this.s;
      const p = this.player;

      s.attackCd -= dt;
      s.foodCd -= dt;
      s.karamCd -= dt;
      s.potionCd -= dt;
      s.comboWindow -= dt;
      if (s.frozen > 0) {
        s.frozen -= dt;
        if (s.frozen <= 0) this.emit("thaw", {});
      }

      if (s.prayer) {
        s.prayerDrain += dt;
        while (s.prayerDrain >= 1.15) {
          s.prayerDrain -= 1.15;
          p.prayer = Math.max(0, p.prayer - 1);
        }
        if (p.prayer <= 0) {
          s.prayer = null;
          this.emit("prayer", { prayer: null, out: true });
          this.emit("log", { msg: "You have run out of Prayer points!", cls: "bad" });
        }
      }

      if (p.hp > p.maxHp) {
        s.overhealTimer += dt;
        if (s.overhealTimer >= 3) {
          s.overhealTimer = 0;
          p.hp -= 1;
        }
      } else s.overhealTimer = 0;

      if (s.poison) {
        s.poison.timer -= dt;
        if (s.poison.timer <= 0) {
          s.poison.timer += 3 * TICK;
          s.poison.ticks--;
          this.damagePlayer(s.poison.dmg, { kind: "poison" });
          if (s.poison && s.poison.ticks <= 0) {
            s.poison = null;
            this.emit("curePoison", {});
          }
        }
      }

      if (s.scramble) {
        s.scramble.t -= dt;
        if (s.scramble.t <= 0) {
          const sc = s.scramble;
          s.scramble = null;
          this.emit("unscramble", { slots: sc.slots });
        }
      }

      if (this.over) return;
      if (s.auto && s.attackCd <= 0 && s.frozen <= 0) this.playerSwing();
      if (this.over) return;
      this.updateBoss(dt);
    }

    playerSwing() {
      const s = this.s;
      const p = this.player;
      const w = this.weapon;
      const b = this.boss;
      const rng = this.rng;
      const acc = Math.min(0.96, this.def.defence + (w.accBonus || 0));
      let hits = [];
      let spec = null;
      let heal = 0;

      if (s.specQueued && w.spec && p.spec >= w.spec.cost) {
        p.spec -= w.spec.cost;
        s.specQueued = false;
        spec = w.id;
        s.stats.specs++;
        switch (w.id) {
          case "dds": {
            const m = Math.floor(w.maxHit * 1.15);
            for (let k = 0; k < 2; k++) hits.push(rng() < Math.min(0.95, acc + 0.18) ? randInt(rng, 1, m) : 0);
            if (!b.poison) {
              b.poison = { dmg: 5, ticks: 6, timer: 3 };
              this.emit("bossPoisoned", {});
            }
            break;
          }
          case "whip": {
            const m = Math.floor(w.maxHit * 1.25);
            hits.push(rng() < Math.min(0.95, acc + 0.1) ? randInt(rng, Math.floor(m * 0.25), m) : 0);
            const before = p.hp;
            p.hp = Math.min(Math.max(p.hp, p.maxHp), p.hp + 6);
            heal = p.hp - before;
            break;
          }
          case "ags": {
            const m = Math.floor(w.maxHit * 1.45);
            hits.push(rng() < Math.min(0.94, acc + 0.28) ? randInt(rng, Math.floor(m * 0.28), m) : 0);
            break;
          }
          case "claws": {
            if (rng() < Math.min(0.92, acc + 0.24)) {
              const x = randInt(rng, Math.floor(w.maxHit * 0.28), Math.floor(w.maxHit * 0.74));
              hits = [x, Math.floor(x / 2), Math.floor(x / 4), Math.floor(x / 4) + (rng() < 0.5 ? 1 : 0)];
            } else {
              hits = [0, 0, randInt(rng, 0, 6), randInt(rng, 0, 6)];
            }
            break;
          }
        }
        this.emit("specQueued", { on: false });
      } else {
        if (s.specQueued) {
          s.specQueued = false;
          this.emit("specQueued", { on: false });
        }
        hits.push(rng() < acc ? randInt(rng, 1, w.maxHit) : 0);
        p.spec = Math.min(100, p.spec + 2);
      }

      s.attackCd = w.speed * TICK;
      const total = hits.reduce((a, c) => a + c, 0);
      b.hp = Math.max(0, b.hp - total);
      s.stats.dealt += total;
      s.stats.maxHit = Math.max(s.stats.maxHit, total);
      this.emit("playerAttack", { weapon: w, hits, total, spec, heal, disarmed: s.disarmed });
      if (b.hp <= 0) this.finish("win");
    }

    updateBoss(dt) {
      const b = this.boss;
      const def = this.def;
      const rng = this.rng;

      if (b.poison) {
        b.poison.timer -= dt;
        if (b.poison.timer <= 0) {
          b.poison.timer += 3;
          b.poison.ticks--;
          const d = Math.min(b.hp, b.poison.dmg);
          b.hp -= d;
          this.s.stats.dealt += d;
          this.emit("bossPoisonTick", { dmg: d });
          if (b.poison.ticks <= 0) b.poison = null;
          if (b.hp <= 0) return this.finish("win");
        }
      }

      if (def.enrageAt && !b.enraged && b.hp / b.maxHp <= def.enrageAt) {
        b.enraged = true;
        this.emit("enrage", {});
        const msg =
          def.id === "tztok_jad"
            ? "TzTok-Jad summons Yt-HurKot Healers! They mend Jad AND strike you!"
            : def.id === "graardor"
            ? "General Graardor ENRAGES! His Stronghold Sergeants open fire!"
            : def.name + " ENRAGES! Abyssal Scions swarm the arena!";
        this.emit("log", { msg, cls: "bad" });
      }

      if (b.enraged && def.minions) {
        b.minionTimer -= dt;
        if (b.minionTimer <= 0) {
          b.minionTimer += def.id === "abyssal_sire" ? 2.2 : 1.85;
          const m = def.minions[Math.floor(rng() * def.minions.length)];
          const lo = def.id === "abyssal_sire" ? 2 : 3;
          const hi = def.id === "abyssal_sire" ? 6 : 8;
          const dmg = rng() < 0.85 ? randInt(rng, lo, hi) : 0;
          this.emit("minion", { minion: m, dmg });
          this.damagePlayer(dmg, { kind: "minion", minion: m });
          if (this.over) return;
        }
      }

      // TzTok-Jad's iconic Yt-HurKot Healers mend Jad below 50% HP
      if (b.enraged && def.healerAmount) {
        b.healerTimer -= dt;
        if (b.healerTimer <= 0) {
          b.healerTimer += 4.2;
          const heal = Math.min(b.maxHp - b.hp, def.healerAmount);
          if (heal > 0) {
            b.hp += heal;
            this.emit("bossHeal", { amount: heal });
            this.emit("log", { msg: "Yt-HurKot Healers restore +" + heal + " HP to TzTok-Jad!", cls: "warn" });
          }
        }
      }

      if (!b.telegraph && this.time >= b.nextTelegraphAt) {
        const atk = def.choose(b, rng);
        b.telegraph = { attack: atk, start: this.time, end: this.time + atk.telegraph };
        this.emit("telegraph", { attack: atk, duration: atk.telegraph, style: STYLES[atk.style] });
      }
      if (b.telegraph && this.time >= b.telegraph.end) {
        const atk = b.telegraph.attack;
        b.telegraph = null;
        b.attackCount++;
        b.lastAttackId = atk.id;
        this.resolveBossAttack(atk);
        const gap = b.enraged && def.enragedGap != null ? def.enragedGap : def.gap;
        b.nextTelegraphAt = this.time + gap;
      }
    }

    resolveBossAttack(atk) {
      const s = this.s;
      const p = this.player;
      const rng = this.rng;
      const style = STYLES[atk.style];
      const prayed = !!(style.prayer && s.prayer === style.prayer);
      let dmg = 0;
      let missed = false;

      if (rng() < atk.acc) dmg = randInt(rng, atk.min, atk.max);
      else missed = true;

      const raw = dmg;
      if (prayed) {
        dmg = Math.floor(dmg * (1 - atk.protect));
        s.stats.blocked += raw - dmg;
        if (raw > 0) s.stats.prayFlicks++;
      }

      this.emit("bossAttack", { attack: atk, dmg, raw, prayed, missed, style });
      this.damagePlayer(dmg, { kind: "boss", attack: atk, prayed, missed });
      if (this.over) return;

      switch (atk.effect) {
        case "freeze":
          if (!prayed) {
            s.frozen = 3 * TICK;
            s.attackCd = Math.max(s.attackCd, 3 * TICK);
            this.emit("freeze", { duration: s.frozen });
            this.emit("log", { msg: "You are frozen in place for 1 turn!", cls: "bad" });
          }
          break;
        case "poison":
          if (!prayed) {
            s.poison = { dmg: 5, ticks: 6, timer: 3 * TICK };
            this.emit("poisoned", {});
            this.emit("log", { msg: "Toxic fumes poison you (-5 HP/tick)!", cls: "bad" });
          }
          break;
        case "scramble": {
          const filled = [];
          p.inventory.forEach((sl, i) => sl && filled.push(i));
          const pool = [];
          for (let i = 0; i < 16; i++) pool.push(i);
          const pickFrom = filled.length >= 2 ? filled : pool;
          const a = pickFrom[Math.floor(rng() * pickFrom.length)];
          let c = a;
          let guard = 0;
          while (c === a && guard++ < 20) c = pool[Math.floor(rng() * pool.length)];
          const tmp = p.inventory[a];
          p.inventory[a] = p.inventory[c];
          p.inventory[c] = tmp;
          s.scramble = { slots: [a, c], t: 5 };
          this.emit("scramble", { slots: [a, c] });
          this.emit("log", { msg: "Chaos magic scrambles two slots in your backpack!", cls: "bad" });
          break;
        }
        case "disarm":
          if (!s.disarmed) {
            s.disarmed = true;
            s.specQueued = false;
            this.boss.lastDisarm = this.time;
            this.emit("disarm", {});
            this.emit("log", { msg: "Disarm Hex knocked your weapon off! Tap your Weapon Card to re-equip!", cls: "bad" });
          }
          break;
      }
    }

    damagePlayer(dmg, info) {
      const p = this.player;
      dmg = Math.max(0, Math.floor(dmg));
      p.hp = Math.max(0, p.hp - dmg);
      this.s.stats.taken += dmg;
      this.s.lastHit = dmg;
      this.emit("playerHit", Object.assign({ dmg }, info));
      if (p.hp <= 0) this.finish("lose");
    }

    finish(result) {
      if (this.over) return;
      this.over = true;
      this.result = result;
      this.s.auto = false;
      this.s.prayer = null;
      this.s.poison = null;
      this.s.disarmed = false;
      this.emit(result === "win" ? "bossDeath" : "playerDeath", { stats: this.s.stats, time: this.time });
      if (result === "win" && typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("funeng:complete", {
            detail: { source: "Boss defeated", score: this.s.stats?.totalDmg || 0, points: 25 }
          })
        );
      }
    }

    telegraphProgress() {
      const t = this.boss.telegraph;
      if (!t) return null;
      return { attack: t.attack, p: Math.min(1, (this.time - t.start) / (t.end - t.start)), left: Math.max(0, t.end - this.time) };
    }
  }

  G.Combat = {
    TICK,
    MAX_HP,
    MAX_PRAYER,
    ANGLER_CAP,
    INV_SIZE,
    WEAPONS,
    FISTS,
    ITEMS,
    PRAYERS,
    STYLES,
    BOSSES,
    Inventory,
    Battle,
    makePlayer,
    rollLoot,
    weaponForCorrect,
    weaponById,
    mulberry32,
    randInt
  };
  if (typeof module !== "undefined" && module.exports) module.exports = G.Combat;
})(typeof window !== "undefined" ? window : globalThis);
