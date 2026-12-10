// Cross-Exam Chronicles — RPG Combat Math, Attorney Classes & Relics

export const ATTORNEY_CLASSES = {
  literalist: {
    id: "literalist",
    name: "The Forensic Literalist",
    icon: "magnifier",
    perkShort: "+25% damage on direct-fact questions & highlights paragraph boundaries.",
    startFocus: 0,
    directFactBonus: 1.25,
    streakGrowth: 1,
    armorOnOverheal: false,
    profilerShimmer: false,
    showParagraphBounds: true
  },
  profiler: {
    id: "profiler",
    name: "The Subtext Profiler",
    icon: "eye",
    perkShort: "Starts with +1 Focus Charge & amber shimmer hints on inference/dual-exhibit clues.",
    startFocus: 1,
    directFactBonus: 1.0,
    streakGrowth: 1,
    armorOnOverheal: false,
    profilerShimmer: true,
    showParagraphBounds: false
  },
  tactician: {
    id: "tactician",
    name: "The Courtroom Tactician",
    icon: "knight",
    perkShort: "Builds combo streaks 2x faster & converts excess healing into Judge Armor Plating.",
    startFocus: 0,
    directFactBonus: 1.0,
    streakGrowth: 2,
    armorOnOverheal: true,
    profilerShimmer: false,
    showParagraphBounds: false
  }
};

export const RELICS = {
  highlighter: {
    id: "highlighter",
    name: "Annotated Highlighter",
    icon: "highlighter",
    desc: "Leaves permanent cleared badges on passage sections after you solve their questions."
  },
  ironclad: {
    id: "ironclad",
    name: "Ironclad Precedent",
    icon: "shield",
    desc: "Once per trial, turns a fatal 0 HP Mistrial blow into a dramatic 1 HP survival stand."
  }
};

export class CombatMath {
  static computeRebuttalDamage({
    attorneyClass,
    question,
    streak,
    hasty,
    isFinalSummation,
    elapsedMs
  }) {
    let base = question.isFinale ? 180 : 95;

    // Speed bonus (only if deliberate >= 1.5s and <= 18s)
    let speedBonus = 0;
    if (!hasty && elapsedMs < 18000) {
      speedBonus = Math.round(((18000 - elapsedMs) / 18000) * 25);
    }

    // Streak multiplier (denied if hasty)
    const effectiveStreak = hasty ? 0 : streak;
    const streakMult = 1 + Math.min(effectiveStreak, 6) * 0.15;

    // Class bonus: Forensic Literalist gets +25% on literal / direct-fact questions
    const classMult =
      attorneyClass.id === "literalist" &&
      (question.skill === "literal" || question.skill === "cause_effect")
        ? attorneyClass.directFactBonus
        : 1.0;

    // Limit Break / Critical Hit
    const critMult = isFinalSummation ? 3.0 : (!hasty && effectiveStreak >= 3 ? 1.35 : 1.0);
    const isCrit = isFinalSummation || (!hasty && effectiveStreak >= 3);

    const totalDamage = Math.round((base + speedBonus) * streakMult * classMult * critMult);
    const baseXp = question.isFinale ? 200 : 80;
    const xpGain = Math.round(baseXp * (isCrit ? 1.25 : 1.0));

    return {
      damage: totalDamage,
      xpGain,
      isCrit,
      streakMult: Number(streakMult.toFixed(2))
    };
  }

  static applyDamageToJudge(state, rawDamage, hasIroncladRelic) {
    let remaining = rawDamage;
    let armorAbsorbed = 0;

    if (state.armor > 0) {
      armorAbsorbed = Math.min(state.armor, remaining);
      state.armor -= armorAbsorbed;
      remaining -= armorAbsorbed;
    }

    state.hp = Math.max(0, state.hp - remaining);
    let ironcladTriggered = false;

    if (state.hp === 0 && hasIroncladRelic && !state.ironcladUsed) {
      state.hp = 1;
      state.ironcladUsed = true;
      ironcladTriggered = true;
    }

    return {
      hpLost: remaining,
      armorAbsorbed,
      ironcladTriggered,
      isMistrial: state.hp <= 0
    };
  }

  static applyRecessHeal(state, healAmount, attorneyClass) {
    const missing = state.maxHp - state.hp;
    const actualHeal = Math.min(missing, healAmount);
    const excess = Math.max(0, healAmount - missing);
    state.hp += actualHeal;

    let armorAdded = 0;
    if (excess > 0 && attorneyClass.armorOnOverheal) {
      armorAdded = Math.min(35 - state.armor, excess);
      state.armor += armorAdded;
    }

    return { actualHeal, armorAdded };
  }
}
