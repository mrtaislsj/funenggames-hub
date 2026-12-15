// VaultSpriteAtlas.js - Procedural 32-Bit Pixel-Art Icons & Bomb-Defusal Crest (Canvas 2D Only)
// Strict Zero-SVG, Zero-Emoji module

const ICON_GRIDS = {
  clock: {
    palette: {
      B: "#0f172a",
      S: "#64748b",
      L: "#cbd5e1",
      R: "#ef4444",
      G: "#38bdf8"
    },
    rows: [
      "....BBBBBBBB....",
      "...BSSSSSSSSB...",
      "..BSLLLLLLLLSB..",
      ".BSLBBBBBBBBLSB.",
      ".BSLB..GG..BLSB.",
      "BSLBB..GG..BBLSB",
      "BSLBB..GG..BBLSB",
      "BSLBB..GGGGGBLSB",
      "BSLBB......BBLSB",
      "BSLBB.RRRR.BBLSB",
      ".BSLB......BLSB.",
      ".BSLBBBBBBBBLSB.",
      "..BSLLLLLLLLSB..",
      "...BSSSSSSSSB...",
      "....BBBBBBBB....",
      "................"
    ]
  },
  hazard: {
    palette: {
      B: "#451a03",
      O: "#f59e0b",
      Y: "#fde047",
      W: "#fef9c3"
    },
    rows: [
      ".......BBBB.....",
      "......BOYYOB....",
      ".....BOYYYYB....",
      "....BOYYWWB.....",
      "...BOYYWWB......",
      "..BOYYYYYYYYBB..",
      ".BOYYYYYYYYYYOB.",
      "..BBBBBOYYWWOB..",
      "......BOYYWOB...",
      ".....BOYYYYB....",
      "....BOYYYOB.....",
      "...BOYYYOB......",
      "..BOYYOB........",
      "..BOYOB.........",
      "..BBBB..........",
      "................"
    ]
  },
  cutter: {
    palette: {
      D: "#0f172a",
      M: "#94a3b8",
      L: "#e2e8f0",
      R: "#ef4444",
      C: "#10b981"
    },
    rows: [
      "....DD....DD....",
      "...DMMD..DMLD...",
      "..DMLLD..DMLLD..",
      "..DMLLD..DMLLD..",
      "...DMLLDDMLLD...",
      "....DMMLLMDD....",
      ".....DDDDDD.....",
      "....DRRDCCCD....",
      "...DRRRDCCCCD...",
      "..DRRRD..DCCCD..",
      "..DRRD....DCCD..",
      ".DRRD......DCCD.",
      ".DRRD......DCCD.",
      ".DRD........DCD.",
      "..DD........DD..",
      "................"
    ]
  },
  coin: {
    palette: {
      B: "#78350f",
      G: "#f59e0b",
      Y: "#fde047",
      W: "#fef9c3"
    },
    rows: [
      "....BBBBBBBB....",
      "..BBGGGGGGGGBB..",
      ".BGYYYYYYYYYYGB.",
      ".BGYWWWWYYYYYGB.",
      "BGYWWBBBBYYYYYGB",
      "BGYWBB..BBYYYYGB",
      "BGYWB....YYYYYGB",
      "BGYWB....YYYYYGB",
      "BGYWB....YYYYYGB",
      "BGYWBB..BBYYYYGB",
      "BGYWWBBBBYYYYYGB",
      ".BGYYYYYYYYYYGB.",
      ".BGGGGGGGGGGGGB.",
      "..BBGGGGGGGGBB..",
      "....BBBBBBBB....",
      "................"
    ]
  },
  streak: {
    palette: {
      D: "#064e3b",
      E: "#10b981",
      L: "#6ee7b7",
      W: "#ecfdf5"
    },
    rows: [
      "..DDDDDDDDDDDD..",
      ".DEEEEEEEEEEEED.",
      ".DELLLLLLLLLLLED",
      ".DELWWWWWWWWLLED",
      ".DELWEEEEEEELLED",
      ".DELWEWWWWWELLED",
      ".DELWEWLLLWELLED",
      ".DELWEWLLLWELLED",
      "..DELWEWWWELLED.",
      "..DELWEEEEELLED.",
      "...DELWWWWLLED..",
      "....DELLLLLED...",
      ".....DEEEEED....",
      "......DEEED.....",
      ".......DDD......",
      "................"
    ]
  }
};

export function createPixelIcon(kind, displaySize = 16) {
  const spec = ICON_GRIDS[kind] || ICON_GRIDS.clock;
  const canvas = document.createElement("canvas");
  canvas.width = 16;
  canvas.height = 16;
  canvas.className = "pixel-icon";
  canvas.style.width = `${displaySize}px`;
  canvas.style.height = `${displaySize}px`;
  canvas.style.imageRendering = "pixelated";
  canvas.setAttribute("aria-hidden", "true");

  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.imageSmoothingEnabled = false;

  for (let y = 0; y < spec.rows.length; y++) {
    const row = spec.rows[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === "." || !spec.palette[ch]) continue;
      ctx.fillStyle = spec.palette[ch];
      ctx.fillRect(x, y, 1, 1);
    }
  }
  return canvas;
}

export function drawVaultCrest(canvas) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  canvas.width = 44;
  canvas.height = 44;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, 44, 44);

  // Outer beveled titanium chassis
  ctx.fillStyle = "#090d16";
  ctx.fillRect(2, 2, 40, 40);
  ctx.fillStyle = "#334155";
  ctx.fillRect(3, 3, 38, 38);
  ctx.fillStyle = "#64748b";
  ctx.fillRect(3, 3, 38, 2);
  ctx.fillRect(3, 3, 2, 38);
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(6, 6, 32, 32);

  // Corner hex rivets
  const rivets = [
    [4, 4],
    [38, 4],
    [4, 38],
    [38, 38]
  ];
  ctx.fillStyle = "#94a3b8";
  for (const [rx, ry] of rivets) {
    ctx.fillRect(rx, ry, 2, 2);
  }

  // 4 Colored wires entering core
  const wireColors = ["#ef4444", "#38bdf8", "#f59e0b", "#10b981"];
  wireColors.forEach((col, i) => {
    const y = 11 + i * 7;
    ctx.fillStyle = col;
    ctx.fillRect(6, y, 8, 3);
    ctx.fillRect(30, y, 8, 3);
    ctx.fillStyle = "#ffffff";
    ctx.globalAlpha = 0.35;
    ctx.fillRect(6, y, 8, 1);
    ctx.fillRect(30, y, 8, 1);
    ctx.globalAlpha = 1;
  });

  // Central LED detonator module
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(13, 10, 18, 24);
  ctx.fillStyle = "#475569";
  ctx.fillRect(14, 11, 16, 1);

  // Glowing LED timer screen
  ctx.fillStyle = "#020617";
  ctx.fillRect(15, 14, 14, 9);
  ctx.fillStyle = "#ef4444";
  ctx.fillRect(17, 16, 3, 5);
  ctx.fillRect(21, 17, 1, 1);
  ctx.fillRect(21, 19, 1, 1);
  ctx.fillRect(24, 16, 3, 5);

  // Status LEDs at bottom of core
  ctx.fillStyle = "#10b981";
  ctx.fillRect(16, 27, 4, 3);
  ctx.fillStyle = "#f59e0b";
  ctx.fillRect(24, 27, 4, 3);
}
