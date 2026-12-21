// Build a Snowman Together - Shared Themes, 7 Progressive Stages, Trophy Catalog & Nameplate Rules
// Pure data + pure functions shared by Cloudflare Worker (lib/snowman.js, lib/poh.js) and browser client.
// Strictly ZERO emojis and ZERO SVG. British English student-facing text.

export const SNOWMAN_PUBLIC_CLASSES = ["3A", "3B", "3C", "3D", "4A", "4B", "4C"];
export const SNOWMAN_ALL_CLASSES = [...SNOWMAN_PUBLIC_CLASSES, "4D", "staff"];

export const SNOWMAN_ADMISSION_COST = 10;
export const SNOWMAN_ACTIONS_PER_PASS = 5;
export const SNOWMAN_DEFAULT_TARGET_POINTS = 420;
export const SNOWMAN_ACTIVE_BUILDER_WINDOW_MS = 20000;
export const SNOWMAN_COOP_SYNC_WINDOW_MS = 10000;

export const SNOWMAN_THEMES = Object.freeze([
  Object.freeze({
    id: "classic_tophat",
    name: "Classic Top Hat",
    subtitle: "Silk stovepipe hat, crimson plaid scarf & warm brass lantern",
    scarfPrimary: "#c9384a",
    scarfAccent: "#f5c258",
    hatPrimary: "#242c47",
    hatBand: "#d94b5a",
    glowHex: "#ffcf70",
    trophyName: "Snowman Trophy (Classic Top Hat)",
    pohLuxury: 95
  }),
  Object.freeze({
    id: "alpine_skier",
    name: "Alpine Skier",
    subtitle: "Knitted pom-pom beanie, cobalt ski goggles & twin birch poles",
    scarfPrimary: "#2884c7",
    scarfAccent: "#6ee7d8",
    hatPrimary: "#1d5fa3",
    hatBand: "#f2a649",
    glowHex: "#62e8ff",
    trophyName: "Snowman Trophy (Alpine Skier)",
    pohLuxury: 100
  }),
  Object.freeze({
    id: "starlight_wizard",
    name: "Starlight Wizard",
    subtitle: "Indigo pointed spire hat, aurora cloak trim & floating frost runes",
    scarfPrimary: "#6f42c1",
    scarfAccent: "#67f0d4",
    hatPrimary: "#2d2363",
    hatBand: "#f5c85c",
    glowHex: "#b58cff",
    trophyName: "Snowman Trophy (Starlight Wizard)",
    pohLuxury: 110
  }),
  Object.freeze({
    id: "samoyed_snowpup",
    name: "Samoyed Snow-Pup",
    subtitle: "Fluffy snow-pup ears, berry tartan muffler & cheerful paw mittens",
    scarfPrimary: "#d45d79",
    scarfAccent: "#ffe08a",
    hatPrimary: "#dce9f8",
    hatBand: "#e06d53",
    glowHex: "#ffd199",
    trophyName: "Snowman Trophy (Samoyed Snow-Pup)",
    pohLuxury: 105
  })
]);

export const SNOWMAN_THEME_BY_ID = Object.freeze(
  Object.fromEntries(SNOWMAN_THEMES.map((t) => [t.id, t]))
);

export const SNOWMAN_THEME_IDS = Object.freeze(SNOWMAN_THEMES.map((t) => t.id));

export const SNOWMAN_STAGES = Object.freeze([
  Object.freeze({
    stage: 1,
    minPct: 0,
    title: "Rolled Snow Foundation",
    skyPhase: "morning",
    desc: "Pack fresh alpine snow into a sturdy foundation in the plaza centre."
  }),
  Object.freeze({
    stage: 2,
    minPct: 15,
    title: "Timber Scaffolding & Belly Tier",
    skyPhase: "morning",
    desc: "Raise pine scaffolding and hoist the second snow tier into place."
  }),
  Object.freeze({
    stage: 3,
    minPct: 30,
    title: "Sculpted Head & Coal Buttons",
    skyPhase: "sunset",
    desc: "Crown the third tier and chisel gleaming coal buttons under sunset skies."
  }),
  Object.freeze({
    stage: 4,
    minPct: 45,
    title: "Carrot Nose & Birch Arms",
    skyPhase: "sunset",
    desc: "Fit a crisp carrot nose, expressive eyes, and sturdy birch branch arms."
  }),
  Object.freeze({
    stage: 5,
    minPct: 62,
    title: "Woven Scarf & Signature Hat",
    skyPhase: "aurora",
    desc: "Clear the upper scaffolding and dress our snowman in festive winter colours."
  }),
  Object.freeze({
    stage: 6,
    minPct: 82,
    title: "Fairy Lights & Plaza Lanterns",
    skyPhase: "aurora",
    desc: "String warm golden fairy lights around the plaza as emerald aurora wakes."
  }),
  Object.freeze({
    stage: 7,
    minPct: 100,
    title: "Grand Starlight Awakening!",
    skyPhase: "finale",
    desc: "100% Complete! Our class snowman dances beneath fireworks and starlight!"
  })
]);

export function computeSnowmanStageIndex(progressPoints, targetPoints = SNOWMAN_DEFAULT_TARGET_POINTS) {
  const target = Math.max(1, Number(targetPoints) || SNOWMAN_DEFAULT_TARGET_POINTS);
  const pts = Math.max(0, Number(progressPoints) || 0);
  if (pts >= target) return 7;
  const pct = (pts / target) * 100;
  let idx = 1;
  for (let i = 0; i < SNOWMAN_STAGES.length; i += 1) {
    if (pct >= SNOWMAN_STAGES[i].minPct && SNOWMAN_STAGES[i].stage < 7) {
      idx = SNOWMAN_STAGES[i].stage;
    }
  }
  return idx;
}

export const SNOWMAN_TROPHY_PREFIX = "snowman_trophy_";

export function getSnowmanTrophyToken(themeId = "classic_tophat") {
  const safeTheme = SNOWMAN_THEME_BY_ID[themeId] ? themeId : "classic_tophat";
  return `${SNOWMAN_TROPHY_PREFIX}${safeTheme}`;
}

export function parseSnowmanTrophyToken(itemId) {
  const raw = String(itemId || "").trim();
  if (!raw.startsWith(SNOWMAN_TROPHY_PREFIX)) return null;
  const themeId = raw.slice(SNOWMAN_TROPHY_PREFIX.length);
  return SNOWMAN_THEME_BY_ID[themeId] || null;
}

export const SNOWMAN_TROPHIES = Object.freeze(
  SNOWMAN_THEMES.map((t) =>
    Object.freeze({
      id: getSnowmanTrophyToken(t.id),
      themeId: t.id,
      name: t.trophyName,
      slot: "furniture",
      category: "trophies",
      price: t.pohLuxury * 4,
      pohLuxury: t.pohLuxury,
      scarfPrimary: t.scarfPrimary,
      scarfAccent: t.scarfAccent,
      hatPrimary: t.hatPrimary,
      hatBand: t.hatBand,
      glowHex: t.glowHex,
      desc: `Awarded for completing the class ${t.name} in Build a Snowman Together.`
    })
  )
);

export const SNOWMAN_TROPHY_BY_ID = Object.freeze(
  Object.fromEntries(SNOWMAN_TROPHIES.map((tr) => [tr.id, tr]))
);

/**
 * Strict "[display name] · [class number]" (never "No."),
 * and "Mr Tai · Staff" for teacher/admin accounts.
 */
export function formatSnowmanBuilderLabel(displayName, classNumber, role = "", className = "") {
  const rawName = String(displayName || "").trim();
  const r = String(role || "").trim().toLowerCase();
  const cls = String(className || "").trim().toLowerCase();
  const isStaff = r === "admin" || r === "teacher" || cls === "staff";

  if (isStaff) {
    const lower = rawName.toLowerCase();
    const staffName =
      !rawName ||
      lower === "admin" ||
      lower === "administrator" ||
      lower === "teacher" ||
      lower === "teacher admin" ||
      lower === "mr tai" ||
      lower === "mr. tai"
        ? "Mr Tai"
        : rawName;
    return `${staffName} \u00b7 Staff`;
  }

  const cleanName = rawName || "Builder";
  const n = Number(classNumber);
  if (Number.isFinite(n) && n > 0) {
    return `${cleanName} \u00b7 ${Math.round(n)}`;
  }
  return `${cleanName} \u00b7 Staff`;
}
