import { initNeonBackground } from "./bg-canvas.js?v=4";
import { createArcadeAudio } from "./audio-fx.js";
import {
  createAnimatedStudentCanvas,
  getFurnitureDataUrl,
  RASTER_ITEMS,
  renderItemSprite,
  renderMiniAvatar,
  renderWardrobePreview,
  ShopSprites
} from "./sprites.js?v=5";
import { createPanoramaCanvas, renderBackgroundThumbnail } from "./showroom-scene.js";
import {
  drawPohInteriorCanvas,
  getCityPanoramaUrl,
  getHouseItemScaleProfile,
  getHouseRoomUrl,
  getPohRoomAnchors,
  renderHouseExteriorImg
} from "./city-renderer.js";
import { createFishingZoneController } from "./fishing-zone.js?v=5";
import { createClassPetController } from "./class-pet.js?v=7";
import { createXmasJumbleController } from "./xmas-jumble.js?v=2";
import { createPohController } from "../poh/poh-ui.js?v=4";
let _cityHouse3DHost = null;
let _cityHouse3DHostPromise = null;
import {
  createSafariIconCanvas,
  parseEquippedPokemonId,
  renderProfileSafariPokedexSection
} from "../safari/safari-ui.js?v=3";
import { initChristmasSideHud } from "./xmas-hud.js?v=10";
import { startHubNormalDayBgm, syncHubViewBgm } from "./hub-bgm.js?v=6";
import { getRuneScapeMidiPlayer } from "./rs-midi-player.js?v=5";
import { createDefendController, createDefendIconCanvas } from "../defend/defend-ui.js?v=4";
import { formatCampaignCountdown } from "../defend/defend-units.js?v=3";
import { createWordwallCardIconCanvas, createWordwallController } from "./wordwall.js?v=1";
import { createPadletController } from "../padlet/padlet-board.js?v=2";
import { createPadletIconCanvas, renderNoteStylePreviewCanvas } from "../padlet/padlet-icons.js?v=1";
import {
  clearTelexSessionSnapshot,
  createInboxController,
  persistTelexSessionSnapshot
} from "../inbox/inbox.js?v=4";
import { paintLivePixelIcon } from "../live/live-canvas.js?v=7";
import { paintMpPixelIcon } from "../mp/mp-pixel-art.js?v=1";
let _mpReportsModulePromise = null;
function loadMpReportsModule() {
  if (!_mpReportsModulePromise) {
    _mpReportsModulePromise = import("../mp/mp-reports.js?v=9");
  }
  return _mpReportsModulePromise;
}

const ENGLISH_CLASS_CATEGORIES = ["All", "P.4", "P.3"];
const ENGLISH_TRACK_CATEGORIES = ["All Tracks", "Dictation", "Reading", "Exam Revision", "Grammar & Tenses", "Vocabulary", "Tools"];
const SCIHUM_CATEGORIES = ["全部", "人文", "科學"];

const PLUSHIE_IDS = new Set([
  "tsum_tsum",
  "pooh_plush",
  "stitch_plush",
  "alien_plush",
  "linabell_plush",
  "duffy_duo",
  "lotso_bear",
  "baymax_plush",
  "rubber_chicken",
  "fidget_spinner",
  "boba_plush"
]);

const TECH_IDS = new Set([
  "nokia_3310",
  "tamagotchi",
  "airpods",
  "switch_lite",
  "ipad_mini",
  "ipad_air",
  "iphone_16",
  "iphone_16_pro_max",
  "ipad_pro_13",
  "macbook_air",
  "macbook_pro_m4",
  "vision_pro",
  "polaroid_cam",
  "mechanical_keeb",
  "steam_deck_oled"
]);

const HOUSE_SIZE_RANK = { small: 1, medium: 2, large: 3, mansion: 4 };

const CATEGORY_LABELS = {
  vehicles: "🚗 VEHICLES & RIDES",
  pets: "🐾 PETS & COMPANIONS",
  plushies: "🧸 PLUSHIES & TOYS",
  tech: "📱 TECH & GADGETS",
  trophies: "🏆 TROPHIES & FUN",
  fishing: "🎣 FISHING RODS (3 TIERS)",
  furniture: "🛋️ HOUSE & FURNITURE",
  note_styles: "PINBOARD NOTES"
};

function getItemCategory(item) {
  if (!item) return "trophies";
  if (item.category) return item.category;
  if (item.slot === "note_style") return "note_styles";
  if (item.slot === "furniture") return "furniture";
  if (item.slot === "vehicle") return "vehicles";
  if (item.slot === "pet") return "pets";
  if (PLUSHIE_IDS.has(item.id)) return "plushies";
  if (TECH_IDS.has(item.id)) return "tech";
  return "trophies";
}

const SLOT_LABELS = {
  vehicle: "🚗 GARAGE / BASE",
  pet: "🐾 COMPANION",
  gadget: "🏆 DISPLAY CASE",
  furniture: "🛋️ HOUSE FURNITURE",
  hair: "💇 HAIRSTYLE",
  head: "🎩 HEADGEAR",
  torso: "👕 TORSO",
  legs: "👖 LEGS",
  shoes: "👟 SHOES",
  waist: "🥋 WAIST & BELT",
  full_outfit: "🦸 FULL OUTFIT",
  outfit: "👕 FULL OUTFIT",
  gloves: "🧤 GLOVES",
  neck: "📿 NECK",
  eyewear: "🕶️ EYEWEAR",
  facewear: "🎭 FACE & CHEEK",
  rings: "💍 RING",
  cape: "🦸 CAPE & BACK",
  accessory: "🎒 CAPE & BACK",
  handheld: "🪄 HANDHELD",
  shoulder: "🦜 SHOULDER BUDDY",
  aura: "✨ AURA & TRAIL",
  background: "🖼️ BACKGROUND",
  note_style: "PINBOARD NOTE SKIN"
};

const WARDROBE_GROUP_TABS = [
  { id: "clothing", label: "👕 Clothing" },
  { id: "accessory", label: "💍 Accessories" },
  { id: "flair", label: "✨ Flair & Props" },
  { id: "hair", label: "💇 Hairstyles" }
];

const WARDROBE_SUB_TABS = {
  clothing: [
    { id: "head", label: "🎩 Head" },
    { id: "torso", label: "👕 Torso" },
    { id: "legs", label: "👖 Legs" },
    { id: "shoes", label: "👟 Shoes" },
    { id: "waist", label: "🥋 Waist" },
    { id: "full_outfit", label: "🦸 Full-Outfit" }
  ],
  accessory: [
    { id: "gloves", label: "🧤 Gloves" },
    { id: "neck", label: "📿 Neck" },
    { id: "eyewear", label: "🕶️ Eyewear" },
    { id: "facewear", label: "🎭 Face" },
    { id: "rings", label: "💍 Rings" },
    { id: "cape", label: "🦸 Cape & Back" }
  ],
  flair: [
    { id: "handheld", label: "🪄 Handheld" },
    { id: "shoulder", label: "🦜 Shoulder" },
    { id: "aura", label: "✨ Aura" }
  ],
  hair: [
    { id: "hair", label: "💇 All Hairstyles" }
  ]
};

const TRACK_NEON_CLASSES = {
  Dictation: "neon-dictation",
  Reading: "neon-vocab",
  "Exam Revision": "neon-exam",
  "Grammar & Tenses": "neon-grammar",
  Vocabulary: "neon-vocab",
  "人文": "neon-hum",
  "科學": "neon-sci",
  Tools: "neon-tools"
};

const SILLY_SOUND_ITEMS = new Set(["rubber_chicken", "whoopee_cushion", "mountain_goat"]);

let bg = null;
const audio = createArcadeAudio();
let midiSuite = null;
let postLoginSystemsInitialized = false;
const wordwall = createWordwallController({
  getUser: () => state.user,
  playSound: (name) => audio.play(name),
  onClaimSuccess: (game, data) => {
    if (typeof data?.points === "number" && state.user) {
      state.user.points = data.points;
    }
    const target = state.games.find((item) => item.folder === game.folder) || game;
    target.wordwallClaimedToday = true;
    if (!data?.alreadyClaimed) {
      target.completed = true;
      target.plays = Number.isFinite(Number(data?.plays)) ? Number(data.plays) : (target.plays || 0) + 1;
      target.bestScore = Math.max(target.bestScore || 0, Number(data?.bestScore ?? data?.pointsAwarded ?? 0));
    }
    renderWelcomeHud();
    renderSubjectChooser();
    renderSpotlights();
  }
});

const state = {
  user: null,
  games: [],
  shopItems: [],
  shopTiers: [],
  shopCategories: [],
  furnitureItems: [],
  noteStyleItems: [],
  wardrobeItems: [],
  backgroundItems: [],
  backgroundTiers: [],
  limitedStock: {},
  ownedIds: [],
  city: null,
  selectedPlotId: null,
  cityPanelMode: "exterior", // "exterior" | "interior"
  selectedInteriorSlot: null,
  fishingConfig: null,
  fishingRods: [],
  fishingLocations: [],
  fishingRarities: {},
  fishingFish: [],
  fishDisplay: null,
  safariConfig: null,
  safariBiomes: [],
  safariRarities: {},
  safariRoster: [],
  safariDex: null,
  activeFishLocFilter: "all",
  showUncaughtFish: false,
  xmasJumble: null,
  dailyQuestFolder: null,
  activeSubject: null,
  activeClass: "All",
  activeTrack: "All Tracks",
  activeSciHumFilter: "全部",
  hideCleared: false,
  activeView: "home",
  activeShopTier: "all",
  activeShopCategory: "all",
  profileTab: "wardrobe",
  activeWardrobeGroup: "clothing",
  activeWardrobeSlot: "head",
  wardrobeSearch: "",
  wardrobeFilter: "all",
  wardrobeSort: "price_asc",
  wardrobePaintOpen: false,
  activeBgTier: "all",
  previewLook: null,
  previewBackground: null,
  classmatesFilter: "All",
  classmates: null,
  viewingProfile: null,
  adminClassFilter: "All",
  adminSubTab: "students",
  adminStageFilter: "All",
  adminLockClass: "ALL",
  classLocks: { features: {}, lockedGames: [] },
  adminActivityLoginId: null,
  adminActivityType: "all",
  adminActivityDays: 7,
  adminActivitySearch: "",
  adminModalTab: "timeline",
  leaderboard: null,
  leaderboardFilter: { p3: "ALL", p4: "ALL" },
  adminOverview: null,
  changelog: [],
  liveSession: null
};

let bannerTimer = null;

function syncControlButtons() {
  try {
    localStorage.setItem("arcade_fx", "1");
    localStorage.setItem("arcade_sfx_muted", "0");
  } catch {
    // ignore
  }
  if (typeof audio.isMuted === "function" && audio.isMuted() && typeof audio.toggleMute === "function") {
    audio.toggleMute();
  }
  if (bg && !bg.isEnabled()) {
    bg.setEnabled(true);
  }
  document.body.classList.remove("fx-off");
}

function showBanner(msg, autoHide = true) {
  const el = document.getElementById("hubAlert");
  if (!el) return;
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(bannerTimer);
  if (autoHide) {
    bannerTimer = setTimeout(() => el.classList.add("hidden"), 5200);
  }
}

function getSafeNextPath() {
  const next = new URLSearchParams(window.location.search).get("next");
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\") || next.startsWith("/api/")) {
    return null;
  }
  try {
    const parsed = new URL(next, window.location.origin);
    if (parsed.origin !== window.location.origin || parsed.pathname.startsWith("//") || parsed.pathname.startsWith("/api/")) {
      return null;
    }
    return parsed.pathname + parsed.search + parsed.hash;
  } catch {
    return null;
  }
}

function findShopItem(id) {
  return state.shopItems.find((item) => item.id === id) || null;
}

function resolvePetDisplayItem(id) {
  if (!id) return null;
  const shopPet = findShopItem(id);
  if (shopPet) return shopPet;
  const parsedPoke = parseEquippedPokemonId(id);
  if (parsedPoke) {
    return {
      id: parsedPoke.token,
      slot: "pet",
      name: parsedPoke.displayName,
      desc: `Caught in the 3D Emerald Safari Zone (#${String(parsedPoke.dexId).padStart(3, "0")})`,
      _safariUrls: parsedPoke.urls,
      isShiny: parsedPoke.isShiny
    };
  }
  return null;
}

function findHousePlaceableItem(id) {
  // Strictly Furniture & Household Appliances ONLY inside Player-Owned Houses!
  return state.furnitureItems.find((item) => item.id === id) || null;
}

function isAdminUser() {
  const role = (state.user?.role || "").toLowerCase();
  const cls = (state.user?.class || "").trim().toLowerCase();
  return role === "admin" || role === "teacher" || cls === "staff";
}

function isClass3Student() {
  if (isAdminUser()) return false;
  return /^3/i.test((state.user?.class || "").trim());
}

function syncTopHubButtonVisibility() {
  const topHomeBtn = document.getElementById("topHomeBtn");
  if (!topHomeBtn) return;
  const onMainHubRoot = state.activeView === "home";
  topHomeBtn.classList.toggle("hidden", onMainHubRoot);
  topHomeBtn.disabled = onMainHubRoot;
}

function getClientStageUnitKey(g) {
  if (!g) return "";
  const hay = `${g.title || ""} ${g.folder || ""}`;
  const unitMatch =
    hay.match(/\b(?:units?|u)\s*(\d+(?:\s*[-–]\s*\d+)?)\b/i) ||
    String(g.folder || "").match(/(?:4a|3a)u(\d+(?:-\d+)?)/i);
  const lvl = String(g.classLevel || g.tag || "").toUpperCase();
  if (unitMatch) {
    return `${lvl}:UNIT_${unitMatch[1].replace(/\s+/g, "").replace("–", "-")}`;
  }
  const examMatch = hay.match(/\bexam\s*(\d+)\b/i);
  if (examMatch) return `${lvl}:EXAM_${examMatch[1]}`;
  const dictMatch = hay.match(/\bdictation\s*(\d+)\b/i);
  if (dictMatch) return `${lvl}:DICT_${dictMatch[1]}`;
  return `${lvl}:FOLDER_${g.folder}`;
}

export function formatCardUnitHeader(g) {
  if (!g) return "STAGE";
  if (g.unitHeader) return String(g.unitHeader);
  const title = String(g.title || "");
  const folder = String(g.folder || "");
  const hay = `${title} ${folder}`;
  const lvl = String(g.classLevel || g.tag || "P.4").toUpperCase();

  if (g.subject === "人文科學") {
    const uMatch = hay.match(/u\s*(\d+)/i);
    return uMatch ? `${lvl} · ${g.tag} U${uMatch[1]}` : `${lvl} · ${g.tag}`;
  }

  const multiUnit = title.match(/\bunits\s*(\d+\s*[-–]\s*\d+)/i) || folder.match(/(?:4a|3a)u(\d+-\d+)/i);
  if (multiUnit) {
    return `${lvl} · UNITS ${multiUnit[1].replace(/\s+/g, "").replace("-", "–")}`;
  }

  const singleUnit =
    title.match(/\b(?:unit|u)\s*(\d+)\b/i) ||
    folder.match(/(?:4a|3a)(?:spacetown)?u(\d+)/i);
  if (singleUnit) {
    return `${lvl} · UNIT ${singleUnit[1]}`;
  }

  if (g.track === "Dictation") {
    return `${g.tag || lvl} · DICTATION`;
  }

  const examMatch = hay.match(/\bexam\s*(\d+)\b/i);
  if (examMatch) {
    return `${lvl} · EXAM ${examMatch[1]}`;
  }

  if (g.track === "Tools") {
    return "ALL · TOOLS";
  }

  const trackLabel =
    g.track === "Grammar & Tenses"
      ? "GRAMMAR"
      : g.track === "Exam Revision"
        ? "EXAM REV"
        : String(g.track || "STAGE").toUpperCase();
  return `${g.tag || lvl} · ${trackLabel}`;
}

const HUB_ICON_SPECS = {
  coin: {
    pal: { K: "#090d16", Y: "#fef08a", G: "#facc15", D: "#ca8a04" },
    rows: [
      "..KKKK..",
      ".KYYYYK.",
      "KYGGGGYK",
      "KYGKKGYK",
      "KYGKKGYK",
      "KYGGGGYK",
      ".KDDDDK.",
      "..KKKK.."
    ]
  },
  streak: {
    pal: { K: "#090d16", R: "#ef4444", O: "#f97316", Y: "#fde047" },
    rows: [
      "...KR...",
      "..KORK..",
      ".KOYYOK.",
      "KOOYYOOK",
      "KOYYYYOK",
      "KOOOOOOK",
      ".KRRRRK.",
      "..KKKK.."
    ]
  },
  arcade: {
    pal: { K: "#090d16", C: "#22d3ee", P: "#ec4899", W: "#f8fafc" },
    rows: [
      "...KK...",
      "..KPPK..",
      "..KPPK..",
      "...KK...",
      "...KK...",
      ".KCCCCK.",
      "KCWWWWCK",
      "KKKKKKKK"
    ]
  },
  shop: {
    pal: { K: "#090d16", G: "#facc15", C: "#38bdf8", W: "#f8fafc" },
    rows: [
      "KK......",
      ".KKKKKKK",
      ".KCCCCCK",
      ".KWWWWWK",
      "..KKKKK.",
      "..K...K.",
      ".KGK.KGK",
      "..K...K."
    ]
  },
  city: {
    pal: { K: "#090d16", B: "#38bdf8", D: "#0284c7", Y: "#fde047" },
    rows: [
      "...KKK..",
      "...KBYK.",
      "KKKKBDKK",
      "KBYKBYDK",
      "KBDKBDYK",
      "KBYKBYDK",
      "KBDKBDDK",
      "KKKKKKKK"
    ]
  },
  house: {
    pal: { K: "#090d16", R: "#f43f5e", W: "#f8fafc", Y: "#fbbf24" },
    rows: [
      "...KK...",
      "..KRRK..",
      ".KRRRRK.",
      "KRRRRRRK",
      ".KWWWWK.",
      ".KWYYWK.",
      ".KWYYWK.",
      ".KKKKKK."
    ]
  },
  target: {
    pal: { K: "#090d16", R: "#fb7185", W: "#f8fafc", C: "#22d3ee" },
    rows: [
      "..KKKK..",
      ".KRRRRK.",
      "KRWWWWRK",
      "KRWCCWRK",
      "KRWCCWRK",
      "KRWWWWRK",
      ".KRRRRK.",
      "..KKKK.."
    ]
  },
  admin: {
    pal: { K: "#090d16", S: "#cbd5e1", C: "#38bdf8" },
    rows: [
      "..KSSK..",
      ".KSCCSK.",
      "KSSKKSSK",
      ".KSSSSK.",
      "..KSSK..",
      "..KSSK..",
      "..KSSK..",
      "...KK..."
    ]
  },
  book: {
    pal: { K: "#061024", C: "#00f0ff", B: "#0284c7", W: "#f8fafc", Y: "#fde047" },
    rows: [
      ".KKKKKKKKKK.",
      "KCCCCCCCCCCK",
      "KCWWWWWWWWCK",
      "KCWBBBBBBWCK",
      "KCWWWWWWWWCK",
      "KCWBBBBBBWCK",
      "KCWWWWWWWWCK",
      "KCWYYYYYYWCK",
      "KCWWWWWWWWCK",
      "KBBBBBBBBBBK",
      "KCWWWWWWWWCK",
      ".KKKKKKKKKK."
    ]
  },
  globe: {
    pal: { K: "#061024", P: "#ff2a85", C: "#38bdf8", G: "#34d399", Y: "#fde047" },
    rows: [
      "...KKKKKK...",
      ".KKCCCCCCKK.",
      "KCCGGGCCCCCK",
      "KCGGGGGCCGGK",
      "KCCGGGCCCGGK",
      "KCCCCCCCCGGK",
      "KCCGGCCCCCCK",
      "KCCGGGGCCCCK",
      "KCCCGGGCCCCK",
      ".KKCCCCCCKK.",
      "...KKYYKK...",
      "..KKKKKKKK.."
    ]
  },
  bolt: {
    pal: { K: "#090d16", Y: "#fef08a", G: "#f59e0b" },
    rows: [
      ".....KKKK...",
      "....KYYYYK..",
      "...KYYYYK...",
      "..KYYYYKKKK.",
      ".KYYYYYYYYK.",
      "..KKKKYYYYK.",
      "....KYYYYK..",
      "...KGGGGK...",
      "..KGGGGK....",
      "..KKKK......",
      "............",
      "............"
    ]
  },
  pin: {
    pal: { K: "#090d16", C: "#22d3ee", W: "#e0f2fe", S: "#94a3b8" },
    rows: [
      "...KKKKKK...",
      "..KWWWWWWK..",
      "..KCCCCCCK..",
      "...KCCCCK...",
      "...KCCCCK...",
      "..KCCCCCCK..",
      ".KCCCCCCCCK.",
      ".KKKKKKKKKK.",
      ".....KSSK...",
      ".....KSSK...",
      "......KK....",
      "............"
    ]
  },
  status: {
    pal: { K: "#090d16", P: "#c084fc", C: "#22d3ee", G: "#4ade80", Y: "#facc15" },
    rows: [
      "............",
      "........KKK.",
      "........KCK.",
      ".....KKKKCK.",
      ".....KPKKCK.",
      "..KKKKPKKCK.",
      "..KGKKPKKCK.",
      "KKKGKKPKKCKK",
      "KYYGKKPKKCKY",
      "KKKKKKKKKKKK",
      "............",
      "............"
    ]
  }
};

function paintHubPixelIcon(canvas, kind) {
  if (!canvas) return;
  const spec = HUB_ICON_SPECS[kind] || HUB_ICON_SPECS.coin;
  const rows = spec.rows.length;
  const cols = spec.rows[0]?.length || 1;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const sx = canvas.width / cols;
  const sy = canvas.height / rows;
  for (let y = 0; y < rows; y += 1) {
    const row = spec.rows[y];
    for (let x = 0; x < cols; x += 1) {
      const hex = spec.pal[row[x]];
      if (!hex) continue;
      ctx.fillStyle = hex;
      ctx.fillRect(Math.floor(x * sx), Math.floor(y * sy), Math.ceil(sx), Math.ceil(sy));
    }
  }
}

function createHubIconCanvas(kind, size = 28) {
  const cvs = document.createElement("canvas");
  cvs.width = size;
  cvs.height = size;
  cvs.className = "hud-inline-canvas";
  cvs.setAttribute("aria-hidden", "true");
  paintHubPixelIcon(cvs, kind);
  return cvs;
}

function paintStaticHudCanvases() {
  document.querySelectorAll("canvas[data-hud-icon]").forEach((cvs) => {
    paintHubPixelIcon(cvs, cvs.dataset.hudIcon);
  });
  paintHubPixelIcon(document.getElementById("engPortalIcon"), "book");
  paintHubPixelIcon(document.getElementById("sciPortalIcon"), "globe");
}

function renderWelcomeHud() {
  const u = state.user;
  if (!u) return;
  paintStaticHudCanvases();
  const isAdmin = isAdminUser();
  const rawClass = String(u.class || "").trim();
  const rawNum = u.class_number != null ? String(u.class_number).trim() : "";
  const isStaffMeta =
    isAdmin ||
    rawClass.toLowerCase() === "staff" ||
    rawClass.toLowerCase() === "admin" ||
    rawNum.toLowerCase() === "admin";

  document.getElementById("userName").textContent = u.display_name || u.login_id || "Player";
  document.getElementById("userClass").textContent = isStaffMeta ? "Staff" : rawClass || "Student";
  document.getElementById("userClassNum").textContent =
    !isStaffMeta && rawNum ? ` No. ${rawNum}` : "";
  document.getElementById("userPoints").textContent = (u.points ?? 0).toLocaleString();
  document.getElementById("userStreak").textContent = u.streak_days ?? 0;
  persistTelexSessionSnapshot(u);

  document.getElementById("adminBadge").classList.toggle("hidden", !isAdmin);
  document.getElementById("teacherNavBtn").classList.toggle("hidden", !isAdmin);
  syncTopHubButtonVisibility();

  const avatarBox = document.getElementById("avatarBox");
  avatarBox.innerHTML = renderMiniAvatar(u.gender || "girl", Boolean(u.hasEmperorCrown), {
    hair: u.equipped_hair,
    head: u.equipped_head,
    torso: u.equipped_torso,
    legs: u.equipped_legs,
    shoes: u.equipped_shoes,
    waist: u.equipped_waist,
    outfit: u.equipped_outfit,
    gloves: u.equipped_gloves,
    neck: u.equipped_neck,
    eyewear: u.equipped_eyewear,
    facewear: u.equipped_facewear,
    rings: u.equipped_rings,
    accessory: u.equipped_accessory,
    handheld: u.equipped_handheld,
    shoulder: u.equipped_shoulder,
    aura: u.equipped_aura,
    equipped_pet: u.equipped_pet,
    wardrobe_styles: u.wardrobe_styles || {}
  });
  avatarBox.className = `avatar-box ${u.hasEmperorCrown ? "frame-gold" : "frame-neon"}`;

  const equippedCount = [u.equipped_vehicle, u.equipped_pet, u.equipped_gadget].filter(Boolean).length;
  document.getElementById("userTitlePill").textContent = u.hasEmperorCrown
    ? "Fun Eng Games Emperor"
    : `${state.ownedIds.length} Collected · ${equippedCount}/3 On Display`;
}

function renderHomeChangelog() {
  const sec = document.getElementById("homeChangelogSection");
  const list = document.getElementById("homeChangelogList");
  const countEl = document.getElementById("homeChangelogCount");
  if (!sec || !list) return;

  list.textContent = "";
  if (!isAdminUser() || !Array.isArray(state.changelog) || state.changelog.length === 0) {
    sec.classList.add("hidden");
    return;
  }

  sec.classList.remove("hidden");
  if (countEl) {
    countEl.textContent = `Admin & Teacher Only · ${state.changelog.length} Updates`;
  }

  for (const entry of state.changelog) {
    const row = document.createElement("div");
    row.className = "changelog-row";

    const badge = document.createElement("span");
    badge.className = "changelog-badge";
    badge.textContent = `#${String(entry.rev).padStart(2, "0")} · ${entry.tag || "Update"}`;

    const meta = document.createElement("span");
    meta.className = "changelog-date";
    meta.textContent = entry.time ? `${entry.date} ${entry.time} (${entry.hash})` : `${entry.date} (${entry.hash})`;

    const summary = document.createElement("span");
    summary.className = "changelog-summary";
    summary.textContent = entry.summary || "";

    row.append(badge, meta, summary);
    list.appendChild(row);
  }
}

function renderSubjectChooser() {
  const btnEng = document.getElementById("btnSubjectEnglish");
  const btnSci = document.getElementById("btnSubjectSciHum");
  if (!btnEng || !btnSci) return;
  const is3A = isClass3Student();
  const isAdmin = isAdminUser();

  paintHubPixelIcon(document.getElementById("engPortalIcon"), "book");
  paintHubPixelIcon(document.getElementById("sciPortalIcon"), "globe");

  const engGames = state.games.filter(
    (g) => g.subject === "English" && (!is3A || g.classLevel === "3A") && (g.accessible !== false || isAdmin)
  );
  const engCleared = engGames.filter((g) => g.completed).length;
  const engPct = engGames.length > 0 ? Math.round((engCleared / engGames.length) * 100) : 0;
  document.getElementById("engMeterFill").style.width = `${engPct}%`;
  document.getElementById("engMeterText").textContent = `${engCleared} / ${engGames.length}`;

  const sciGames = state.games.filter((g) => g.subject === "人文科學");
  const sciCleared = sciGames.filter((g) => g.completed).length;
  const sciPct = !is3A && sciGames.length > 0 ? Math.round((sciCleared / sciGames.length) * 100) : 0;
  document.getElementById("sciMeterFill").style.width = `${sciPct}%`;
  document.getElementById("sciMeterText").textContent = is3A
    ? "4A Only"
    : `${sciCleared} / ${sciGames.length}`;

  document.getElementById("engEnterChip").textContent = "PLAY";
  document.getElementById("sciEnterChip").textContent = is3A ? "4A ONLY" : "PLAY";
  syncTopHubButtonVisibility();
}

function drawSpellRaidCrestCanvas(canvas) {
  if (!canvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const size = 40;
  canvas.width = size * dpr;
  canvas.height = size * dpr;
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);
  ctx.imageSmoothingEnabled = false;

  const g = ctx.createRadialGradient(14, 12, 2, 20, 20, 19);
  g.addColorStop(0, "#fda4af");
  g.addColorStop(0.5, "#e11d48");
  g.addColorStop(1, "#4c0519");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(20, 20, 18.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#1a1033";
  ctx.beginPath();
  ctx.arc(20, 20, 15, 0, Math.PI * 2);
  ctx.fill();

  // Pixel shield body
  ctx.fillStyle = "#7c3aed";
  ctx.fillRect(13, 11, 14, 12);
  ctx.fillRect(15, 23, 10, 4);
  ctx.fillRect(18, 27, 4, 3);
  ctx.fillStyle = "#c4b5fd";
  ctx.fillRect(14, 12, 12, 2);

  // Crossed pixel blades + golden hilts
  ctx.fillStyle = "#f8fafc";
  for (let i = 0; i < 9; i += 1) {
    ctx.fillRect(11 + i * 2, 11 + i * 2, 2, 2);
    ctx.fillRect(27 - i * 2, 11 + i * 2, 2, 2);
  }
  ctx.fillStyle = "#fbbf24";
  ctx.fillRect(10, 26, 5, 2);
  ctx.fillRect(25, 26, 5, 2);
  ctx.fillRect(19, 17, 2, 4);
}

function renderSpellRaidPortal() {
  const crestCvs = document.getElementById("spellPortalCrestCanvas");
  drawSpellRaidCrestCanvas(crestCvs);
  const badge = document.getElementById("spellPortalGradeBadge");
  if (!badge) return;
  if (isAdminUser()) {
    badge.textContent = "P.3 & P.4";
  } else if (isClass3Student()) {
    badge.textContent = "P.3 Obsidian Banquet";
  } else {
    badge.textContent = "P.4 Nostalgia Citadel";
  }
}

function drawPortalLaurelCanvas(canvas, tier, rankLabel) {
  if (!canvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const size = 24;
  canvas.width = size * dpr;
  canvas.height = size * dpr;
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);
  const pals = {
    gold: ["#fef08a", "#eab308", "#854d0e"],
    silver: ["#f8fafc", "#cbd5e1", "#475569"],
    bronze: ["#fed7aa", "#d97706", "#7c2d12"]
  };
  const pal = pals[tier] || pals.gold;
  const grad = ctx.createRadialGradient(9, 9, 1, 12, 12, 10);
  grad.addColorStop(0, pal[0]);
  grad.addColorStop(0.65, pal[1]);
  grad.addColorStop(1, pal[2]);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(12, 12, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1c1917";
  ctx.font = "900 11px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(rankLabel), 12, 12.5);
}

function drawPortalCrestCanvas(canvas) {
  if (!canvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const size = 40;
  canvas.width = size * dpr;
  canvas.height = size * dpr;
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);
  const scale = size / 54;
  ctx.scale(scale, scale);
  const g = ctx.createRadialGradient(20, 18, 2, 27, 27, 25);
  g.addColorStop(0, "#fef3c7");
  g.addColorStop(0.55, "#d97706");
  g.addColorStop(1, "#78350f");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(27, 27, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#172554";
  ctx.beginPath();
  ctx.arc(27, 27, 19.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fef3c7";
  ctx.beginPath();
  ctx.moveTo(14, 24);
  ctx.lineTo(27, 14);
  ctx.lineTo(40, 24);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 4; i += 1) {
    ctx.fillRect(16.5 + i * 6.2, 25.5, 3, 11);
  }
  ctx.fillRect(14, 37, 26, 3);
}

async function renderPastTrialPortal() {
  const portal = document.getElementById("pastTrialPortal");
  const top3El = document.getElementById("pastPortalTop3");
  const crestCvs = document.getElementById("pastPortalCrestCanvas");
  if (!portal || !top3El) return;
  drawPortalCrestCanvas(crestCvs);

  try {
    const res = await fetch("/api/past-trial/summary", { credentials: "same-origin", cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    if (!data?.ok) return;
    const rows = Array.isArray(data.top3) ? data.top3 : [];
    if (rows.length === 0) {
      top3El.innerHTML = `<div class="pt-portal-empty">No records yet — claim #1!</div>`;
      return;
    }
    top3El.innerHTML = "";
    rows.forEach((row) => {
      const item = document.createElement("div");
      item.className = "pt-portal-rank-row";
      const cvs = document.createElement("canvas");
      cvs.className = "pt-portal-rank-medal";
      cvs.width = 24;
      cvs.height = 24;
      item.appendChild(cvs);
      const nameSpan = document.createElement("span");
      nameSpan.className = "pt-portal-rank-name";
      nameSpan.textContent = row.nameplate;
      item.appendChild(nameSpan);
      const scoreSpan = document.createElement("strong");
      scoreSpan.className = "pt-portal-rank-score";
      scoreSpan.textContent = `${Number(row.best_score || 0).toLocaleString()}`;
      item.appendChild(scoreSpan);
      top3El.appendChild(item);
      drawPortalLaurelCanvas(cvs, row.rank === 1 ? "gold" : row.rank === 2 ? "silver" : "bronze", row.rank);
    });
  } catch {
    top3El.innerHTML = `<div class="pt-portal-empty">Play to set #1!</div>`;
  }
}

function launchSpotlightGame(game) {
  if (!game) return;
  if (isLockedByActiveLiveSession()) {
    audio.play("error");
    navigateToLiveStage();
    return;
  }
  audio.play("portal");
  if (game.isWordwall) {
    wordwall.open(game);
    return;
  }
  window.location.assign(`/${game.folder}/`);
}

function renderSpotlights() {
  const dailyCard = document.getElementById("dailyQuestCard");
  const teacherCard = document.getElementById("teacherPickCard");
  if (!dailyCard || !teacherCard) return;

  const isAdmin = isAdminUser();
  const pinnedGames = state.games.filter(
    (g) => g.pinned && (g.accessible !== false || isAdmin) && (!g.locked || isAdmin)
  );
  const pinnedFolders = new Set(pinnedGames.map((g) => g.folder));
  const pinnedUnits = new Set(pinnedGames.map((g) => getClientStageUnitKey(g)));

  let dailyGame = state.games.find(
    (g) => g.folder === state.dailyQuestFolder && (g.accessible !== false || isAdmin)
  );
  if (
    dailyGame &&
    pinnedGames.length > 0 &&
    (pinnedFolders.has(dailyGame.folder) || pinnedUnits.has(getClientStageUnitKey(dailyGame)))
  ) {
    const targetLvl = isClass3Student() ? "3A" : "4A";
    const altPool = state.games.filter(
      (g) =>
        g.track !== "Tools" &&
        !g.isWordwall &&
        (g.accessible !== false || isAdmin) &&
        (!g.locked || isAdmin) &&
        (!g.classLevel || g.classLevel === targetLvl) &&
        !pinnedFolders.has(g.folder) &&
        !pinnedUnits.has(getClientStageUnitKey(g))
    );
    const unmasteredAlt = altPool.find((g) => !g.completed);
    if (unmasteredAlt || altPool[0]) {
      dailyGame = unmasteredAlt || altPool[0];
      state.dailyQuestFolder = dailyGame.folder;
      state.games.forEach((g) => {
        g.isDailyQuest = g.folder === dailyGame.folder;
      });
    }
  }

  // Compact Today's Picks Bar — Left: 2x Daily
  dailyCard.innerHTML = "";
  dailyCard.appendChild(createHubIconCanvas("bolt", 22));
  const dCopy = document.createElement("div");
  dCopy.className = "pick-slot-copy";
  const dKicker = document.createElement("span");
  dKicker.className = "pick-slot-kicker display-font";
  dKicker.textContent = "2X DAILY";
  const dTitle = document.createElement("strong");
  dTitle.className = "pick-slot-title";
  dTitle.textContent = dailyGame ? dailyGame.title : "English Stages";
  dCopy.append(dKicker, dTitle);

  const dBtn = document.createElement("button");
  dBtn.type = "button";
  dBtn.className = "btn-gold mini-btn pick-slot-btn display-font";
  dBtn.textContent = "PLAY";
  dBtn.addEventListener("pointerenter", () => audio.play("hover"));
  dBtn.addEventListener("click", () => {
    if (dailyGame) {
      launchSpotlightGame(dailyGame);
    } else {
      window.location.assign("/english");
    }
  });
  dailyCard.append(dCopy, dBtn);

  // Compact Today's Picks Bar — Right: Teacher's Pick
  teacherCard.innerHTML = "";
  const firstPinned = pinnedGames[0] || null;
  teacherCard.appendChild(createHubIconCanvas("pin", 22));
  const tCopy = document.createElement("div");
  tCopy.className = "pick-slot-copy";
  const tKicker = document.createElement("span");
  tKicker.className = "pick-slot-kicker display-font";
  tKicker.textContent =
    pinnedGames.length > 1 ? `TEACHER'S PICK (+${pinnedGames.length - 1})` : "TEACHER'S PICK";
  const tTitle = document.createElement("strong");
  tTitle.className = "pick-slot-title";
  tTitle.textContent = firstPinned ? firstPinned.title : "All Stages";
  tCopy.append(tKicker, tTitle);

  const tBtn = document.createElement("button");
  tBtn.type = "button";
  tBtn.className = "btn-cyan mini-btn pick-slot-btn display-font";
  tBtn.textContent = firstPinned ? "PLAY" : "BROWSE";
  tBtn.addEventListener("pointerenter", () => audio.play("hover"));
  tBtn.addEventListener("click", () => {
    if (firstPinned) {
      launchSpotlightGame(firstPinned);
    } else {
      window.location.assign("/english");
    }
  });
  teacherCard.append(tCopy, tBtn);
}

/* =========================================================
   CATEGORIZED MEGA SHOP (COLLECTIBLES + HOUSE FURNITURE)
   (Cosmetics & 32-Bit Backgrounds are exclusively in Profile!)
   ========================================================= */
function renderShop() {
  const allCatalogItems = [
    ...state.shopItems.map((i) => ({ ...i, category: getItemCategory(i) })),
    ...state.furnitureItems.map((i) => ({ ...i, category: "furniture" })),
    ...state.fishingRods.map((r) => ({ ...r, category: "fishing", slot: "fishing_rod", tier: r.rodTier })),
    ...state.noteStyleItems.map((n) => ({ ...n, category: "note_styles", slot: "note_style" }))
  ];

  const catBar = document.getElementById("shopSlotBar");
  catBar.innerHTML = "";
  const categories = state.shopCategories.length
    ? state.shopCategories
    : [
        { id: "all", label: "✨ All Items" },
        { id: "vehicles", label: "🚗 Vehicles & Rides" },
        { id: "pets", label: "🐾 Pets & Companions" },
        { id: "plushies", label: "🧸 Plushies & Toys" },
        { id: "tech", label: "📱 Tech & Gadgets" },
        { id: "trophies", label: "🏆 Trophies & Fun" },
        { id: "furniture", label: "🛋️ House & Furniture" }
      ];
  categories.forEach((cat) => {
    const count =
      cat.id === "all"
        ? allCatalogItems.length
        : allCatalogItems.filter((it) => it.category === cat.id).length;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `tab${state.activeShopCategory === cat.id ? " active" : ""}`;
    btn.textContent = `${cat.label} (${count})`;
    btn.addEventListener("click", () => {
      audio.play("click");
      state.activeShopCategory = cat.id;
      renderShop();
    });
    catBar.appendChild(btn);
  });

  const tierBar = document.getElementById("shopTierBar");
  tierBar.innerHTML = "";
  const tierOpts = [
    { id: "all", label: "All Price Tiers" },
    ...state.shopTiers.map((t) => ({ id: String(t.tier), label: `Tier ${t.tier} (${t.range})` }))
  ];
  tierOpts.forEach((opt) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `tab track-tab${String(state.activeShopTier) === opt.id ? " active" : ""}`;
    btn.textContent = opt.label;
    btn.addEventListener("click", () => {
      audio.play("click");
      state.activeShopTier = opt.id;
      renderShop();
    });
    tierBar.appendChild(btn);
  });

  const q = document.getElementById("shopSearchBox").value.trim().toLowerCase();
  const items = allCatalogItems.filter((item) => {
    if (state.activeShopCategory !== "all" && item.category !== state.activeShopCategory) return false;
    if (state.activeShopTier !== "all" && String(item.tier) !== String(state.activeShopTier)) return false;
    if (
      q &&
      !item.name.toLowerCase().includes(q) &&
      !item.desc.toLowerCase().includes(q) &&
      !(item.num && String(item.num).includes(q))
    ) {
      return false;
    }
    return true;
  });

  const grid = document.getElementById("shopGrid");
  grid.innerHTML = "";
  const userPts = state.user?.points ?? 0;

  if (items.length === 0) {
    const empty = document.createElement("div");
    empty.style.color = "var(--text-muted)";
    empty.textContent = "No shop items match that search.";
    grid.appendChild(empty);
    return;
  }

  const tierColors = Object.fromEntries(state.shopTiers.map((t) => [t.tier, t.color]));
  const tierMetaMap = Object.fromEntries(state.shopTiers.map((t) => [t.tier, t]));

  // Group filtered items by category when viewing "all" or by tier when filtering a specific category
  const groupKeys =
    state.activeShopCategory === "furniture"
      ? ["furniture"]
      : [...new Set(items.map((i) => i.tier))].sort((a, b) => a - b);

  groupKeys.forEach((groupKey) => {
    const isFurnGroup = groupKey === "furniture";
    const tierNum = isFurnGroup ? 2 : groupKey;
    const tierItems = (isFurnGroup ? items : items.filter((i) => i.tier === tierNum))
      .slice()
      .sort((a, b) => a.price - b.price || (a.num || 0) - (b.num || 0));
    const meta = isFurnGroup
      ? { name: "🛋️ House, Furniture & Smart Appliances (Place Inside Your House!)", range: "25 – 650 Coins", color: "#34d399" }
      : tierMetaMap[tierNum] || { name: `Tier ${tierNum}`, range: "", color: "#38bdf8" };

    const section = document.createElement("div");
    section.className = `shop-tier-section tier-section-${tierNum}`;

    const header = document.createElement("div");
    header.className = "shop-tier-header";
    header.style.borderColor = meta.color;

    const hTitle = document.createElement("h3");
    hTitle.className = "display-font";
    hTitle.style.color = meta.color;
    hTitle.textContent = meta.name;

    const hRange = document.createElement("span");
    hRange.className = "tier-range-chip";
    hRange.style.color = meta.color;
    hRange.textContent = `${meta.range} · ${tierItems.length} item${tierItems.length === 1 ? "" : "s"}`;

    header.append(hTitle, hRange);
    section.appendChild(header);

    const tierGrid = document.createElement("div");
    tierGrid.className =
      !isFurnGroup && tierNum >= 7
        ? "shop-tier-grid shop-grid-tier-7"
        : !isFurnGroup && tierNum === 6
          ? "shop-tier-grid shop-grid-tier-6"
          : !isFurnGroup && tierNum === 5
            ? "shop-tier-grid shop-grid-tier-5"
            : "shop-tier-grid shop-grid-standard";

    tierItems.forEach((item) => {
      const owned = state.ownedIds.includes(item.id);
      const isFurniture = item.slot === "furniture";
      const isFishingRod = item.slot === "fishing_rod";
      const isNoteStyle = item.slot === "note_style";
      const equipped =
        !isFurniture &&
        !isFishingRod &&
        ((item.slot === "vehicle" && state.user?.equipped_vehicle === item.id) ||
          (item.slot === "pet" && state.user?.equipped_pet === item.id) ||
          (item.slot === "gadget" && state.user?.equipped_gadget === item.id) ||
          (isNoteStyle && state.user?.equipped_note_style === item.id));

      const card = document.createElement("div");
      card.className = `shop-card tier-${item.tier || 1}${owned ? " owned" : ""}`;

      const top = document.createElement("div");

      const preview = document.createElement("div");
      preview.className = "sprite-preview-box";
      preview.title = "Click to inspect 32-bit live animation";
      preview.innerHTML = renderItemSprite(item.id, { name: item.name, tier: item.tier || 1 });
      preview.addEventListener("click", () => {
        audio.play(SILLY_SOUND_ITEMS.has(item.id) ? "squawk" : "hover");
        openShopInspectModal(item);
      });

      const badgeRow = document.createElement("div");
      badgeRow.className = "card-badges";
      badgeRow.style.marginTop = "10px";

      const tierTag = document.createElement("span");
      tierTag.className = "tier-pill";
      tierTag.style.color = isFurniture ? "#34d399" : isFishingRod ? "#38bdf8" : isNoteStyle ? "#fef08a" : tierColors[item.tier] || "#38bdf8";
      tierTag.textContent = isFurniture
        ? "🛋️ HOUSE ITEM"
        : isFishingRod
          ? `🎣 ROD · TIER ${item.rodTier}`
          : isNoteStyle
            ? `PINBOARD SKIN · TIER ${item.tier}`
            : item.tier >= 7
              ? `#${item.num} · MYTHICAL TIER 7`
              : `#${item.num} · TIER ${item.tier}`;

      const catTag = document.createElement("span");
      catTag.className = "tag track";
      catTag.textContent = CATEGORY_LABELS[item.category] || SLOT_LABELS[item.slot] || item.slot.toUpperCase();

      badgeRow.append(tierTag, catTag);

      // Tier 5-7 Limited Stock / Sold Out Indicator
      const stockInfo = item.limitedStock
        ? state.limitedStock[item.id] || { total: item.limitedStock, remaining: item.limitedStock, soldOut: false }
        : null;
      if (stockInfo) {
        const stockTag = document.createElement("span");
        stockTag.className = `stock-pill${stockInfo.soldOut ? " sold-out" : stockInfo.remaining <= 2 ? " ultra-low" : ""}`;
        stockTag.textContent = stockInfo.soldOut
          ? "🚫 SOLD OUT"
          : `🔥 ${stockInfo.remaining}/${stockInfo.total} LEFT`;
        badgeRow.appendChild(stockTag);
      }

      const name = document.createElement("h3");
      name.className = "shop-item-name";
      name.textContent = item.name;

      const desc = document.createElement("p");
      desc.className = "shop-item-desc";
      desc.textContent = item.desc;

      top.append(preview, badgeRow, name, desc);

      const actionBtn = document.createElement("button");
      actionBtn.type = "button";
      if (!owned) {
        if (stockInfo && stockInfo.soldOut) {
          actionBtn.className = "btn-red";
          actionBtn.textContent = "🚫 SOLD OUT";
          actionBtn.disabled = true;
        } else {
          actionBtn.className = "btn-gold";
          actionBtn.textContent = `Buy · 🪙 ${item.price.toLocaleString()}`;
          actionBtn.disabled = userPts < item.price;
          actionBtn.addEventListener("click", () => buyItem(item.id));
        }
      } else if (isFurniture) {
        actionBtn.className = "btn-green";
        actionBtn.textContent = "✓ Owned · Place in City House ▸";
        actionBtn.addEventListener("click", () => {
          audio.play("click");
          switchView("city");
        });
      } else if (isFishingRod) {
        actionBtn.className = "btn-green";
        actionBtn.textContent = "✓ Owned · Fish in Fishing Zone ▸";
        actionBtn.addEventListener("click", () => {
          audio.play("click");
          switchView("fishing");
        });
      } else if (isNoteStyle) {
        if (equipped) {
          actionBtn.className = "btn-green";
          actionBtn.textContent = "Equipped on Pinboard (Reset)";
          actionBtn.addEventListener("click", () => equipItem({ slot: "note_style", itemId: null }));
        } else {
          actionBtn.className = "btn-ghost";
          actionBtn.textContent = "Use on Pinboard";
          actionBtn.addEventListener("click", () => equipItem({ itemId: item.id }));
        }
      } else if (equipped) {
        actionBtn.className = "btn-green";
        actionBtn.textContent = "✓ On Profile (Remove)";
        actionBtn.addEventListener("click", () => equipItem({ slot: item.slot, itemId: null }));
      } else {
        actionBtn.className = "btn-ghost";
        actionBtn.textContent = "Display on Profile";
        actionBtn.addEventListener("click", () => equipItem({ itemId: item.id }));
      }

      card.append(top, actionBtn);
      tierGrid.appendChild(card);
    });

    section.appendChild(tierGrid);
    grid.appendChild(section);
  });
}

let _inspectAnimHandle = null;

function closeShopInspectModal() {
  if (_inspectAnimHandle) {
    _inspectAnimHandle.stop();
    _inspectAnimHandle = null;
  }
  const modal = document.getElementById("shopInspectModal");
  if (modal) modal.classList.add("hidden");
}

function openShopInspectModal(item) {
  const modal = document.getElementById("shopInspectModal");
  const titleEl = document.getElementById("shopInspectTitle");
  const metaEl = document.getElementById("shopInspectMeta");
  const descEl = document.getElementById("shopInspectDesc");
  const canvasEl = document.getElementById("shopInspectCanvas");
  const gifEl = document.getElementById("shopInspectGif");
  const actionBtn = document.getElementById("shopInspectActionBtn");
  if (!modal || !canvasEl || !item) return;

  if (_inspectAnimHandle) {
    _inspectAnimHandle.stop();
    _inspectAnimHandle = null;
  }

  titleEl.textContent = item.name;
  const catLabel = CATEGORY_LABELS[item.category] || SLOT_LABELS[item.slot] || String(item.slot || "").toUpperCase();
  const stockInfo = item.limitedStock
    ? state.limitedStock[item.id] || { total: item.limitedStock, remaining: item.limitedStock, soldOut: false }
    : null;
  const stockText = stockInfo
    ? stockInfo.soldOut
      ? " · SOLD OUT"
      : ` · ${stockInfo.remaining}/${stockInfo.total} Left`
    : "";
  metaEl.textContent = `Tier ${item.tier || 1} · ${catLabel} · ${Number(item.price || 0).toLocaleString()} Coins${stockText}`;
  descEl.textContent = item.desc || "";

  const isFurn = item.slot === "furniture" || String(item.id).startsWith("furn_");
  const isNoteStyle = item.slot === "note_style";
  const isPoke = ShopSprites.isPokemon(item.id);
  if (isNoteStyle) {
    gifEl.classList.add("hidden");
    canvasEl.classList.remove("hidden");
    renderNoteStylePreviewCanvas(item.id, canvasEl, { width: 240, height: 240 });
  } else if (isPoke && RASTER_ITEMS[item.id]?.src) {
    canvasEl.classList.add("hidden");
    gifEl.classList.remove("hidden");
    gifEl.src = RASTER_ITEMS[item.id].src;
    gifEl.alt = item.name;
  } else if (isFurn) {
    canvasEl.classList.add("hidden");
    gifEl.classList.remove("hidden");
    gifEl.src = getFurnitureDataUrl(item.id, 180);
    gifEl.alt = item.name;
  } else {
    gifEl.classList.add("hidden");
    canvasEl.classList.remove("hidden");
    _inspectAnimHandle = ShopSprites.renderToCanvas(item.id, canvasEl, true, { tier: item.tier || 1 });
  }

  const owned = state.ownedIds.includes(item.id);
  const isFishingRod = item.slot === "fishing_rod";
  const equipped =
    !isFurn &&
    !isFishingRod &&
    ((item.slot === "vehicle" && state.user?.equipped_vehicle === item.id) ||
      (item.slot === "pet" && state.user?.equipped_pet === item.id) ||
      (item.slot === "gadget" && state.user?.equipped_gadget === item.id) ||
      (isNoteStyle && state.user?.equipped_note_style === item.id));
  const userPts = state.user?.points ?? 0;

  const newBtn = actionBtn.cloneNode(true);
  actionBtn.parentNode.replaceChild(newBtn, actionBtn);
  newBtn.disabled = false;
  if (!owned) {
    if (stockInfo && stockInfo.soldOut) {
      newBtn.className = "btn-red";
      newBtn.textContent = "SOLD OUT";
      newBtn.disabled = true;
    } else {
      newBtn.className = "btn-gold";
      newBtn.textContent = `Buy · ${item.price.toLocaleString()} Coins`;
      newBtn.disabled = userPts < item.price;
      newBtn.addEventListener("click", async () => {
        await buyItem(item.id);
        closeShopInspectModal();
      });
    }
  } else if (isFurn) {
    newBtn.className = "btn-green";
    newBtn.textContent = "Owned · Open 2.5D POH";
    newBtn.addEventListener("click", () => {
      closeShopInspectModal();
      switchView("poh");
    });
  } else if (isFishingRod) {
    newBtn.className = "btn-green";
    newBtn.textContent = "Owned · Open Fishing Zone";
    newBtn.addEventListener("click", () => {
      closeShopInspectModal();
      switchView("fishing");
    });
  } else if (isNoteStyle) {
    if (equipped) {
      newBtn.className = "btn-green";
      newBtn.textContent = "Equipped on Pinboard (Reset)";
      newBtn.addEventListener("click", async () => {
        await equipItem({ slot: "note_style", itemId: null });
        closeShopInspectModal();
      });
    } else {
      newBtn.className = "btn-ghost";
      newBtn.textContent = "Use on Pinboard";
      newBtn.addEventListener("click", async () => {
        await equipItem({ itemId: item.id });
        closeShopInspectModal();
      });
    }
  } else if (equipped) {
    newBtn.className = "btn-green";
    newBtn.textContent = "On Profile (Remove)";
    newBtn.addEventListener("click", async () => {
      await equipItem({ slot: item.slot, itemId: null });
      closeShopInspectModal();
    });
  } else {
    newBtn.className = "btn-ghost";
    newBtn.textContent = "Display on Profile";
    newBtn.addEventListener("click", async () => {
      await equipItem({ itemId: item.id });
      closeShopInspectModal();
    });
  }

  modal.classList.remove("hidden");
}

document.getElementById("shopInspectCloseBtn")?.addEventListener("click", closeShopInspectModal);
document.getElementById("shopInspectModal")?.addEventListener("click", (e) => {
  if (e.target.id === "shopInspectModal") closeShopInspectModal();
});

async function buyItem(itemId) {
  audio.play("click");
  const res = await fetch("/api/shop/buy", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ itemId })
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    audio.play("error");
    if (data?.limitedStock) {
      state.limitedStock = data.limitedStock;
      if (state.activeView === "profile") renderProfileShowroom();
      if (state.activeView === "shop") renderShop();
    }
    showBanner(data.error || "Could not purchase item.");
    return;
  }
  audio.play("coin");
  state.user.points = data.points;
  state.ownedIds = data.ownedIds;
  if (data.limitedStock) state.limitedStock = data.limitedStock;
  Object.assign(state.user, data.equipped);
  state.previewLook = null;
  state.previewBackground = null;
  renderWelcomeHud();
  if (state.activeView === "shop") renderShop();
  if (state.activeView === "profile") {
    state.viewingProfile = buildOwnProfileView();
    renderProfileShowroom({ triggerSparkle: true });
  }
  showBanner(`🎉 Purchased & equipped "${data.purchased.name}"!`);
}

async function equipItem({ itemId = null, slot = null }) {
  audio.play("click");
  const res = await fetch("/api/shop/equip", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ itemId, slot })
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    audio.play("error");
    showBanner(data.error || "Could not update profile display.");
    return;
  }
  Object.assign(state.user, data.equipped);
  state.previewLook = null;
  state.previewBackground = null;
  renderWelcomeHud();
  if (state.activeView === "shop") renderShop();
  if (state.activeView === "profile") {
    state.viewingProfile = buildOwnProfileView();
    renderProfileShowroom({ triggerSparkle: true });
  }
}

/* =========================================================
   STUDENT PROFILE BIG WIDE PANORAMA, STYLE STUDIO & BACKGROUNDS
   ========================================================= */
function buildOwnProfileView() {
  const u = state.user;
  return {
    display_name: u.display_name || u.login_id || "Player",
    class: u.class || "Staff",
    class_number: u.class_number,
    gender: u.gender || "girl",
    equipped_vehicle: u.equipped_vehicle || null,
    equipped_pet: u.equipped_pet || null,
    equipped_gadget: u.equipped_gadget || null,
    equipped_hair: u.equipped_hair || "hair_classic",
    equipped_head: u.equipped_head || "head_none",
    equipped_torso: u.equipped_torso || "torso_tee_arcade",
    equipped_legs: u.equipped_legs || "legs_uniform_shorts",
    equipped_shoes: u.equipped_shoes || "shoes_school_classic",
    equipped_waist: u.equipped_waist || "waist_none",
    equipped_outfit: u.equipped_outfit || "outfit_uniform",
    equipped_gloves: u.equipped_gloves || "gloves_none",
    equipped_neck: u.equipped_neck || "neck_none",
    equipped_eyewear: u.equipped_eyewear || "eye_none",
    equipped_facewear: u.equipped_facewear || "face_none",
    equipped_rings: u.equipped_rings || "ring_none",
    equipped_accessory: u.equipped_accessory || "cape_none",
    equipped_handheld: u.equipped_handheld || "hand_none",
    equipped_shoulder: u.equipped_shoulder || "shoulder_none",
    equipped_aura: u.equipped_aura || "aura_none",
    equipped_background: u.equipped_background || "bg_slsj_school",
    wardrobe_styles: u.wardrobe_styles || {},
    ownedIds: state.ownedIds || [],
    hasEmperorCrown: Boolean(u.hasEmperorCrown),
    fishDisplay: state.fishDisplay || {
      totalSpecies: 70,
      uniqueCount: 0,
      totalCaught: 0,
      trophyScore: 0,
      byLocation: {},
      rarityCounts: {},
      trophies: [],
      catches: []
    },
    safariDex: state.safariDex || {
      totalSpecies: 275,
      uniqueCount: 0,
      totalCaught: 0,
      shinyCount: 0,
      byBiome: {},
      entries: []
    },
    isSelf: true,
    readOnly: false
  };
}

function findWardrobeItem(id) {
  return state.wardrobeItems.find((item) => item.id === id) || null;
}

function findBackgroundItem(id) {
  return state.backgroundItems.find((item) => item.id === id) || null;
}

function spawnFloatingHeart(parentEl, emoji = "✨") {
  const pop = document.createElement("span");
  pop.className = "scene-float-pop";
  pop.textContent = emoji;
  parentEl.appendChild(pop);
  setTimeout(() => pop.remove(), 900);
}

function makeSceneEntitySprite(item, emptyIcon, emptyLabel, onEmptyClick) {
  const wrap = document.createElement("div");
  wrap.className = "scene-sprite-inner";

  if (item) {
    if (item._safariUrls) {
      const img = document.createElement("img");
      img.alt = item.name;
      img.className = "scene-img-anim";
      img.decoding = "async";
      img.onerror = () => {
        img.onerror = null;
        img.src = item._safariUrls.fallbackPngUrl;
      };
      img.src = item._safariUrls.animUrl;
      wrap.appendChild(img);
    } else {
      const entry = RASTER_ITEMS[item.id];
      const resolvedSrc = ShopSprites.shouldUseCanvasSprite(item.id)
        ? ShopSprites.getDataUrl(item.id)
        : entry?.src || ShopSprites.getDataUrl(item.id);
      if (resolvedSrc) {
        const img = document.createElement("img");
        img.src = resolvedSrc;
        img.alt = item.name;
        img.className = !ShopSprites.shouldUseCanvasSprite(item.id) && entry?.kind === "sprite-anim"
          ? "scene-img-anim"
          : "scene-img-pixel";
        img.decoding = "async";
        wrap.appendChild(img);
      }
    }
    const tip = document.createElement("div");
    tip.className = "scene-entity-tooltip";
    tip.innerHTML = `<strong>${item.name.replace(/</g, "&lt;")}</strong><span>${item.desc.replace(/</g, "&lt;")}</span>`;
    wrap.appendChild(tip);
  } else {
    const empty = document.createElement("div");
    empty.className = "scene-empty-pad";
    empty.innerHTML = `<span class="scene-empty-icon">${emptyIcon}</span><span class="scene-empty-text">${emptyLabel}</span>`;
    if (onEmptyClick) {
      empty.classList.add("clickable");
      empty.addEventListener("click", onEmptyClick);
    }
    wrap.appendChild(empty);
  }
  return wrap;
}

async function openStudentProfile(targetClass, targetNumber) {
  audio.play("portal");
  const params = new URLSearchParams({ class: String(targetClass || ""), num: String(targetNumber ?? "") });
  const res = await fetch(`/api/profile?${params.toString()}`, { credentials: "same-origin", cache: "no-store" });
  const data = await res.json();
  if (!res.ok || !data.ok || !data.profile) {
    audio.play("error");
    showBanner(data?.error || "Could not load student profile.");
    return;
  }
  state.previewLook = null;
  state.previewBackground = null;
  state.viewingProfile = data.profile;
  switchView("profile", { keepViewingProfile: true });
}

function renderProfileShowroom(opts = {}) {
  const root = document.getElementById("profileShowroomRoot");
  root.innerHTML = "";
  const p = state.viewingProfile || buildOwnProfileView();

  const vehicleItem = findShopItem(p.equipped_vehicle);
  const petItem = resolvePetDisplayItem(p.equipped_pet);
  const gadgetItem = findShopItem(p.equipped_gadget);

  const activeHair = (!p.readOnly && state.previewLook?.hair) || p.equipped_hair || "hair_classic";
  const activeHead = (!p.readOnly && state.previewLook?.head) || p.equipped_head || "head_none";
  const activeTorso = (!p.readOnly && state.previewLook?.torso) || p.equipped_torso || "torso_tee_arcade";
  const activeLegs = (!p.readOnly && state.previewLook?.legs) || p.equipped_legs || "legs_uniform_shorts";
  const activeShoes = (!p.readOnly && state.previewLook?.shoes) || p.equipped_shoes || "shoes_school_classic";
  const activeWaist = (!p.readOnly && state.previewLook?.waist) || p.equipped_waist || "waist_none";
  const activeOutfit = (!p.readOnly && state.previewLook?.outfit) || p.equipped_outfit || "outfit_uniform";
  const activeGloves = (!p.readOnly && state.previewLook?.gloves) || p.equipped_gloves || "gloves_none";
  const activeNeck = (!p.readOnly && state.previewLook?.neck) || p.equipped_neck || "neck_none";
  const activeEyewear = (!p.readOnly && state.previewLook?.eyewear) || p.equipped_eyewear || "eye_none";
  const activeFacewear = (!p.readOnly && state.previewLook?.facewear) || p.equipped_facewear || "face_none";
  const activeRings = (!p.readOnly && state.previewLook?.rings) || p.equipped_rings || "ring_none";
  const activeAccessory = (!p.readOnly && state.previewLook?.accessory) || p.equipped_accessory || "cape_none";
  const activeHandheld = (!p.readOnly && state.previewLook?.handheld) || p.equipped_handheld || "hand_none";
  const activeShoulder = (!p.readOnly && state.previewLook?.shoulder) || p.equipped_shoulder || "shoulder_none";
  const activeAura = (!p.readOnly && state.previewLook?.aura) || p.equipped_aura || "aura_none";
  const activeBackground = (!p.readOnly && state.previewBackground) || p.equipped_background || "bg_slsj_school";
  const activeBgObj = findBackgroundItem(activeBackground);

  // Privacy-safe header: strictly display_name, class, class_number only!
  const topBar = document.createElement("div");
  topBar.className = "profile-top-bar";

  const idCard = document.createElement("div");
  idCard.className = "profile-identity-card";

  const profAvatar = document.createElement("div");
  profAvatar.className = `avatar-box ${p.hasEmperorCrown ? "frame-gold" : "frame-neon"}`;
  profAvatar.style.width = "48px";
  profAvatar.style.height = "48px";
  profAvatar.innerHTML = renderMiniAvatar(p.gender || "girl", Boolean(p.hasEmperorCrown), {
    hair: activeHair,
    head: activeHead,
    torso: activeTorso,
    legs: activeLegs,
    shoes: activeShoes,
    waist: activeWaist,
    outfit: activeOutfit,
    gloves: activeGloves,
    neck: activeNeck,
    eyewear: activeEyewear,
    facewear: activeFacewear,
    rings: activeRings,
    accessory: activeAccessory,
    handheld: activeHandheld,
    shoulder: activeShoulder,
    aura: activeAura,
    equipped_pet: p.equipped_pet,
    wardrobe_styles: p.wardrobe_styles || {}
  });
  idCard.appendChild(profAvatar);

  const idPill = document.createElement("div");
  idPill.className = "profile-id-pill";
  const numText = p.class_number != null && String(p.class_number).trim() !== "" ? ` · No. ${p.class_number}` : "";
  idPill.textContent = `${p.hasEmperorCrown ? "👑 " : ""}${p.display_name} — ${p.class || "Staff"}${numText}`;
  idCard.appendChild(idPill);

  if (p.readOnly) {
    const roBadge = document.createElement("span");
    roBadge.className = "readonly-pill display-font";
    roBadge.textContent = "👁️ READ-ONLY VISIT";
    idCard.appendChild(roBadge);
  }

  const actions = document.createElement("div");
  actions.style.display = "flex";
  actions.style.gap = "8px";
  actions.style.flexWrap = "wrap";

  if (p.readOnly) {
    const backBtn = document.createElement("button");
    backBtn.type = "button";
    backBtn.className = "btn-ghost";
    backBtn.textContent = "← Back to My Profile";
    backBtn.addEventListener("click", () => {
      audio.play("click");
      state.previewLook = null;
      state.viewingProfile = buildOwnProfileView();
      renderProfileShowroom();
    });
    actions.appendChild(backBtn);
  } else {
    const shopBtn = document.createElement("button");
    shopBtn.type = "button";
    shopBtn.className = "btn-gold";
    shopBtn.textContent = "🛒 Visit Mega Shop";
    shopBtn.addEventListener("click", () => {
      audio.play("click");
      switchView("shop");
    });
    actions.appendChild(shopBtn);
  }

  const browseBtn = document.createElement("button");
  browseBtn.type = "button";
  browseBtn.className = "btn-ghost";
  browseBtn.textContent = "👥 Visit Classmates";
  browseBtn.addEventListener("click", () => {
    audio.play("click");
    switchView("classmates");
  });
  actions.appendChild(browseBtn);

  topBar.append(idCard, actions);
  root.appendChild(topBar);

  // =========================================================================
  // BIG WIDE 32-BIT PANORAMIC SHOWROOM PICTURE (Student + Car + Pet + Display)
  // =========================================================================
  const frame = document.createElement("div");
  frame.className = `wide-showroom-frame${p.hasEmperorCrown ? " emperor-mode" : ""}`;

  // 32-bit animated panoramic canvas backdrop
  const panoramaCanvas = createPanoramaCanvas({
    backgroundId: activeBackground,
    hasEmperorCrown: p.hasEmperorCrown
  });
  frame.appendChild(panoramaCanvas);

  // Top floating HUD inside the wide picture
  const hudTop = document.createElement("div");
  hudTop.className = "panorama-hud-top";

  const bannerTag = document.createElement("div");
  bannerTag.className = "panorama-sign pixel-font";
  bannerTag.textContent = p.hasEmperorCrown
    ? `👑 ${p.display_name.toUpperCase()}'S EMPEROR SHOWROOM`
    : `✦ ${p.display_name.toUpperCase()}'S SHOWROOM`;

  const themeControls = document.createElement("div");
  themeControls.className = "panorama-controls";

  const bgBadge = document.createElement("span");
  bgBadge.className = "scene-chip-btn active";
  bgBadge.style.cursor = p.readOnly ? "default" : "pointer";
  bgBadge.textContent = `🖼️ ${activeBgObj ? activeBgObj.name : "SLSJ School"}`;
  if (!p.readOnly) {
    bgBadge.title = "Click to switch or buy 32-bit backgrounds";
    bgBadge.addEventListener("click", () => {
      audio.play("click");
      state.profileTab = "backgrounds";
      renderProfileShowroom();
    });
  }
  themeControls.appendChild(bgBadge);

  const poseBtn = document.createElement("button");
  poseBtn.type = "button";
  poseBtn.className = "scene-chip-btn pose-btn";
  poseBtn.textContent = "⚡ Jump!";
  themeControls.appendChild(poseBtn);

  hudTop.append(bannerTag, themeControls);
  frame.appendChild(hudTop);

  // Interactive Entities Standing Inside the Wide Picture
  const stageLayer = document.createElement("div");
  stageLayer.className = "panorama-entities-layer";

  // 1. Left: Car / Vehicle / Base on Neon Turntable
  const vehicleEnt = document.createElement("div");
  vehicleEnt.className = "scene-entity entity-vehicle";
  vehicleEnt.appendChild(
    makeSceneEntitySprite(
      vehicleItem,
      "🚗",
      p.readOnly ? "No Ride Parked" : "Park a Ride",
      !p.readOnly ? () => { audio.play("click"); switchView("shop"); } : null
    )
  );
  if (vehicleItem) {
    vehicleEnt.addEventListener("click", () => {
      audio.play("portal");
      spawnFloatingHeart(vehicleEnt, "💨");
    });
  }

  // 2. Center: Live 32-Bit Animated Student Sprite
  const studentEnt = document.createElement("div");
  studentEnt.className = "scene-entity entity-student";
  const studentCanvas = createAnimatedStudentCanvas({
    gender: p.gender || "girl",
    hair: activeHair,
    head: activeHead,
    torso: activeTorso,
    legs: activeLegs,
    shoes: activeShoes,
    waist: activeWaist,
    outfit: activeOutfit,
    gloves: activeGloves,
    neck: activeNeck,
    eyewear: activeEyewear,
    facewear: activeFacewear,
    rings: activeRings,
    accessory: activeAccessory,
    handheld: activeHandheld,
    shoulder: activeShoulder,
    aura: activeAura,
    wardrobeStyles: p.wardrobe_styles || state.user?.wardrobe_styles || {},
    hasEmperorCrown: p.hasEmperorCrown,
    scale: 2
  });
  if (opts.triggerSparkle) {
    studentCanvas._studentCtrl.triggerAction("sparkle");
  }
  studentEnt.appendChild(studentCanvas);

  const studentPlaque = document.createElement("div");
  studentPlaque.className = "student-floor-plaque display-font";
  studentPlaque.textContent = `${p.display_name} · ${p.class || "Staff"}${p.class_number != null && String(p.class_number).trim() !== "" ? ` #${p.class_number}` : ""}`;
  studentEnt.appendChild(studentPlaque);

  const doJump = () => {
    audio.play("coin");
    studentCanvas._studentCtrl.triggerAction("jump");
    spawnFloatingHeart(studentEnt, "⭐");
  };
  studentEnt.addEventListener("click", doJump);
  poseBtn.addEventListener("click", doJump);

  // 3. Right-Center: Companion Pet standing beside the student
  const petEnt = document.createElement("div");
  petEnt.className = "scene-entity entity-pet";
  petEnt.appendChild(
    makeSceneEntitySprite(
      petItem,
      "🐾",
      p.readOnly ? "No Pet Yet" : "Adopt a Pet",
      !p.readOnly ? () => { audio.play("click"); switchView("shop"); } : null
    )
  );
  if (petItem) {
    petEnt.addEventListener("click", () => {
      audio.play(SILLY_SOUND_ITEMS.has(petItem.id) ? "squawk" : "coin");
      spawnFloatingHeart(petEnt, "❤️");
    });
  }

  // 4. Far Right: Display Case Item inside the glass pedestal
  const displayEnt = document.createElement("div");
  displayEnt.className = "scene-entity entity-display";
  displayEnt.appendChild(
    makeSceneEntitySprite(
      gadgetItem,
      "🏆",
      p.readOnly ? "Display Empty" : "Add Display",
      !p.readOnly ? () => { audio.play("click"); switchView("shop"); } : null
    )
  );
  if (gadgetItem) {
    displayEnt.addEventListener("click", () => {
      audio.play(SILLY_SOUND_ITEMS.has(gadgetItem.id) ? "squawk" : "coin");
      spawnFloatingHeart(displayEnt, "✨");
    });
  }

  stageLayer.append(vehicleEnt, studentEnt, petEnt, displayEnt);
  frame.appendChild(stageLayer);

  // Bottom Legend Bar inside the Wide Picture
  const hudBottom = document.createElement("div");
  hudBottom.className = "panorama-hud-bottom";

  const legendItems = [
    `🚗 ${vehicleItem ? vehicleItem.name : "Empty Garage"}`,
    `🐾 ${petItem ? petItem.name : "No Companion"}`,
    `🏆 ${gadgetItem ? gadgetItem.name : "Empty Display"}`
  ];
  const legendSpan = document.createElement("div");
  legendSpan.className = "panorama-legend-pills";
  legendItems.forEach((txt) => {
    const pill = document.createElement("span");
    pill.className = "panorama-legend-pill";
    pill.textContent = txt;
    legendSpan.appendChild(pill);
  });
  hudBottom.appendChild(legendSpan);

  // If user is trying on an unowned wardrobe item or background, show live preview bar!
  if (!p.readOnly && (state.previewLook || state.previewBackground)) {
    const previewBar = document.createElement("div");
    previewBar.className = "preview-tryon-bar";
    const previewItem = state.previewBackground
      ? findBackgroundItem(state.previewBackground)
      : findWardrobeItem(state.previewLook?.itemId);
    const stockInfo = previewItem?.limitedStock ? state.limitedStock[previewItem.id] : null;
    const isSoldOut = Boolean(stockInfo && stockInfo.remaining <= 0);
    const label = document.createElement("span");
    label.textContent = `👁️ Previewing: ${previewItem ? previewItem.name : "Style"}`;
    const cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "mini-btn btn-ghost";
    cancelBtn.textContent = "Reset";
    cancelBtn.addEventListener("click", () => {
      audio.play("click");
      state.previewLook = null;
      state.previewBackground = null;
      renderProfileShowroom();
    });
    previewBar.append(label, cancelBtn);
    if (previewItem && !previewItem.isDefault && !state.ownedIds.includes(previewItem.id)) {
      const buyNowBtn = document.createElement("button");
      buyNowBtn.type = "button";
      buyNowBtn.className = isSoldOut ? "mini-btn btn-red" : "mini-btn btn-gold";
      buyNowBtn.textContent = isSoldOut ? "SOLD OUT" : `Buy · 🪙 ${previewItem.price.toLocaleString()}`;
      buyNowBtn.disabled = isSoldOut || (state.user?.points ?? 0) < previewItem.price;
      buyNowBtn.addEventListener("click", () => buyItem(previewItem.id));
      previewBar.appendChild(buyNowBtn);
    }
    hudBottom.appendChild(previewBar);
  }

  frame.appendChild(hudBottom);
  root.appendChild(frame);

  // =========================================================================
  // BELOW THE WIDE PICTURE: STYLE STUDIO, 32-BIT BACKGROUNDS & COLLECTION
  // =========================================================================
  const ownedShopItems = (p.ownedIds || []).map((id) => findShopItem(id)).filter(Boolean);
  const ownedShopPets = ownedShopItems.filter((it) => it.slot === "pet");
  const safariDisp = p.safariDex || {
    totalSpecies: 275,
    uniqueCount: 0,
    totalCaught: 0,
    shinyCount: 0,
    entries: []
  };
  const mountSafariPokedex = () =>
    renderProfileSafariPokedexSection({
      root,
      profile: p,
      ownedShopPets,
      getShopPetSpriteUrl: (petId) => ShopSprites.getDataUrl(petId) || RASTER_ITEMS[petId]?.src || "",
      onEquipPet: (tokenOrNull) => equipItem(tokenOrNull ? { itemId: tokenOrNull } : { slot: "pet", itemId: null }),
      onAddMenagerie: (token) => addPokemonToMenagerie(token, { stayInSafari: false }),
      onEnterSafari: () => openSafariZone()
    });
  const fishDisp = p.fishDisplay || {
    totalSpecies: 70,
    uniqueCount: 0,
    totalCaught: 0,
    trophyScore: 0,
    byLocation: {},
    catches: []
  };

  if (!p.readOnly) {
    const tabRow = document.createElement("div");
    tabRow.className = "profile-section-tabs";

    const btnWardrobe = document.createElement("button");
    btnWardrobe.type = "button";
    btnWardrobe.className = `tab${state.profileTab === "wardrobe" ? " active" : ""}`;
    btnWardrobe.textContent = `👕 Style Studio (${state.wardrobeItems.length})`;
    btnWardrobe.addEventListener("click", () => {
      audio.play("click");
      state.profileTab = "wardrobe";
      renderProfileShowroom();
    });

    const xmasStock = state.limitedStock.bg_christmas_limited;
    const xmasTag = xmasStock
      ? xmasStock.remaining > 0
        ? ` · 🎄 ${xmasStock.remaining}/15 LEFT`
        : " · 🎄 SOLD OUT"
      : "";
    const btnBackgrounds = document.createElement("button");
    btnBackgrounds.type = "button";
    btnBackgrounds.className = `tab${state.profileTab === "backgrounds" ? " active" : ""}`;
    btnBackgrounds.textContent = `🖼️ 32-Bit Backgrounds (${state.backgroundItems.length})${xmasTag}`;
    btnBackgrounds.addEventListener("click", () => {
      audio.play("click");
      state.profileTab = "backgrounds";
      renderProfileShowroom();
    });

    const btnCollection = document.createElement("button");
    btnCollection.type = "button";
    btnCollection.className = `tab${state.profileTab === "collection" ? " active" : ""}`;
    btnCollection.textContent = `📦 My Collection (${ownedShopItems.length}/${state.shopItems.length})`;
    btnCollection.addEventListener("click", () => {
      audio.play("click");
      state.profileTab = "collection";
      renderProfileShowroom();
    });

    const btnPokedex = document.createElement("button");
    btnPokedex.type = "button";
    btnPokedex.className = `tab${state.profileTab === "pokedex" ? " active" : ""}`;
    btnPokedex.style.display = "inline-flex";
    btnPokedex.style.alignItems = "center";
    btnPokedex.style.gap = "6px";
    btnPokedex.append(
      createSafariIconCanvas("dex", 1),
      document.createTextNode(`Safari Pokedex (${safariDisp.uniqueCount || 0}/${safariDisp.totalSpecies || 275})`)
    );
    btnPokedex.addEventListener("click", () => {
      audio.play("click");
      state.profileTab = "pokedex";
      renderProfileShowroom();
    });

    const btnFish = document.createElement("button");
    btnFish.type = "button";
    btnFish.className = `tab${state.profileTab === "fish" ? " active" : ""}`;
    btnFish.textContent = `🐟 Fish Display (${fishDisp.uniqueCount}/70)`;
    btnFish.addEventListener("click", () => {
      audio.play("click");
      state.profileTab = "fish";
      renderProfileShowroom();
    });

    tabRow.append(btnWardrobe, btnBackgrounds, btnCollection, btnPokedex, btnFish);
    root.appendChild(tabRow);
  }

  if (!p.readOnly && state.profileTab === "pokedex") {
    mountSafariPokedex();
    return;
  }

  if (!p.readOnly && state.profileTab === "wardrobe") {
    renderWardrobeStudio(root, p, {
      hair: activeHair,
      head: activeHead,
      torso: activeTorso,
      legs: activeLegs,
      shoes: activeShoes,
      waist: activeWaist,
      outfit: activeOutfit,
      gloves: activeGloves,
      neck: activeNeck,
      eyewear: activeEyewear,
      facewear: activeFacewear,
      rings: activeRings,
      accessory: activeAccessory,
      handheld: activeHandheld,
      shoulder: activeShoulder,
      aura: activeAura
    });
    return;
  }

  if (!p.readOnly && state.profileTab === "backgrounds") {
    renderBackgroundsStudio(root, p);
    return;
  }

  if (!p.readOnly && state.profileTab === "fish") {
    renderProfileFishDisplay(root, p, { compactPreview: false });
    return;
  }

  // On read-only classmate profiles, display their Public Caught-Only Safari Pokedex Showcase & Fish Display!
  if (p.readOnly) {
    mountSafariPokedex();
    renderProfileFishDisplay(root, p, { compactPreview: false });
  }

  // Showroom Collection Shelf (own collection tab or read-only classmate view)
  const shelfHeading = document.createElement("h2");
  shelfHeading.className = "section-title pixel-font";
  shelfHeading.textContent = p.readOnly
    ? `📦 ${p.display_name.toUpperCase()}'S COLLECTION (${ownedShopItems.length} / ${state.shopItems.length})`
    : `📦 MY SHOWROOM STORAGE — PICK ITEMS FOR YOUR WIDE PICTURE (${ownedShopItems.length} / ${state.shopItems.length})`;
  root.appendChild(shelfHeading);

  if (ownedShopItems.length === 0) {
    const emptyBox = document.createElement("div");
    emptyBox.className = "panel-box";
    emptyBox.style.color = "var(--text-soft)";
    emptyBox.textContent = p.readOnly
      ? "This classmate hasn't bought any collectibles yet."
      : "Finish a game to earn 15–30 coins, then visit the Mega Shop to buy your first Car, Pet, or Display!";
    root.appendChild(emptyBox);
    return;
  }

  const ownedGrid = document.createElement("div");
  ownedGrid.className = "owned-grid";

  ownedShopItems.forEach((item) => {
    const isEquipped =
      (item.slot === "vehicle" && p.equipped_vehicle === item.id) ||
      (item.slot === "pet" && p.equipped_pet === item.id) ||
      (item.slot === "gadget" && p.equipped_gadget === item.id);

    const card = document.createElement("div");
    card.className = `owned-item-card${isEquipped ? " equipped" : ""}`;

    const preview = document.createElement("div");
    preview.className = "sprite-preview-box";
    preview.innerHTML = renderItemSprite(item.id, { name: item.name, tier: item.tier });
    preview.addEventListener("click", () => audio.play(SILLY_SOUND_ITEMS.has(item.id) ? "squawk" : "hover"));

    const tag = document.createElement("span");
    tag.className = "tag track";
    tag.textContent = SLOT_LABELS[item.slot] || item.slot;

    const nm = document.createElement("div");
    nm.style.fontWeight = "900";
    nm.style.fontSize = "14px";
    nm.textContent = item.name;

    card.append(preview, tag, nm);

    if (!p.readOnly) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = isEquipped ? "btn-green mini-btn" : "btn-ghost mini-btn";
      btn.textContent = isEquipped ? "✓ In Picture (Remove)" : "Place in Picture";
      btn.addEventListener("click", () => {
        if (isEquipped) {
          equipItem({ slot: item.slot, itemId: null });
        } else {
          equipItem({ itemId: item.id });
        }
      });
      card.appendChild(btn);
    } else if (isEquipped) {
      const shown = document.createElement("span");
      shown.className = "cleared-badge";
      shown.style.fontSize = "12px";
      shown.style.fontWeight = "900";
      shown.textContent = "✓ Currently In Picture";
      card.appendChild(shown);
    }

    ownedGrid.appendChild(card);
  });

  root.appendChild(ownedGrid);
}

function renderProfileFishDisplay(root, profile, { compactPreview = false } = {}) {
  const fishDisp = profile.fishDisplay || {
    totalSpecies: 70,
    uniqueCount: 0,
    totalCaught: 0,
    trophyScore: 0,
    byLocation: {},
    catches: []
  };
  const catches = fishDisp.catches || [];

  const section = document.createElement("section");
  section.id = "profileFishDisplay";
  section.className = "fish-display-panel";

  const head = document.createElement("div");
  head.className = "fish-display-head";
  const titleWrap = document.createElement("div");
  const h2 = document.createElement("h2");
  h2.className = "section-title pixel-font";
  h2.style.margin = "0";
  h2.textContent = profile.readOnly
    ? `🐟 ${profile.display_name.toUpperCase()}'S FISH DISPLAY (${fishDisp.uniqueCount} / 70 SPECIES)`
    : `🐟 MY FISH DISPLAY TROPHY GALLERY (${fishDisp.uniqueCount} / 70 SPECIES)`;

  const statsRow = document.createElement("div");
  statsRow.className = "fish-display-stats";
  statsRow.innerHTML = `
    <span class="tag">🐟 Unique Species: <strong>${fishDisp.uniqueCount} / 70</strong></span>
    <span class="tag">🪣 Total Reeled: <strong>${fishDisp.totalCaught || 0}</strong></span>
    <span class="tag">🏆 Trophy Points: <strong>${(fishDisp.trophyScore || 0).toLocaleString()}</strong></span>
  `;
  titleWrap.append(h2, statsRow);

  const headBtns = document.createElement("div");
  headBtns.style.display = "flex";
  headBtns.style.gap = "8px";
  headBtns.style.flexWrap = "wrap";

  if (compactPreview) {
    const viewAllBtn = document.createElement("button");
    viewAllBtn.type = "button";
    viewAllBtn.className = "btn-ghost mini-btn";
    viewAllBtn.textContent = "📚 Full 70-Species Display ▸";
    viewAllBtn.addEventListener("click", () => {
      audio.play("click");
      state.profileTab = "fish";
      renderProfileShowroom();
    });
    headBtns.appendChild(viewAllBtn);
  }
  const fishFee = state.fishingConfig?.admissionCoins ?? 40;
  if (!profile.readOnly) {
    const goFishBtn = document.createElement("button");
    goFishBtn.type = "button";
    goFishBtn.className = "btn-gold mini-btn";
    goFishBtn.textContent = `🎣 Fish Now (🪙 ${fishFee} · 1.5 Min)`;
    goFishBtn.addEventListener("click", () => {
      audio.play("portal");
      switchView("fishing");
    });
    headBtns.appendChild(goFishBtn);
  }
  head.append(titleWrap, headBtns);
  section.appendChild(head);

  if (compactPreview) {
    if (catches.length === 0) {
      const empty = document.createElement("div");
      empty.className = "fish-display-empty";
      empty.textContent = `No fish caught yet! Buy a Fishing Rod in Mega Shop and enter the Fishing Zone (${fishFee} coins / 1.5 min) to fill your Fish Display!`;
      section.appendChild(empty);
    } else {
      const strip = document.createElement("div");
      strip.className = "fish-display-grid";
      catches.slice(0, 6).forEach((entry) => strip.appendChild(makeFishDisplayCard(entry, false)));
      section.appendChild(strip);
    }
    root.appendChild(section);
    return;
  }

  // Location filters + Caught / All 70 toggle
  const filterRow = document.createElement("div");
  filterRow.className = "fish-filter-bar";

  const locTabs = document.createElement("div");
  locTabs.className = "tabs";
  const allBtn = document.createElement("button");
  allBtn.type = "button";
  allBtn.className = `tab track-tab${state.activeFishLocFilter === "all" ? " active" : ""}`;
  allBtn.textContent = `All 5 Locations (${fishDisp.uniqueCount}/70)`;
  allBtn.addEventListener("click", () => {
    audio.play("click");
    state.activeFishLocFilter = "all";
    renderProfileShowroom();
  });
  locTabs.appendChild(allBtn);

  state.fishingLocations.forEach((loc) => {
    const cnt = fishDisp.byLocation?.[loc.id]?.caughtUnique || 0;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `tab track-tab${state.activeFishLocFilter === loc.id ? " active" : ""}`;
    btn.textContent = `${loc.name} (${cnt}/14)`;
    btn.addEventListener("click", () => {
      audio.play("click");
      state.activeFishLocFilter = loc.id;
      renderProfileShowroom();
    });
    locTabs.appendChild(btn);
  });

  const toggleBtn = document.createElement("button");
  toggleBtn.type = "button";
  toggleBtn.className = `tab${state.showUncaughtFish ? " active" : ""}`;
  toggleBtn.textContent = state.showUncaughtFish ? "👁️ Showing All 70 (Incl. Locked)" : "🐟 Caught Only";
  toggleBtn.addEventListener("click", () => {
    audio.play("click");
    state.showUncaughtFish = !state.showUncaughtFish;
    renderProfileShowroom();
  });

  filterRow.append(locTabs, toggleBtn);
  section.appendChild(filterRow);

  const caughtById = new Map(catches.map((c) => [c.fishId, c]));
  let displayList;
  if (state.showUncaughtFish && state.fishingFish.length > 0) {
    displayList = state.fishingFish
      .filter((f) => state.activeFishLocFilter === "all" || f.locationId === state.activeFishLocFilter)
      .map((f) => {
        const hit = caughtById.get(f.id);
        if (hit) return { ...hit, locked: false };
        const rMeta = state.fishingRarities?.[f.rarity] || {};
        const locMeta = state.fishingLocations.find((l) => l.id === f.locationId);
        return {
          fishId: f.id,
          name: f.name,
          rarity: f.rarity,
          rarityLabel: rMeta.label || f.rarity,
          rarityOrder: rMeta.order || 1,
          rarityColor: rMeta.color || "#94a3b8",
          locationId: f.locationId,
          locationName: locMeta?.name || f.locationId,
          image: f.image,
          fact: `Exclusive to ${locMeta?.name || "its secret waters"}.`,
          catchCount: 0,
          bestCm: 0,
          locked: true
        };
      });
  } else {
    displayList = catches
      .filter((c) => state.activeFishLocFilter === "all" || c.locationId === state.activeFishLocFilter)
      .map((c) => ({ ...c, locked: false }));
  }

  if (displayList.length === 0) {
    const empty = document.createElement("div");
    empty.className = "fish-display-empty";
    empty.textContent = profile.readOnly
      ? `${profile.display_name} hasn't caught any fish here yet.`
      : "No fish caught in this filter yet — grab your rod and head to the Fishing Zone!";
    section.appendChild(empty);
  } else {
    const grid = document.createElement("div");
    grid.className = "fish-display-grid";
    displayList.forEach((entry) => grid.appendChild(makeFishDisplayCard(entry, entry.locked)));
    section.appendChild(grid);
  }

  root.appendChild(section);
}

function makeFishDisplayCard(entry, locked = false) {
  const card = document.createElement("div");
  card.className = `fish-trophy-card rarity-${entry.rarity}${locked ? " locked" : ""}`;
  card.style.borderColor = locked ? "rgba(148,163,184,0.22)" : entry.rarityColor;

  const badge = document.createElement("span");
  badge.className = "fish-rarity-pill";
  badge.style.color = entry.rarityColor;
  badge.textContent = String(entry.rarityLabel || entry.rarity).toUpperCase();

  const imgWrap = document.createElement("div");
  imgWrap.className = "fish-trophy-img-wrap";
  const img = document.createElement("img");
  img.src = entry.image;
  img.alt = locked ? "Uncaught Fish" : entry.name;
  img.className = `fish-trophy-img${locked ? " silhouette" : ""}`;
  imgWrap.appendChild(img);

  const nm = document.createElement("div");
  nm.className = "fish-trophy-name";
  nm.textContent = locked ? "???" : entry.name;

  const locTag = document.createElement("div");
  locTag.className = "fish-trophy-loc";
  locTag.textContent = `📍 ${entry.locationName}`;

  const metrics = document.createElement("div");
  metrics.className = "fish-trophy-metrics";
  metrics.textContent = locked ? "Not Caught Yet" : `📏 Best: ${entry.bestCm} cm · ×${entry.catchCount}`;

  card.append(badge, imgWrap, nm, locTag, metrics);
  if (!locked && entry.fact) {
    const tip = document.createElement("p");
    tip.className = "fish-trophy-fact";
    tip.textContent = entry.fact;
    card.appendChild(tip);
  }
  return card;
}

function renderWardrobeStudio(root, profile, currentLook) {
  const shell = document.createElement("div");
  shell.className = "wardrobe-studio-shell";

  const targetSlot = state.activeWardrobeSlot || "head";
  const slotItems = state.wardrobeItems.filter((it) => it.slot === targetSlot);
  const slotOwnedCount = slotItems.filter((it) => Boolean(it.isDefault) || state.ownedIds.includes(it.id)).length;

  const styles = { ...(profile.wardrobe_styles || state.user?.wardrobe_styles || {}) };
  const curStyle = styles[targetSlot] || { color: "default", pattern: "solid" };
  const hasCustomPaint = curStyle.color !== "default" || curStyle.pattern !== "solid";

  // 1. TOP HEADER: 4 Group Tabs + Owned Counter + Collapsible Paint Toggle
  const topHeader = document.createElement("div");
  topHeader.className = "wardrobe-top-header";

  const groupBar = document.createElement("div");
  groupBar.className = "tabs wardrobe-group-tabs";
  WARDROBE_GROUP_TABS.forEach((g) => {
    const count = state.wardrobeItems.filter((it) => (it.group || (it.slot === "hair" ? "hair" : "clothing")) === g.id).length;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `tab${state.activeWardrobeGroup === g.id ? " active" : ""}`;
    btn.textContent = `${g.label} (${count})`;
    btn.addEventListener("click", () => {
      audio.play("click");
      state.activeWardrobeGroup = g.id;
      const firstSub = WARDROBE_SUB_TABS[g.id]?.[0]?.id || "head";
      state.activeWardrobeSlot = firstSub;
      renderProfileShowroom();
    });
    groupBar.appendChild(btn);
  });

  const headerActions = document.createElement("div");
  headerActions.className = "wardrobe-header-actions";

  const ownedStat = document.createElement("span");
  ownedStat.className = "wardrobe-owned-pill";
  ownedStat.textContent = `Owned ${slotOwnedCount}/${slotItems.length}`;

  const paintToggleBtn = document.createElement("button");
  paintToggleBtn.type = "button";
  paintToggleBtn.className = `mini-btn ${state.wardrobePaintOpen || hasCustomPaint ? "btn-cyan" : "btn-ghost"}`;
  paintToggleBtn.textContent = hasCustomPaint ? "🎨 Painted ✓" : "🎨 Paint & Pattern";
  paintToggleBtn.addEventListener("click", () => {
    audio.play("click");
    state.wardrobePaintOpen = !state.wardrobePaintOpen;
    renderProfileShowroom();
  });

  headerActions.append(ownedStat, paintToggleBtn);
  topHeader.append(groupBar, headerActions);
  shell.appendChild(topHeader);

  // 2. SUB-CATEGORY PILL STRIP (hidden for single-slot groups like Hairstyles)
  const subs = WARDROBE_SUB_TABS[state.activeWardrobeGroup] || WARDROBE_SUB_TABS.clothing;
  if (!subs.some((s) => s.id === state.activeWardrobeSlot)) {
    state.activeWardrobeSlot = subs[0].id;
  }
  if (subs.length > 1) {
    const subBar = document.createElement("div");
    subBar.className = "wardrobe-sub-strip";
    subs.forEach((f) => {
      const count = state.wardrobeItems.filter((it) => it.slot === f.id).length;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `tab track-tab${state.activeWardrobeSlot === f.id ? " active" : ""}`;
      btn.textContent = `${f.label} (${count})`;
      btn.addEventListener("click", () => {
        audio.play("click");
        state.activeWardrobeSlot = f.id;
        renderProfileShowroom();
      });
      subBar.appendChild(btn);
    });
    shell.appendChild(subBar);
  }

  // 3. COLLAPSIBLE COLOUR & PATTERN CUSTOMIZER
  if (state.wardrobePaintOpen) {
    const colorSwatches = [
      { id: "default", label: "Original", hex: "#94a3b8" },
      { id: "crimson", label: "Crimson", hex: "#dc2626" },
      { id: "cobalt", label: "Cobalt", hex: "#2563eb" },
      { id: "emerald", label: "Emerald", hex: "#16a34a" },
      { id: "gold", label: "Gold", hex: "#eab308" },
      { id: "sakura", label: "Sakura", hex: "#ec4899" },
      { id: "violet", label: "Violet", hex: "#9333ea" },
      { id: "obsidian", label: "Obsidian", hex: "#1e293b" }
    ];
    const patterns = [
      { id: "solid", label: "Solid" },
      { id: "stripes", label: "Stripes" },
      { id: "checker", label: "Checker" },
      { id: "stars", label: "Stars" },
      { id: "polka", label: "Polka" }
    ];

    const customizer = document.createElement("div");
    customizer.className = "wardrobe-customizer-bar";
    const applyStyle = async (patch) => {
      audio.play("click");
      const nextStyles = {
        ...styles,
        [targetSlot]: { ...curStyle, ...patch }
      };
      if (state.user) state.user.wardrobe_styles = nextStyles;
      profile.wardrobe_styles = nextStyles;
      renderProfileShowroom({ triggerSparkle: true });
      try {
        await fetch("/api/profile/wardrobe-styles", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ styles: nextStyles })
        });
      } catch {
        // ignore transient error
      }
    };

    customizer.innerHTML = `
      <div class="customizer-title pixel-font">🎨 CUSTOMIZE ${(SLOT_LABELS[targetSlot] || targetSlot).toUpperCase()} COLOUR &amp; PATTERN</div>
      <div class="customizer-row">
        <div class="swatch-group" id="wardrobeSwatches"></div>
        <div class="pattern-group" id="wardrobePatterns"></div>
      </div>
    `;
    const swHost = customizer.querySelector("#wardrobeSwatches");
    colorSwatches.forEach((sw) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `color-swatch-btn${curStyle.color === sw.id ? " active" : ""}`;
      b.style.setProperty("--swatch", sw.hex);
      b.title = sw.label;
      b.textContent = sw.id === "default" ? "↺" : "";
      b.addEventListener("click", () => applyStyle({ color: sw.id }));
      swHost.appendChild(b);
    });

    const patHost = customizer.querySelector("#wardrobePatterns");
    patterns.forEach((pt) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `mini-btn ${curStyle.pattern === pt.id ? "btn-cyan" : "btn-ghost"}`;
      b.textContent = pt.label;
      b.addEventListener("click", () => applyStyle({ pattern: pt.id }));
      patHost.appendChild(b);
    });
    shell.appendChild(customizer);
  }

  // 4. FILTER & SORT TOOLBAR
  const filterBar = document.createElement("div");
  filterBar.className = "wardrobe-filter-bar";

  const themeFilters = [
    { id: "all", label: `All (${slotItems.length})` },
    { id: "owned", label: `✓ Owned (${slotOwnedCount})` },
    { id: "medieval", label: `⚔️ Medieval (${slotItems.filter((i) => i.theme === "medieval").length})` },
    { id: "magic", label: `✨ Magic (${slotItems.filter((i) => i.theme === "magic").length})` },
    { id: "modern", label: `⚡ Modern (${slotItems.filter((i) => (i.theme || "modern") === "modern").length})` }
  ];

  const filterPills = document.createElement("div");
  filterPills.className = "wardrobe-filter-pills";
  themeFilters.forEach((tf) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `mini-btn ${state.wardrobeFilter === tf.id ? "btn-cyan" : "btn-ghost"}`;
    b.textContent = tf.label;
    b.addEventListener("click", () => {
      audio.play("click");
      state.wardrobeFilter = tf.id;
      renderProfileShowroom();
    });
    filterPills.appendChild(b);
  });

  const searchSortWrap = document.createElement("div");
  searchSortWrap.className = "wardrobe-search-sort";

  const searchInput = document.createElement("input");
  searchInput.type = "search";
  searchInput.className = "search-input";
  searchInput.placeholder = `Search ${SLOT_LABELS[targetSlot] || targetSlot}...`;
  searchInput.value = state.wardrobeSearch || "";
  searchInput.addEventListener("input", (e) => {
    state.wardrobeSearch = e.target.value;
    renderProfileShowroom();
  });

  const sortSelect = document.createElement("select");
  sortSelect.className = "wardrobe-sort-select";
  sortSelect.innerHTML = `
    <option value="price_asc">Price: Low → High</option>
    <option value="price_desc">Price: High → Low</option>
    <option value="owned_first">Owned First</option>
    <option value="name_asc">Name: A–Z</option>
  `;
  sortSelect.value = state.wardrobeSort || "price_asc";
  sortSelect.addEventListener("change", (e) => {
    audio.play("click");
    state.wardrobeSort = e.target.value;
    renderProfileShowroom();
  });

  searchSortWrap.append(searchInput, sortSelect);
  filterBar.append(filterPills, searchSortWrap);
  shell.appendChild(filterBar);

  // 5. FILTERED & SORTED ITEMS GRID WITH ZONE-ZOOMED 32-BIT PREVIEWS
  const q = (state.wardrobeSearch || "").trim().toLowerCase();
  const filtered = slotItems
    .filter((item) => {
      if (state.wardrobeFilter === "owned" && !item.isDefault && !state.ownedIds.includes(item.id)) return false;
      if (
        (state.wardrobeFilter === "medieval" || state.wardrobeFilter === "magic" || state.wardrobeFilter === "modern") &&
        (item.theme || "modern") !== state.wardrobeFilter
      ) {
        return false;
      }
      if (q && !item.name.toLowerCase().includes(q) && !item.desc.toLowerCase().includes(q)) return false;
      return true;
    })
    .sort((a, b) => {
      if (state.wardrobeSort === "price_desc") return (b.price || 0) - (a.price || 0);
      if (state.wardrobeSort === "name_asc") return a.name.localeCompare(b.name);
      if (state.wardrobeSort === "owned_first") {
        const ao = a.isDefault || state.ownedIds.includes(a.id) ? 0 : 1;
        const bo = b.isDefault || state.ownedIds.includes(b.id) ? 0 : 1;
        if (ao !== bo) return ao - bo;
      }
      return (a.price || 0) - (b.price || 0);
    });

  if (filtered.length === 0) {
    const emptyBox = document.createElement("div");
    emptyBox.className = "panel-box wardrobe-empty-state";
    const msg = document.createElement("p");
    msg.textContent = "No items match your current filter or search.";
    const resetBtn = document.createElement("button");
    resetBtn.type = "button";
    resetBtn.className = "mini-btn btn-cyan";
    resetBtn.textContent = "Clear Filters";
    resetBtn.addEventListener("click", () => {
      audio.play("click");
      state.wardrobeFilter = "all";
      state.wardrobeSearch = "";
      renderProfileShowroom();
    });
    emptyBox.append(msg, resetBtn);
    shell.appendChild(emptyBox);
    root.appendChild(shell);
    return;
  }

  const grid = document.createElement("div");
  grid.className = "wardrobe-grid";
  const userPts = state.user?.points ?? 0;

  const SLOT_PROFILE_KEY = {
    hair: "equipped_hair",
    head: "equipped_head",
    torso: "equipped_torso",
    legs: "equipped_legs",
    shoes: "equipped_shoes",
    waist: "equipped_waist",
    full_outfit: "equipped_outfit",
    gloves: "equipped_gloves",
    neck: "equipped_neck",
    eyewear: "equipped_eyewear",
    facewear: "equipped_facewear",
    rings: "equipped_rings",
    cape: "equipped_accessory",
    handheld: "equipped_handheld",
    shoulder: "equipped_shoulder",
    aura: "equipped_aura"
  };

  const makePreviewLook = (item) => {
    const s = item.slot;
    const isCustomPart = s === "torso" || s === "legs" || s === "shoes";
    return {
      itemId: item.id,
      hair: s === "hair" ? item.id : currentLook.hair,
      head: s === "head" ? item.id : currentLook.head,
      torso: s === "torso" ? item.id : currentLook.torso,
      legs: s === "legs" ? item.id : currentLook.legs,
      shoes: s === "shoes" ? item.id : currentLook.shoes,
      waist: s === "waist" ? item.id : currentLook.waist,
      outfit: s === "full_outfit" ? item.id : isCustomPart ? "outfit_custom" : currentLook.outfit,
      gloves: s === "gloves" ? item.id : currentLook.gloves,
      neck: s === "neck" ? item.id : currentLook.neck,
      eyewear: s === "eyewear" ? item.id : currentLook.eyewear,
      facewear: s === "facewear" ? item.id : currentLook.facewear,
      rings: s === "rings" ? item.id : currentLook.rings,
      accessory: s === "cape" ? item.id : currentLook.accessory,
      handheld: s === "handheld" ? item.id : currentLook.handheld,
      shoulder: s === "shoulder" ? item.id : currentLook.shoulder,
      aura: s === "aura" ? item.id : currentLook.aura
    };
  };

  filtered.forEach((item) => {
    const owned = Boolean(item.isDefault) || state.ownedIds.includes(item.id);
    const profKey = SLOT_PROFILE_KEY[item.slot];
    const wearing = profKey ? profile[profKey] === item.id : false;
    const tryingOn = state.previewLook?.itemId === item.id;
    const rarity = item.rarity || (item.isDefault || item.price === 0 ? "common" : "uncommon");

    const card = document.createElement("div");
    card.className = `wardrobe-card${wearing ? " equipped" : ""}${tryingOn ? " trying-on" : ""}`;

    const preview = document.createElement("div");
    preview.className = "wardrobe-preview-box";
    preview.innerHTML = renderWardrobePreview(item, {
      gender: profile.gender || "girl",
      hair: profile.equipped_hair || "hair_classic",
      head: profile.equipped_head || "head_none",
      torso: profile.equipped_torso || "torso_tee_arcade",
      legs: profile.equipped_legs || "legs_uniform_shorts",
      shoes: profile.equipped_shoes || "shoes_school_classic",
      waist: profile.equipped_waist || "waist_none",
      outfit: profile.equipped_outfit || "outfit_uniform",
      gloves: profile.equipped_gloves || "gloves_none",
      neck: profile.equipped_neck || "neck_none",
      eyewear: profile.equipped_eyewear || "eye_none",
      facewear: profile.equipped_facewear || "face_none",
      rings: profile.equipped_rings || "ring_none",
      accessory: profile.equipped_accessory || "cape_none",
      handheld: profile.equipped_handheld || "hand_none",
      shoulder: profile.equipped_shoulder || "shoulder_none",
      aura: profile.equipped_aura || "aura_none",
      wardrobeStyles: profile.wardrobe_styles || state.user?.wardrobe_styles || {}
    });
    preview.title = "Click to preview in your wide showroom picture!";
    preview.addEventListener("click", () => {
      audio.play("hover");
      state.previewLook = makePreviewLook(item);
      renderProfileShowroom({ triggerSparkle: true });
    });

    const overlays = document.createElement("div");
    overlays.className = "wardrobe-preview-overlays";
    const rarityPill = document.createElement("span");
    rarityPill.className = `rarity-badge ${item.isDefault || item.price === 0 ? "rarity-free" : `rarity-${rarity}`}`;
    rarityPill.textContent = item.isDefault || item.price === 0 ? "FREE" : rarity.toUpperCase();
    overlays.appendChild(rarityPill);

    if (wearing) {
      const wornPill = document.createElement("span");
      wornPill.className = "theme-pill is-worn";
      wornPill.textContent = "✓ WORN";
      overlays.appendChild(wornPill);
    } else if (item.theme === "medieval" || item.theme === "magic") {
      const themePill = document.createElement("span");
      themePill.className = `theme-pill theme-${item.theme}`;
      themePill.textContent = item.theme === "medieval" ? "⚔️ Medieval" : "✨ Magic";
      overlays.appendChild(themePill);
    }
    preview.appendChild(overlays);

    const name = document.createElement("div");
    name.className = "wardrobe-item-name";
    name.textContent = item.name;
    name.title = item.name;

    const desc = document.createElement("div");
    desc.className = "wardrobe-item-desc";
    desc.textContent = item.desc;
    desc.title = item.desc;

    const btnRow = document.createElement("div");
    btnRow.className = "wardrobe-btn-row";

    if (owned) {
      const wearBtn = document.createElement("button");
      wearBtn.type = "button";
      wearBtn.className = wearing ? "btn-green mini-btn" : "btn-ghost mini-btn";
      wearBtn.textContent = wearing ? "✓ Wearing" : item.price === 0 ? "Wear (Free)" : "Wear";
      wearBtn.disabled = wearing;
      wearBtn.addEventListener("click", () => equipItem({ itemId: item.id }));
      btnRow.appendChild(wearBtn);
    } else {
      const tryBtn = document.createElement("button");
      tryBtn.type = "button";
      tryBtn.className = "btn-ghost mini-btn";
      tryBtn.textContent = tryingOn ? "👁️ On" : "👁️ Try";
      tryBtn.addEventListener("click", () => {
        audio.play("click");
        state.previewLook = makePreviewLook(item);
        renderProfileShowroom({ triggerSparkle: true });
      });

      const buyBtn = document.createElement("button");
      buyBtn.type = "button";
      buyBtn.className = "btn-gold mini-btn";
      buyBtn.textContent = `🪙 ${item.price}`;
      buyBtn.disabled = userPts < item.price;
      buyBtn.addEventListener("click", () => buyItem(item.id));
      btnRow.append(tryBtn, buyBtn);
    }

    card.append(preview, name, desc, btnRow);
    grid.appendChild(card);
  });

  shell.appendChild(grid);
  root.appendChild(shell);
}

function renderBackgroundsStudio(root, profile) {
  const tierBar = document.createElement("div");
  tierBar.className = "tabs";
  tierBar.style.marginBottom = "16px";

  const tierOpts = [
    { id: "all", name: `All (${state.backgroundItems.length})` },
    ...state.backgroundTiers
  ];
  tierOpts.forEach((t) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `tab track-tab${state.activeBgTier === t.id ? " active" : ""}`;
    btn.textContent = t.name;
    btn.addEventListener("click", () => {
      audio.play("click");
      state.activeBgTier = t.id;
      renderProfileShowroom();
    });
    tierBar.appendChild(btn);
  });
  root.appendChild(tierBar);

  const tierMetaMap = Object.fromEntries(state.backgroundTiers.map((t) => [t.id, t]));
  const filtered = state.backgroundItems.filter(
    (bg) => state.activeBgTier === "all" || bg.tierId === state.activeBgTier
  );

  const tierOrder = state.backgroundTiers.map((t) => t.id).filter((id) => filtered.some((b) => b.tierId === id));
  const wrap = document.createElement("div");
  wrap.className = "shop-sections-wrap";
  const userPts = state.user?.points ?? 0;

  tierOrder.forEach((tierId) => {
    const meta = tierMetaMap[tierId] || { name: tierId, color: "#38bdf8" };
    const items = filtered.filter((b) => b.tierId === tierId);

    const section = document.createElement("div");
    section.className = "shop-tier-section";

    const header = document.createElement("div");
    header.className = "shop-tier-header";
    header.style.borderColor = meta.color;
    const h3 = document.createElement("h3");
    h3.className = "display-font";
    h3.style.color = meta.color;
    h3.textContent = meta.name;
    const countChip = document.createElement("span");
    countChip.className = "tier-range-chip";
    countChip.style.color = meta.color;
    countChip.textContent = `${items.length} background${items.length === 1 ? "" : "s"}`;
    header.append(h3, countChip);
    section.appendChild(header);

    const grid = document.createElement("div");
    grid.className = "bg-shop-grid";

    items.forEach((bg) => {
      const owned = Boolean(bg.isDefault) || state.ownedIds.includes(bg.id);
      const active = (profile.equipped_background || "bg_slsj_school") === bg.id;
      const previewing = state.previewBackground === bg.id;
      const stock = bg.limitedStock ? state.limitedStock[bg.id] || { total: bg.limitedStock, remaining: bg.limitedStock } : null;
      const soldOut = Boolean(stock && stock.remaining <= 0);

      const card = document.createElement("div");
      card.className = `bg-shop-card${active ? " equipped" : ""}${previewing ? " trying-on" : ""}${bg.limitedStock ? " limited-drop" : ""}${soldOut && !owned ? " sold-out-card" : ""}`;

      const thumb = document.createElement("div");
      thumb.className = "bg-thumb-box";
      thumb.innerHTML = renderBackgroundThumbnail(bg.id, bg.name);
      thumb.title = "Click to preview in your big wide showroom picture!";
      thumb.addEventListener("click", () => {
        audio.play("hover");
        state.previewBackground = bg.id;
        renderProfileShowroom();
      });

      if (stock) {
        const stockBadge = document.createElement("span");
        stockBadge.className = `limited-stock-badge${soldOut ? " sold-out" : ""}`;
        stockBadge.textContent = soldOut
          ? "SOLD OUT · 0 / 15 LEFT"
          : `🎄 LIMITED · ${stock.remaining} / ${stock.total} LEFT`;
        thumb.appendChild(stockBadge);
      }

      const name = document.createElement("div");
      name.className = "wardrobe-item-name";
      name.textContent = bg.name;

      const desc = document.createElement("div");
      desc.className = "wardrobe-item-desc";
      desc.textContent = bg.desc;

      const btnRow = document.createElement("div");
      btnRow.className = "wardrobe-btn-row";

      if (owned) {
        const useBtn = document.createElement("button");
        useBtn.type = "button";
        useBtn.className = active ? "btn-green mini-btn" : "btn-ghost mini-btn";
        useBtn.textContent = active ? "✓ Active Background" : "Set Background";
        useBtn.disabled = active;
        useBtn.addEventListener("click", () => equipItem({ itemId: bg.id }));
        btnRow.appendChild(useBtn);
      } else if (soldOut) {
        const goneBtn = document.createElement("button");
        goneBtn.type = "button";
        goneBtn.className = "btn-red mini-btn";
        goneBtn.disabled = true;
        goneBtn.textContent = "SOLD OUT (Gone Forever)";
        btnRow.appendChild(goneBtn);
      } else {
        const prevBtn = document.createElement("button");
        prevBtn.type = "button";
        prevBtn.className = "btn-ghost mini-btn";
        prevBtn.textContent = previewing ? "👁️ Previewing" : "👁️ Preview";
        prevBtn.addEventListener("click", () => {
          audio.play("click");
          state.previewBackground = bg.id;
          renderProfileShowroom();
        });

        const buyBtn = document.createElement("button");
        buyBtn.type = "button";
        buyBtn.className = "btn-gold mini-btn";
        buyBtn.textContent = `🪙 ${bg.price.toLocaleString()}`;
        buyBtn.disabled = userPts < bg.price;
        buyBtn.addEventListener("click", () => buyItem(bg.id));
        btnRow.append(prevBtn, buyBtn);
      }

      card.append(thumb, name, desc, btnRow);
      grid.appendChild(card);
    });

    section.appendChild(grid);
    wrap.appendChild(section);
  });

  root.appendChild(wrap);
}

/* =========================================================
   ARCADE CITY: 10 LIMITED LAND PLOTS & PLAYER-OWNED HOUSES
   ========================================================= */
function formatCountdown(ms) {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  if (hrs > 0) return `${hrs}h ${mins}m left`;
  return `${Math.max(1, mins)}m left`;
}

async function loadCity() {
  const res = await fetch("/api/city", { credentials: "same-origin", cache: "no-store" });
  const data = await res.json();
  if (!res.ok || !data.ok) return;
  state.city = data;
  if (!state.selectedPlotId && data.plots?.length) {
    const myPlot = data.plots.find((p) => p.owner?.isSelf);
    state.selectedPlotId = (myPlot || data.plots[0]).id;
  }
  renderCity();
}

async function buyPlot(plotId) {
  audio.play("click");
  const res = await fetch("/api/city/buy-plot", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ plotId })
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    audio.play("error");
    showBanner(data.error || "Could not purchase land plot.");
    return;
  }
  audio.play("coin");
  state.user.points = data.points;
  state.city = data.city;
  state.selectedPlotId = plotId;
  state.cityPanelMode = "exterior";
  renderWelcomeHud();
  renderCity();
  showBanner(`🏡 Congratulations! You bought ${data.plot.address}! Now pick a house style to build!`);
}

async function buildHouse(plotId, blueprintId) {
  audio.play("click");
  const res = await fetch("/api/city/build-house", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ plotId, blueprintId })
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    audio.play("error");
    showBanner(data.error || "Could not start house construction.");
    return;
  }
  audio.play("portal");
  state.user.points = data.points;
  state.city = data.city;
  state.cityPanelMode = "exterior";
  renderWelcomeHud();
  renderCity();
  showBanner(`🏗️ Started building "${data.blueprint.name}"! Construction takes 1 full day (24 hours).`);
}

async function saveHouseInterior(plotId, nextPlacedItems) {
  audio.play("click");
  const res = await fetch("/api/city/furnish", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ plotId, placedItems: nextPlacedItems })
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    audio.play("error");
    showBanner(data.error || "Could not update room items.");
    return;
  }
  audio.play("coin");
  state.city = data.city;
  renderCity();
}

function renderCity() {
  const root = document.getElementById("cityRoot");
  if (!root) return;
  root.innerHTML = "";
  const city = state.city;
  if (!city) {
    root.innerHTML = `<div class="loading-msg pixel-font">LOADING ARCADE CITY...</div>`;
    return;
  }

  // City District Header Banner with 32-Bit Sunny Harbour Quarter Panoramic Artwork
  const header = document.createElement("div");
  header.className = "city-banner has-panorama";
  header.innerHTML = `
    <img class="city-banner-bg" src="${getCityPanoramaUrl()}" alt="Sunny Harbour Quarter 32-Bit Panorama" decoding="async" />
    <div class="city-banner-scrim"></div>
    <div class="city-banner-content">
      <div>
        <div class="pixel-font" style="font-size:11px; color:var(--neon-cyan); margin-bottom:6px; text-shadow:0 2px 8px rgba(0,0,0,0.85);">🏙️ ${city.districtName.toUpperCase()}</div>
        <h2 class="display-font" style="margin:0; font-size:22px; color:#fff; text-shadow:0 2px 10px rgba(0,0,0,0.9);">ARCADE CITY REAL ESTATE &amp; PLAYER-OWNED HOUSES</h2>
        <p style="margin:6px 0 0; color:#e2e8f0; font-size:13.5px; text-shadow:0 1px 6px rgba(0,0,0,0.9);">
          Buy up to <strong>${city.maxPlotsPerStudent} land plots</strong>, build a custom 32-bit house (<strong>takes 1 day</strong>), furnish it with Mega Shop items &amp; furniture, and stroll past classmates' houses!
        </p>
      </div>
      <div class="city-banner-stats">
        <span class="city-stat-pill ${city.allSoldOut ? "sold-out" : ""}">
          ${city.allSoldOut ? "🔥 ALL 10 PLOTS SOLD OUT — Expansion Soon!" : `🏡 ${city.remainingPlots} / ${city.totalPlots} Plots Available`}
        </span>
        <span class="city-stat-pill own">📜 My Land: ${city.myPlotCount} / ${city.maxPlotsPerStudent} Max</span>
      </div>
    </div>`;
  root.appendChild(header);

  // REAL CONTINUOUS STREET VIEW — Sunshine Harbour Boulevard (Scrollable Panoramic Street)
  const streetShell = document.createElement("div");
  streetShell.className = "city-street-view-shell";

  const streetControls = document.createElement("div");
  streetControls.className = "city-street-controls";
  streetControls.innerHTML = `
    <div class="pixel-font" style="font-size:10px; color:var(--neon-cyan);">🛣️ SUNSHINE HARBOUR BOULEVARD — LIVE STREET VIEW</div>
    <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;" id="cityJumpPills"></div>
  `;
  streetShell.appendChild(streetControls);

  const streetViewport = document.createElement("div");
  streetViewport.className = "city-street-viewport";

  const streetTrack = document.createElement("div");
  streetTrack.className = "city-street-track";

  // Continuous sky, distant hills, lawn, sidewalk, and asphalt boulevard layers
  const skyLayer = document.createElement("div");
  skyLayer.className = "street-sky-horizon";
  streetTrack.appendChild(skyLayer);

  const lotsRow = document.createElement("div");
  lotsRow.className = "street-lots-row";

  city.plots.forEach((plot, idx) => {
    const selected = state.selectedPlotId === plot.id;
    const isMine = Boolean(plot.owner?.isSelf);
    const lot = document.createElement("button");
    lot.type = "button";
    lot.dataset.plotId = plot.id;
    lot.className = `street-lot-unit size-${plot.size}${selected ? " selected" : ""}${isMine ? " mine" : ""}${!plot.claimed ? " for-sale" : ""}`;
    lot.addEventListener("pointerenter", () => audio.play("hover"));
    lot.addEventListener("click", () => {
      audio.play("click");
      state.selectedPlotId = plot.id;
      state.cityPanelMode = "exterior";
      state.selectedInteriorSlot = null;
      renderCity();
    });

    const artStyle = !plot.claimed
      ? "empty_for_sale"
      : !plot.house
        ? "owned_empty"
        : plot.house.style;
    const artStatus = plot.house ? plot.house.status : "complete";

    const ownerText = !plot.claimed
      ? `FOR SALE · 🪙 ${plot.price.toLocaleString()}`
      : `${plot.owner.hasEmperorCrown ? "👑 " : ""}${plot.owner.display_name}${isMine ? " (YOU)" : ""}`;

    lot.innerHTML = `
      <div class="street-lot-sign">
        <span class="street-lot-num">#${plot.number}</span>
        <span class="street-lot-size">${plot.size.toUpperCase()}</span>
      </div>
      <div class="street-house-figure">
        ${renderHouseExteriorImg(artStyle, { status: artStatus, size: plot.size, alt: plot.address })}
        ${plot.house?.status === "building" ? `<span class="plot-build-badge">🏗️ ${formatCountdown(plot.house.remainingMs)}</span>` : ""}
      </div>
      <div class="street-curb-mailbox">
        <div class="street-addr">${plot.address}</div>
        <div class="street-owner ${isMine ? "is-mine" : !plot.claimed ? "is-sale" : ""}">${ownerText}</div>
      </div>
    `;
    lotsRow.appendChild(lot);

    // Streetlamp & boulevard tree between neighboring lots for authentic street view continuity
    if (idx < city.plots.length - 1) {
      const prop = document.createElement("div");
      prop.className = "street-lamp-divider";
      prop.setAttribute("aria-hidden", "true");
      prop.innerHTML = `<div class="street-lamp-head"></div><div class="street-lamp-pole"></div>`;
      lotsRow.appendChild(prop);
    }
  });

  streetTrack.appendChild(lotsRow);

  // Continuous sidewalk + 2-lane asphalt road with dashed yellow lines
  const roadLayer = document.createElement("div");
  roadLayer.className = "street-asphalt-road";
  roadLayer.innerHTML = `<div class="street-sidewalk"></div><div class="street-road-lanes"><div class="street-road-dashes"></div></div>`;
  streetTrack.appendChild(roadLayer);

  streetViewport.appendChild(streetTrack);
  streetShell.appendChild(streetViewport);
  root.appendChild(streetShell);

  // Populate quick jump pills (#1–#10) + auto-scroll selected lot into view
  const jumpHost = streetControls.querySelector("#cityJumpPills");
  city.plots.forEach((p) => {
    const jBtn = document.createElement("button");
    jBtn.type = "button";
    jBtn.className = `street-jump-pill${state.selectedPlotId === p.id ? " active" : ""}`;
    jBtn.textContent = `#${p.number}`;
    jBtn.title = p.address;
    jBtn.addEventListener("click", () => {
      audio.play("click");
      state.selectedPlotId = p.id;
      state.cityPanelMode = "exterior";
      state.selectedInteriorSlot = null;
      renderCity();
    });
    jumpHost.appendChild(jBtn);
  });

  requestAnimationFrame(() => {
    const activeLot = lotsRow.querySelector(`.street-lot-unit.selected`);
    if (activeLot) {
      activeLot.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  });

  // Selected Plot Inspector / Builder / Exterior Visitor / Owner Room Decorator
  const plot = city.plots.find((p) => p.id === state.selectedPlotId) || city.plots[0];
  if (!plot) return;

  const panel = document.createElement("div");
  panel.className = "city-detail-panel";
  const userPts = state.user?.points ?? 0;
  const isMine = Boolean(plot.owner?.isSelf);

  const head = document.createElement("div");
  head.className = "city-detail-head";
  const titleWrap = document.createElement("div");
  const title = document.createElement("h3");
  title.className = "display-font";
  title.style.margin = "0";
  title.textContent = `${plot.address} (${plot.size.toUpperCase()} PLOT · ${plot.dims})`;
  const subtitle = document.createElement("div");
  subtitle.style.color = "var(--text-soft)";
  subtitle.style.fontSize = "13.5px";
  subtitle.style.marginTop = "4px";
  if (!plot.claimed) {
    subtitle.textContent = `Available Land · Fits up to ${plot.size.toUpperCase()} houses · Price: 🪙 ${plot.price.toLocaleString()} coins`;
  } else if (isMine) {
    subtitle.textContent = plot.house
      ? `Your Plot · ${plot.house.name} (${plot.house.status === "building" ? `Under Construction — ${formatCountdown(plot.house.remainingMs)}` : `Complete · ${plot.house.slots} Interior Slots`})`
      : "Your Land Plot — Choose a House Blueprint below to start building (takes 1 day)!";
  } else {
    subtitle.textContent = `Owned by ${plot.owner.display_name} (${plot.owner.class} #${plot.owner.class_number ?? "—"}) · Tour their Estate in 2.5D POH!`;
  }
  titleWrap.append(title, subtitle);

  const headActions = document.createElement("div");
  headActions.style.display = "flex";
  headActions.style.gap = "8px";
  headActions.style.flexWrap = "wrap";

  if (!isMine && plot.claimed) {
    const extBadge = document.createElement("span");
    extBadge.className = "tab active";
    extBadge.textContent = "🏡 House Exterior";
    const insideOtherBtn = document.createElement("button");
    insideOtherBtn.type = "button";
    insideOtherBtn.className = "tab";
    insideOtherBtn.textContent = "🚪 Inside the House";
    insideOtherBtn.addEventListener("click", () => {
      audio.play("click");
      switchView("poh", {
        visitTarget: {
          className: plot.owner.class,
          classNumber: plot.owner.class_number
        }
      });
    });
    const visitProfBtn = document.createElement("button");
    visitProfBtn.type = "button";
    visitProfBtn.className = "btn-ghost mini-btn";
    visitProfBtn.textContent = `👤 Visit ${plot.owner.display_name}'s Profile`;
    visitProfBtn.addEventListener("click", () => openStudentProfile(plot.owner.class, plot.owner.class_number));
    headActions.append(extBadge, insideOtherBtn, visitProfBtn);
  } else if (isMine && plot.house?.status === "complete") {
    const extBtn = document.createElement("button");
    extBtn.type = "button";
    extBtn.className = "tab active";
    extBtn.textContent = "🏡 House Exterior";
    extBtn.addEventListener("click", () => {
      audio.play("click");
      state.cityPanelMode = "exterior";
      renderCity();
    });
    const intBtn = document.createElement("button");
    intBtn.type = "button";
    intBtn.className = "tab";
    intBtn.textContent = "🛋️ Inside My House";
    intBtn.addEventListener("click", () => {
      audio.play("click");
      switchView("poh");
    });
    headActions.append(extBtn, intBtn);
  }

  head.append(titleWrap, headActions);
  panel.appendChild(head);

  // ---- MODE 1: OWNER INSIDE HOUSE ROOM DECORATOR ----
  if (isMine && plot.house?.status === "complete" && state.cityPanelMode === "interior") {
    renderHouseInteriorDecorator(panel, plot);
    root.appendChild(panel);
    return;
  }

  // ---- MODE 2: BIG 32-BIT EXTERIOR SHOWCASE ----
  const extStage = document.createElement("div");
  extStage.className = "city-exterior-showcase";

  const extArtStyle = !plot.claimed ? "empty_for_sale" : !plot.house ? "owned_empty" : plot.house.style;
  const extArtStatus = plot.house ? plot.house.status : "complete";
  extStage.innerHTML = renderHouseExteriorImg(extArtStyle, { status: extArtStatus, size: plot.size, alt: plot.address });

  // If owned, show the owner's live 32-bit animated sprite standing proudly outside their house!
  if (plot.claimed && plot.owner) {
    const ownerWrap = document.createElement("div");
    ownerWrap.className = "city-exterior-owner";
    const ownerCanvas = createAnimatedStudentCanvas({
      gender: plot.owner.gender,
      hair: plot.owner.equipped_hair,
      head: plot.owner.equipped_head,
      torso: plot.owner.equipped_torso,
      legs: plot.owner.equipped_legs,
      shoes: plot.owner.equipped_shoes,
      waist: plot.owner.equipped_waist,
      outfit: plot.owner.equipped_outfit,
      gloves: plot.owner.equipped_gloves,
      neck: plot.owner.equipped_neck,
      eyewear: plot.owner.equipped_eyewear,
      facewear: plot.owner.equipped_facewear,
      rings: plot.owner.equipped_rings,
      accessory: plot.owner.equipped_accessory,
      handheld: plot.owner.equipped_handheld,
      shoulder: plot.owner.equipped_shoulder,
      aura: plot.owner.equipped_aura,
      hasEmperorCrown: plot.owner.hasEmperorCrown,
      scale: 1.4
    });
    ownerWrap.appendChild(ownerCanvas);
    ownerWrap.addEventListener("click", () => {
      audio.play("coin");
      ownerCanvas._studentCtrl.triggerAction("wave");
    });
    extStage.appendChild(ownerWrap);
  }

  panel.appendChild(extStage);

  // Case A: Buy Land CTA
  if (!plot.claimed) {
    const buyBar = document.createElement("div");
    buyBar.className = "city-action-bar";
    const atLimit = city.myPlotCount >= city.maxPlotsPerStudent;
    const msg = document.createElement("div");
    msg.style.fontSize = "14px";
    msg.style.color = "var(--text-soft)";
    msg.textContent = atLimit
      ? `You already own ${city.maxPlotsPerStudent} plots (maximum allowed per student).`
      : `Buy ${plot.address} (${plot.dims}) to unlock building a ${plot.size.toUpperCase()} Player-Owned House!`;

    const buyLandBtn = document.createElement("button");
    buyLandBtn.type = "button";
    buyLandBtn.className = "btn-gold";
    buyLandBtn.textContent = atLimit ? "Max 2 Plots Owned" : `Buy Land · 🪙 ${plot.price.toLocaleString()}`;
    buyLandBtn.disabled = atLimit || userPts < plot.price;
    buyLandBtn.addEventListener("click", () => buyPlot(plot.id));
    buyBar.append(msg, buyLandBtn);
    panel.appendChild(buyBar);
  }

  // Case B: Under Construction Countdown Banner
  if (isMine && plot.house?.status === "building") {
    const buildBanner = document.createElement("div");
    buildBanner.className = "city-action-bar";
    buildBanner.innerHTML = `
      <div>
        <strong style="color:#fde047;">🏗️ Constructing ${plot.house.name} (${plot.house.size.toUpperCase()})</strong>
        <div style="font-size:13px; color:var(--text-soft); margin-top:3px;">
          Building a house takes 1 full day (24 hours). Remaining time: <strong>${formatCountdown(plot.house.remainingMs)}</strong>. Once finished, you can decorate inside!
        </div>
      </div>`;
    panel.appendChild(buildBanner);
  }

  // Case C: Owner Blueprint Picker (build first house OR rebuild/upgrade style when not currently building)
  if (isMine && (!plot.house || plot.house.status === "complete")) {
    const bpHeading = document.createElement("h4");
    bpHeading.className = "display-font";
    bpHeading.style.margin = "18px 0 10px";
    bpHeading.style.color = "var(--neon-cyan)";
    bpHeading.textContent = plot.house
      ? "🏗️ REMODEL / BUILD A DIFFERENT HOUSE STYLE (TAKES 1 DAY)"
      : "🏗️ CHOOSE A HOUSE BLUEPRINT TO BUILD ON YOUR LAND (TAKES 1 DAY / 24 HOURS)";
    panel.appendChild(bpHeading);

    const bpGrid = document.createElement("div");
    bpGrid.className = "blueprint-grid";

    (city.blueprints || []).forEach((bp) => {
      const fits = HOUSE_SIZE_RANK[bp.size] <= HOUSE_SIZE_RANK[plot.size];
      const isCurrent = plot.house?.blueprintId === bp.id;
      const card = document.createElement("div");
      card.className = `blueprint-card${!fits ? " too-big" : ""}${isCurrent ? " current" : ""}`;

      const art = document.createElement("div");
      art.className = "blueprint-art";
      art.innerHTML = renderHouseExteriorImg(bp.style, { status: "complete", alt: bp.name });

      const nm = document.createElement("div");
      nm.className = "wardrobe-item-name";
      nm.textContent = bp.name;

      const meta = document.createElement("div");
      meta.style.fontSize = "12px";
      meta.style.color = "#7dd3fc";
      meta.style.fontWeight = "800";
      meta.textContent = `${bp.size.toUpperCase()} · ${bp.slots} Room Slots · 24h Build`;

      const desc = document.createElement("div");
      desc.className = "wardrobe-item-desc";
      desc.textContent = bp.desc;

      const btn = document.createElement("button");
      btn.type = "button";
      if (!fits) {
        btn.className = "btn-ghost mini-btn";
        btn.disabled = true;
        btn.textContent = `Needs ${bp.size.toUpperCase()} Plot`;
      } else if (isCurrent) {
        btn.className = "btn-green mini-btn";
        btn.disabled = true;
        btn.textContent = "✓ Built on This Plot";
      } else {
        btn.className = "btn-gold mini-btn";
        btn.textContent = `Build (1 Day) · 🪙 ${bp.price.toLocaleString()}`;
        btn.disabled = userPts < bp.price;
        btn.addEventListener("click", () => buildHouse(plot.id, bp.id));
      }

      card.append(art, nm, meta, desc, btn);
      bpGrid.appendChild(card);
    });
    panel.appendChild(bpGrid);
  }

  root.appendChild(panel);
}

function renderHouseInteriorDecorator(panel, plot) {
  const house = plot.house;
  // Filter to valid furniture & appliances ONLY (legacy non-furniture items are hidden from inside the house)
  const placed = (Array.isArray(house.placedItems) ? house.placedItems : []).filter((p) =>
    Boolean(findHousePlaceableItem(p.itemId))
  );
  const placedBySlot = new Map(placed.map((p) => [p.slotIndex, p.itemId]));
  const anchors = getPohRoomAnchors(house.slots);

  // SIMS / RUNESCAPE POH 2.5D ARCHITECTURAL ROOM INTERIOR (Canvas + Positioned Furniture Anchors)
  const roomBox = document.createElement("div");
  roomBox.className = `poh-room-shell style-${house.style}`;

  const roomHead = document.createElement("div");
  roomHead.className = "house-room-header";
  roomHead.innerHTML = `
    <span class="pixel-font" style="font-size:10px; color:#fef08a;">🏡 INSIDE ${house.name.toUpperCase()} (POH INTERIOR)</span>
    <span style="font-size:12.5px; color:#e2e8f0; font-weight:800;">Click any room hotspot to arrange Furniture &amp; Household Appliances!</span>`;
  roomBox.appendChild(roomHead);

  const stage = document.createElement("div");
  stage.className = "poh-room-stage";

  const bgCanvas = document.createElement("canvas");
  bgCanvas.className = "poh-room-canvas";
  stage.appendChild(bgCanvas);
  drawPohInteriorCanvas(bgCanvas, house.style);

  // Depth-sort room anchors by Y so front furniture naturally overlaps back-wall furniture (Sims / RS POH style)
  const sortedSlots = anchors
    .slice(0, house.slots)
    .map((anc, idx) => ({ ...anc, idx }))
    .sort((a, b) => a.y - b.y);

  sortedSlots.forEach(({ idx, x, y, zone }) => {
    const itemId = placedBySlot.get(idx);
    const item = itemId ? findHousePlaceableItem(itemId) : null;
    const isSelected = state.selectedInteriorSlot === idx;
    const scale = item ? getHouseItemScaleProfile(item.id, "furniture") : null;

    const spot = document.createElement("button");
    spot.type = "button";
    spot.className = `poh-furniture-spot${isSelected ? " selected" : ""}${item ? " filled" : " empty"}`;
    spot.style.left = `${x}%`;
    spot.style.top = `${y}%`;
    spot.style.zIndex = String(Math.round(y));
    spot.title = item ? `${zone}: ${item.name}` : `${zone} — Click to place furniture`;
    spot.addEventListener("click", () => {
      audio.play("click");
      state.selectedInteriorSlot = idx;
      renderCity();
    });

    if (item) {
      const imgSrc = getFurnitureDataUrl(item.id);
      const wPx = Math.round(scale.widthPx * 0.78);
      const hPx = Math.round(scale.heightPx * 0.78);
      spot.innerHTML = `
        <div class="poh-ground-shadow" style="width:${Math.round(wPx * 0.85)}px;"></div>
        <img class="poh-furn-img" style="width:${wPx}px; height:${hPx}px;" src="${imgSrc}" alt="${item.name.replace(/"/g, "&quot;")}" />
        <span class="poh-spot-tag">${item.name}</span>
      `;
    } else {
      spot.innerHTML = `
        <span class="poh-empty-marker">+</span>
        <span class="poh-spot-tag">${zone}</span>
      `;
    }
    stage.appendChild(spot);
  });

  roomBox.appendChild(stage);
  panel.appendChild(roomBox);

  // Owned Furniture & Appliances Picker (STRICTLY Furniture & Appliances ONLY!)
  const pickerWrap = document.createElement("div");
  pickerWrap.className = "house-inventory-picker";

  const activeSlot = state.selectedInteriorSlot != null ? state.selectedInteriorSlot : 0;
  const activeZone = anchors[activeSlot]?.zone || `Spot #${activeSlot + 1}`;
  const currentInSlot = placedBySlot.get(activeSlot);

  const pickerHead = document.createElement("div");
  pickerHead.className = "city-action-bar";
  pickerHead.style.marginTop = "14px";
  const pTitle = document.createElement("div");
  pTitle.innerHTML = `<strong>Editing ${activeZone} (Spot #${activeSlot + 1})</strong> — Only Furniture &amp; Appliances can be placed inside your house:`;
  pickerHead.appendChild(pTitle);

  const pBtns = document.createElement("div");
  pBtns.style.display = "flex";
  pBtns.style.gap = "8px";
  if (currentInSlot) {
    const clearBtn = document.createElement("button");
    clearBtn.type = "button";
    clearBtn.className = "btn-red mini-btn";
    clearBtn.textContent = "Remove Furniture";
    clearBtn.addEventListener("click", () => {
      const next = placed.filter((entry) => entry.slotIndex !== activeSlot);
      saveHouseInterior(plot.id, next);
    });
    pBtns.appendChild(clearBtn);
  }
  const goShopBtn = document.createElement("button");
  goShopBtn.type = "button";
  goShopBtn.className = "btn-gold mini-btn";
  goShopBtn.textContent = "🛋️ Buy Furniture & Appliances";
  goShopBtn.addEventListener("click", () => {
    audio.play("click");
    state.activeShopCategory = "furniture";
    switchView("shop");
  });
  pBtns.appendChild(goShopBtn);
  pickerHead.appendChild(pBtns);
  pickerWrap.appendChild(pickerHead);

  const ownedPlaceables = (state.ownedIds || [])
    .map((id) => findHousePlaceableItem(id))
    .filter(Boolean);

  if (ownedPlaceables.length === 0) {
    const empty = document.createElement("div");
    empty.style.color = "var(--text-soft)";
    empty.style.padding = "12px 4px";
    empty.textContent = "You don't own any Furniture or Appliances yet! Visit Mega Shop → House & Furniture to buy sofas, beds, kitchens, TVs, and more.";
    pickerWrap.appendChild(empty);
  } else {
    const invGrid = document.createElement("div");
    invGrid.className = "house-inv-grid";
    ownedPlaceables.forEach((item) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `house-inv-chip${currentInSlot === item.id ? " active" : ""}`;
      const imgSrc = getFurnitureDataUrl(item.id);
      const scale = getHouseItemScaleProfile(item.id, "furniture");
      btn.innerHTML = `<img src="${imgSrc}" alt="" /><span>${item.name} <em class="house-size-pill">${scale.badge}</em></span>`;
      btn.addEventListener("click", () => {
        const next = placed.filter((entry) => entry.slotIndex !== activeSlot);
        next.push({ slotIndex: activeSlot, itemId: item.id });
        saveHouseInterior(plot.id, next);
      });
      invGrid.appendChild(btn);
    });
    pickerWrap.appendChild(invGrid);
  }

  panel.appendChild(pickerWrap);
}

/* =========================================================
   CLASSMATES DIRECTORY (CLICK TO VISIT READ-ONLY PROFILES)
   ========================================================= */
async function loadClassmates() {
  const res = await fetch("/api/profiles", { credentials: "same-origin", cache: "no-store" });
  const data = await res.json();
  if (!res.ok || !data.ok) return;
  state.classmates = data.students || [];
  renderClassmates();
}

function renderClassmates() {
  const cm4DBtn = document.getElementById("classmates4DBtn");
  if (cm4DBtn) {
    const canSeeHidden =
      state.user && (String(state.user.role || "").toLowerCase() === "admin" || String(state.user.role || "").toLowerCase() === "teacher");
    cm4DBtn.classList.toggle("hidden", !canSeeHidden);
  }
  const grid = document.getElementById("classmatesGrid");
  grid.innerHTML = "";
  const list = state.classmates || [];
  const q = document.getElementById("classmatesSearchBox").value.trim().toLowerCase();

  const filtered = list.filter((s) => {
    if (state.classmatesFilter !== "All" && (s.class || "").toUpperCase() !== state.classmatesFilter) {
      return false;
    }
    if (q) {
      const hay = `${s.display_name || ""} ${s.class || ""} ${s.class_number ?? ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (filtered.length === 0) {
    const empty = document.createElement("div");
    empty.style.color = "var(--text-muted)";
    empty.textContent = "No classmates found.";
    grid.appendChild(empty);
    return;
  }

  filtered.forEach((s) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = `classmate-card${s.hasEmperorCrown ? " emperor" : ""}`;
    card.addEventListener("pointerenter", () => audio.play("hover"));
    card.addEventListener("click", () => openStudentProfile(s.class, s.class_number));

    const head = document.createElement("div");
    head.className = "classmate-head";

    const av = document.createElement("div");
    av.className = "classmate-mini-avatar";
    av.innerHTML = renderMiniAvatar(s.gender, s.hasEmperorCrown, {
      hair: s.equipped_hair,
      head: s.equipped_head,
      torso: s.equipped_torso,
      legs: s.equipped_legs,
      shoes: s.equipped_shoes,
      waist: s.equipped_waist,
      outfit: s.equipped_outfit,
      gloves: s.equipped_gloves,
      neck: s.equipped_neck,
      eyewear: s.equipped_eyewear,
      facewear: s.equipped_facewear,
      rings: s.equipped_rings,
      accessory: s.equipped_accessory,
      handheld: s.equipped_handheld,
      shoulder: s.equipped_shoulder,
      aura: s.equipped_aura,
      equipped_pet: s.equipped_pet
    });

    const meta = document.createElement("div");
    const nameEl = document.createElement("div");
    nameEl.style.fontWeight = "900";
    nameEl.style.fontSize = "16px";
    nameEl.textContent = `${s.hasEmperorCrown ? "👑 " : ""}${s.display_name}${s.isSelf ? " (You)" : ""}`;

    const clsEl = document.createElement("div");
    clsEl.style.fontSize = "13px";
    clsEl.style.color = "var(--neon-cyan)";
    clsEl.style.fontWeight = "800";
    clsEl.textContent = `${s.class || "—"} · No. ${s.class_number ?? "—"}`;

    meta.append(nameEl, clsEl);
    head.append(av, meta);

    const equipTags = document.createElement("div");
    equipTags.className = "classmate-equip-tags";
    const v = findShopItem(s.equipped_vehicle);
    const pt = resolvePetDisplayItem(s.equipped_pet);
    const g = findShopItem(s.equipped_gadget);

    if (v) {
      const t = document.createElement("span");
      t.className = "tag";
      t.textContent = `🚗 ${v.name}`;
      equipTags.appendChild(t);
    }
    if (pt) {
      const t = document.createElement("span");
      t.className = "tag track";
      t.textContent = `🐾 ${pt.name}`;
      equipTags.appendChild(t);
    }
    if (g) {
      const t = document.createElement("span");
      t.className = "tag pinned";
      t.textContent = `🏆 ${g.name}`;
      equipTags.appendChild(t);
    }
    if (!v && !pt && !g) {
      const t = document.createElement("span");
      t.style.fontSize = "12px";
      t.style.color = "var(--text-muted)";
      t.textContent = `${s.ownedCount || 0} items collected · Visit Showroom ▸`;
      equipTags.appendChild(t);
    }

    card.append(head, equipTags);
    grid.appendChild(card);
  });
}

/* =========================================================
   LEADERBOARD (WITH EMPEROR CROWN FIREWORKS & PROFILE CLICKS)
   ========================================================= */
async function loadLeaderboard() {
  const res = await fetch("/api/leaderboard", { credentials: "same-origin", cache: "no-store" });
  const data = await res.json();
  if (!res.ok || !data.ok) return;
  state.leaderboard = data;
  state.user.points = data.userPoints;
  renderWelcomeHud();
  renderLeaderboard();
}

function renderLeaderboard() {
  const data = state.leaderboard;
  if (!data) return;

  if (!state.leaderboardFilter) {
    state.leaderboardFilter = { p3: "ALL", p4: "ALL" };
  }
  const p3Filter = state.leaderboardFilter.p3 || "ALL";
  const p4Filter = state.leaderboardFilter.p4 || "ALL";

  const battleCard = document.getElementById("classBattleCard");
  const rawBattle = data.classBattle || {};
  const total3A = Number(rawBattle.total3A || 0);
  const count3A = Number(rawBattle.count3A || 0);
  const total4A = Number(rawBattle.total4A || 0);
  const count4A = Number(rawBattle.count4A || 0);
  const calcAvg = (tot, cnt) => (cnt > 0 ? Math.round((tot / cnt) * 10) / 10 : 0);
  const avg3 = typeof rawBattle.avg3A === "number" ? rawBattle.avg3A : calcAvg(total3A, count3A);
  const avg4 = typeof rawBattle.avg4A === "number" ? rawBattle.avg4A : calcAvg(total4A, count4A);
  const fmtAvg = (v) => (Number.isInteger(v) ? String(v) : v.toFixed(1));

  const avgSum = avg3 + avg4;
  const pct3 = avgSum > 0 ? Math.round((avg3 / avgSum) * 100) : 50;
  const pct4 = 100 - pct3;

  battleCard.innerHTML = "";
  const bTitle = document.createElement("div");
  bTitle.className = "pixel-font";
  bTitle.style.fontSize = "12px";
  bTitle.style.color = "var(--neon-gold)";
  bTitle.style.marginBottom = "12px";
  bTitle.textContent = "⚔️ P.3 VS P.4 NEON CLASS BATTLE (AVG COINS / PLAYER)";

  const labels = document.createElement("div");
  labels.className = "battle-labels";
  const l3 = document.createElement("span");
  l3.style.color = "var(--neon-cyan)";
  l3.textContent = `${avg3 > avg4 ? "👑 " : ""}P.3 (3A–3D · ${count3A} players): ${fmtAvg(avg3)} avg (${total3A.toLocaleString()}c · ${pct3}%)`;
  const l4 = document.createElement("span");
  l4.style.color = "var(--neon-pink)";
  l4.textContent = `${avg4 > avg3 ? "👑 " : ""}P.4 (4A–4C · ${count4A} players): ${fmtAvg(avg4)} avg (${total4A.toLocaleString()}c · ${pct4}%)`;
  labels.append(l3, l4);

  const track = document.createElement("div");
  track.className = "battle-bar-track";
  const fill3 = document.createElement("div");
  fill3.className = "battle-fill-3a";
  fill3.style.width = `${pct3}%`;
  const fill4 = document.createElement("div");
  fill4.className = "battle-fill-4a";
  fill4.style.width = `${pct4}%`;
  track.append(fill3, fill4);
  battleCard.append(bTitle, labels, track);

  const standings = Array.isArray(data.classStandings) ? data.classStandings : [];
  if (standings.length > 0) {
    const sWrap = document.createElement("div");
    sWrap.className = "lb-standings-wrap";
    standings.forEach((st, idx) => {
      const cls = String(st.className || "").trim().toUpperCase();
      const stTotal = Number(st.totalPoints || 0);
      const stCount = Number(st.studentCount || 0);
      const stAvg = typeof st.avgPoints === "number" ? st.avgPoints : calcAvg(stTotal, stCount);
      const isP3Class = /^3/.test(cls);
      const isActive = isP3Class ? p3Filter === cls : p4Filter === cls;

      const pill = document.createElement("button");
      pill.type = "button";
      pill.className = `lb-standing-pill${isP3Class ? " is-p3" : " is-p4"}${isActive ? " active" : ""}`;
      pill.title = isActive ? `Showing ${cls} — click to show all ${isP3Class ? "P.3" : "P.4"}` : `Click to filter ${cls} Top 10`;
      const medal = idx === 0 ? "🥇 " : idx === 1 ? "🥈 " : idx === 2 ? "🥉 " : "";
      pill.textContent = `${medal}${cls} (${stCount}): ${fmtAvg(stAvg)} avg · ${stTotal.toLocaleString()}c`;
      pill.addEventListener("click", () => {
        if (isP3Class) {
          state.leaderboardFilter.p3 = p3Filter === cls ? "ALL" : cls;
        } else {
          state.leaderboardFilter.p4 = p4Filter === cls ? "ALL" : cls;
        }
        renderLeaderboard();
      });
      sWrap.appendChild(pill);
    });
    battleCard.appendChild(sWrap);
  }

  const cols = document.getElementById("leaderboardCols");
  cols.innerHTML = "";
  const PODIUM = ["🥇", "🥈", "🥉"];

  const makeTopBox = ({ title, rows, tabs, activeTab, gradeKey, isP4 }) => {
    const box = document.createElement("div");
    box.className = "panel-box";

    const head = document.createElement("div");
    head.className = "lb-panel-head";
    const h3 = document.createElement("h3");
    h3.className = "display-font";
    h3.textContent = title;
    head.appendChild(h3);

    if (Array.isArray(tabs) && tabs.length > 0) {
      const tabBar = document.createElement("div");
      tabBar.className = "lb-class-tabs";
      tabBar.setAttribute("role", "tablist");
      tabs.forEach((t) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.setAttribute("role", "tab");
        btn.setAttribute("aria-selected", activeTab === t.id ? "true" : "false");
        btn.className = `lb-class-tab${isP4 ? " is-p4" : ""}${activeTab === t.id ? " active" : ""}`;
        btn.textContent = t.label;
        btn.addEventListener("click", () => {
          state.leaderboardFilter[gradeKey] = t.id;
          renderLeaderboard();
        });
        tabBar.appendChild(btn);
      });
      head.appendChild(tabBar);
    }

    const list = document.createElement("div");
    list.className = "rank-list";
    if (!rows || rows.length === 0) {
      const empty = document.createElement("div");
      empty.style.color = "var(--text-muted)";
      empty.textContent = "No scores yet.";
      list.appendChild(empty);
    } else {
      rows.forEach((entry, idx) => {
        const row = document.createElement("div");
        row.className = `rank-row clickable${entry.isSelf ? " self" : ""}${entry.hasEmperorCrown ? " emperor-row" : ""}`;
        row.title = "Click to visit student showroom";
        row.addEventListener("click", () => openStudentProfile(entry.class, entry.class_number));

        const left = document.createElement("span");
        left.style.cssText = "display:inline-flex; align-items:center; gap:9px;";
        const avWrap = document.createElement("span");
        avWrap.className = "leader-mini-avatar";
        avWrap.style.width = "36px";
        avWrap.style.height = "36px";
        avWrap.innerHTML = renderMiniAvatar(entry.gender || "girl", Boolean(entry.hasEmperorCrown), {
          hair: entry.equipped_hair,
          head: entry.equipped_head,
          torso: entry.equipped_torso,
          legs: entry.equipped_legs,
          shoes: entry.equipped_shoes,
          waist: entry.equipped_waist,
          outfit: entry.equipped_outfit,
          gloves: entry.equipped_gloves,
          neck: entry.equipped_neck,
          eyewear: entry.equipped_eyewear,
          facewear: entry.equipped_facewear,
          rings: entry.equipped_rings,
          accessory: entry.equipped_accessory,
          handheld: entry.equipped_handheld,
          shoulder: entry.equipped_shoulder,
          aura: entry.equipped_aura,
          equipped_pet: entry.equipped_pet
        });
        const labelSpan = document.createElement("span");
        const rankBadge = PODIUM[idx] || `#${idx + 1}`;
        const crownFx = entry.hasEmperorCrown ? " 👑🎆" : "";
        labelSpan.textContent = `${rankBadge} ${entry.display_name} (${entry.class} #${entry.class_number ?? "—"})${crownFx}`;
        left.append(avWrap, labelSpan);
        const right = document.createElement("strong");
        right.style.color = "var(--neon-gold)";
        right.textContent = `🪙 ${(entry.points ?? 0).toLocaleString()}`;
        row.append(left, right);
        list.appendChild(row);
      });
    }
    box.append(head, list);
    return box;
  };

  const p3Rows = p3Filter === "ALL" ? data.class3ATop : data.classTopByClass?.[p3Filter] || [];
  const p4Rows = p4Filter === "ALL" ? data.class4ATop : data.classTopByClass?.[p4Filter] || [];

  cols.append(
    makeTopBox({
      title: p3Filter === "ALL" ? "⚡ P.3 TOP 10" : `⚡ CLASS ${p3Filter} TOP 10`,
      rows: p3Rows,
      tabs: [
        { id: "ALL", label: "All P.3" },
        { id: "3A", label: "3A" },
        { id: "3B", label: "3B" },
        { id: "3C", label: "3C" },
        { id: "3D", label: "3D" }
      ],
      activeTab: p3Filter,
      gradeKey: "p3",
      isP4: false
    }),
    makeTopBox({
      title: p4Filter === "ALL" ? "🔥 P.4 TOP 10" : `🔥 CLASS ${p4Filter} TOP 10`,
      rows: p4Rows,
      tabs: [
        { id: "ALL", label: "All P.4" },
        { id: "4A", label: "4A" },
        { id: "4B", label: "4B" },
        { id: "4C", label: "4C" }
      ],
      activeTab: p4Filter,
      gradeKey: "p4",
      isP4: true
    })
  );

  const recent = document.getElementById("recentScoresList");
  recent.innerHTML = "";
  if (!data.recentScores || data.recentScores.length === 0) {
    const empty = document.createElement("div");
    empty.style.color = "var(--text-muted)";
    empty.textContent = "Play any game stage to start earning coins!";
    recent.appendChild(empty);
  } else {
    const gameMap = Object.fromEntries(state.games.map((g) => [g.folder, g.title]));
    data.recentScores.forEach((entry) => {
      const row = document.createElement("div");
      row.className = "rank-row";
      const left = document.createElement("span");
      left.textContent = `${gameMap[entry.game] || entry.game}${entry.score > 0 ? ` (Score: ${entry.score.toLocaleString()})` : ""}`;
      const right = document.createElement("strong");
      right.style.color = entry.points_awarded >= 0 ? "var(--neon-green)" : "var(--neon-red)";
      right.textContent = `${entry.points_awarded >= 0 ? "+" : ""}${entry.points_awarded} coins`;
      row.append(left, right);
      recent.appendChild(row);
    });
  }
}

/* =========================================================
   TEACHER ADMIN CONSOLE
   ========================================================= */
async function loadAdminOverview() {
  syncAdminSubTabs();
  try {
    const res = await fetch("/api/admin/overview", { credentials: "same-origin", cache: "no-store" });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      const sum = document.getElementById("adminSummaryText");
      if (sum) sum.textContent = data?.error || `Unable to load Teacher Console (${res.status}).`;
      return;
    }
    state.adminOverview = data;
    renderTeacherPanel();
    loadAdminClassActivity(state.adminClassFilter || "All");
  } catch (err) {
    const sum = document.getElementById("adminSummaryText");
    if (sum) sum.textContent = "Network error loading Teacher Console. Tap Refresh to retry.";
  }
}

setInterval(() => {
  if (
    state.activeView === "teacher" &&
    state.adminSubTab === "students" &&
    document.visibilityState === "visible" &&
    isAdminUser()
  ) {
    void loadAdminOverview();
  }
}, 12000);

function formatActivityDateTimeHkt(rawTs) {
  if (!rawTs) return "—";
  const str = String(rawTs).trim();
  const norm = str.includes("T") ? str : `${str.replace(" ", "T")}Z`;
  const ms = Date.parse(norm);
  if (!Number.isFinite(ms)) return str;
  const hk = new Date(ms + 8 * 3600 * 1000);
  const yyyy = hk.getUTCFullYear();
  const mm = String(hk.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(hk.getUTCDate()).padStart(2, "0");
  const hh = String(hk.getUTCHours()).padStart(2, "0");
  const mi = String(hk.getUTCMinutes()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd} ${hh}:${mi} HKT`;
}

function formatAdminStudentNameplate(name, cls, num) {
  const disp = name || "Student";
  const c = String(cls || "").trim();
  const n = num != null && String(num).trim() !== "" ? ` No. ${String(num).trim()}` : "";
  const hiddenTag = c.toUpperCase() === "4D" ? " [HIDDEN]" : "";
  return c ? `${disp} · ${c}${n}${hiddenTag}` : disp;
}

function formatActivityKindLabel(kind) {
  if (kind === "login") return "LOGIN";
  if (kind === "shop") return "SHOP";
  if (kind === "reward") return "REWARD";
  return "GAME";
}

let adminActivityFetchSeq = 0;

async function loadAdminClassActivity(classFilter = state.adminClassFilter || "All") {
  const titleEl = document.getElementById("adminClassActivityTitle");
  const kpisEl = document.getElementById("adminClassActivityKpis");
  const listEl = document.getElementById("adminClassActivityList");
  if (!listEl) return;

  const seq = ++adminActivityFetchSeq;
  const label = !classFilter || classFilter === "All" ? "ALL CLASSES" : `CLASS ${String(classFilter).toUpperCase()}`;
  const days = Number(state.adminActivityDays ?? 7);
  const type = state.adminActivityType || "all";
  const search = (state.adminActivitySearch || "").trim();
  if (titleEl) titleEl.textContent = `STUDENT ACTIVITY LOG — ${label}`;
  listEl.innerHTML = `<div class="admin-class-activity-empty">Loading activity for ${escapeHtml(label)}...</div>`;

  try {
    const qs = new URLSearchParams({
      class: String(classFilter || "All"),
      limit: "60",
      type,
      days: String(days),
      search
    });
    const res = await fetch(`/api/admin/class-activity?${qs.toString()}`, {
      credentials: "same-origin",
      cache: "no-store"
    });
    const data = await res.json();
    if (seq !== adminActivityFetchSeq) return;
    if (!res.ok || !data.ok) {
      listEl.innerHTML = `<div class="admin-class-activity-empty">${escapeHtml(data?.error || "Unable to load activity log.")}</div>`;
      return;
    }

    if (kpisEl) {
      const s = data.summary || {};
      kpisEl.innerHTML = "";
      [
        { label: "Active Students", value: Number(s.activeStudents ?? 0).toLocaleString() },
        { label: "Game Plays", value: Number(s.gameEvents ?? 0).toLocaleString() },
        { label: "Shop Purchases", value: Number(s.shopEvents ?? 0).toLocaleString() },
        { label: "Coins Awarded", value: `+${Number(s.coinsAwarded ?? 0).toLocaleString()}` }
      ].forEach((chip) => {
        const div = document.createElement("div");
        div.className = "admin-activity-kpi-chip";
        const sp = document.createElement("span");
        sp.textContent = chip.label;
        const stEl = document.createElement("strong");
        stEl.textContent = chip.value;
        div.append(sp, stEl);
        kpisEl.appendChild(div);
      });
    }

    const items = Array.isArray(data.items) ? data.items : [];
    listEl.innerHTML = "";
    if (items.length === 0) {
      const empty = document.createElement("div");
      empty.className = "admin-class-activity-empty";
      empty.textContent = `No matching activity recorded for ${label} in this filter window.`;
      listEl.appendChild(empty);
      return;
    }

    items.forEach((ev) => {
      const row = document.createElement("div");
      row.className = "admin-class-activity-row";

      const timeEl = document.createElement("span");
      timeEl.className = "admin-class-activity-time";
      timeEl.textContent = formatActivityDateTimeHkt(ev.timestamp);

      const kindBadge = document.createElement("span");
      const kindKey = ["game", "login", "shop", "reward"].includes(ev.kind) ? ev.kind : "game";
      kindBadge.className = `admin-act-kind-badge kind-${kindKey}`;
      kindBadge.textContent = formatActivityKindLabel(kindKey);

      const whoWrap = document.createElement("span");
      whoWrap.className = "admin-class-activity-who";
      const whoText = formatAdminStudentNameplate(ev.student_name || ev.login_id, ev.student_class, ev.class_number);
      if (ev.login_id) {
        const whoBtn = document.createElement("button");
        whoBtn.type = "button";
        whoBtn.className = "admin-act-who-btn";
        whoBtn.title = `Inspect ${whoText}`;
        whoBtn.textContent = whoText;
        whoBtn.addEventListener("click", () => openStudentActivityModal(ev.login_id));
        whoWrap.appendChild(whoBtn);
      } else {
        whoWrap.textContent = whoText;
      }

      const whatEl = document.createElement("span");
      whatEl.className = "admin-class-activity-what";
      const whatSummary = ev.kind === "login" ? ev.title : `${ev.title}${ev.detail ? ` — ${ev.detail}` : ""}`;
      whatEl.title = whatSummary;
      const titleStrong = document.createElement("strong");
      titleStrong.style.color = kindKey === "login" ? "#5eead4" : "#f8fafc";
      titleStrong.textContent = ev.title || "Activity";
      whatEl.appendChild(titleStrong);
      if (ev.kind !== "login" && ev.detail) {
        whatEl.appendChild(document.createTextNode(` · ${ev.detail}`));
      }

      row.append(timeEl, kindBadge, whoWrap, whatEl);
      listEl.appendChild(row);
    });
  } catch {
    if (seq !== adminActivityFetchSeq) return;
    listEl.innerHTML = `<div class="admin-class-activity-empty">Network error loading activity log.</div>`;
  }
}

function getAdminClassDisplayLabel(filterVal) {
  if (!filterVal || filterVal === "All") return "All Students";
  if (filterVal === "3") return "Primary 3";
  if (filterVal === "4") return "Primary 4";
  return `Class ${String(filterVal).toUpperCase()}`;
}

function formatAdminTimestamp(ts) {
  if (!ts) return "—";
  const raw = String(ts).trim();
  const parsed = Date.parse(raw.includes("T") ? raw : `${raw.replace(" ", "T")}Z`);
  if (!Number.isFinite(parsed)) return raw;
  try {
    return new Date(parsed).toLocaleString("en-HK", {
      timeZone: "Asia/Hong_Kong",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  } catch {
    return raw;
  }
}

function closeAdminActivityModal() {
  state.adminActivityLoginId = null;
  document.getElementById("adminActivityModal")?.classList.add("hidden");
}

async function openStudentActivityModal(loginId) {
  const modal = document.getElementById("adminActivityModal");
  const titleEl = document.getElementById("adminModalTitle");
  const subEl = document.getElementById("adminModalSub");
  const quickEl = document.getElementById("adminModalQuickBtns");
  const bodyEl = document.getElementById("adminModalBody");
  if (!modal || !bodyEl) return;

  audio.play("click");
  state.adminActivityLoginId = loginId;
  modal.classList.remove("hidden");
  titleEl.textContent = "LOADING STUDENT ACTIVITY...";
  subEl.textContent = `Fetching website history for ${loginId}...`;
  quickEl.innerHTML = "";
  bodyEl.innerHTML = `<div class="loading-msg pixel-font" style="padding:36px 12px;">LOADING ACTIVITY LOG...</div>`;

  try {
    const res = await fetch(`/api/admin/student-activity?loginId=${encodeURIComponent(loginId)}`, {
      credentials: "same-origin",
      cache: "no-store"
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      bodyEl.innerHTML = `<div class="error" style="padding:18px;">${escapeHtml(data.error || "Could not load student activity.")}</div>`;
      return;
    }

    const st = data.student;
    const sum = data.summary || {};
    const isLocked = Boolean(st.account_locked);
    titleEl.textContent = formatAdminStudentNameplate(st.display_name, st.class, st.class_number);
    subEl.innerHTML = "";
    const infoSpan = document.createElement("span");
    const lastActiveText = sum.lastActiveAt ? formatAdminTimestamp(sum.lastActiveAt) : st.last_login_date || "Never";
    infoSpan.textContent = `${st.full_name || st.display_name} · ID: ${st.login_id} · Last Active: ${lastActiveText}`;
    const statusPill = document.createElement("span");
    statusPill.className = `admin-status-pill ${isLocked ? "locked" : "active"}`;
    statusPill.textContent = isLocked ? "ACCOUNT LOCKED" : "ACTIVE";
    subEl.append(infoSpan, statusPill);

    // Quick Timeout & Lock/Unlock buttons right inside the popup header
    quickEl.innerHTML = "";
    const toBtn = document.createElement("button");
    toBtn.type = "button";
    toBtn.className = "btn-gold mini-btn";
    toBtn.textContent = "Timeout";
    toBtn.addEventListener("click", () => runAdminForceLogout({ loginId: st.login_id, label: st.display_name }));

    const lkBtn = document.createElement("button");
    lkBtn.type = "button";
    lkBtn.className = `${isLocked ? "btn-green" : "btn-red"} mini-btn`;
    lkBtn.textContent = isLocked ? "Unlock" : "Lock";
    lkBtn.addEventListener("click", () =>
      runAdminAccountLock({ loginId: st.login_id, locked: !isLocked, label: st.display_name })
    );
    quickEl.append(toBtn, lkBtn);

    bodyEl.innerHTML = "";

    // 1. Top 4 KPI Summary Cards (Coins, Subject Stages, 7-Day Activity, Shop & City)
    const statsGrid = document.createElement("div");
    statsGrid.className = "admin-modal-stats";
    const enTotal = sum.englishTotalCount ?? sum.totalGames ?? 0;
    const enCleared = sum.englishClearedCount ?? sum.gamesClearedCount ?? 0;
    const humTotal = sum.humanitiesTotalCount ?? 0;
    const humCleared = sum.humanitiesClearedCount ?? 0;
    [
      {
        label: "Coins & Streak",
        value: `${(st.points ?? 0).toLocaleString()} Coins`,
        sub: `${st.streak_days ?? 0}-day study streak`
      },
      {
        label: "Stages Cleared",
        value: `${sum.gamesClearedCount ?? 0} / ${enTotal + humTotal || sum.totalGames || 0}`,
        sub:
          humTotal > 0
            ? `EN ${enCleared}/${enTotal} · 人文科學 ${humCleared}/${humTotal}`
            : `EN ${enCleared}/${enTotal} · ${sum.totalPlays ?? 0} plays`
      },
      {
        label: "Last 7 Days",
        value: `${sum.playsLast7Days ?? 0} Plays`,
        sub: `${sum.loginsLast7Days ?? 0} logins · +${(sum.coinsLast7Days ?? 0).toLocaleString()} coins`
      },
      {
        label: "Shop & City",
        value: `${sum.purchasesCount ?? 0} Items`,
        sub: `${sum.plotsOwnedCount ?? 0} plot(s) · ${sum.housesBuiltCount ?? 0} house(s)`
      }
    ].forEach((kpi) => {
      const card = document.createElement("div");
      card.className = "admin-kpi-card";
      const lbl = document.createElement("div");
      lbl.className = "admin-kpi-label";
      lbl.textContent = kpi.label;
      const val = document.createElement("div");
      val.className = "admin-kpi-val display-font";
      val.textContent = kpi.value;
      const sub = document.createElement("div");
      sub.className = "admin-kpi-sub";
      sub.textContent = kpi.sub;
      card.append(lbl, val, sub);
      statsGrid.appendChild(card);
    });
    bodyEl.appendChild(statsGrid);

    // Build unified timeline fallback if older payload
    const timeline = Array.isArray(data.timeline)
      ? data.timeline
      : (data.scoreLogs || []).map((entry) => ({
          kind: entry.kind || "game",
          title: entry.label,
          detail: entry.score > 0 ? `Score ${entry.score.toLocaleString()}` : "",
          score: entry.score,
          points_delta: entry.points_awarded,
          timestamp: entry.created_at
        }));

    // 2. 3-Tab Switcher inside Modal
    let activeTab = state.adminModalTab || "timeline";
    let timelineType = "all";
    let timelineQuery = "";
    let stageSubject = "All";

    const tabsBar = document.createElement("div");
    tabsBar.className = "admin-modal-tabs";
    const paneHost = document.createElement("div");

    const tabDefs = [
      { id: "timeline", label: `Activity Timeline (${timeline.length})` },
      { id: "stages", label: `Stages Progress (${(data.gameProgress || []).length})` },
      { id: "shop", label: `Profile, Shop & City (${(data.purchases || []).length})` }
    ];

    const renderModalPane = () => {
      tabsBar.innerHTML = "";
      tabDefs.forEach((td) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = `tab${activeTab === td.id ? " active" : ""}`;
        b.textContent = td.label;
        b.addEventListener("click", () => {
          audio.play("click");
          activeTab = td.id;
          state.adminModalTab = td.id;
          renderModalPane();
        });
        tabsBar.appendChild(b);
      });

      paneHost.innerHTML = "";

      if (activeTab === "timeline") {
        const sec = document.createElement("div");
        sec.className = "admin-activity-section";
        const toolbar = document.createElement("div");
        toolbar.className = "admin-activity-toolbar";

        const pillGroup = document.createElement("div");
        pillGroup.className = "admin-activity-pill-group";
        [
          { id: "all", label: "All" },
          { id: "game", label: "Games" },
          { id: "login", label: "Logins" },
          { id: "shop", label: "Shop" },
          { id: "reward", label: "Rewards" }
        ].forEach((opt) => {
          const p = document.createElement("button");
          p.type = "button";
          p.className = `admin-filter-pill${timelineType === opt.id ? " active" : ""}`;
          p.textContent = opt.label;
          p.addEventListener("click", () => {
            timelineType = opt.id;
            renderTimelineList();
            pillGroup.querySelectorAll(".admin-filter-pill").forEach((el, idx) => {
              el.classList.toggle("active", ["all", "game", "login", "shop", "reward"][idx] === timelineType);
            });
          });
          pillGroup.appendChild(p);
        });

        const searchInp = document.createElement("input");
        searchInp.type = "search";
        searchInp.className = "search-input admin-activity-search";
        searchInp.placeholder = "Filter student history...";
        searchInp.value = timelineQuery;
        searchInp.addEventListener("input", () => {
          timelineQuery = searchInp.value.trim().toLowerCase();
          renderTimelineList();
        });

        toolbar.append(pillGroup, searchInp);
        sec.appendChild(toolbar);

        const list = document.createElement("div");
        list.className = "admin-activity-feed";
        sec.appendChild(list);

        function renderTimelineList() {
          list.innerHTML = "";
          const rows = timeline.filter((item) => {
            if (timelineType !== "all" && item.kind !== timelineType) return false;
            if (timelineQuery) {
              const hay = `${item.title || ""} ${item.detail || ""} ${item.kind || ""}`.toLowerCase();
              if (!hay.includes(timelineQuery)) return false;
            }
            return true;
          });
          if (rows.length === 0) {
            const empty = document.createElement("div");
            empty.className = "admin-activity-empty";
            empty.textContent = "No activity entries match that filter.";
            list.appendChild(empty);
            return;
          }
          rows.forEach((entry) => {
            const row = document.createElement("div");
            row.className = "admin-feed-row";
            const left = document.createElement("div");
            const topLine = document.createElement("div");
            topLine.style.display = "flex";
            topLine.style.alignItems = "center";
            topLine.style.gap = "7px";
            topLine.style.flexWrap = "wrap";
            const badge = document.createElement("span");
            const kindKey = ["game", "login", "shop", "reward"].includes(entry.kind) ? entry.kind : "game";
            badge.className = `admin-act-kind-badge kind-${kindKey}`;
            badge.textContent = formatActivityKindLabel(kindKey);
            const main = document.createElement("strong");
            main.textContent = `${entry.title}${entry.detail ? ` · ${entry.detail}` : ""}`;
            topLine.append(badge, main);

            const meta = document.createElement("div");
            meta.className = "admin-feed-time";
            meta.textContent = formatAdminTimestamp(entry.timestamp);
            left.append(topLine, meta);

            const delta = Number(entry.points_delta ?? 0);
            const pts = document.createElement("strong");
            if (delta !== 0) {
              pts.style.color = delta > 0 ? "var(--neon-green)" : "var(--neon-gold)";
              pts.textContent = `${delta > 0 ? "+" : ""}${delta.toLocaleString()} coins`;
            } else {
              pts.style.color = "var(--text-muted)";
              pts.textContent = entry.kind === "login" ? "Session" : "0 coins";
            }
            row.append(left, pts);
            list.appendChild(row);
          });
        }

        renderTimelineList();
        paneHost.appendChild(sec);
        return;
      }

      if (activeTab === "stages") {
        const gamesSec = document.createElement("div");
        gamesSec.className = "admin-activity-section";
        const toolbar = document.createElement("div");
        toolbar.className = "admin-activity-toolbar";
        const subjGroup = document.createElement("div");
        subjGroup.className = "admin-activity-pill-group";
        ["All", "English", "人文科學"].forEach((subj) => {
          const p = document.createElement("button");
          p.type = "button";
          p.className = `admin-filter-pill${stageSubject === subj ? " active" : ""}`;
          p.textContent = subj;
          p.addEventListener("click", () => {
            stageSubject = subj;
            renderModalPane();
          });
          subjGroup.appendChild(p);
        });
        toolbar.appendChild(subjGroup);
        gamesSec.appendChild(toolbar);

        const filteredGames = (data.gameProgress || []).filter(
          (g) => stageSubject === "All" || (g.subject || "English") === stageSubject
        );
        if (filteredGames.length === 0) {
          const empty = document.createElement("div");
          empty.className = "admin-activity-empty";
          empty.textContent = "No stages played in this subject category yet.";
          gamesSec.appendChild(empty);
        } else {
          const wrap = document.createElement("div");
          wrap.className = "admin-table-wrap";
          const tbl = document.createElement("table");
          tbl.innerHTML = `<thead><tr><th>Stage</th><th>Subject / Track</th><th>Best Score</th><th>Plays</th><th>Clears</th><th>Last Played</th></tr></thead>`;
          const tb = document.createElement("tbody");
          filteredGames.forEach((g) => {
            const tr = document.createElement("tr");
            [
              `${g.title}${g.tag ? ` (${g.tag})` : ""}`,
              `${g.subject || "English"} · ${g.track || "—"}`,
              g.best_score.toLocaleString(),
              g.play_count,
              g.completed_count,
              formatAdminTimestamp(g.last_played_at)
            ].forEach((cell) => {
              const td = document.createElement("td");
              td.textContent = String(cell);
              tr.appendChild(td);
            });
            tb.appendChild(tr);
          });
          tbl.appendChild(tb);
          wrap.appendChild(tbl);
          gamesSec.appendChild(wrap);
        }
        paneHost.appendChild(gamesSec);
        return;
      }

      // Tab 3: Profile, Shop & City
      const lookStrip = document.createElement("div");
      lookStrip.className = "admin-activity-section";
      const lookH = document.createElement("h4");
      lookH.className = "display-font";
      lookH.textContent = "CURRENT EQUIPPED PROFILE & SHOWROOM";
      const lookTags = document.createElement("div");
      lookTags.className = "admin-activity-chips";
      [
        `Hair: ${st.equipped_hair}`,
        `Outfit: ${st.equipped_outfit}`,
        `Accessory: ${st.equipped_accessory}`,
        `Background: ${st.equipped_background}`,
        st.equipped_vehicle ? `Vehicle: ${st.equipped_vehicle}` : null,
        st.equipped_pet ? `Pet: ${st.equipped_pet}` : null,
        st.equipped_gadget ? `Display: ${st.equipped_gadget}` : null
      ]
        .filter(Boolean)
        .forEach((txt) => {
          const sp = document.createElement("span");
          sp.className = "tag";
          sp.textContent = txt;
          lookTags.appendChild(sp);
        });
      lookStrip.append(lookH, lookTags);
      paneHost.appendChild(lookStrip);

      const shopSec = document.createElement("div");
      shopSec.className = "admin-activity-section";
      const shopH = document.createElement("h4");
      shopH.className = "display-font";
      shopH.textContent = `SHOP, STYLE, BACKGROUND & FURNITURE PURCHASES (${data.purchases.length})`;
      shopSec.appendChild(shopH);
      if (data.purchases.length === 0) {
        const empty = document.createElement("div");
        empty.className = "admin-activity-empty";
        empty.textContent = "No items purchased yet.";
        shopSec.appendChild(empty);
      } else {
        const list = document.createElement("div");
        list.className = "admin-activity-feed";
        data.purchases.forEach((p) => {
          const row = document.createElement("div");
          row.className = "admin-feed-row";
          const left = document.createElement("div");
          const main = document.createElement("div");
          main.style.fontWeight = "800";
          main.textContent = `${p.name} `;
          const cat = document.createElement("span");
          cat.className = "tag track";
          cat.textContent = p.category;
          main.appendChild(cat);
          const meta = document.createElement("div");
          meta.className = "admin-feed-time";
          meta.textContent = `Bought ${formatAdminTimestamp(p.purchased_at)}`;
          left.append(main, meta);

          const price = document.createElement("strong");
          price.style.color = "var(--neon-gold)";
          price.textContent = `${(p.price ?? 0).toLocaleString()} coins`;
          row.append(left, price);
          list.appendChild(row);
        });
        shopSec.appendChild(list);
      }
      paneHost.appendChild(shopSec);

      const citySec = document.createElement("div");
      citySec.className = "admin-activity-section";
      const cityH = document.createElement("h4");
      cityH.className = "display-font";
      cityH.textContent = `ARCADE CITY LAND PLOTS & HOUSES (${data.cityPlots.length})`;
      citySec.appendChild(cityH);
      if (data.cityPlots.length === 0) {
        const empty = document.createElement("div");
        empty.className = "admin-activity-empty";
        empty.textContent = "Does not own any Arcade City land plots yet.";
        citySec.appendChild(empty);
      } else {
        const list = document.createElement("div");
        list.className = "admin-activity-feed";
        data.cityPlots.forEach((plot) => {
          const row = document.createElement("div");
          row.className = "admin-feed-row";
          const left = document.createElement("div");
          const main = document.createElement("div");
          main.style.fontWeight = "800";
          main.textContent = `${plot.address} (${String(plot.size || "").toUpperCase()} · ${plot.dims})`;
          const meta = document.createElement("div");
          meta.className = "admin-feed-time";
          if (plot.house) {
            const placedNames = (plot.house.placedItems || []).map((i) => i.name).join(", ");
            meta.textContent = `House: ${plot.house.name} (${plot.house.status === "building" ? `Building · ${formatCountdown(plot.house.remainingMs)}` : "Complete"})${placedNames ? ` · Inside: ${placedNames}` : ""}`;
          } else {
            meta.textContent = `Empty plot (ready to build) · Bought ${formatAdminTimestamp(plot.purchased_at)}`;
          }
          left.append(main, meta);

          const price = document.createElement("strong");
          price.style.color = "var(--neon-cyan)";
          price.textContent = `${(plot.price ?? 0).toLocaleString()} coins`;
          row.append(left, price);
          list.appendChild(row);
        });
        citySec.appendChild(list);
      }
      paneHost.appendChild(citySec);
    };

    bodyEl.append(tabsBar, paneHost);
    renderModalPane();
  } catch {
    bodyEl.innerHTML = `<div class="error" style="padding:18px;">Network error while loading student activity.</div>`;
  }
}

async function runAdminForceLogout({ loginId, classPrefix, label }) {
  audio.play("click");
  const res = await fetch("/api/admin/force-logout", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(loginId ? { loginId } : { classPrefix })
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    audio.play("error");
    showBanner(data.error || "Could not force timeout.");
    return;
  }
  audio.play("portal");
  showBanner(
    loginId
      ? `⏱️ Timed out and signed out ${label || loginId}.`
      : `⏱️ Timed out and signed out ${data.affectedCount} student(s) in ${getAdminClassDisplayLabel(classPrefix)}.`
  );
  await loadAdminOverview();
}

async function runAdminAccountLock({ loginId, classPrefix, locked, label }) {
  if (!loginId) {
    const verb = locked ? "LOCK" : "UNLOCK";
    const targetDesc = `ALL student accounts in ${getAdminClassDisplayLabel(classPrefix)}`;
    const extra = locked ? " (Active sessions will be logged out immediately.)" : "";
    if (!confirm(`${verb} ${targetDesc}?${extra}`)) return;
  }

  audio.play("click");
  const res = await fetch("/api/admin/account-lock", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(loginId ? { loginId, locked } : { classPrefix, locked })
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    audio.play("error");
    showBanner(data.error || "Could not update account lock.");
    return;
  }
  audio.play("coin");
  showBanner(
    loginId
      ? `${locked ? "🔒 Locked" : "🔓 Unlocked"} account for ${label || loginId}.`
      : `${locked ? "🔒 Locked" : "🔓 Unlocked"} ${data.affectedCount} account(s) in ${getAdminClassDisplayLabel(classPrefix)}.`
  );
  await loadAdminOverview();
  if (state.adminActivityLoginId && (!loginId || state.adminActivityLoginId.toLowerCase() === loginId.toLowerCase())) {
    openStudentActivityModal(state.adminActivityLoginId);
  }
}

async function runAdminUnlockLogins({ loginId, unlockAll, label, button }) {
  return withAdminButtonBusy(button, "Unlocking...", async () => {
    audio.play("click");
    const payload = unlockAll ? { unlock_all: true } : { login_id: loginId };
    const res = await fetch("/api/admin/unlock-logins", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      audio.play("error");
      showBanner(data.error || "Could not unlock login attempts.");
      return;
    }
    audio.play("coin");
    showBanner(
      unlockAll
        ? `Cleared all login lockouts (${data.clearedCount ?? 0} record(s)).`
        : `Cleared login lockout for ${label || loginId}.`
    );
    await loadAdminOverview();
  });
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function syncAdminSubTabs() {
  document.getElementById("adminPaneStudents")?.classList.toggle("hidden", state.adminSubTab !== "students");
  document.getElementById("adminPaneCoins")?.classList.toggle("hidden", state.adminSubTab !== "coins");
  document.getElementById("adminPaneStages")?.classList.toggle("hidden", state.adminSubTab !== "stages");
  document.getElementById("adminPaneDefend")?.classList.toggle("hidden", state.adminSubTab !== "defend");
  document.getElementById("adminPaneMessages")?.classList.toggle("hidden", state.adminSubTab !== "messages");
  document.getElementById("adminPaneMp")?.classList.toggle("hidden", state.adminSubTab !== "mp");
  document.querySelectorAll("#adminSubTabs .tab").forEach((el) => {
    el.classList.toggle("active", el.dataset.adminSubtab === state.adminSubTab);
  });
  if (state.adminSubTab === "defend") {
    void loadAdminDefendOverview();
  }
  if (state.adminSubTab === "messages") {
    inboxCtrl.renderAdminPane();
  }
  if (state.adminSubTab === "mp") {
    const pubSlot = document.getElementById("adminMpPublisherSlot");
    const repSlot = document.getElementById("adminMpReportsSlot");
    if (pubSlot || repSlot) {
      void loadMpReportsModule()
        .then(({ mountMpPublisherPanel, mountMpReportsDashboard }) => {
          if (state.adminSubTab !== "mp") return;
          if (pubSlot) mountMpPublisherPanel(pubSlot, { onNotify: (msg) => showBanner(msg, true) });
          if (repSlot) mountMpReportsDashboard(repSlot, { onNotify: (msg) => showBanner(msg, true) });
        })
        .catch(() => {
          showBanner("Could not load Multiplayer Reports panel.", true);
        });
    }
  }
}

async function loadAdminDefendOverview() {
  const metaEl = document.getElementById("adminDefendMeta");
  const gridEl = document.getElementById("adminDefendGrid");
  if (!gridEl) return;
  gridEl.innerHTML = "<div style='color:var(--text-soft);'>Loading 8 class battlefields...</div>";
  try {
    const res = await fetch("/api/warfare?overview=1", { credentials: "same-origin", cache: "no-store" });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.ok) {
      gridEl.innerHTML = "<div style='color:#fda4af;'>Failed to load warfare overview.</div>";
      return;
    }
    const c = data.campaign;
    if (metaEl && c) {
      metaEl.textContent = `Weekly Battlefield: ${c.mapName || c.mapId} (Day ${c.dayNumber}/7) - same map for every class, rotates Monday 00:00 HKT (${formatCampaignCountdown(c.remainingMs)} left)`;
    }
    gridEl.innerHTML = "";
    for (const clsRow of data.classes || []) {
      const card = document.createElement("div");
      card.style.cssText = "background:rgba(15,23,42,0.88); border:1.5px solid rgba(56,189,248,0.35); border-radius:12px; padding:10px; display:flex; flex-direction:column; gap:6px;";
      const head = document.createElement("div");
      head.style.cssText = "display:flex; justify-content:space-between; font-weight:900; color:#fef08a;";
      const phaseTag = String(clsRow.status || "active").toUpperCase();
      head.textContent = `${clsRow.className.toUpperCase()} - ${clsRow.mapName} [${phaseTag}]`;
      const stats = document.createElement("div");
      stats.style.cssText = "font-size:12px; color:#cbd5e1; font-weight:700;";
      const champInfo = clsRow.championLabel ? ` | Hero: ${clsRow.championLabel}` : "";
      stats.textContent = `Wave ${clsRow.waveNumber}/${clsRow.maxWaves || 15} (Best ${clsRow.highestWave}) | ${clsRow.bondPool} Bonds | Keep ${clsRow.citadelHp}/${clsRow.maxCitadelHp} | Metal: ${clsRow.topMetalName}${champInfo}`;
      const btns = document.createElement("div");
      btns.style.cssText = "display:flex; gap:6px; flex-wrap:wrap; margin-top:4px;";

      const openBtn = document.createElement("button");
      openBtn.type = "button";
      openBtn.className = "mini-btn btn-cyan";
      openBtn.textContent = "Inspect Arena";
      openBtn.addEventListener("click", () => switchView("defend", { defendClass: clsRow.className }));

      const grantBtn = document.createElement("button");
      grantBtn.type = "button";
      grantBtn.className = "mini-btn btn-green";
      grantBtn.textContent = "+100 Bonds";
      grantBtn.addEventListener("click", async () => {
        await fetch("/api/warfare/admin", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ className: clsRow.className, action: "grant_bonds", delta: 100 })
        });
        void loadAdminDefendOverview();
      });

      const rollBtn = document.createElement("button");
      rollBtn.type = "button";
      rollBtn.className = "mini-btn btn-gold";
      rollBtn.textContent = "Restore Keep";
      rollBtn.addEventListener("click", async () => {
        await fetch("/api/warfare/admin", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ className: clsRow.className, action: "restore_citadel" })
        });
        void loadAdminDefendOverview();
      });

      const bossBtn = document.createElement("button");
      bossBtn.type = "button";
      bossBtn.className = "mini-btn btn-red";
      bossBtn.textContent = "Wave 15 Boss";
      bossBtn.addEventListener("click", async () => {
        await fetch("/api/warfare/admin", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ className: clsRow.className, action: "set_wave", waveNumber: 15 })
        });
        void loadAdminDefendOverview();
      });

      btns.append(openBtn, grantBtn, rollBtn, bossBtn);
      card.append(head, stats, btns);
      gridEl.appendChild(card);
    }
  } catch {
    gridEl.innerHTML = "<div style='color:#fda4af;'>Network error loading warfare overview.</div>";
  }
}

function renderTeacherPanel() {
  syncAdminSubTabs();
  const data = state.adminOverview;
  if (!data) return;

  const sortedStudents = data.students.slice().sort((a, b) => {
    const clsCmp = String(a.class || "").localeCompare(String(b.class || ""));
    if (clsCmp !== 0) return clsCmp;
    const na =
      a.class_number != null && String(a.class_number).trim() !== ""
        ? Number(a.class_number)
        : Number.MAX_SAFE_INTEGER;
    const nb =
      b.class_number != null && String(b.class_number).trim() !== ""
        ? Number(b.class_number)
        : Number.MAX_SAFE_INTEGER;
    if (Number.isFinite(na) && Number.isFinite(nb) && na !== nb) return na - nb;
    return String(a.display_name || "").localeCompare(String(b.display_name || ""));
  });

  const select = document.getElementById("adminStudentSelect");
  const prevVal = select.value;
  select.innerHTML = "";
  sortedStudents.forEach((s) => {
    const opt = document.createElement("option");
    opt.value = s.login_id;
    const numPart = s.class_number != null ? ` #${s.class_number}` : "";
    opt.textContent = `${s.class || "—"}${numPart} ${s.display_name || s.login_id} (${s.points ?? 0} coins)${s.account_locked ? " [LOCKED]" : ""}`;
    select.appendChild(opt);
  });
  if (prevVal) select.value = prevVal;

async function toggleClassFeatureLock(className, targetKey, locked, btn = null) {
  return withAdminButtonBusy(btn, "Saving...", async () => {
    const res = await fetch("/api/admin/class-lock", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ className, targetKey, locked })
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      audio.play("error");
      showBanner(data?.error || "Unable to update class lock.");
      return;
    }
    if (state.adminOverview && data.classLocks) {
      state.adminOverview.classLocks = data.classLocks;
    }
    audio.play(locked ? "click" : "coin");
    const clsText = className === "ALL" ? "All Classes" : `Class ${className}`;
    showBanner(`${locked ? "🔒 Locked" : "🔓 Unlocked"} for ${clsText}.`);
    renderTeacherPanel();
  });
}

function renderAdminFeatureLocks() {
  const row = document.getElementById("adminFeatureLocksRow");
  if (!row || !state.adminOverview) return;
  const cls = state.adminLockClass || "ALL";
  const allLocks = state.adminOverview.classLocks || {};
  const ALL_CLS = ["3A", "3B", "3C", "3D", "4A", "4B", "4C", "4D"];
  const FEATURES = [
    { key: "feature:games", label: "All Games", icon: "🎮" },
    { key: "feature:safari", label: "Safari", icon: "SF" },
    { key: "feature:fishing", label: "Fishing", icon: "🎣" },
    { key: "feature:pet", label: "Class Pet", icon: "🐾" },
    { key: "feature:poh", label: "My House", icon: "🏡" },
    { key: "feature:city", label: "Arcade City", icon: "🏙️" },
    { key: "feature:defend", label: "DEFEND!", icon: "DF" },
    { key: "feature:greenhouse", label: "Greenhouse", icon: "GH" },
    { key: "feature:playground", label: "Playground", icon: "PG" }
  ];

  const colHead = document.getElementById("adminStageLockColHead");
  if (colHead) {
    colHead.textContent = cls === "ALL" ? "Lock (All Classes)" : `Lock for ${cls}`;
  }

  row.innerHTML = "";
  const labelSpan = document.createElement("div");
  labelSpan.style.cssText = "width:100%; font-size:12px; font-weight:800; color:var(--text-soft); margin-bottom:2px;";
  labelSpan.textContent =
    cls === "ALL"
      ? "Toggle feature locks across ALL classes (3A-4D):"
      : cls === "4D"
        ? "Toggle feature locks specifically for Class 4D [HIDDEN]:"
        : `Toggle feature locks specifically for Class ${cls}:`;
  row.appendChild(labelSpan);

  FEATURES.forEach((f) => {
    const isLocked =
      cls === "ALL"
        ? ALL_CLS.every((c) => Boolean(allLocks[c]?.[f.key]))
        : Boolean(allLocks[cls]?.[f.key]);
    const lockedCount = ALL_CLS.filter((c) => Boolean(allLocks[c]?.[f.key])).length;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `mini-btn ${isLocked ? "btn-red" : "btn-ghost"}`;
    btn.style.padding = "8px 12px";
    btn.textContent =
      cls === "ALL"
        ? `${f.icon} ${f.label}: ${isLocked ? "🔒 All Locked" : lockedCount > 0 ? `🔒 ${lockedCount}/7` : "🔓 Open"}`
        : `${f.icon} ${f.label}: ${isLocked ? "🔒 Locked" : "🔓 Open"}`;
    btn.addEventListener("click", () => toggleClassFeatureLock(cls, f.key, !isLocked, btn));
    row.appendChild(btn);
  });
}

  renderAdminFeatureLocks();
  const gamesBody = document.getElementById("adminGamesBody");
  gamesBody.innerHTML = "";
  const stageQuery = (document.getElementById("adminStageSearch")?.value || "").trim().toLowerCase();
  const filteredGames = data.games.filter((g) => {
    if (state.adminStageFilter === "Tools") {
      if (g.track !== "Tools") return false;
    } else if (state.adminStageFilter !== "All") {
      const clsMatch = g.classLevel === state.adminStageFilter || String(g.tag || "").toUpperCase().includes(state.adminStageFilter);
      if (!clsMatch) return false;
    }
    if (!stageQuery) return true;
    return `${g.title} ${g.folder} ${g.track} ${g.tag}`.toLowerCase().includes(stageQuery);
  });

  if (filteredGames.length === 0) {
    const emptyTr = document.createElement("tr");
    const emptyTd = document.createElement("td");
    emptyTd.colSpan = 5;
    emptyTd.style.textAlign = "center";
    emptyTd.style.color = "var(--text-muted)";
    emptyTd.style.padding = "18px";
    emptyTd.textContent = "No stages match this filter.";
    emptyTr.appendChild(emptyTd);
    gamesBody.appendChild(emptyTr);
  } else {
    filteredGames.forEach((g) => {
      const tr = document.createElement("tr");
      const tdTitle = document.createElement("td");
      tdTitle.innerHTML = `<strong>${escapeHtml(g.title)}</strong><div class="admin-student-name-sub">${escapeHtml(g.folder)}</div>`;
      const tdClass = document.createElement("td");
      tdClass.innerHTML = `<span class="admin-class-pill">${escapeHtml(g.tag)}</span>`;
      const tdTrack = document.createElement("td");
      tdTrack.textContent = g.track;

      const tdPin = document.createElement("td");
      const pinBtn = document.createElement("button");
      pinBtn.type = "button";
      pinBtn.className = `mini-btn ${g.pinned ? "btn-green" : "btn-ghost"}`;
      pinBtn.textContent = g.pinned ? "📌 Pinned" : "Pin";
      pinBtn.addEventListener("click", () => toggleGameSetting(g.folder, { pinned: !g.pinned }, pinBtn));
      tdPin.appendChild(pinBtn);

      const tdLock = document.createElement("td");
      const lockBtn = document.createElement("button");
      lockBtn.type = "button";
      const lockCls = state.adminLockClass || "ALL";
      if (lockCls === "ALL") {
        lockBtn.className = `mini-btn ${g.locked ? "btn-red" : "btn-ghost"}`;
        lockBtn.textContent = g.locked ? "🔒 Locked (All)" : "Unlocked";
        lockBtn.addEventListener("click", () => toggleGameSetting(g.folder, { locked: !g.locked }, lockBtn));
      } else {
        const clsLocked = Boolean((data.classLocks || {})[lockCls]?.[`game:${g.folder}`]);
        const effLocked = clsLocked || g.locked;
        lockBtn.className = `mini-btn ${effLocked ? "btn-red" : "btn-ghost"}`;
        lockBtn.textContent = clsLocked ? `🔒 Locked (${lockCls})` : g.locked ? "🔒 Global Lock" : "Unlocked";
        lockBtn.addEventListener("click", () => toggleClassFeatureLock(lockCls, `game:${g.folder}`, !clsLocked, lockBtn));
      }
      tdLock.appendChild(lockBtn);

      tr.append(tdTitle, tdClass, tdTrack, tdPin, tdLock);
      gamesBody.appendChild(tr);
    });
  }

  const progressByStudent = new Map();
  data.progress.forEach((p) => {
    const key = p.login_id.toLowerCase();
    if (!progressByStudent.has(key)) progressByStudent.set(key, []);
    progressByStudent.get(key).push(p);
  });

  const classStudents = sortedStudents.filter((s) => {
    if (state.adminClassFilter === "All") return true;
    return (s.class || "").toUpperCase().startsWith(state.adminClassFilter);
  });

  const q = (document.getElementById("adminStudentSearch")?.value || "").trim().toLowerCase();
  const students = q
    ? classStudents.filter((s) =>
        `${s.display_name || ""} ${s.full_name || ""} ${s.login_id || ""} ${s.class || ""} ${s.class_number ?? ""}`
          .toLowerCase()
          .includes(q)
      )
    : classStudents;

  const classLabel = getAdminClassDisplayLabel(state.adminClassFilter);
  const lockedInClass = classStudents.filter((s) => s.account_locked).length;
  const allLockedInClass = classStudents.length > 0 && lockedInClass === classStudents.length;

  // Update KPI summary cards & sub-tab visibility
  const activeCount = classStudents.length - lockedInClass;
  const totalClassCoins = classStudents.reduce((sum, s) => sum + Number(s.points ?? 0), 0);
  const pinnedCount = data.games.filter((g) => g.pinned).length;
  const lockedStageCount = data.games.filter((g) => g.locked).length;

  const setTxt = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };
  setTxt("adminKpiStudents", `${students.length} / ${classStudents.length}`);
  setTxt("adminKpiStudentsSub", classLabel);
  setTxt("adminKpiLocks", `${activeCount} / ${lockedInClass}`);
  setTxt("adminKpiCoins", `🪙 ${totalClassCoins.toLocaleString()}`);
  setTxt("adminKpiStages", `${pinnedCount} 📌 / ${lockedStageCount} 🔒`);

  syncAdminSubTabs();

  // Update top-of-list bulk class action buttons dynamically
  const bulkTimeoutBtn = document.getElementById("adminBulkTimeoutBtn");
  const bulkLockToggleBtn = document.getElementById("adminBulkLockToggleBtn");
  const bulkUnlockBtn = document.getElementById("adminBulkUnlockBtn");

  if (bulkTimeoutBtn) {
    bulkTimeoutBtn.textContent = `⏱️ Timeout ${classLabel} (${classStudents.length})`;
    bulkTimeoutBtn.disabled = classStudents.length === 0;
  }
  if (bulkLockToggleBtn) {
    if (allLockedInClass) {
      bulkLockToggleBtn.className = "btn-green mini-btn";
      bulkLockToggleBtn.textContent = `🔓 Unlock All ${classLabel} (${lockedInClass})`;
      bulkLockToggleBtn.dataset.nextLocked = "false";
    } else {
      bulkLockToggleBtn.className = "btn-red mini-btn";
      bulkLockToggleBtn.textContent = `🔒 Lock All ${classLabel}`;
      bulkLockToggleBtn.dataset.nextLocked = "true";
    }
    bulkLockToggleBtn.disabled = classStudents.length === 0;
  }
  if (bulkUnlockBtn) {
    const showPartialUnlock = lockedInClass > 0 && !allLockedInClass;
    bulkUnlockBtn.classList.toggle("hidden", !showPartialUnlock);
    bulkUnlockBtn.textContent = `🔓 Unlock All ${classLabel} (${lockedInClass} locked)`;
  }

  document.getElementById("adminSummaryText").textContent =
    `Showing ${students.length} of ${classStudents.length} in ${classLabel} · ${lockedInClass} locked · ${data.games.filter((g) => g.pinned).length} stages pinned · ${data.games.filter((g) => g.locked).length} stages locked.`;

  const unlockAllBtn = document.getElementById("adminUnlockAllLoginsBtn");
  if (unlockAllBtn && !unlockAllBtn.disabled) {
    const lockedLogins = Number(data.lockedLoginsCount ?? 0);
    unlockAllBtn.textContent = lockedLogins > 0 ? `Unlock All Logins (${lockedLogins})` : "Unlock All Logins";
    unlockAllBtn.classList.toggle("has-locked", lockedLogins > 0);
  }

  const gameTitles = Object.fromEntries(data.games.map((g) => [g.folder, g.title]));
  const tbody = document.getElementById("adminStudentsBody");
  tbody.innerHTML = "";

  if (students.length === 0) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 5;
    td.style.textAlign = "center";
    td.style.color = "var(--text-muted)";
    td.style.padding = "18px";
    td.textContent = "No students match this class or search filter.";
    tr.appendChild(td);
    tbody.appendChild(tr);
    return;
  }

  students.forEach((s) => {
    const list = progressByStudent.get(s.login_id.toLowerCase()) || [];
    const cleared = list.filter((p) => p.completed_count > 0).length;
    const totalPlays = list.reduce((sum, p) => sum + Number(p.play_count ?? 0), 0);
    const pct = data.games.length > 0 ? Math.round((cleared / data.games.length) * 100) : 0;
    const topPlayed = list
      .slice()
      .sort((a, b) => b.best_score - a.best_score || b.play_count - a.play_count)
      .slice(0, 1)
      .map((p) => `${gameTitles[p.game] || p.game}${p.best_score > 0 ? ` (${p.best_score})` : ""}`)
      .join("");

    const tr = document.createElement("tr");
    if (s.account_locked) tr.classList.add("admin-row-locked");

    const tdClassNum = document.createElement("td");
    const clsBadge = document.createElement("span");
    clsBadge.className = s.is_online ? "admin-class-pill is-online" : "admin-class-pill";
    if (s.is_online) clsBadge.title = "Online now";
    clsBadge.textContent = `${s.class || "—"}${s.class_number != null ? ` #${s.class_number}` : ""}`;
    tdClassNum.appendChild(clsBadge);
    if (String(s.class || "").trim().toUpperCase() === "4D") {
      const hiddenTag = document.createElement("span");
      hiddenTag.className = "admin-status-pill";
      hiddenTag.style.marginLeft = "6px";
      hiddenTag.textContent = "[HIDDEN]";
      tdClassNum.appendChild(hiddenTag);
    }

    const tdName = document.createElement("td");
    const nameMain = document.createElement("div");
    nameMain.className = "admin-student-name-main";
    nameMain.textContent = s.display_name || s.login_id;
    if (s.account_locked) {
      const lockBadge = document.createElement("span");
      lockBadge.className = "admin-status-pill locked";
      lockBadge.textContent = "🔒 LOCKED";
      nameMain.appendChild(lockBadge);
    }
    if (s.login_locked) {
      const loginLockBadge = document.createElement("span");
      loginLockBadge.className = "admin-status-pill login-locked";
      loginLockBadge.textContent = "LOGIN LOCKED";
      loginLockBadge.title = `Password lockout (${s.login_lock_retry_seconds || 0}s left)`;
      nameMain.appendChild(loginLockBadge);
    }
    const nameSub = document.createElement("div");
    nameSub.className = "admin-student-name-sub";
    nameSub.textContent = `${s.full_name && s.full_name !== s.display_name ? `${s.full_name} · ` : ""}${s.login_id}`;
    tdName.append(nameMain, nameSub);

    const tdPoints = document.createElement("td");
    tdPoints.innerHTML = `<strong style="color:var(--neon-gold);">🪙 ${(s.points ?? 0).toLocaleString()}</strong><div class="admin-student-name-sub">🔥 ${s.streak_days ?? 0}d streak</div>`;

    const tdProgress = document.createElement("td");
    tdProgress.innerHTML = `
      <div class="admin-prog-text"><strong>${cleared} / ${data.games.length}</strong> cleared (${pct}%)</div>
      <div class="admin-prog-bar"><div class="admin-prog-fill" style="width:${pct}%;"></div></div>
      <div class="admin-student-name-sub">${totalPlays} plays · ${s.owned_count ?? 0} items · ${s.plot_count ?? 0} plots${topPlayed ? ` · ⭐ ${escapeHtml(topPlayed)}` : ""}</div>`;

    // Three per-student action buttons: Activity Popup, Force Timeout, Lock/Unlock
    const tdActions = document.createElement("td");
    const btnGroup = document.createElement("div");
    btnGroup.className = "admin-row-actions";

    const actBtn = document.createElement("button");
    actBtn.type = "button";
    actBtn.className = "btn-cyan mini-btn";
    actBtn.textContent = "📋 Activity";
    actBtn.title = "View everything this student has done on the website";
    actBtn.addEventListener("click", () => openStudentActivityModal(s.login_id));

    const timeoutBtn = document.createElement("button");
    timeoutBtn.type = "button";
    timeoutBtn.className = "btn-gold mini-btn";
    timeoutBtn.textContent = "⏱️ Timeout";
    timeoutBtn.title = "Force timeout and immediately log this student out";
    timeoutBtn.addEventListener("click", () =>
      runAdminForceLogout({ loginId: s.login_id, label: `${s.display_name} (${s.class} #${s.class_number ?? "—"})` })
    );

    const lockBtn = document.createElement("button");
    lockBtn.type = "button";
    lockBtn.className = `${s.account_locked ? "btn-green" : "btn-red"} mini-btn`;
    lockBtn.textContent = s.account_locked ? "🔓 Unlock" : "🔒 Lock";
    lockBtn.title = s.account_locked
      ? "Unlock this student's account so they can log in again"
      : "Lock this student's account and immediately sign them out";
    lockBtn.addEventListener("click", () =>
      runAdminAccountLock({
        loginId: s.login_id,
        locked: !s.account_locked,
        label: `${s.display_name} (${s.class} #${s.class_number ?? "—"})`
      })
    );

    const unlockLoginBtn = document.createElement("button");
    unlockLoginBtn.type = "button";
    unlockLoginBtn.className = s.login_locked
      ? "btn-green mini-btn admin-unlock-login-btn is-locked"
      : "btn-ghost mini-btn admin-unlock-login-btn";
    unlockLoginBtn.textContent = "Unlock";
    unlockLoginBtn.title = "Clear failed password lockout for this student";
    unlockLoginBtn.addEventListener("click", () =>
      runAdminUnlockLogins({
        loginId: s.login_id,
        label: `${s.display_name} (${s.class} #${s.class_number ?? "—"})`,
        button: unlockLoginBtn
      })
    );

    btnGroup.append(actBtn, timeoutBtn, unlockLoginBtn, lockBtn);
    tdActions.appendChild(btnGroup);

    tr.append(tdClassNum, tdName, tdPoints, tdProgress, tdActions);
    tbody.appendChild(tr);
  });
}

async function withAdminButtonBusy(btn, busyLabel, fn) {
  if (btn) {
    if (btn.disabled) return;
    btn.disabled = true;
    btn.dataset.origLabel = btn.textContent;
    if (busyLabel) btn.textContent = busyLabel;
  }
  try {
    return await fn();
  } catch {
    audio.play("error");
    showBanner("Network error while saving Teacher Console change.");
  } finally {
    if (btn && btn.isConnected) {
      btn.disabled = false;
      if (btn.dataset.origLabel) btn.textContent = btn.dataset.origLabel;
    }
  }
}

async function toggleGameSetting(game, patch, btn = null) {
  return withAdminButtonBusy(btn, "Saving...", async () => {
    audio.play("click");
    const res = await fetch("/api/admin/game-setting", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ game, ...patch })
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      audio.play("error");
      showBanner(data.error || "Could not update game setting.");
      return;
    }
    showBanner(`✅ Updated stage "${game}".`);
    await Promise.all([loadHubData(), loadAdminOverview()]);
  });
}

async function runAdminPoints(payload, btn = null) {
  return withAdminButtonBusy(btn, "Applying...", async () => {
    audio.play("click");
    const res = await fetch("/api/admin/points", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      audio.play("error");
      showBanner(data.error || "Failed to update points.");
      return;
    }
    audio.play("coin");
    showBanner("✅ Student coin balance updated!");
    await Promise.all([loadHubData(), loadAdminOverview()]);
  });
}

const fishingCtrl = createFishingZoneController({
  container: document.getElementById("fishingRoot"),
  getHudPoints: () => state.user?.points ?? 0,
  onPointsChanged: (pts) => {
    if (state.user) state.user.points = pts;
    renderWelcomeHud();
  },
  onInventoryChanged: (ownedIds, equipped) => {
    if (ownedIds) state.ownedIds = ownedIds;
    if (equipped && state.user) Object.assign(state.user, equipped);
    renderWelcomeHud();
  },
  onOpenMegaShopFishingRods: () => {
    state.activeShopCategory = "fishing";
    state.activeShopTier = "all";
    switchView("shop");
  },
  onRedirectToProfileFishDisplay: (finalDisplay) => {
    if (finalDisplay) state.fishDisplay = finalDisplay;
    state.profileTab = "fish";
    switchView("profile");
    showBanner("⏰ 1.5-minute Fishing Zone pass ended! Welcome back to your Profile Fish Display!");
    requestAnimationFrame(() => {
      document.getElementById("profileFishDisplay")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  },
  onNotify: (msg) => showBanner(msg)
});

async function addPokemonToMenagerie(itemId, { stayInSafari = false } = {}) {
  audio.play("click");
  const res = await fetch("/api/poh/menagerie", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ itemId })
  });
  const data = await res.json().catch(() => ({ ok: false }));
  if (!res.ok || !data.ok) {
    audio.play("error");
    showBanner(data.error || "Could not place Pokemon into POH Menagerie.");
    return;
  }
  audio.play("coin");
  showBanner(`${data.displayName} is now roaming your POH ${data.roomName} (${data.spotLabel})!`);
  if (!stayInSafari) {
    switchView("poh");
  }
}

// Render crisp Canvas Safari Ball icon in top nav button (ZERO SVG, ZERO Emoji)
function paintSafariNavCanvas() {
  const navCvs = document.getElementById("safariNavIcon");
  if (!navCvs) return;
  const iconCvs = createSafariIconCanvas("safariball", 2);
  navCvs.width = iconCvs.width;
  navCvs.height = iconCvs.height;
  const ctx = navCvs.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(iconCvs, 0, 0);
}

function paintDefendNavCanvas() {
  const navCvs = document.getElementById("defendNavIcon");
  if (!navCvs) return;
  const iconCvs = createDefendIconCanvas("defend_crest", 2);
  navCvs.width = iconCvs.width;
  navCvs.height = iconCvs.height;
  const ctx = navCvs.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(iconCvs, 0, 0);
}

function paintClassZoneNavCanvases() {
  // Crisp pixel-grid icons for the Class dropdown (ZERO SVG, ZERO Emoji)
  const ICONS = {
    classZoneNavIcon: {
      pal: { K: "#0b1021", S: "#fcd9b6", B: "#38bdf8", P: "#f472b6", G: "#4ade80", H: "#3f2a1d" },
      grid: [
        "....HHH.....",
        "...HSSSH....",
        "...SSSSS....",
        ".HH.SSS.HH..",
        "HSSHBBBHSSH.",
        "SSSSBBBBSSS.",
        ".SSBBBBBBS..",
        "PPPPBBBBGGGG",
        "PPPPBBBBGGGG",
        "PPPP....GGGG"
      ]
    },
    classPetNavIcon: {
      pal: { K: "#1e1b4b", O: "#fb923c", L: "#fde68a" },
      grid: [
        "..OO....OO..",
        ".OOOO..OOOO.",
        ".OOOO..OOOO.",
        "..OO....OO..",
        "OO........OO",
        "OOO..OO..OOO",
        "OO..OOOO..OO",
        "...OOLLOO...",
        "..OOLLLLOO..",
        "..OOOOOOOO..",
        "...OOOOOO..."
      ]
    },
    greenhouseNavIcon: {
      pal: { I: "#475569", Y: "#facc15", C: "#a5f3fc", G: "#22c55e", D: "#15803d", T: "#c2410c", P: "#f472b6" },
      grid: [
        ".....YY.....",
        "....ICCI....",
        "...ICCCCI...",
        "..ICCPCCCI..",
        ".ICCPGPCCCI.",
        ".ICCCGCCDCI.",
        ".ICCDGDDCCI.",
        ".ICCCGCCCCI.",
        ".ICCTTTTCCI.",
        ".ICCCTTCCCI.",
        "IIIIIIIIIIII"
      ]
    },
    playgroundNavIcon: {
      pal: { S: "#cbd5e1", D: "#64748b", G: "#facc15", A: "#f59e0b", B: "#38bdf8", W: "#94a3b8" },
      grid: [
        "....GGGG....",
        "...GAGGG....",
        "..SSSSSSSS..",
        ".SSDDDDDDSS.",
        ".SD..BB..DS.",
        ".SD.BBBB.DS.",
        ".SD.BBBB.DS.",
        ".SD..BB..DS.",
        "WWSD....DSWW",
        "WWSD....DSWW",
        "SSSSSSSSSSSS"
      ]
    },
    snowmanNavIcon: {
      pal: { H: "#232d52", R: "#eb5e70", W: "#f3f8fe", B: "#cfe2f7", S: "#86a3d1", O: "#eb6b26" },
      grid: [
        "...HHHHHH...",
        "...HHHHHH...",
        "..RRRRRRRR..",
        "...WWWWWW...",
        "..WHWWWWHO..",
        "...WWBBWW...",
        "..RRRRRRRR..",
        "..WWBBBBWR..",
        ".WWWWBWWWW..",
        "..SSBBBBSS..",
        ".WWWWWWWWWW.",
        "..SSSSSSSS.."
      ]
    },
    snowmanActivityNavIcon: {
      pal: { H: "#232d52", R: "#eb5e70", W: "#f3f8fe", B: "#cfe2f7", S: "#86a3d1", O: "#eb6b26" },
      grid: [
        "...HHHHHH...",
        "...HHHHHH...",
        "..RRRRRRRR..",
        "...WWWWWW...",
        "..WHWWWWHO..",
        "...WWBBWW...",
        "..RRRRRRRR..",
        "..WWBBBBWR..",
        ".WWWWBWWWW..",
        "..SSBBBBSS..",
        ".WWWWWWWWWW.",
        "..SSSSSSSS.."
      ]
    },
    snowmanPortalCrestCanvas: {
      pal: { H: "#232d52", R: "#eb5e70", W: "#f3f8fe", B: "#cfe2f7", S: "#86a3d1", O: "#eb6b26" },
      grid: [
        "...HHHHHH...",
        "...HHHHHH...",
        "..RRRRRRRR..",
        "...WWWWWW...",
        "..WHWWWWHO..",
        "...WWBBWW...",
        "..RRRRRRRR..",
        "..WWBBBBWR..",
        ".WWWWBWWWW..",
        "..SSBBBBSS..",
        ".WWWWWWWWWW.",
        "..SSSSSSSS.."
      ]
    }
  };
  for (const [id, def] of Object.entries(ICONS)) {
    const cvs = document.getElementById(id);
    if (!cvs) continue;
    const scale = Math.max(1, Math.floor(cvs.width / 12));
    const ctx = cvs.getContext("2d");
    if (!ctx) continue;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, cvs.width, cvs.height);
    const offX = Math.floor((cvs.width - 12 * scale) / 2);
    const offY = Math.floor((cvs.height - def.grid.length * scale) / 2);
    def.grid.forEach((row, y) => {
      for (let x = 0; x < row.length; x += 1) {
        const hex = def.pal[row.charAt(x)];
        if (!hex) continue;
        ctx.fillStyle = hex;
        ctx.fillRect(offX + x * scale, offY + y * scale, scale, scale);
      }
    });
  }
}

function paintPadletNavCanvas() {
  const navCvs = document.getElementById("padletNavIcon");
  if (!navCvs) return;
  const iconCvs = createPadletIconCanvas("pin_gold", 1);
  navCvs.width = iconCvs.width;
  navCvs.height = iconCvs.height;
  const ctx = navCvs.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(iconCvs, 0, 0);
}

const padletCtrl = createPadletController({
  container: document.getElementById("padletRoot"),
  getUser: () => state.user,
  getOwnedIds: () => state.ownedIds || [],
  onPointsChanged: (pts) => {
    if (state.user) state.user.points = pts;
    renderWelcomeHud();
  },
  onBackToHub: () => switchView("home"),
  onNotify: (msg) => showBanner(msg)
});

const inboxCtrl = createInboxController({
  getUser: () => state.user,
  getActiveView: () => state.activeView,
  onOpenAdminMessages: () => {
    state.adminSubTab = "messages";
    switchView("teacher");
  },
  onNotify: (msg) => showBanner(msg),
  playSound: (name) => audio.play(name)
});

function paintHudShortcutIcons() {
  const specs = [
    {
      id: "profileNavIcon",
      grid: [
        "....KKKK....",
        "...KCCCCK...",
        "..KCCWWCCK..",
        "..KSSSSSSK..",
        "..KSKSSKSK..",
        "...KSSSSK...",
        "..KKKKKKKK..",
        ".KMMMMMMMMK.",
        "KMMYYYYYYMMK",
        "KMMYYYYYYMMK",
        "KMMMMMMMMMMK",
        ".KKKKKKKKKK."
      ],
      pal: {
        K: "#090d16",
        C: "#22d3ee",
        W: "#ffffff",
        S: "#fde68a",
        M: "#ff3cac",
        Y: "#fde047"
      }
    },
    {
      id: "classmatesNavIcon",
      grid: [
        "..KKK..KKK..",
        ".KCCCKKGGGK.",
        ".KCCCKKGGGK.",
        ".KSSSKKSSSK.",
        "..KKK..KKK..",
        ".KCCCKKGGGK.",
        "KCWCCKKGWGGK",
        "KCCCCKKGGGGK",
        "KCCCCKKGGGGK",
        "KCCCCKKGGGGK",
        ".KKKKKKKKKK.",
        "............"
      ],
      pal: {
        K: "#090d16",
        C: "#22d3ee",
        W: "#ffffff",
        S: "#fde68a",
        G: "#4ade80"
      }
    },
    {
      id: "leaderboardNavIcon",
      grid: [
        "..KKKKKKKK..",
        ".KYYYYYYYYK.",
        "KYKYWYYYYKYK",
        "KYKYWYYYYKYK",
        ".KKYYYYYYKK.",
        "..KYYYYYYK..",
        "...KYYYYK...",
        "....KYYK....",
        "....KYYK....",
        "..KKYRRYKK..",
        ".KYYYYYYYYK.",
        ".KKKKKKKKKK."
      ],
      pal: {
        K: "#090d16",
        Y: "#fde047",
        W: "#ffffff",
        R: "#ff2a85"
      }
    }
  ];
  const scale = 2;
  for (const spec of specs) {
    const cvs = document.getElementById(spec.id);
    if (!cvs) continue;
    cvs.width = 12 * scale;
    cvs.height = 12 * scale;
    const ctx = cvs.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, cvs.width, cvs.height);
    for (let y = 0; y < spec.grid.length; y += 1) {
      const row = spec.grid[y];
      for (let x = 0; x < row.length; x += 1) {
        const hex = spec.pal[row[x]];
        if (!hex) continue;
        ctx.fillStyle = hex;
        ctx.fillRect(x * scale, y * scale, scale, scale);
      }
    }
  }
}

function paintFishingNavCanvas() {
  const navCvs = document.getElementById("fishingNavIcon");
  if (!navCvs) return;
  const grid = [
    "...KKKKK....",
    "..KRRRRRK...",
    ".KRK...KLK..",
    ".KRK....L...",
    ".KRK...KPK..",
    ".KRK..KCCCK.",
    ".KRK.KCCWCK.",
    ".KRK.KCCCCK.",
    ".KHK.KBBBBK.",
    ".KHK..KCCK..",
    ".KHK.KC..CK.",
    "..K..KK..KK."
  ];
  const pal = {
    K: "#090d16",
    R: "#d97706",
    H: "#fbbf24",
    L: "#e2e8f0",
    P: "#ef4444",
    C: "#38bdf8",
    B: "#0284c7",
    W: "#ffffff"
  };
  const scale = 2;
  navCvs.width = 12 * scale;
  navCvs.height = 12 * scale;
  const ctx = navCvs.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, navCvs.width, navCvs.height);
  for (let y = 0; y < grid.length; y += 1) {
    const row = grid[y];
    for (let x = 0; x < row.length; x += 1) {
      const hex = pal[row[x]];
      if (!hex) continue;
      ctx.fillStyle = hex;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  }
}

const defendCtrl = createDefendController({
  container: document.getElementById("defendRoot"),
  getUser: () => state.user,
  onNotify: (msg) => showBanner(msg),
  onGoHomeGames: () => switchView("home")
});

const classPetCtrl = createClassPetController({
  container: document.getElementById("classPetRoot"),
  getHudPoints: () => state.user?.points ?? 0,
  onPointsChanged: (pts) => {
    if (state.user) state.user.points = pts;
    renderWelcomeHud();
  },
  onOpenStudentProfile: (cls, num) => openStudentProfile(cls, num),
  onNotify: (msg) => showBanner(msg)
});

const xmasJumbleCtrl = createXmasJumbleController({
  container: document.getElementById("xmasJumbleRoot"),
  getConfig: () => state.xmasJumble,
  onPointsChanged: (pts) => {
    if (state.user) state.user.points = pts;
    renderWelcomeHud();
  },
  onNotify: (msg) => showBanner(msg)
});

const pohCtrl = createPohController({
  container: document.getElementById("pohRoot"),
  getUser: () => state.user,
  getItemCatalog: () =>
    Object.fromEntries(
      [...(state.shopItems || []), ...(state.furnitureItems || [])].map((x) => [x.id, x])
    ),
  getOwnedIds: () => state.ownedIds || [],
  getSafariDex: () => state.safariDex,
  getHudPoints: () => state.user?.points ?? 0,
  onPointsChanged: (pts) => {
    if (state.user) state.user.points = pts;
    renderWelcomeHud();
  },
  onOpenStudentProfile: (cls, num) => openStudentProfile(cls, num),
  onNotify: (msg) => showBanner(msg)
});

function getCityHouse3DHostCallbacks() {
  return {
    getUser: () => state.user,
    getItemCatalog: () =>
      Object.fromEntries(
        [...(state.shopItems || []), ...(state.furnitureItems || [])].map((x) => [x.id, x])
      ),
    getOwnedIds: () => state.ownedIds || [],
    getSafariDex: () => state.safariDex,
    getHudPoints: () => state.user?.points ?? 0,
    onPointsChanged: (pts) => {
      if (state.user) state.user.points = pts;
      renderWelcomeHud();
    },
    onOpenStudentProfile: (cls, num) => openStudentProfile(cls, num),
    onNotify: (msg) => showBanner(msg),
    onEnterHouse: ({ visitTarget = "", fromPlotId = "" } = {}) => {
      switchView("poh", { visitTarget, fromPlotId, doorTransition: true });
    },
    onBackToCity: ({ fromPlotId = "" } = {}) => {
      switchView("city", { fromPlotId, doorTransition: true });
    },
    onOpenShop: () => {
      state.shopCategory = "furniture";
      switchView("shop");
    },
    onNavigateLandmark: (lm) => {
      if (!lm) return;
      if (lm.id === "landmark_greenhouse") {
        openSkylineGreenhouse();
        return;
      }
      if (lm.id === "landmark_pinboard") {
        openClassPinboard();
        return;
      }
      if (lm.id === "landmark_playground") {
        openClassPlayground();
        return;
      }
      if (lm.id === "landmark_colosseum") {
        if (isLockedByActiveLiveSession()) {
          audio.play("error");
          showBanner("LOCKED DURING LIVE SESSION — Returning to Live Room...");
          navigateToLiveStage();
          return;
        }
        audio.play("portal");
        window.location.href = "/past-trial.html";
        return;
      }
      if (lm.routeType === "view" && lm.routeTarget) {
        if (lm.routeTarget === "shop") state.shopCategory = "furniture";
        switchView(lm.routeTarget);
      }
    }
  };
}

function loadCityHouse3DHost() {
  if (_cityHouse3DHost) return Promise.resolve(_cityHouse3DHost);
  if (!_cityHouse3DHostPromise) {
    _cityHouse3DHostPromise = Promise.all([
      import("../shared3d/city-house-host.js?v=1"),
      import("../city3d/city3d-scene.js?v=1"),
      import("../house3d/house3d-scene.js?v=1")
    ])
      .then(([hostMod, cityMod, houseMod]) => {
        const host = new hostMod.CityHouse3DHost(getCityHouse3DHostCallbacks());
        host.registerControllers({
          createCityController: cityMod.createCity3DController,
          createHouseController: houseMod.createHouse3DController
        });
        _cityHouse3DHost = host;
        return host;
      })
      .catch((err) => {
        _cityHouse3DHostPromise = null;
        throw err;
      });
  }
  return _cityHouse3DHostPromise;
}

function syncFeatureLockBadges() {
  const features = state.classLocks?.features || {};
  const isStaff = isAdminUser();
  const baseLabels = {
    city: "City",
    poh: "House",
    pet: "Class Pet"
  };
  Object.entries(baseLabels).forEach(([viewKey, label]) => {
    const btn = document.querySelector(`#mainNav .nav-btn[data-view="${viewKey}"]`);
    if (!btn) return;
    const locked = !isStaff && Boolean(features[viewKey]);
    const spanEl = btn.querySelector("span");
    if (spanEl) {
      spanEl.textContent = locked ? `${label} [Locked]` : label;
    }
    btn.style.opacity = locked ? "0.55" : "";
  });
  const fishingBtn = document.getElementById("fishingNavBtn");
  if (fishingBtn) {
    const fishingLocked = !isStaff && Boolean(features.fishing);
    const spanEl = fishingBtn.querySelector("span");
    if (spanEl) spanEl.textContent = fishingLocked ? "Fishing [Locked]" : "Fishing";
    fishingBtn.style.opacity = fishingLocked ? "0.55" : "";
  }
  const safariBtn = document.getElementById("safariNavBtn");
  if (safariBtn) {
    const safariLocked = !isStaff && Boolean(features.safari);
    const spanEl = safariBtn.querySelector("span");
    if (spanEl) spanEl.textContent = safariLocked ? "Safari [Locked]" : "Safari";
    safariBtn.style.opacity = safariLocked ? "0.55" : "";
  }
  const defendBtn = document.getElementById("defendNavBtn");
  if (defendBtn) {
    const defendLocked = !isStaff && Boolean(features.defend);
    const spanEl = defendBtn.querySelector("span");
    if (spanEl) spanEl.textContent = defendLocked ? "DEFEND! [Locked]" : "DEFEND!";
    defendBtn.style.opacity = defendLocked ? "0.55" : "";
  }
  const padletBtn = document.getElementById("padletNavBtn");
  if (padletBtn) {
    const padletLocked = !isStaff && Boolean(features.padlet);
    const spanEl = padletBtn.querySelector("span");
    if (spanEl) spanEl.textContent = padletLocked ? "Pinboard [Locked]" : "Pinboard";
    padletBtn.style.opacity = padletLocked ? "0.55" : "";
  }
}

const activityZoneDropdown = document.getElementById("activityZoneDropdown");
const activityZoneBtn = document.getElementById("activityZoneBtn");
const activityZoneMenu = document.getElementById("activityZoneMenu");
const classZoneDropdown = document.getElementById("classZoneDropdown");
const classZoneBtn = document.getElementById("classZoneBtn");
const classZoneMenu = document.getElementById("classZoneMenu");

function closeClassZoneMenu() {
  if (!classZoneDropdown || !classZoneBtn || !classZoneMenu) return;
  classZoneDropdown.classList.remove("open");
  classZoneMenu.classList.add("hidden");
  classZoneMenu.classList.remove("align-right");
  classZoneBtn.setAttribute("aria-expanded", "false");
}

function openClassZoneMenu() {
  if (!classZoneDropdown || !classZoneBtn || !classZoneMenu) return;
  closeActivityZoneMenu();
  classZoneDropdown.classList.add("open");
  classZoneMenu.classList.remove("hidden", "align-right");
  classZoneBtn.setAttribute("aria-expanded", "true");
  const rect = classZoneMenu.getBoundingClientRect();
  if (rect.right > window.innerWidth - 12) {
    classZoneMenu.classList.add("align-right");
  }
}

// Skyline Greenhouse lives on its own full-screen 3D page (Class dropdown only, not Activity Zone)
function openSkylineGreenhouse() {
  closeActivityZoneMenu();
  if (isLockedByActiveLiveSession()) {
    audio.play("error");
    showBanner("LOCKED DURING LIVE SESSION — Returning to Live Room...");
    navigateToLiveStage();
    return;
  }
  if (!isAdminUser() && state.classLocks?.features?.greenhouse) {
    audio.play("error");
    showBanner("Skyline Greenhouse is currently locked for your class by your teacher.");
    return;
  }
  audio.play("portal");
  window.location.href = "/greenhouse.html";
}

let _snowmanAssetsPromise = null;
function ensureSnowmanModalAssetsLoaded() {
  if (_snowmanAssetsPromise) return _snowmanAssetsPromise;
  _snowmanAssetsPromise = new Promise((resolve, reject) => {
    const cssReady = new Promise((resCss) => {
      const existing = document.getElementById("snowmanModalCssLink");
      if (existing) {
        resCss();
        return;
      }
      const link = document.createElement("link");
      link.id = "snowmanModalCssLink";
      link.rel = "stylesheet";
      link.href = "/snowman/snowman.css?v=2";
      const done = () => resCss();
      link.addEventListener("load", done, { once: true });
      link.addEventListener("error", done, { once: true });
      setTimeout(done, 1500);
      document.head.appendChild(link);
    });
    Promise.all([import("/snowman/snowman-modal.js?v=2"), cssReady])
      .then(([mod]) => resolve(mod))
      .catch((err) => {
        _snowmanAssetsPromise = null;
        reject(err);
      });
  });
  return _snowmanAssetsPromise;
}

async function openSnowmanTogetherModal() {
  closeActivityZoneMenu();
  closeClassZoneMenu();
  if (isLockedByActiveLiveSession()) {
    audio.play("error");
    showBanner("LOCKED DURING LIVE SESSION — Returning to Live Room...");
    navigateToLiveStage();
    return;
  }
  if (!isAdminUser() && state.classLocks?.features?.snowman) {
    audio.play("error");
    showBanner("Build a Snowman Together is currently locked for your class by your teacher.");
    return;
  }
  audio.play("portal");
  try {
    const mod = await ensureSnowmanModalAssetsLoaded();
    mod.openSnowmanModal({
      backdropEl: document.getElementById("snowmanModal"),
      onCoinsChanged: (nextCoins) => {
        if (state.user && Number.isFinite(Number(nextCoins))) {
          state.user.points = Number(nextCoins);
          renderWelcomeHud();
        }
      }
    });
  } catch {
    showBanner("Could not load Build a Snowman Together. Please check Wi-Fi and try again.");
  }
}

function openClassPinboard(targetClass = "") {
  closeActivityZoneMenu();
  closeClassZoneMenu();
  if (isLockedByActiveLiveSession()) {
    audio.play("error");
    showBanner("LOCKED DURING LIVE SESSION — Returning to Live Room...");
    navigateToLiveStage();
    return;
  }
  if (!isAdminUser() && state.classLocks?.features?.padlet) {
    audio.play("error");
    showBanner("Class Pinboard is currently locked for your class by your teacher.");
    return;
  }
  audio.play("portal");
  const qs = targetClass && isAdminUser() ? `?class=${encodeURIComponent(targetClass)}` : "";
  window.location.href = `/pinboard${qs}`;
}

function openClassPlayground() {
  closeActivityZoneMenu();
  if (isLockedByActiveLiveSession()) {
    audio.play("error");
    showBanner("LOCKED DURING LIVE SESSION — Returning to Live Room...");
    navigateToLiveStage();
    return;
  }
  if (!isAdminUser() && state.classLocks?.features?.playground) {
    audio.play("error");
    showBanner("Class Playground is currently locked for your class by your teacher.");
    return;
  }
  audio.play("portal");
  window.location.href = "/playground.html";
}

function openSafariZone() {
  closeActivityZoneMenu();
  closeClassZoneMenu();
  if (isLockedByActiveLiveSession()) {
    audio.play("error");
    showBanner("LOCKED DURING LIVE SESSION — Returning to Live Room...");
    navigateToLiveStage();
    return;
  }
  if (!isAdminUser() && state.classLocks?.features?.safari) {
    audio.play("error");
    showBanner("Safari Zone is currently locked for your class by your teacher.");
    return;
  }
  audio.play("portal");
  window.location.href = "/safari";
}

function closeActivityZoneMenu() {
  closeClassZoneMenu();
  if (!activityZoneDropdown || !activityZoneBtn || !activityZoneMenu) return;
  activityZoneDropdown.classList.remove("open");
  activityZoneMenu.classList.add("hidden");
  activityZoneMenu.classList.remove("align-right");
  activityZoneBtn.setAttribute("aria-expanded", "false");
}

function openActivityZoneMenu() {
  closeClassZoneMenu();
  if (!activityZoneDropdown || !activityZoneBtn || !activityZoneMenu) return;
  activityZoneDropdown.classList.add("open");
  activityZoneMenu.classList.remove("hidden", "align-right");
  activityZoneBtn.setAttribute("aria-expanded", "true");
  const rect = activityZoneMenu.getBoundingClientRect();
  if (rect.right > window.innerWidth - 12) {
    activityZoneMenu.classList.add("align-right");
  }
}

function switchView(view, opts = {}) {
  closeActivityZoneMenu();
  if (
    isLockedByActiveLiveSession() &&
    ["safari", "defend", "fishing", "xmas"].includes(view)
  ) {
    audio.play("error");
    showBanner("LOCKED DURING LIVE SESSION — Returning to Live Room...");
    navigateToLiveStage();
    return;
  }
  const lockableViews = {
    padlet: "Class Pinboard",
    safari: "Safari Zone",
    defend: "DEFEND!",
    fishing: "Fishing Zone",
    pet: "Class Pet",
    poh: "My House",
    city: "Arcade City"
  };
  if (!isAdminUser() && lockableViews[view] && state.classLocks?.features?.[view]) {
    audio.play("error");
    showBanner(`${lockableViews[view]} is currently locked for your class by your teacher.`);
    return;
  }
  if (view === "padlet") {
    openClassPinboard(opts?.className || "");
    return;
  }
  if (view === "safari") {
    openSafariZone();
    return;
  }
  const prevView = state.activeView;
  syncHubViewBgm(view, { prevView });
  if (state.activeView === "defend" && view !== "defend") {
    defendCtrl.unmount();
  }
  if (state.activeView === "fishing" && view !== "fishing") {
    fishingCtrl.unmount();
  }
  if (state.activeView === "pet" && view !== "pet") {
    classPetCtrl.unmount();
  }
  if (state.activeView === "xmas" && view !== "xmas") {
    xmasJumbleCtrl.unmount();
  }
  if (state.activeView === "poh" && view !== "poh") {
    pohCtrl.unmount();
  }
  if ((state.activeView === "city" || state.activeView === "poh") && view !== "city" && view !== "poh") {
    _cityHouse3DHost?.unmountView();
  }
  if (state.activeView === "padlet" && view !== "padlet") {
    padletCtrl.unmount();
  }
  if (view === "home" && state.activeView === "home" && state.activeSubject) {
    state.activeSubject = null;
    renderSubjectChooser();
  }
  state.activeView = view;
  document.querySelectorAll("#hubView .nav-btn[data-view]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.view === view);
  });
  document.getElementById("activityZoneBtn")?.classList.toggle(
    "active",
    ["defend", "fishing"].includes(view)
  );
  classZoneBtn?.classList.toggle("active", view === "pet");
  ["home", "padlet", "shop", "city", "poh", "defend", "fishing", "pet", "xmas", "profile", "classmates", "leaderboard", "teacher"].forEach((v) => {
    document.getElementById(`view-${v}`)?.classList.toggle("hidden", v !== view);
  });
  if (view === "home") inboxCtrl.refresh();
  if (view === "padlet") padletCtrl.mount(opts);
  if (view === "shop") renderShop();
  if (view === "city") {
    void loadCityHouse3DHost()
      .then((host) => {
        if (state.activeView !== "city") return;
        return host.mount(document.getElementById("cityRoot"), "city", {
          fromPlotId: opts.fromPlotId || "",
          doorTransition: Boolean(opts.doorTransition)
        });
      })
      .catch(() => {
        showBanner("3D City is unavailable on this browser.");
      });
  }
  if (view === "defend") defendCtrl.mount(opts.defendClass || "");
  if (view === "fishing") fishingCtrl.mount();
  if (view === "pet") classPetCtrl.mount();
  if (view === "xmas") xmasJumbleCtrl.mount();
  if (view === "poh") {
    void loadCityHouse3DHost()
      .then((host) => {
        if (state.activeView !== "poh") return;
        return host.mount(document.getElementById("pohRoot"), "house", {
          visitTarget: opts.visitTarget ?? opts.visitLoginId ?? "",
          fromPlotId: opts.fromPlotId || "",
          doorTransition: Boolean(opts.doorTransition)
        });
      })
      .catch(() => {
        if (state.activeView === "poh") {
          pohCtrl.mount(opts);
        }
      });
  }
  if (view === "profile") {
    if (!opts.keepViewingProfile) {
      const latestDisplay = fishingCtrl.getFishDisplay();
      if (latestDisplay) state.fishDisplay = latestDisplay;
      state.viewingProfile = buildOwnProfileView();
    }
    renderProfileShowroom();
  }
  if (view === "classmates") loadClassmates();
  if (view === "leaderboard") loadLeaderboard();
  if (view === "teacher") loadAdminOverview();
  syncTopHubButtonVisibility();
}

let sessionHeartbeatTimer = null;
let sessionRedirecting = false;
let lastActiveMs = Date.now();
const markUserActive = () => {
  lastActiveMs = Date.now();
};
["pointerdown", "keydown", "touchstart", "scroll"].forEach((evt) => {
  window.addEventListener(evt, markUserActive, { passive: true });
});

function stopSessionHeartbeat() {
  if (sessionHeartbeatTimer) {
    clearInterval(sessionHeartbeatTimer);
    sessionHeartbeatTimer = null;
  }
}

function redirectToLoginNow(reason = "timed_out") {
  if (sessionRedirecting) return;
  sessionRedirecting = true;
  stopSessionHeartbeat();
  try {
    defendCtrl.unmount();
    fishingCtrl.unmount();
    pohCtrl.unmount();
    _cityHouse3DHost?.unmountView();
    padletCtrl.unmount();
    inboxCtrl.stop();
  } catch {
    // ignore
  }
  state.user = null;
  state.changelog = [];
  renderHomeChangelog();
  try {
    localStorage.clear();
    sessionStorage.clear();
  } catch {
    // ignore
  }
  const target = reason === "account_locked" ? "/?account_locked=1" : "/?reason=timeout";
  window.location.replace(target);
}

async function checkActiveSessionHeartbeat() {
  if (!state.user || sessionRedirecting) return;
  if (document.hidden || Date.now() - lastActiveMs > 180000) return;
  try {
    const res = await fetch("/api/me", { credentials: "same-origin", cache: "no-store" });
    if (res.status === 401) {
      const data = await res.json().catch(() => null);
      if (data?.force_logout === true) {
        redirectToLoginNow("timed_out");
      }
      return;
    }
    if (res.status === 403 && !isAdminUser()) {
      const data = await res.json().catch(() => null);
      if (data?.accountLocked) {
        redirectToLoginNow("account_locked");
      }
    }
  } catch {
    // Ignore transient offline hiccup
  }
}

function startSessionHeartbeat() {
  stopSessionHeartbeat();
  sessionHeartbeatTimer = setInterval(() => {
    if (document.hidden || Date.now() - lastActiveMs > 180000) return;
    checkActiveSessionHeartbeat();
  }, 45000);
}

window.addEventListener("focus", () => {
  if (state.user && !sessionRedirecting) checkActiveSessionHeartbeat();
});
document.addEventListener("visibilitychange", () => {
  if (state.user && !sessionRedirecting && document.visibilityState === "visible") {
    checkActiveSessionHeartbeat();
  }
});

let bootCheckController = null;
let loginInFlight = false;

function abortPendingBootCheck() {
  if (bootCheckController) {
    try {
      bootCheckController.abort();
    } catch {
      // ignore
    }
    bootCheckController = null;
  }
}
window.__funengAbortBootSessionCheck = abortPendingBootCheck;

function isTimeoutDiag(diagTag) {
  if (window.FunEngCompat && typeof window.FunEngCompat.isTimeoutDiagTag === "function") {
    return window.FunEngCompat.isTimeoutDiagTag(diagTag);
  }
  const s = String(diagTag || "");
  return s === "timeout" || s.startsWith("timeout:");
}

function renderLoginNotice(noticeEl, message, { showRetry = false } = {}) {
  if (!noticeEl) return;
  if (!message) {
    noticeEl.textContent = "";
    noticeEl.classList.add("hidden");
    return;
  }
  noticeEl.textContent = "";
  const span = document.createElement("span");
  span.className = "login-notice-text";
  span.textContent = message;
  noticeEl.appendChild(span);
  if (showRetry) {
    const retryBtn = document.createElement("button");
    retryBtn.type = "button";
    retryBtn.id = "loginRetryBtn";
    retryBtn.className = "btn-ghost mini-btn login-retry-btn";
    retryBtn.textContent = "Retry";
    retryBtn.addEventListener("click", () => {
      retryBtn.disabled = true;
      retryBtn.textContent = "Retrying...";
      void restoreSession({ fromRetry: true });
    });
    noticeEl.appendChild(retryBtn);
  }
  noticeEl.classList.remove("hidden");
}

function showLogin(customNotice = "", { showRetry = false } = {}) {
  stopSessionHeartbeat();
  document.getElementById("loadingView").classList.add("hidden");
  document.getElementById("hubView").classList.add("hidden");
  document.getElementById("loginForm").classList.remove("hidden");
  const params = new URLSearchParams(window.location.search);
  const lockedGame = params.get("locked");
  const restrictedGame = params.get("restricted");
  const accountLocked = params.get("account_locked");
  const timedOut = params.get("timed_out") || params.get("reason") === "timeout";
  const blindGuess = params.get("blind_guess");
  const notice = document.getElementById("loginNotice");
  if (customNotice) {
    renderLoginNotice(notice, customNotice, { showRetry });
  } else if (blindGuess) {
    renderLoginNotice(notice, "You were timed out for 60 seconds for blind-guessing / spamming questions. Please read each question carefully when you log back in.");
  } else if (accountLocked) {
    renderLoginNotice(notice, "Your account has been locked by your teacher. Please ask your teacher to unlock it.");
  } else if (timedOut) {
    renderLoginNotice(notice, "You were timed out and signed out by your teacher. Please log in again.");
  } else if (lockedGame) {
    renderLoginNotice(notice, `"${lockedGame}" is currently locked by your teacher.`);
  } else if (restrictedGame) {
    renderLoginNotice(notice, `"${restrictedGame}" is only available for Class 4A.`);
  } else {
    renderLoginNotice(notice, "");
  }
}

async function fetchJsonCompat(url, options, config = {}) {
  if (window.FunEngCompat && typeof window.FunEngCompat.fetchJsonWithRetry === "function") {
    return window.FunEngCompat.fetchJsonWithRetry(url, options, config);
  }
  const timeoutMs = Number(config.timeoutMs) > 0 ? Number(config.timeoutMs) : 22000;
  const retries = Number(config.retries) >= 0 ? Number(config.retries) : 1;
  const backoffMs = Number(config.backoffMs) >= 0 ? Number(config.backoffMs) : 1200;
  const phase = config.phase || "request";
  const startedAt = Date.now();
  let attempt = 0;

  while (attempt <= retries) {
    attempt += 1;
    const controller = typeof AbortController === "function" ? new AbortController() : null;
    const timeoutId = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    try {
      const res = await fetch(url, {
        credentials: "same-origin",
        cache: "no-store",
        ...options,
        signal: controller ? controller.signal : undefined
      });
      const data = await res.json().catch(() => null);
      const elapsedMs = Math.max(0, Date.now() - startedAt);
      const diagTag = res.ok ? "" : `http_${res.status}`;
      if (!res.ok) {
        console.warn("[FunEngLoginDiag]", JSON.stringify({ event: "login_diag", phase, tag: diagTag, status: res.status, elapsed_ms: elapsedMs, attempt }));
      }
      return { ok: res.ok, res, status: res.status, data, diagTag, elapsedMs, attempts: attempt, error: null };
    } catch (err) {
      const elapsedMs = Math.max(0, Date.now() - startedAt);
      const diagTag =
        err?.name === "AbortError" || err?.name === "TimeoutError"
          ? "timeout"
          : navigator.onLine === false
            ? "offline"
            : err?.name === "TypeError"
              ? "network"
              : `js_error: ${err?.name || "Error"}`;
      const retryable = (diagTag === "timeout" || diagTag === "network") && attempt <= retries;
      console.warn("[FunEngLoginDiag]", JSON.stringify({ event: "login_diag", phase, tag: diagTag, elapsed_ms: elapsedMs, attempt, retrying: retryable }));
      if (retryable) {
        await new Promise((resolve) => setTimeout(resolve, backoffMs * attempt));
        continue;
      }
      return { ok: false, res: null, status: 0, data: null, diagTag, elapsedMs, attempts: attempt, error: err };
    } finally {
      if (timeoutId !== null) clearTimeout(timeoutId);
    }
  }
  return { ok: false, res: null, status: 0, data: null, diagTag: "network", elapsedMs: Math.max(0, Date.now() - startedAt), attempts: attempt, error: null };
}

function formatErrorWithDiag(message, diagTag) {
  if (window.FunEngCompat && typeof window.FunEngCompat.formatErrorWithDiag === "function") {
    return window.FunEngCompat.formatErrorWithDiag(message, diagTag);
  }
  return diagTag ? `${message} [${diagTag}]` : message;
}

function initPostLoginHubSystems() {
  if (postLoginSystemsInitialized) return;
  postLoginSystemsInitialized = true;
  try {
    bg = initNeonBackground("neonBgCanvas");
  } catch {
    bg = null;
  }
  try {
    midiSuite = getRuneScapeMidiPlayer();
  } catch {
    midiSuite = null;
  }
  try {
    paintSafariNavCanvas();
    paintDefendNavCanvas();
    paintClassZoneNavCanvases();
    paintPadletNavCanvas();
    paintHudShortcutIcons();
    paintFishingNavCanvas();
  } catch {
    // Ignore non-critical nav icon canvas errors on older browsers
  }
  try {
    initLiveHubWidgets();
  } catch {
    // Ignore non-critical live widget init errors
  }
  try {
    initChristmasSideHud();
  } catch {
    // Ignore non-critical seasonal HUD errors
  }
  try {
    startHubNormalDayBgm();
  } catch {
    // Ignore Web Audio / BGM init errors
  }
  try {
    syncControlButtons();
  } catch {
    // Ignore storage/audio toggle errors
  }
}

async function loadHubData({ phase = "hub_bootstrap", signal = null } = {}) {
  const result = await fetchJsonCompat(
    "/api/hub",
    {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store"
    },
    { timeoutMs: 22000, retries: 1, backoffMs: 1200, cacheBustRetry: true, phase, signal }
  );
  if (result.aborted) {
    return { ok: false, aborted: true, status: 0, diagTag: "aborted", elapsedMs: result.elapsedMs };
  }
  const data = result.data;
  if (!result.ok || !data?.ok || !data?.user) {
    return {
      ok: false,
      status: result.status,
      diagTag: result.diagTag || (result.status ? `http_${result.status}` : "network"),
      elapsedMs: result.elapsedMs,
      accountLocked: Boolean(data?.accountLocked),
      error: data?.error || (result.status ? `Hub error (${result.status})` : "Unable to reach arcade hub.")
    };
  }

  initPostLoginHubSystems();

  const firstLoad = !state.user;
  state.user = data.user;
  window.__arcadeUser = data.user;
  if (isAdminUser()) {
    fetch("/api/live/active", { credentials: "same-origin", cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && d.ok !== false) {
          state.liveSession = d;
          syncLiveUiAndLockout();
        }
      })
      .catch(() => {});
  } else {
    window.__triggerLiveWatchdogCheck?.();
  }
  state.games = data.games || [];
  state.shopItems = data.shopItems || [];
  state.shopTiers = data.shopTiers || [];
  state.shopCategories = data.shopCategories || [];
  state.furnitureItems = data.furnitureItems || [];
  state.noteStyleItems = data.noteStyleItems || [];
  state.wardrobeItems = data.wardrobeItems || [];
  state.backgroundItems = data.backgroundItems || [];
  state.backgroundTiers = data.backgroundTiers || [];
  state.limitedStock = data.limitedStock || {};
  state.ownedIds = data.ownedIds || [];
  state.fishingConfig = data.fishingConfig || null;
  state.fishingRods = data.fishingRods || [];
  state.fishingLocations = data.fishingLocations || [];
  state.fishingRarities = data.fishingRarities || {};
  state.fishingFish = data.fishingFish || [];
  state.fishDisplay = data.fishDisplay || null;
  state.safariConfig = data.safariConfig || null;
  state.safariBiomes = data.safariBiomes || [];
  state.safariRarities = data.safariRarities || {};
  state.safariRoster = data.safariRoster || [];
  state.safariDex = data.safariDex || null;
  state.classLocks = data.classLocks || { features: {}, lockedGames: [] };
  syncFeatureLockBadges();
  state.xmasJumble = data.xmasJumble || null;
  state.dailyQuestFolder = data.dailyQuestFolder;
  state.changelog = isAdminUser() && Array.isArray(data.changelog) ? data.changelog : [];

  const xmasNavBtn = document.getElementById("xmasJumbleNavBtn");
  if (xmasNavBtn) {
    xmasNavBtn.classList.toggle("hidden", !state.xmasJumble?.active);
  }

  if (firstLoad) {
    const cls = (state.user.class || "").trim();
    if (isAdminUser()) {
      state.activeClass = "All";
    } else if (/^3/i.test(cls)) {
      state.activeClass = "P.3";
    } else if (/^4/i.test(cls)) {
      state.activeClass = "P.4";
    } else {
      state.activeClass = "All";
    }
  }

  document.getElementById("loadingView").classList.add("hidden");
  document.getElementById("loginForm").classList.add("hidden");
  document.getElementById("hubView").classList.remove("hidden");

  renderWelcomeHud();
  renderSubjectChooser();
  renderSpellRaidPortal();
  renderPastTrialPortal();
  renderSpotlights();
  renderHomeChangelog();
  startSessionHeartbeat();
  if (firstLoad) {
    inboxCtrl.mount();
  } else {
    inboxCtrl.refresh();
  }

  if (data.streakAwardedToday > 0) {
    audio.play("coin");
    showBanner(`Daily Login Bonus! +${data.streakAwardedToday} coins added (${state.user.streak_days}-day streak)!`);
  }

  const params = new URLSearchParams(window.location.search);
  const lockedParam = params.get("locked");
  const restrictedParam = params.get("restricted");
  const blindGuessParam = params.get("blind_guess");
  if (blindGuessParam) {
    showBanner("Play the game seriously! Read each question carefully instead of blind-guessing.", false);
    window.history.replaceState({}, "", window.location.pathname);
  } else if (lockedParam) {
    showBanner(`"${lockedParam}" is currently locked by your teacher.`);
  } else if (restrictedParam) {
    showBanner(`"${restrictedParam}" is only available for Class 4A.`);
  }
  const viewParam = params.get("view");
  const tabParam = params.get("tab");
  if (firstLoad && viewParam === "profile") {
    if (["wardrobe", "backgrounds", "collection", "pokedex", "fish"].includes(tabParam || "")) {
      state.profileTab = tabParam;
    }
    switchView("profile");
    if (tabParam === "pokedex") {
      requestAnimationFrame(() => {
        document.getElementById("profileSafariPokedex")?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
    window.history.replaceState({}, "", window.location.pathname);
  }
  return { ok: true };
}

async function restoreSession({ fromRetry = false } = {}) {
  abortPendingBootCheck();
  const controller = typeof AbortController === "function" ? new AbortController() : null;
  bootCheckController = controller;
  const signal = controller ? controller.signal : null;
  let lockedNotice = "";
  let retryNotice = "";
  try {
    // Lightweight uncached session probe first so logged-out visits never pull /api/hub
    const meResult = await fetchJsonCompat(
      "/api/me",
      {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store"
      },
      { timeoutMs: 10000, retries: 1, backoffMs: 900, cacheBustRetry: true, phase: "boot_session", signal }
    );
    if (meResult.aborted || (signal && signal.aborted)) {
      return;
    }
    if (meResult.status === 401) {
      showLogin("");
      return;
    }
    if (meResult.status === 403 && meResult.data?.accountLocked) {
      lockedNotice = meResult.data?.error || "Your account has been locked by your teacher.";
      showLogin(lockedNotice);
      return;
    }
    if (!meResult.ok || !meResult.data?.ok || !meResult.data?.user) {
      const diagTag = meResult.diagTag || (meResult.status ? `http_${meResult.status}` : "network");
      const baseMsg =
        diagTag === "offline"
          ? "Device appears offline. Reconnect Wi-Fi and tap Retry."
          : "Still connecting. You can log in below or tap Retry.";
      retryNotice = formatErrorWithDiag(baseMsg, diagTag);
      showLogin(retryNotice, { showRetry: true });
      return;
    }

    const result = await loadHubData({ phase: fromRetry ? "boot_retry_hub" : "hub_bootstrap", signal });
    if (result.aborted || (signal && signal.aborted)) {
      return;
    }
    if (result.ok) {
      const nextPath = getSafeNextPath();
      if (nextPath) {
        window.location.replace(nextPath);
        return;
      }
      return;
    }
    if (result.accountLocked) {
      lockedNotice = result.error || "Your account has been locked by your teacher.";
    } else if (result.status !== 401) {
      const diagTag = result.diagTag || (result.status ? `http_${result.status}` : "network");
      retryNotice = formatErrorWithDiag("Still connecting. You can log in below or tap Retry.", diagTag);
    }
  } catch (err) {
    if (signal && signal.aborted) return;
    const diagTag =
      window.FunEngCompat && typeof window.FunEngCompat.classifyError === "function"
        ? window.FunEngCompat.classifyError(err)
        : `js_error: ${err?.name || "Error"}`;
    retryNotice = formatErrorWithDiag("Still connecting. You can log in below or tap Retry.", diagTag);
  } finally {
    if (bootCheckController === controller) {
      bootCheckController = null;
    }
  }
  if (lockedNotice) {
    showLogin(lockedNotice);
  } else if (retryNotice) {
    showLogin(retryNotice, { showRetry: true });
  } else {
    showLogin("");
  }
}

// Event Wiring
document.getElementById("shopSearchBox").addEventListener("input", renderShop);
document.getElementById("classmatesSearchBox").addEventListener("input", renderClassmates);
document.getElementById("adminStudentSearch")?.addEventListener("input", renderTeacherPanel);

["btnSubjectEnglish", "btnSubjectSciHum", "spellPortalLaunchBtn", "pastPortalLaunchBtn"].forEach((id) => {
  const el = document.getElementById(id);
  if (!el) return;
  el.addEventListener("pointerenter", () => audio.play("hover"));
  el.addEventListener("click", (e) => {
    if (isLockedByActiveLiveSession()) {
      e.preventDefault();
      audio.play("error");
      navigateToLiveStage();
      return;
    }
    audio.play("portal");
  });
});

document.getElementById("hudIconNav")?.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-view]");
  if (!btn) return;
  audio.play("click");
  closeActivityZoneMenu();
  switchView(btn.dataset.view);
});

document.getElementById("mainNav").addEventListener("click", (e) => {
  const classToggle = e.target.closest("#classZoneBtn");
  if (classToggle) {
    e.stopPropagation();
    audio.play("click");
    if (classZoneMenu?.classList.contains("hidden")) {
      openClassZoneMenu();
    } else {
      closeClassZoneMenu();
    }
    return;
  }
  if (e.target.closest("#snowmanNavBtn") || e.target.closest("#snowmanActivityNavBtn")) {
    e.stopPropagation();
    void openSnowmanTogetherModal();
    return;
  }
  if (e.target.closest("#greenhouseNavBtn")) {
    e.stopPropagation();
    openSkylineGreenhouse();
    return;
  }
  if (e.target.closest("#playgroundNavBtn")) {
    e.stopPropagation();
    openClassPlayground();
    return;
  }
  if (e.target.closest("#padletNavBtn")) {
    e.stopPropagation();
    openClassPinboard();
    return;
  }
  if (e.target.closest("#safariNavBtn")) {
    e.stopPropagation();
    openSafariZone();
    return;
  }
  const toggleBtn = e.target.closest("#activityZoneBtn");
  if (toggleBtn) {
    e.stopPropagation();
    audio.play("click");
    if (activityZoneMenu?.classList.contains("hidden")) {
      openActivityZoneMenu();
    } else {
      closeActivityZoneMenu();
    }
    return;
  }
  const btn = e.target.closest("[data-view]");
  if (!btn) return;
  audio.play("click");
  closeActivityZoneMenu();
  switchView(btn.dataset.view);
});

document.addEventListener("pointerdown", (e) => {
  const insideActivity = activityZoneDropdown && activityZoneDropdown.contains(e.target);
  const insideClass = classZoneDropdown && classZoneDropdown.contains(e.target);
  if (!insideActivity && !insideClass) {
    closeActivityZoneMenu();
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && classZoneDropdown?.classList.contains("open")) {
    closeClassZoneMenu();
    classZoneBtn?.focus();
    return;
  }
  if (e.key === "Escape" && activityZoneDropdown?.classList.contains("open")) {
    closeActivityZoneMenu();
    activityZoneBtn?.focus();
  }
});

document.getElementById("shopGoProfileBtn")?.addEventListener("click", () => {
  audio.play("click");
  state.profileTab = "wardrobe";
  switchView("profile");
});

document.getElementById("adminOpenPadletBtn")?.addEventListener("click", () => {
  const targetCls = state.adminClassFilter && state.adminClassFilter !== "All" ? state.adminClassFilter : "4A";
  openClassPinboard(targetCls);
});

document.getElementById("classmatesFilterBar").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-cm-class]");
  if (!btn) return;
  audio.play("click");
  state.classmatesFilter = btn.dataset.cmClass;
  document.querySelectorAll("#classmatesFilterBar .tab").forEach((el) => {
    el.classList.toggle("active", el.dataset.cmClass === state.classmatesFilter);
  });
  renderClassmates();
});

document.getElementById("adminClassFilterBar").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-admin-class]");
  if (!btn) return;
  audio.play("click");
  state.adminClassFilter = btn.dataset.adminClass;
  document.querySelectorAll("#adminClassFilterBar .tab").forEach((el) => {
    el.classList.toggle("active", el.dataset.adminClass === state.adminClassFilter);
  });
  renderTeacherPanel();
  loadAdminClassActivity(state.adminClassFilter);
});

document.getElementById("adminClassActivityRefreshBtn")?.addEventListener("click", () => {
  audio.play("click");
  loadAdminClassActivity(state.adminClassFilter || "All");
});

document.getElementById("adminActivityTypeBar")?.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-act-type]");
  if (!btn) return;
  audio.play("click");
  state.adminActivityType = btn.dataset.actType || "all";
  document.querySelectorAll("#adminActivityTypeBar .admin-filter-pill").forEach((el) => {
    el.classList.toggle("active", el.dataset.actType === state.adminActivityType);
  });
  loadAdminClassActivity(state.adminClassFilter || "All");
});

document.getElementById("adminActivityDaysBar")?.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-act-days]");
  if (!btn) return;
  audio.play("click");
  state.adminActivityDays = Number(btn.dataset.actDays || 0);
  document.querySelectorAll("#adminActivityDaysBar .admin-filter-pill").forEach((el) => {
    el.classList.toggle("active", Number(el.dataset.actDays) === state.adminActivityDays);
  });
  loadAdminClassActivity(state.adminClassFilter || "All");
});

let adminActivitySearchTimer = null;
document.getElementById("adminActivitySearch")?.addEventListener("input", (e) => {
  state.adminActivitySearch = e.target.value || "";
  if (adminActivitySearchTimer) clearTimeout(adminActivitySearchTimer);
  adminActivitySearchTimer = setTimeout(() => {
    loadAdminClassActivity(state.adminClassFilter || "All");
  }, 180);
});

document.getElementById("adminDefendRefreshBtn")?.addEventListener("click", () => {
  audio.play("click");
  void loadAdminDefendOverview();
});

document.getElementById("adminSubTabs")?.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-admin-subtab]");
  if (!btn) return;
  audio.play("click");
  state.adminSubTab = btn.dataset.adminSubtab;
  renderTeacherPanel();
});

document.getElementById("adminLockTargetClassBar")?.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-lock-class]");
  if (!btn) return;
  audio.play("click");
  state.adminLockClass = btn.dataset.lockClass;
  document.querySelectorAll("#adminLockTargetClassBar .tab").forEach((el) => {
    el.classList.toggle("active", el.dataset.lockClass === state.adminLockClass);
  });
  renderTeacherPanel();
});

document.getElementById("adminStageFilterBar")?.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-admin-stage-class]");
  if (!btn) return;
  audio.play("click");
  state.adminStageFilter = btn.dataset.adminStageClass;
  document.querySelectorAll("#adminStageFilterBar .tab").forEach((el) => {
    el.classList.toggle("active", el.dataset.adminStageClass === state.adminStageFilter);
  });
  renderTeacherPanel();
});

document.getElementById("adminStageSearch")?.addEventListener("input", renderTeacherPanel);

function csvCell(value) {
  if (value === null || value === undefined) return "";
  let str = String(value);
  if (/^[=+@\t\r]/.test(str) || (/^-/.test(str) && !/^-\d+(\.\d+)?$/.test(str))) {
    str = `'${str}`;
  }
  return /[",\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

function buildWeeklyExportCsv(data) {
  const rows = [];
  const pushRow = (cells) => rows.push(cells.map(csvCell).join(","));

  pushRow([
    "Weekly Class Activity Export",
    data.class || "All",
    "Lookback Days",
    data.days ?? 7,
    "Generated At",
    data.generatedAtHkt || ""
  ]);
  pushRow([]);

  const sections = [
    {
      title: "SECTION 1: STUDENTS SUMMARY",
      items: data.studentsSummary,
      cols: [
        ["Class", "class"],
        ["Class #", "class_number"],
        ["Login ID", "login_id"],
        ["Display Name", "display_name"],
        ["Full Name", "full_name"],
        ["Current Coins", "current_coins"],
        ["Weekly Coins Earned", "weekly_coins_earned"],
        ["Weekly Games Played", "weekly_games_played"],
        ["Weekly Items Bought", "weekly_items_bought"],
        ["Streak Days", "streak_days"],
        ["Last Login Date", "last_login_date"],
        ["Equipped Avatar", "equipped_avatar"],
        ["Equipped Title", "equipped_title"],
        ["Equipped Frame", "equipped_frame"],
        ["Equipped Background", "equipped_background"],
        ["Equipped Hair", "equipped_hair"],
        ["Equipped Head", "equipped_head"],
        ["Equipped Torso", "equipped_torso"],
        ["Equipped Legs", "equipped_legs"],
        ["Equipped Shoes", "equipped_shoes"],
        ["Equipped Waist", "equipped_waist"],
        ["Equipped Gloves", "equipped_gloves"],
        ["Equipped Neck", "equipped_neck"],
        ["Equipped Eyewear", "equipped_eyewear"],
        ["Equipped Facewear", "equipped_facewear"],
        ["Equipped Rings", "equipped_rings"],
        ["Equipped Outfit", "equipped_outfit"],
        ["Equipped Accessory", "equipped_accessory"],
        ["Equipped Handheld", "equipped_handheld"],
        ["Equipped Shoulder", "equipped_shoulder"],
        ["Equipped Aura", "equipped_aura"],
        ["Equipped Pet", "equipped_pet"],
        ["Equipped Vehicle", "equipped_vehicle"],
        ["Equipped Gadget", "equipped_gadget"],
        ["Plot Name", "plot_name"],
        ["Luxury Score", "luxury_score"],
        ["Likes Count", "likes_count"]
      ]
    },
    {
      title: "SECTION 2: GAMES AND COINS",
      items: data.gamesAndCoins,
      cols: [
        ["Created At (HKT)", "created_at"],
        ["Class #", "class_number"],
        ["Display Name", "display_name"],
        ["Login ID", "login_id"],
        ["Game", "game"],
        ["Game Title", "game_title"],
        ["Score", "score"],
        ["Points Awarded", "points_awarded"]
      ]
    },
    {
      title: "SECTION 3: SHOP PURCHASES",
      items: data.shopPurchases,
      cols: [
        ["Purchased At (HKT)", "purchased_at"],
        ["Class #", "class_number"],
        ["Display Name", "display_name"],
        ["Login ID", "login_id"],
        ["Item ID", "item_id"],
        ["Item Name", "item_name"]
      ]
    },
    {
      title: "SECTION 4: PET AND HOUSE ACTIVITY",
      items: data.petAndHouseActivity,
      cols: [
        ["Created At (HKT)", "created_at"],
        ["Actor Class #", "actor_class_number"],
        ["Actor Display Name", "actor_display_name"],
        ["Item / Action", "item_name"],
        ["Coins Spent", "coins_spent"],
        ["XP Gained", "xp_gained"]
      ]
    }
  ];

  sections.forEach((sec) => {
    pushRow([sec.title]);
    pushRow(sec.cols.map(([label]) => label));
    const list = Array.isArray(sec.items) ? sec.items : [];
    if (!list.length) {
      pushRow(["(No records in this window)"]);
    } else {
      list.forEach((item) => pushRow(sec.cols.map(([, key]) => item?.[key])));
    }
    pushRow([]);
  });

  return rows.join("\r\n");
}

async function exportAdminWeeklyCsv(btn) {
  const cls = state.adminClassFilter || "All";
  return withAdminButtonBusy(btn, "Exporting...", async () => {
    audio.play("click");
    const res = await fetch(`/api/admin/weekly-export?class=${encodeURIComponent(cls)}&days=7`, {
      credentials: "same-origin",
      cache: "no-store"
    });
    const data = await res.json();
    if (!res.ok || !data?.ok) {
      audio.play("error");
      showBanner(data?.error || "Could not export weekly log.");
      return;
    }
    const csvText = buildWeeklyExportCsv(data);
    const clsSlug = String(data.class || cls || "All").replace(/[^a-z0-9_-]/gi, "_");
    const dateStamp =
      String(data.generatedAtHkt || "").slice(0, 10).replace(/-/g, "") ||
      new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const filename = `funenggames-weekly-${clsSlug}-${dateStamp}.csv`;
    const blob = new Blob(["\uFEFF" + csvText], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      link.remove();
      URL.revokeObjectURL(url);
    }, 1000);
    audio.play("coin");
    showBanner(`✅ Exported weekly CSV for ${data.class || cls} (${filename}).`);
  });
}

document.getElementById("adminUnlockAllLoginsBtn")?.addEventListener("click", (e) => {
  void runAdminUnlockLogins({ unlockAll: true, button: e.currentTarget });
});

document.getElementById("adminGuideToggleBtn")?.addEventListener("click", () => {
  audio.play("click");
  document.getElementById("adminGuideBox")?.classList.toggle("hidden");
});

document.getElementById("adminExportWeeklyBtn")?.addEventListener("click", (e) => {
  void exportAdminWeeklyCsv(e.currentTarget);
});

document.getElementById("adminRefreshBtn")?.addEventListener("click", () => {
  audio.play("click");
  void loadAdminOverview();
});

document.getElementById("adminPaneCoins")?.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-coin-preset]");
  if (!btn) return;
  audio.play("click");
  const inp = document.getElementById("adminDeltaInput");
  if (inp) inp.value = btn.dataset.coinPreset;
});

document.getElementById("adminBulkTimeoutBtn")?.addEventListener("click", () => {
  runAdminForceLogout({ classPrefix: state.adminClassFilter });
});

document.getElementById("adminBulkLockToggleBtn")?.addEventListener("click", (e) => {
  const nextLocked = e.currentTarget.dataset.nextLocked !== "false";
  runAdminAccountLock({ classPrefix: state.adminClassFilter, locked: nextLocked });
});

document.getElementById("adminBulkUnlockBtn")?.addEventListener("click", () => {
  runAdminAccountLock({ classPrefix: state.adminClassFilter, locked: false });
});

document.getElementById("adminModalCloseBtn")?.addEventListener("click", closeAdminActivityModal);
document.getElementById("adminActivityModal")?.addEventListener("click", (e) => {
  if (e.target.id === "adminActivityModal") closeAdminActivityModal();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && state.adminActivityLoginId) {
    closeAdminActivityModal();
  }
});

document.getElementById("adminAwardBtn").addEventListener("click", (e) => {
  const loginId = document.getElementById("adminStudentSelect").value;
  const delta = Number(document.getElementById("adminDeltaInput").value);
  const reason = document.getElementById("adminReasonInput").value;
  if (!loginId) return;
  runAdminPoints({ action: "award", loginId, delta, reason }, e.currentTarget);
});

document.getElementById("adminResetOneBtn").addEventListener("click", (e) => {
  const loginId = document.getElementById("adminStudentSelect").value;
  if (!loginId || !confirm(`Reset points for ${loginId} to 0?`)) return;
  runAdminPoints({ action: "reset_student", loginId }, e.currentTarget);
});

document.getElementById("adminResetAllBtn").addEventListener("click", (e) => {
  if (!confirm("Reset ALL student points to 0 for a new term?")) return;
  runAdminPoints({ action: "reset_all" }, e.currentTarget);
});

document.getElementById("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (loginInFlight) return;
  loginInFlight = true;
  // Immediately abort any still-pending boot /api/me or /api/hub request so login runs unimpeded
  abortPendingBootCheck();

  const errorMsg = document.getElementById("errorMsg");
  const loginBtn = document.getElementById("loginBtn");
  errorMsg.textContent = "";
  loginBtn.disabled = true;
  loginBtn.textContent = "AUTHENTICATING...";

  try {
    const result = await fetchJsonCompat(
      "/api/login",
      {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          loginId: document.getElementById("loginId").value,
          password: document.getElementById("password").value
        })
      },
      { timeoutMs: 25000, retries: 1, backoffMs: 1200, cacheBustRetry: true, phase: "login" }
    );
    const data = result.data;
    if (!result.ok || !data?.ok) {
      const diagTag = result.diagTag || (result.status ? `http_${result.status}` : "network");
      const baseErr =
        data?.error ||
        (isTimeoutDiag(diagTag)
          ? "Login request took too long. Please check Wi-Fi and try again."
          : diagTag === "offline"
            ? "Device appears offline. Reconnect Wi-Fi and try again."
            : result.status
              ? `Login failed (${result.status}).`
              : "Network error during login. Please try again.");
      errorMsg.textContent = formatErrorWithDiag(baseErr, diagTag);
      return;
    }

    renderLoginNotice(document.getElementById("loginNotice"), "");
    const nextPath = getSafeNextPath();
    if (nextPath) {
      window.location.assign(nextPath);
      return;
    }
    const hubResult = await loadHubData({ phase: "post_login_hub" });
    if (!hubResult.ok) {
      errorMsg.textContent = formatErrorWithDiag(
        hubResult.error || "Unable to load arcade hub.",
        hubResult.diagTag || "network"
      );
      return;
    }
    audio.play("portal");
  } catch (err) {
    const diagTag =
      window.FunEngCompat && typeof window.FunEngCompat.classifyError === "function"
        ? window.FunEngCompat.classifyError(err)
        : `js_error: ${err?.name || "Error"}`;
    errorMsg.textContent = formatErrorWithDiag("Network error during login. Please try again.", diagTag);
  } finally {
    loginInFlight = false;
    loginBtn.disabled = false;
    loginBtn.textContent = "LOG IN & ENTER ARCADE";
  }
});

document.getElementById("topHomeBtn")?.addEventListener("click", () => {
  audio.play("click");
  switchView("home");
  syncTopHubButtonVisibility();
  window.scrollTo({ top: 0, behavior: "smooth" });
});

document.getElementById("logoutBtn").addEventListener("click", async () => {
  audio.play("click");
  inboxCtrl.stop();
  clearTelexSessionSnapshot();
  try {
    await fetch("/api/logout", { method: "POST", credentials: "same-origin" });
  } finally {
    window.location.replace("/");
  }
});

// Heavy visuals, seasonal HUD, and Web Audio BGM are deferred to initPostLoginHubSystems() after login succeeds.

function isLockedByActiveLiveSession() {
  return Boolean(
    state.user &&
      !isAdminUser() &&
      state.liveSession?.active &&
      state.liveSession?.room?.pin
  );
}

function navigateToLiveStage() {
  const pin = state.liveSession?.active ? state.liveSession?.room?.pin : "";
  if (pin) {
    window.location.href = `/live.html?pin=${encodeURIComponent(pin)}`;
    return;
  }
  const mp = state.liveSession?.mp_room;
  if (mp?.room_code && mp?.game) {
    window.location.href = `/${encodeURIComponent(mp.game)}/?room=${encodeURIComponent(mp.room_code)}`;
    return;
  }
  window.location.href = "/live.html";
}

function syncLiveUiAndLockout() {
  const isModeALive = Boolean(state.liveSession?.active && state.liveSession?.room?.pin);
  const mpRoom = state.liveSession?.mp_room || null;
  const isModeBLive = Boolean(!isModeALive && mpRoom?.room_code && mpRoom?.game);
  const isLive = isModeALive || isModeBLive;
  ["liveNavBtn", "liveNavLedDot", "liveLobbyEntryBar", "liveLobbyLedDot", "liveLobbyBtnLedDot"].forEach((id) => {
    document.getElementById(id)?.classList.toggle("is-live", isLive);
  });

  // Collapse full-width LIVE CLASSROOM STAGE card into slim top-bar pill when on Standby
  document.getElementById("liveLobbyEntryBar")?.classList.toggle("hidden", !isLive);
  document.getElementById("liveStandbyPill")?.classList.toggle("hidden", isLive);

  const subText = document.getElementById("liveLobbySubText");
  const btnLabel = document.getElementById("liveLobbyBtnLabel");
  if (subText) {
    if (isModeALive) {
      const r = state.liveSession.room;
      const clsTxt = r.class_filter || "All Classes";
      subText.textContent = `LIVE NOW: ${r.title || "Classroom Quiz"} (PIN ${r.pin} | ${clsTxt})`;
    } else if (isModeBLive) {
      const gameTitle = state.games.find((g) => g.folder === mpRoom.game)?.title || mpRoom.game;
      subText.textContent = `MULTIPLAYER LIVE: ${gameTitle} (ROOM ${mpRoom.room_code})`;
    } else {
      subText.textContent = isAdminUser()
        ? "Host whole-class interactive quizzes, polls, word clouds, brainstorms & slides"
        : "Standby — Red LED flashes when your teacher starts a Live session";
    }
  }
  if (btnLabel) {
    btnLabel.textContent = isLive
      ? isAdminUser() && isModeALive
        ? "ENTER LIVE ROOM"
        : "JOIN LIVE"
      : isAdminUser()
        ? "HOST LIVE STUDIO"
        : "JOIN LIVE";
  }

  const locked = isLockedByActiveLiveSession();
  document.getElementById("liveHubLockoutCard")?.classList.toggle("hidden", !locked);
  ["hubHomeGrid", "activityZoneDropdown"].forEach((id) => {
    document.getElementById(id)?.classList.toggle("live-locked-section", locked);
  });

  if (locked) {
    document.getElementById("wordwallModal")?.classList.add("hidden");
    if (typeof window.__funengCloseSnowmanModal === "function") {
      try {
        window.__funengCloseSnowmanModal();
      } catch {}
    }
    if (["defend", "fishing", "xmas"].includes(state.activeView)) {
      switchView("home");
    }
  }
  syncMpBeaconUi();
}

function syncMpBeaconUi() {
  const mpOpen = state.liveSession?.mp_open || null;
  const isOpen = Boolean(mpOpen?.open && !isLockedByActiveLiveSession());
  const navBtn = document.getElementById("mpNavBtn");
  const entryBar = document.getElementById("mpLobbyEntryBar");
  const statusPill = document.getElementById("mpLobbyStatusPill");
  const subTxt = document.getElementById("mpLobbySubText");

  if (navBtn) {
    navBtn.style.borderColor = isOpen ? "#22d3ee" : "";
    navBtn.style.boxShadow = isOpen ? "0 0 14px rgba(34, 211, 238, 0.55)" : "";
  }
  if (entryBar) {
    entryBar.classList.remove("hidden");
    entryBar.classList.toggle("is-open", isOpen);
  }
  if (statusPill) {
    statusPill.textContent = isOpen
      ? `${mpOpen.count || 1} ROOM${Number(mpOpen.count || 1) === 1 ? "" : "S"} OPEN`
      : "STANDBY";
  }
  if (subTxt) {
    if (isOpen) {
      const titles = Array.isArray(mpOpen.titles) && mpOpen.titles.length ? mpOpen.titles.join(" | ") : "Open Class Room";
      subTxt.textContent = titles;
    } else {
      subTxt.textContent = "No open room right now";
    }
  }
}

let liveHubWidgetsInitialized = false;
function initLiveHubWidgets() {
  if (liveHubWidgetsInitialized) return;
  liveHubWidgetsInitialized = true;
  const bIcon = document.getElementById("liveLobbyBroadcastIcon");
  if (bIcon) paintLivePixelIcon(bIcon, "broadcast", 2);
  const lockIcon = document.getElementById("liveHubLockCanvas");
  if (lockIcon) paintLivePixelIcon(lockIcon, "lock", 4);
  const mpNavCvs = document.getElementById("mpNavBeaconCanvas");
  if (mpNavCvs) paintMpPixelIcon(mpNavCvs, "beacon", 2);
  const mpLobbyCvs = document.getElementById("mpLobbyBeaconCanvas");
  if (mpLobbyCvs) paintMpPixelIcon(mpLobbyCvs, "beacon", 2);

  ["mpNavBtn", "mpLobbyLaunchBtn"].forEach((id) => {
    document.getElementById(id)?.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      closeClassZoneMenu();
      audio.play("portal");
      window.location.href = "/mp.html";
    });
  });

  ["liveNavBtn", "liveLobbyLaunchBtn", "liveHubReturnBtn", "liveStandbyPill"].forEach((id) => {
    document.getElementById(id)?.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      audio.play("portal");
      navigateToLiveStage();
    });
  });

  document.getElementById("snowmanPortalLaunchBtn")?.addEventListener("click", (e) => {
    e.preventDefault();
    void openSnowmanTogetherModal();
  });

  if (window.__liveActiveState) {
    state.liveSession = window.__liveActiveState;
  }
  syncLiveUiAndLockout();

  window.addEventListener("live:status", (e) => {
    state.liveSession = e.detail || null;
    syncLiveUiAndLockout();
  });
  window.addEventListener("mp:status", () => {
    syncMpBeaconUi();
  });
}

window.addEventListener("pageshow", (event) => {
  if (!event.persisted) return;
  abortPendingBootCheck();
  loginInFlight = false;
  const loginBtn = document.getElementById("loginBtn");
  if (loginBtn) {
    loginBtn.disabled = false;
    loginBtn.textContent = "LOG IN & ENTER ARCADE";
  }
  if (!state.user) {
    document.getElementById("loadingView")?.classList.add("hidden");
    void restoreSession();
  } else if (!sessionRedirecting) {
    void checkActiveSessionHeartbeat();
  }
});

window.__arcadeBooted = true;
restoreSession();
