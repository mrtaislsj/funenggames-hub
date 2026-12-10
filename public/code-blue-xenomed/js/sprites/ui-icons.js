// 100% Canvas-Baked Crisp 16x16 / 24x24 Pixel UI Icons (ZERO SVG, ZERO Unicode Emojis)
const ICON_MAPS = {
  lock: [
    "....GGGG....",
    "...G....G...",
    "..G......G..",
    "..G......G..",
    ".GGGGGGGGGG.",
    ".GGYYYYYYGG.",
    ".GGYYddYYGG.",
    ".GGYYddYYGG.",
    ".GGYYYYYYGG.",
    ".GGGGGGGGGG."
  ],
  unlock: [
    "......GGGG..",
    ".....G....G.",
    "..........G.",
    "..........G.",
    ".CCCCCCCCCC.",
    ".CCEEEEEECC.",
    ".CCEEddEECC.",
    ".CCEEddEECC.",
    ".CCEEEEEECC.",
    ".CCCCCCCCCC."
  ],
  heart: [
    "..RR....RR..",
    ".RRRR..RRRR.",
    "RRRRRRRRRRRR",
    "RRRRRRRRRRRR",
    "RRRRRRRRRRRR",
    ".RRRRRRRRRR.",
    "..RRRRRRRR..",
    "...RRRRRR...",
    "....RRRR....",
    ".....RR....."
  ],
  bolt: [
    "......YYYY..",
    ".....YYYY...",
    "....YYYY....",
    "...YYYYYYY..",
    "..YYYYYYY...",
    ".....YYYY...",
    "....YYYY....",
    "...YYYY.....",
    "..YYY.......",
    "..Y........."
  ],
  lab: [
    "....CCCC....",
    ".....CC.....",
    ".....CC.....",
    "....CCCC....",
    "...CCEECC...",
    "..CCEEEECC..",
    ".CCEEEEEECC.",
    ".CCEEEEEECC.",
    "..CCCCCCCC..",
    "............"
  ],
  shield: [
    ".CCCCCCCCCC.",
    ".CCEEEEEECC.",
    ".CCEEWWEECC.",
    ".CCEEEEEECC.",
    ".CCEEEEEECC.",
    "..CCEEEECC..",
    "...CCEECC...",
    "....CCCC....",
    ".....CC.....",
    "............"
  ],
  sound_on: [
    "....CC..C...",
    "...CCC...C..",
    ".CCCCC..C.C.",
    ".CCCCC..C.C.",
    ".CCCCC..C.C.",
    "...CCC...C..",
    "....CC..C...",
    "............",
    "............",
    "............"
  ],
  sound_off: [
    "....CC......",
    "...CCC.R..R.",
    ".CCCCC..RR..",
    ".CCCCC..RR..",
    ".CCCCC.R..R.",
    "...CCC......",
    "....CC......",
    "............",
    "............",
    "............"
  ],
  star: [
    ".....YY.....",
    "....YYYY....",
    "YYYYYYYYYYYY",
    ".YYYYYYYYYY.",
    "..YYYYYYYY..",
    "..YYYYYYYY..",
    ".YYYY..YYYY.",
    ".YY......YY.",
    "............",
    "............"
  ],
  alert: [
    ".....RR.....",
    "....RRRR....",
    "...RRWWWR...",
    "...RRWWWR...",
    "..RRRWWWRR..",
    "..RRRWWWRR..",
    ".RRRRRRRRRR.",
    ".RRRRWWRRRR.",
    "RRRRRRRRRRRR",
    "............"
  ]
};

const PALETTE = {
  G: "#d97706",
  Y: "#fde047",
  d: "#1e293b",
  C: "#22d3ee",
  E: "#34d399",
  R: "#f43f5e",
  W: "#ffffff"
};

const _iconUrlCache = new Map();

export function getPixelIconDataUrl(name) {
  if (_iconUrlCache.has(name)) return _iconUrlCache.get(name);
  const rows = ICON_MAPS[name] || ICON_MAPS.star;
  const c = document.createElement("canvas");
  c.width = 24;
  c.height = 20;
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  for (let y = 0; y < rows.length; y++) {
    for (let x = 0; x < rows[y].length; x++) {
      const ch = rows[y][x];
      if (PALETTE[ch]) {
        ctx.fillStyle = PALETTE[ch];
        ctx.fillRect(x * 2, y * 2, 2, 2);
      }
    }
  }
  const url = c.toDataURL("image/png");
  _iconUrlCache.set(name, url);
  return url;
}

export function createPixelIcon(name, size = 18) {
  const img = document.createElement("img");
  img.className = "pixel-icon";
  img.src = getPixelIconDataUrl(name);
  img.width = size;
  img.height = Math.round(size * (20 / 24));
  img.alt = "";
  img.setAttribute("aria-hidden", "true");
  return img;
}
