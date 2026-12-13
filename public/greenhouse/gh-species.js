// Skyline Greenhouse - Shared 100-Species Botanical Catalog, Seed Packets & Ecology Rules
// Imported by the Cloudflare Worker (lib/greenhouse.js, lib/poh.js) AND the browser client.
// Pure data + pure functions only (no DOM, no THREE). Strictly ZERO emojis and ZERO SVG.

export const GREENHOUSE_PLOTS_PER_WING = 12;
export const GREENHOUSE_TOTAL_PLOTS = 48;
export const GREENHOUSE_HELP_DAILY_LIMIT = 5;
export const GREENHOUSE_POLLINATE_COST = 3;
export const GREENHOUSE_PLANT_TOKEN_PREFIX = "gh_plant_";

export const GREENHOUSE_WINGS = [
  {
    id: 1,
    key: "meadow",
    name: "Sunlit Meadow & Garden",
    vessel: "terracotta",
    leafHex: "#4d8f3a",
    accentHex: "#f5b942",
    glassTint: "#e8f6ff",
    lamp: "sun"
  },
  {
    id: 2,
    key: "cloudforest",
    name: "Hong Kong & Cloudforest Terrariums",
    vessel: "wardian",
    leafHex: "#2f7a52",
    accentHex: "#5fd1b7",
    glassTint: "#d9f3ee",
    lamp: "sun"
  },
  {
    id: 3,
    key: "hybrid",
    name: "Exotic Hybrid Cultivar Lab",
    vessel: "terracotta",
    leafHex: "#5b8f2e",
    accentHex: "#d58cff",
    glassTint: "#f3eaff",
    lamp: "sun"
  },
  {
    id: 4,
    key: "night",
    name: "Bioluminescent Night Dome",
    vessel: "orb",
    leafHex: "#1f5f6b",
    accentHex: "#7cf7ff",
    glassTint: "#2a2f6e",
    lamp: "moon"
  }
];

export const WING_BY_ID = Object.fromEntries(GREENHOUSE_WINGS.map((w) => [w.id, w]));

export const GREENHOUSE_RARITIES = {
  very_common: { id: "very_common", label: "Very Common", order: 0, hex: "#9ca3af", growMinutes: 60, pohLuxury: 30 },
  common: { id: "common", label: "Common", order: 1, hex: "#4ade80", growMinutes: 90, pohLuxury: 45 },
  uncommon: { id: "uncommon", label: "Uncommon", order: 2, hex: "#38bdf8", growMinutes: 150, pohLuxury: 70 },
  rare: { id: "rare", label: "Rare", order: 3, hex: "#a78bfa", growMinutes: 240, pohLuxury: 110 },
  epic: { id: "epic", label: "Epic", order: 4, hex: "#f472b6", growMinutes: 360, pohLuxury: 170 },
  mystical: { id: "mystical", label: "Mystical", order: 5, hex: "#facc15", growMinutes: 480, pohLuxury: 260 }
};
export const RARITY_ORDER = ["very_common", "common", "uncommon", "rare", "epic", "mystical"];

// Visual archetypes understood by gh-flora3d.js and the POH canvas painter.
export const FLORA_SHAPES = [
  "daisy", "cup", "bell", "spike", "rosette", "fern", "vine", "succulent", "moss",
  "bamboo", "fruit", "orchid", "lotus", "mushroom", "pitcher", "tree", "star", "pom"
];

const VC = "very_common";
const C = "common";
const U = "uncommon";
const R = "rare";
const E = "epic";
const M = "mystical";

// [name, rarity, shape, primaryHex, secondaryHex, 人文科學 field note]
const RAW = {
  1: [
    ["Dandelion Puff", VC, "pom", "#fde047", "#ffffff", "蒲公英的種子有白色絨毛，風一吹就把種子帶到遠方。"],
    ["White Garden Clover", VC, "pom", "#f8fafc", "#86efac", "三葉草的根部有根瘤，能把空氣中的氮變成養分。"],
    ["English Daisy", VC, "daisy", "#ffffff", "#facc15", "雛菊早上張開花瓣，晚上合起來，好像會睡覺。"],
    ["Meadow Buttercup", VC, "cup", "#facc15", "#fef08a", "毛茛花瓣表面光亮，能反射陽光吸引昆蟲。"],
    ["Cherry Tomato Vine", VC, "fruit", "#ef4444", "#fde047", "番茄先開黃花，授粉後子房長大成為果實。"],
    ["Garden Marigold", VC, "pom", "#fb923c", "#facc15", "萬壽菊的氣味可以驅趕一些害蟲，保護菜園。"],
    ["Sweet Basil Bush", VC, "rosette", "#86efac", "#ffffff", "羅勒葉片含有香油，可以用來煮菜調味。"],
    ["Wild Strawberry", VC, "fruit", "#dc2626", "#ffffff", "草莓表面的小點才是真正的果實，裏面藏着種子。"],
    ["Golden Sunflower", C, "daisy", "#facc15", "#78350f", "向日葵幼苗會跟着太陽轉動，追逐陽光。"],
    ["Crimson Garden Tulip", C, "cup", "#dc2626", "#fda4af", "鬱金香由鱗莖生長，鱗莖儲存了過冬的養分。"],
    ["English Lavender", C, "spike", "#a78bfa", "#ddd6fe", "薰衣草喜歡陽光充足、排水良好的乾爽泥土。"],
    ["Sky-Blue Morning Glory", C, "vine", "#60a5fa", "#ffffff", "牽牛花早上開花，莖會纏繞支架向上攀爬。"],
    ["Pink Snapdragon", C, "spike", "#f472b6", "#fde68a", "金魚草的花朵捏一捏就會張開，像金魚的嘴巴。"],
    ["Dwarf Orchard Apple", C, "tree", "#ef4444", "#86efac", "蘋果樹需要蜜蜂傳粉，才能結出果實。"],
    ["Coral Carnation", C, "pom", "#fb7185", "#fecdd3", "康乃馨常在母親節送給媽媽，表示感謝。"],
    ["Woodland Bluebell", U, "bell", "#6366f1", "#c7d2fe", "藍鈴花在春天樹葉長滿之前開花，搶先吸收陽光。"],
    ["Scarlet Field Poppy", U, "cup", "#ef4444", "#111827", "虞美人的種子可以在泥土中休眠很多年才發芽。"],
    ["Aloe Vera Rosette", U, "succulent", "#4ade80", "#bbf7d0", "蘆薈葉片肥厚，能儲存水分，適合乾旱環境。"],
    ["Honeycomb Dahlia", U, "pom", "#f97316", "#fde047", "大麗花的花瓣排列整齊，像蜂巢一樣層層疊疊。"],
    ["Passionflower Vine", U, "star", "#a855f7", "#ffffff", "西番蓮的花構造複雜，果實就是熱情果。"],
    ["Four-Leaf Lucky Clover", R, "pom", "#22c55e", "#bbf7d0", "四葉草是三葉草的變異，大約一萬棵才有一棵。"],
    ["Bird of Paradise", R, "orchid", "#fb923c", "#3b82f6", "天堂鳥的花像一隻展翅的雀鳥，由太陽鳥傳粉。"],
    ["Imperial Golden Peony", R, "pom", "#facc15", "#fb7185", "牡丹在中國被稱為花中之王，象徵富貴。"],
    ["Giant Forest Rafflesia", E, "star", "#b91c1c", "#fef3c7", "大王花是世界上最大的花，會散發臭味吸引蒼蠅。"],
    ["Ancient World-Tree Sapling", M, "tree", "#86efac", "#facc15", "大樹透過光合作用製造氧氣，是地球的肺。"]
  ],
  2: [
    ["Marimo Moss Sphere", VC, "moss", "#16a34a", "#4ade80", "綠藻球在湖底慢慢滾動，每年只長大約五毫米。"],
    ["Maidenhair Fern", VC, "fern", "#4ade80", "#166534", "鐵線蕨用孢子繁殖，喜歡潮濕陰涼的地方。"],
    ["Dwarf Anubias", VC, "rosette", "#15803d", "#86efac", "小榕可以長在水中，常用來佈置魚缸。"],
    ["Lucky Bamboo Stalks", VC, "bamboo", "#65a30d", "#d9f99d", "富貴竹插在清水中也能生長，是常見的賀年植物。"],
    ["Ribbon Spider Plant", VC, "fern", "#86efac", "#f8fafc", "吊蘭會長出小植株，能幫助淨化室內空氣。"],
    ["Creeping Rock Fig", VC, "vine", "#166534", "#4ade80", "薜荔的氣根能抓緊石牆，在香港舊牆上很常見。"],
    ["Cushion Bell-Moss", VC, "moss", "#22c55e", "#fde68a", "苔蘚沒有真正的根，靠全身吸收水分。"],
    ["Monstera Deliciosa", C, "fern", "#15803d", "#86efac", "龜背竹葉片上的洞讓強風穿過，減少葉子被撕破。"],
    ["White Peace Lily", C, "lotus", "#f8fafc", "#facc15", "白鶴芋缺水時葉子下垂，澆水後很快恢復。"],
    ["Jade Crassula", C, "succulent", "#4ade80", "#ef4444", "玉樹是多肉植物，厚葉儲水，耐旱易種。"],
    ["Tillandsia Air Plant", C, "rosette", "#a3e635", "#f472b6", "空氣鳳梨不用泥土，從空氣中吸收水分和養分。"],
    ["Boston Sword Fern", C, "fern", "#22c55e", "#14532d", "波士頓蕨的葉背有孢子囊，用來繁殖下一代。"],
    ["Red-Veined Fittonia", C, "rosette", "#16a34a", "#ef4444", "網紋草葉上有紅色網紋，喜歡溫暖潮濕。"],
    ["Hong Kong Bauhinia Bonsai", U, "orchid", "#c026d3", "#f5d0fe", "洋紫荊是香港市花，由香港首次發現及命名。"],
    ["Monkey-Cup Pitcher Plant", U, "pitcher", "#65a30d", "#b91c1c", "豬籠草在香港山上野生，用捕蟲籠吸收養分。"],
    ["Venus Flytrap", U, "pitcher", "#4ade80", "#dc2626", "捕蠅草的葉片被觸碰兩次就會迅速合上。"],
    ["Hong Kong Pink Camellia", U, "cup", "#f9a8d4", "#facc15", "香港茶是香港獨有的珍貴植物，受法例保護。"],
    ["Golden Goddess Bamboo", U, "bamboo", "#facc15", "#65a30d", "竹子是生長最快的植物之一，一天可長高很多。"],
    ["Hong Kong Rhododendron", R, "bell", "#f472b6", "#ffffff", "香港杜鵑在山上春天盛開，是本地原生品種。"],
    ["Dew-Drop Sundew", R, "star", "#ef4444", "#fef08a", "茅膏菜的黏液像露珠，能黏住小昆蟲。"],
    ["Silver Staghorn Fern", R, "fern", "#a7f3d0", "#94a3b8", "鹿角蕨附生在樹幹上，葉子像鹿的角。"],
    ["Banyan Aerial-Root Bonsai", R, "tree", "#166534", "#a16207", "榕樹的氣根垂到地面後會變成新的樹幹。"],
    ["Turquoise Jade Vine", E, "vine", "#2dd4bf", "#99f6e4", "翡翠葛的花是罕見的藍綠色，由蝙蝠傳粉。"],
    ["Glass Skeleton Flower", E, "cup", "#f8fafc", "#bae6fd", "山荷葉的花瓣被雨淋濕後會變得透明。"],
    ["Lion Rock Cloud-Lotus", M, "lotus", "#e0f2fe", "#f9a8d4", "獅子山精神代表香港人同舟共濟、努力不懈。"]
  ],
  3: [
    ["Candy-Stripe Tulip", VC, "cup", "#f43f5e", "#ffffff", "條紋鬱金香的花紋，來自顏色不同的花瓣細胞。"],
    ["Lemon-Lime Coleus", VC, "rosette", "#bef264", "#facc15", "彩葉草的葉色鮮艷，是靠葉子而不是花吸引人。"],
    ["Zebra Pearl Haworthia", VC, "succulent", "#166534", "#f8fafc", "十二卷葉上的白色斑紋像斑馬，非常耐旱。"],
    ["Polka-Dot Begonia", VC, "rosette", "#14532d", "#e2e8f0", "斑點秋海棠葉面有銀白圓點，背面是紅色。"],
    ["Sunset Gradient Zinnia", VC, "daisy", "#fb923c", "#f43f5e", "百日草花期很長，能吸引蝴蝶到花園。"],
    ["Blueberry Whisker Pansy", VC, "cup", "#6366f1", "#facc15", "三色堇的花紋像一張小臉，喜歡涼爽天氣。"],
    ["Coral-Tip Echeveria", C, "succulent", "#a7f3d0", "#fb7185", "石蓮花在陽光充足時葉尖會變紅。"],
    ["Variegated String of Pearls", C, "vine", "#86efac", "#f8fafc", "綠之鈴的葉子圓得像珍珠，能儲水抗旱。"],
    ["Tangerine Hibiscus", C, "cup", "#fb923c", "#dc2626", "大紅花的花可以泡茶，在熱帶地區很常見。"],
    ["Chocolate Velvet Cosmos", C, "daisy", "#7c2d12", "#451a03", "巧克力波斯菊的花真的帶有淡淡的朱古力香味。"],
    ["Harlequin Hydrangea", C, "pom", "#60a5fa", "#f472b6", "繡球花的顏色會隨泥土的酸鹼度改變。"],
    ["Origami Bellflower", C, "bell", "#818cf8", "#ffffff", "桔梗花苞像吹脹的氣球，打開後變成星形。"],
    ["Blue Velvet Rose", U, "pom", "#3b82f6", "#1e3a8a", "大自然沒有真正藍色的玫瑰，需要培育改良。"],
    ["Corkscrew Frizzle Albuca", U, "vine", "#84cc16", "#fef9c3", "螺旋草的葉子像彈簧捲曲，減少水分流失。"],
    ["Lithops Living Stones", U, "succulent", "#d6b98c", "#a16207", "生石花外形像小石頭，可以躲避動物吃掉。"],
    ["Rainbow Pinwheel Geranium", U, "star", "#f43f5e", "#facc15", "天竺葵的葉子有香味，可以驅走蚊子。"],
    ["Midnight Velvet Petunia", U, "cup", "#312e81", "#e0e7ff", "黑色矮牽牛其實是非常深的紫色。"],
    ["Prismatic Rainbow Tulip", R, "cup", "#f472b6", "#38bdf8", "三棱鏡能把白光分成七種顏色，就像彩虹。"],
    ["Clockwork Gear Succulent", R, "succulent", "#94a3b8", "#facc15", "多肉植物葉子排列成螺旋，符合斐波那契數列。"],
    ["Chameleon Moth Orchid", R, "orchid", "#c084fc", "#f9a8d4", "蝴蝶蘭的花像飛舞的蛾，常在新年擺放。"],
    ["Diamond Ice-Leaf Plant", R, "succulent", "#e0f2fe", "#a5f3fc", "冰花葉面有晶瑩的水泡，看起來像結了冰。"],
    ["Phoenix Flame Strelitzia", E, "orchid", "#f97316", "#dc2626", "雜交育種把兩種植物的優點結合在一起。"],
    ["Fractal Romanesco Spire", E, "spike", "#a3e635", "#65a30d", "羅馬花椰菜每個小尖塔都和整體形狀一樣。"],
    ["Frosted Crystal Lotus", E, "lotus", "#e0f2fe", "#c4b5fd", "蓮花出淤泥而不染，葉面能自動清潔。"],
    ["Chronos Prism Rose", M, "pom", "#f0abfc", "#facc15", "植物學家花很多年耐心培育，才得到新品種。"]
  ],
  4: [
    ["Cyan Glow-Cap Mycena", VC, "mushroom", "#22d3ee", "#a5f3fc", "有些菇菌在晚上會發出微弱綠光，叫生物發光。"],
    ["Evening Moon-Primrose", VC, "cup", "#fef08a", "#ffffff", "月見草在傍晚開花，吸引夜間活動的蛾。"],
    ["Silver-Mist Artemisia", VC, "fern", "#cbd5e1", "#94a3b8", "艾草的銀色絨毛反射月光，也能減少水分流失。"],
    ["Night-Scented Stock", VC, "spike", "#c4b5fd", "#f5d0fe", "夜香紫羅蘭晚上香氣最濃，引蛾子來傳粉。"],
    ["Cat-Eye Cave Moss", VC, "moss", "#34d399", "#a7f3d0", "光蘚生長在洞穴，會反射微弱光線閃閃發亮。"],
    ["Star-Dot Purple Oxalis", VC, "pom", "#7c3aed", "#f0abfc", "紫葉酢漿草晚上會把葉子合起來，像在睡覺。"],
    ["Dewdrop Spore-Moss", VC, "moss", "#2dd4bf", "#e0f2fe", "孢子非常細小，可以隨風飄到很遠的地方。"],
    ["White Moonflower Vine", C, "vine", "#f8fafc", "#e0f2fe", "月光花晚上才開放，第二天早上就凋謝。"],
    ["Glow-Husk Lantern Physalis", C, "fruit", "#fb923c", "#fde68a", "酸漿的果實藏在燈籠形的外殼裏保護自己。"],
    ["Twilight Speckled Foxglove", C, "bell", "#a855f7", "#f5d0fe", "毛地黃的花像手套，花內斑點指引蜜蜂入內。"],
    ["Starlight Pinwheel Jasmine", C, "star", "#ffffff", "#fef08a", "夜來香在晚上散發香氣，在香港很常見。"],
    ["Sapphire Nightshade Berry", C, "fruit", "#3b82f6", "#1e3a8a", "有些漿果有毒，不認識的植物千萬不要吃。"],
    ["Queen of the Night Cereus", U, "lotus", "#ffffff", "#fef3c7", "曇花一年只開一晚，所以有曇花一現的說法。"],
    ["Firefly Chime Bellflower", U, "bell", "#a3e635", "#fef08a", "螢火蟲發光是為了溝通，香港郊野也找到牠們。"],
    ["Astral Bleeding Heart", U, "bell", "#f472b6", "#ffffff", "荷包牡丹的花形像一顆心，一串串垂下來。"],
    ["Nebula Star-Pitcher", U, "pitcher", "#6366f1", "#22d3ee", "星雲是宇宙中由氣體和塵埃組成的雲團。"],
    ["Porcelain Ghost-Pipe", U, "bell", "#f8fafc", "#cbd5e1", "水晶蘭沒有葉綠素，靠真菌取得養分。"],
    ["Starlight Ghost Orchid", R, "orchid", "#f8fafc", "#a5f3fc", "鬼蘭沒有葉子，只靠根部進行光合作用。"],
    ["Aurora Borealis Fern", R, "fern", "#34d399", "#c084fc", "極光出現在南北極附近，是太陽風造成的。"],
    ["Lunar Eclipse Dahlia", R, "pom", "#7f1d1d", "#fbbf24", "月蝕是地球走到太陽和月亮中間時發生的。"],
    ["Comet-Tail Amaranth", E, "spike", "#ec4899", "#f9a8d4", "彗星接近太陽時冰塊蒸發，形成長長的尾巴。"],
    ["Supernova Crown Protea", E, "star", "#f43f5e", "#facc15", "帝王花能在山火後重新發芽，非常堅韌。"],
    ["Abyssal Pearl Anemone", E, "star", "#818cf8", "#e0e7ff", "深海沒有陽光，許多生物靠自己發光。"],
    ["Celestial Nebula Lotus", M, "lotus", "#c084fc", "#22d3ee", "我們看到的星光，可能是很多年前發出的。"],
    ["Sovereign Starlight Bauhinia", M, "orchid", "#f0abfc", "#fef08a", "香港特區區旗上的洋紫荊有五片花瓣。"]
  ]
};

function vesselFor(wingId, idx) {
  if (wingId === 1) return "terracotta";
  if (wingId === 2) return "wardian";
  if (wingId === 3) return idx % 2 === 0 ? "terracotta" : "wardian";
  return "orb";
}

function petalCountFor(shape, num) {
  const base = { daisy: 16, cup: 6, bell: 5, star: 5, lotus: 12, orchid: 5, pom: 24, spike: 14 };
  return (base[shape] || 0) + (num % 3);
}

export const GREENHOUSE_SPECIES = [];
for (const wing of GREENHOUSE_WINGS) {
  RAW[wing.id].forEach((row, idx) => {
    const [name, rarity, shape, primaryHex, secondaryHex, note] = row;
    const num = (wing.id - 1) * 25 + idx + 1;
    GREENHOUSE_SPECIES.push({
      id: num,
      num: String(num).padStart(3, "0"),
      name,
      wing: wing.id,
      rarity,
      shape,
      primaryHex,
      secondaryHex,
      leafHex: wing.leafHex,
      glowHex: wing.id === 4 ? primaryHex : null,
      vessel: vesselFor(wing.id, idx),
      petalCount: petalCountFor(shape, num),
      bloomScale: 0.85 + GREENHOUSE_RARITIES[rarity].order * 0.08,
      growMinutes: GREENHOUSE_RARITIES[rarity].growMinutes,
      idealLamp: wing.lamp,
      pohLuxury: GREENHOUSE_RARITIES[rarity].pohLuxury,
      note
    });
  });
}

export const SPECIES_BY_ID = Object.fromEntries(GREENHOUSE_SPECIES.map((s) => [s.id, s]));
export const SPECIES_BY_WING = {
  1: GREENHOUSE_SPECIES.filter((s) => s.wing === 1),
  2: GREENHOUSE_SPECIES.filter((s) => s.wing === 2),
  3: GREENHOUSE_SPECIES.filter((s) => s.wing === 3),
  4: GREENHOUSE_SPECIES.filter((s) => s.wing === 4)
};

/* ------------------------------------------------------------------------- */
/* Seed packets (earned only - never sold)                                   */
/* ------------------------------------------------------------------------- */

export const SEED_PACKETS = {
  meadow: {
    id: "meadow",
    label: "Meadow Seed Packet",
    hex: "#84cc16",
    foilHex: "#d9f99d",
    weights: { very_common: 55, common: 30, uncommon: 12, rare: 3, epic: 0, mystical: 0 }
  },
  cloudforest: {
    id: "cloudforest",
    label: "Cloudforest Seed Packet",
    hex: "#14b8a6",
    foilHex: "#99f6e4",
    weights: { very_common: 25, common: 32, uncommon: 25, rare: 13, epic: 4.5, mystical: 0.5 }
  },
  celestial: {
    id: "celestial",
    label: "Celestial Seed Packet",
    hex: "#8b5cf6",
    foilHex: "#facc15",
    weights: { very_common: 5, common: 15, uncommon: 30, rare: 30, epic: 15, mystical: 5 }
  },
  hybrid: {
    id: "hybrid",
    label: "Hybrid Cultivar Seed",
    hex: "#ec4899",
    foilHex: "#f9a8d4",
    weights: null
  }
};

export function getWingForPlot(plotIndex) {
  const idx = Math.max(0, Math.min(GREENHOUSE_TOTAL_PLOTS - 1, Math.floor(Number(plotIndex) || 0)));
  return Math.floor(idx / GREENHOUSE_PLOTS_PER_WING) + 1;
}

function pickWeighted(entries, rng) {
  const total = entries.reduce((s, e) => s + Math.max(0, e[1]), 0);
  if (total <= 0) return entries[0][0];
  let r = rng() * total;
  for (const [key, w] of entries) {
    r -= Math.max(0, w);
    if (r <= 0) return key;
  }
  return entries[entries.length - 1][0];
}

/** Roll a species for a seed packet planted into a specific wing. */
export function rollSpeciesFromPacket(tier, wingId, rng = Math.random) {
  const packet = SEED_PACKETS[tier] && SEED_PACKETS[tier].weights ? SEED_PACKETS[tier] : SEED_PACKETS.meadow;
  const pool = SPECIES_BY_WING[wingId] || SPECIES_BY_WING[1];
  const rarity = pickWeighted(
    RARITY_ORDER.map((r) => [r, pool.some((s) => s.rarity === r) ? packet.weights[r] : 0]),
    rng
  );
  const candidates = pool.filter((s) => s.rarity === rarity);
  return candidates[Math.floor(rng() * candidates.length) % candidates.length];
}

/**
 * Free cross-pollination (3 Pollen Dust, zero Coins). Two mature parents yield an
 * Exotic Hybrid Cultivar Lab or Bioluminescent Night Dome cultivar. Higher-rarity parents
 * and bee pollination boosts raise the odds of a rarer child.
 */
export function resolveCrossPollination(parentA, parentB, { hybridBonus = 0 } = {}, rng = Math.random) {
  const a = SPECIES_BY_ID[parentA] || SPECIES_BY_ID[1];
  const b = SPECIES_BY_ID[parentB] || SPECIES_BY_ID[2];
  const nightParent = a.wing === 4 || b.wing === 4;
  const wing = nightParent ? (rng() < 0.6 ? 4 : 3) : rng() < 0.75 ? 3 : 4;
  const baseOrder = Math.max(GREENHOUSE_RARITIES[a.rarity].order, GREENHOUSE_RARITIES[b.rarity].order);
  let order = Math.max(0, baseOrder - 1);
  const upChance = 0.35 + Math.max(0, Math.min(0.3, hybridBonus));
  while (order < 5 && rng() < upChance) {
    order += 1;
    if (order > baseOrder) break;
  }
  const pool = SPECIES_BY_WING[wing];
  let candidates = pool.filter((s) => GREENHOUSE_RARITIES[s.rarity].order === order);
  while (!candidates.length && order > 0) {
    order -= 1;
    candidates = pool.filter((s) => GREENHOUSE_RARITIES[s.rarity].order === order);
  }
  return candidates[Math.floor(rng() * candidates.length) % candidates.length];
}

/* ------------------------------------------------------------------------- */
/* Plant ecology (non-lethal)                                                */
/* ------------------------------------------------------------------------- */

export const GROWTH_STAGES = ["Seed", "Sprout", "Budding", "Mature Bloom"];

export function stageForProgress(progress) {
  const p = Number(progress) || 0;
  if (p >= 100) return 3;
  if (p >= 40) return 2;
  if (p >= 10) return 1;
  return 0;
}

export function isGrowthPaused(plot) {
  return (
    (Number(plot.health_level) || 0) < 40 ||
    (Number(plot.water_level) || 0) <= 0 ||
    Boolean(plot.pest_type)
  );
}

/**
 * Advance one plot by elapsedMs with live Hong Kong weather modifiers.
 * Returns a NEW plot object (never deletes the plant; health floors at 5).
 */
export function tickPlot(plot, elapsedMs, weather = {}, { wingBoostActive = false } = {}) {
  const out = { ...plot };
  if (!out.species_id || elapsedMs <= 0) return out;
  const sp = SPECIES_BY_ID[out.species_id];
  if (!sp) return out;
  const hours = elapsedMs / 3600000;
  const wing = Number(out.wing_id) || sp.wing;
  const cond = String(weather.condition || "partly_cloudy");
  const tempC = Number(weather.tempC);
  const hum = Number(weather.humidityPct);
  const uv = Number(weather.uvIndex);
  const wet = cond === "rain" || cond === "thunderstorm";
  const hot = (Number.isFinite(tempC) && tempC >= 30) || (Number.isFinite(uv) && uv >= 6);
  const humid = Number.isFinite(hum) && hum >= 85;

  // Water evaporation: ~12.5 per hour baseline; rain gives +15% retention, heat dries faster.
  let dryRate = 12.5;
  if (wet) dryRate *= 0.85;
  if (hot) dryRate *= 1.2;
  if (cond === "windy_dry") dryRate *= 1.1;
  const startWater = Number(out.water_level) || 0;
  const water = Math.max(0, startWater - dryRate * hours);

  // Prolonged dryness slowly lowers health (never below 5 - plants never die).
  let health = Number(out.health_level) || 0;
  if (water <= 0) {
    const dryHours = startWater > 0 ? Math.max(0, hours - startWater / dryRate) : hours;
    health -= dryHours * 6;
  }
  health = Math.max(5, Math.min(100, health));

  let progress = Number(out.growth_progress) || 0;
  const paused = health < 40 || startWater <= 0 || Boolean(out.pest_type);
  if (!paused && progress < 100) {
    let mult = 1;
    if (String(out.lamp_mode || sp.idealLamp) === sp.idealLamp) mult += 0.15;
    if (hot && wing === 1) mult += 0.12;
    if (humid && wing === 2) mult += 0.12;
    if (wingBoostActive) mult *= 2;
    const ratePerHour = (100 / (sp.growMinutes / 60)) * mult;
    // Only grow while water lasts during this window
    const wetHours = water > 0 ? hours : Math.min(hours, startWater / dryRate);
    progress = Math.min(100, progress + ratePerHour * wetHours);
  }

  out.water_level = Math.round(water * 10) / 10;
  out.health_level = Math.round(health * 10) / 10;
  out.growth_progress = Math.round(progress * 100) / 100;
  out.stage = stageForProgress(out.growth_progress);
  return out;
}

/* ------------------------------------------------------------------------- */
/* Nameplates & tokens                                                       */
/* ------------------------------------------------------------------------- */

/** Strict "[display name] · [class number]" (no "No."), or "[display name] · Staff". */
export function formatOwnerLabel(displayName, classNumber, role = "", className = "") {
  const name = String(displayName || "").trim() || "Student";
  const r = String(role || "").trim().toLowerCase();
  const cls = String(className || "").trim().toLowerCase();
  const n = Number(classNumber);
  const isStaff = r === "admin" || r === "teacher" || cls === "staff";
  if (Number.isFinite(n) && n > 0 && !(isStaff && n === 0)) return `${name} \u00b7 ${Math.round(n)}`;
  if (isStaff || !Number.isFinite(n) || n <= 0) return `${name} \u00b7 Staff`;
  return `${name} \u00b7 ${Math.round(n)}`;
}

export function getGreenhousePlantToken(speciesId) {
  return `${GREENHOUSE_PLANT_TOKEN_PREFIX}${Number(speciesId)}`;
}

export function parseGreenhousePlantToken(id) {
  const m = /^gh_plant_(\d{1,3})$/.exec(String(id || ""));
  if (!m) return null;
  const sp = SPECIES_BY_ID[Number(m[1])];
  return sp || null;
}
