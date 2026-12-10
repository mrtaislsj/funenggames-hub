// ClinicalMath.js — Specialties, Diagnostic Charges, XP, Streak & Rank Calculations

export const SPECIALTIES = {
  toxicologist: {
    id: "toxicologist",
    name: "Toxicologist",
    role: "Exposure & Chemical Forensics",
    perk: "+25% Stability restored on exposure/context questions; Chem-Sniffer highlights measurements & key nouns on hover.",
    startingCharges: 0
  },
  surgeon: {
    id: "surgeon",
    name: "Trauma Surgeon",
    role: "Rapid Triage & Chronology",
    perk: "Starts every shift with +1 Diagnostic Charge; Triage Timeline color-codes chronological phases on charts.",
    startingCharges: 1
  },
  xenobiologist: {
    id: "xenobiologist",
    name: "Xenobiologist",
    role: "Outbreak & Comparative Synthesis",
    perk: "2x combo multiplier during Dual-Bed Outbreak Boss Waves; Comparative Baseline displays margin reference notes.",
    startingCharges: 0
  }
};

export const RANKS = [
  { name: "Intern", minXp: 0 },
  { name: "Resident", minXp: 400 },
  { name: "Attending", minXp: 1100 },
  { name: "Chief of Xenomed", minXp: 2400 }
];

export const MED_GEAR = [
  {
    id: "ocular_hud",
    name: "Ocular Vitals HUD",
    unlockXp: 0,
    desc: "Displays real-time BPM & live stability diagnostics across the Bio-Bay."
  },
  {
    id: "defib_failsafe",
    name: "Defibrillator Failsafe",
    unlockXp: 300,
    desc: "Once per shift, automatically shocks a fatal 0% Code Blue back to 15% Stability."
  },
  {
    id: "case_compendium",
    name: "Annotated Case Compendium",
    unlockXp: 700,
    desc: "Retains faint clinical audit highlights on sentences cleared in earlier questions."
  }
];

export function getRankForXp(xp) {
  let rank = RANKS[0];
  for (const r of RANKS) {
    if (xp >= r.minXp) rank = r;
  }
  return rank;
}

export function calculateQuestionReward({
  specialtyId,
  streak,
  isBoss,
  isExposure,
  wrongMcCount,
  hastyFlagged,
  miracleActive
}) {
  let baseXp = 100;
  if (wrongMcCount > 0) baseXp = Math.round(baseXp / Math.pow(2, wrongMcCount));

  let mult = 1;
  if (!hastyFlagged) {
    const streakBonus = Math.min(2.0, 1 + streak * 0.25);
    mult = streakBonus;
    if (specialtyId === "xenobiologist" && isBoss) mult *= 2;
    if (miracleActive) mult *= 3;
  }

  let heal = 8;
  if (specialtyId === "toxicologist" && isExposure) heal = Math.round(heal * 1.25) + 4;
  if (miracleActive) heal *= 3;

  return {
    xp: Math.round(baseXp * mult),
    coins: Math.max(5, Math.round((baseXp * mult) / 10)),
    heal,
    multiplier: Number(mult.toFixed(2))
  };
}

export function computeGrade(accuracyPct, hastyCount) {
  if (accuracyPct >= 92 && hastyCount === 0) return "S";
  if (accuracyPct >= 82) return "A";
  if (accuracyPct >= 68) return "B";
  return "C";
}
