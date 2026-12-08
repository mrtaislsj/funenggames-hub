// 32-Bit Pixel-Art Renderer for Arcade City Land Plots, Player-Owned House Exteriors,
// 24-Hour Construction Sites, and Household Furniture Sprites.

const HOUSE_W = 220;
const HOUSE_H = 156;
const FURN_W = 80;
const FURN_H = 80;

const _houseCache = new Map();
const _furnCache = new Map();

function drawLawnBase(ctx, skyColors = ["#1e3a8a", "#38bdf8", "#bae6fd"], isNight = false) {
  const sg = ctx.createLinearGradient(0, 0, 0, 108);
  skyColors.forEach((c, i) => sg.addColorStop(i / Math.max(1, skyColors.length - 1), c));
  ctx.fillStyle = sg;
  ctx.fillRect(0, 0, HOUSE_W, 112);

  if (isNight) {
    ctx.fillStyle = "#fef08a";
    for (const [sx, sy] of [[24, 18], [62, 12], [118, 22], [176, 15], [198, 28], [40, 36]]) {
      ctx.fillRect(sx, sy, 2, 2);
    }
  } else {
    ctx.fillStyle = "rgba(255,255,255,0.82)";
    ctx.beginPath();
    ctx.roundRect(18, 16, 42, 10, 5);
    ctx.roundRect(148, 20, 48, 10, 5);
    ctx.fill();
  }

  // Green neighborhood lawn & paved sidewalk
  const lg = ctx.createLinearGradient(0, 106, 0, HOUSE_H);
  lg.addColorStop(0, isNight ? "#14532d" : "#22c55e");
  lg.addColorStop(0.75, isNight ? "#052e16" : "#15803d");
  lg.addColorStop(1, "#334155");
  ctx.fillStyle = lg;
  ctx.fillRect(0, 106, HOUSE_W, HOUSE_H - 106);

  // Sidewalk curb at bottom
  ctx.fillStyle = isNight ? "#1e293b" : "#cbd5e1";
  ctx.fillRect(0, HOUSE_H - 14, HOUSE_W, 14);
  ctx.fillStyle = isNight ? "#38bdf8" : "#94a3b8";
  ctx.fillRect(0, HOUSE_H - 15, HOUSE_W, 2);
}

function drawTree(ctx, x, y, dark = false) {
  ctx.fillStyle = "#78350f";
  ctx.fillRect(x - 3, y + 6, 6, 16);
  ctx.fillStyle = dark ? "#166534" : "#15803d";
  ctx.beginPath(); ctx.arc(x, y, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = dark ? "#22c55e" : "#4ade80";
  ctx.beginPath(); ctx.arc(x - 3, y - 3, 8, 0, Math.PI * 2); ctx.fill();
}

function drawHouseScene(ctx, style, status = "complete") {
  const isNight = style === "cyber" || style === "castle";
  drawLawnBase(
    ctx,
    isNight ? ["#05081a", "#1e1b4b", "#4c1d95"] : ["#0284c7", "#60a5fa", "#e0f2fe"],
    isNight
  );

  // Empty For-Sale Land Plot
  if (style === "empty_for_sale") {
    drawTree(ctx, 32, 98);
    drawTree(ctx, 188, 96);
    // White picket fence
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(46, 114, 128, 3);
    ctx.fillRect(46, 122, 128, 3);
    for (let fx = 48; fx <= 172; fx += 12) ctx.fillRect(fx, 108, 4, 20);
    // FOR SALE Estate Sign
    ctx.fillStyle = "#78350f";
    ctx.fillRect(108, 86, 4, 34);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(82, 70, 56, 22);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.strokeRect(83, 71, 54, 20);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 9px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("FOR SALE", 110, 84);
    return;
  }

  // Owned Plot Ready to Build
  if (style === "owned_empty") {
    drawTree(ctx, 28, 98);
    drawTree(ctx, 192, 98);
    // Wooden survey stakes & yellow rope
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 2;
    ctx.strokeRect(56, 102, 108, 28);
    ctx.fillStyle = "#92400e";
    for (const [sx, sy] of [[54, 98], [162, 98], [54, 126], [162, 126]]) ctx.fillRect(sx, sy, 4, 10);
    // Blueprint Board
    ctx.fillStyle = "#1d4ed8";
    ctx.fillRect(78, 72, 64, 22);
    ctx.strokeStyle = "#93c5fd";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(79, 73, 62, 20);
    ctx.fillStyle = "#e0f2fe";
    ctx.font = "bold 8px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("READY TO BUILD", 110, 86);
    return;
  }

  // 24-Hour Under Construction Site!
  if (status === "building") {
    // Rising concrete foundation & brick walls
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(54, 124, 112, 10);
    ctx.fillStyle = "#c2410c";
    ctx.fillRect(62, 78, 96, 46);
    ctx.fillStyle = "#fb923c";
    for (let by = 82; by < 120; by += 8) ctx.fillRect(64, by, 92, 2);
    // Wooden & steel scaffolding grid
    ctx.fillStyle = "#eab308";
    for (const sx of [56, 84, 110, 136, 162]) ctx.fillRect(sx, 50, 3, 76);
    for (const sy of [56, 82, 108]) ctx.fillRect(54, sy, 112, 3);
    // Crane arm overhead
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(166, 26, 6, 98);
    ctx.fillRect(92, 28, 86, 5);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(104, 33, 2, 22);
    // Construction Banner
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(66, 90, 88, 18);
    ctx.fillStyle = "#fde047";
    ctx.font = "bold 8px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("🏗️ BUILDING (24H)", 110, 102);
    return;
  }

  // ---- COMPLETED 32-BIT HOUSE STYLES ----
  if (style === "cottage") {
    drawTree(ctx, 26, 98);
    drawTree(ctx, 194, 98);
    // Chimney
    ctx.fillStyle = "#9a3412"; ctx.fillRect(140, 36, 14, 34);
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.beginPath(); ctx.arc(148, 28, 6, 0, Math.PI * 2); ctx.arc(154, 20, 8, 0, Math.PI * 2); ctx.fill();
    // Cream cottage walls
    ctx.fillStyle = "#fef3c7"; ctx.fillRect(58, 74, 104, 58);
    ctx.fillStyle = "#d6b889"; ctx.fillRect(150, 74, 12, 58);
    // Warm terracotta roof
    ctx.fillStyle = "#dc2626";
    ctx.beginPath(); ctx.moveTo(46, 76); ctx.lineTo(110, 34); ctx.lineTo(174, 76); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#991b1b";
    ctx.fillRect(48, 74, 124, 5);
    // Arched oak door & garden path
    ctx.fillStyle = "#92400e";
    ctx.beginPath(); ctx.roundRect(98, 94, 24, 38, [12, 12, 0, 0]); ctx.fill();
    ctx.fillStyle = "#fde047"; ctx.fillRect(116, 112, 3, 3);
    // Shuttered sunlit windows with flowerboxes
    for (const wx of [68, 130]) {
      ctx.fillStyle = "#38bdf8"; ctx.fillRect(wx, 88, 20, 18);
      ctx.strokeStyle = "#78350f"; ctx.lineWidth = 2; ctx.strokeRect(wx, 88, 20, 18);
      ctx.fillStyle = "#16a34a"; ctx.fillRect(wx - 2, 106, 24, 5);
      ctx.fillStyle = "#ff2a85"; ctx.fillRect(wx + 2, 104, 4, 4); ctx.fillRect(wx + 12, 104, 4, 4);
    }
    return;
  }

  if (style === "tonglau") {
    drawTree(ctx, 22, 102);
    // Classic Hong Kong 3-storey pastel teal Tong Lau heritage building!
    ctx.fillStyle = "#5eead4"; ctx.fillRect(58, 34, 104, 98);
    ctx.fillStyle = "#14b8a6"; ctx.fillRect(148, 34, 14, 98);
    ctx.fillStyle = "#0f766e"; ctx.fillRect(54, 30, 112, 6);
    // Wrought-iron balcony + green louvered shutters
    for (const fy of [44, 76]) {
      ctx.fillStyle = "#065f46";
      ctx.fillRect(68, fy, 20, 22);
      ctx.fillRect(100, fy, 20, 22);
      ctx.fillRect(132, fy, 16, 22);
      ctx.fillStyle = "#fef08a";
      ctx.fillRect(72, fy + 4, 12, 14);
      ctx.fillRect(104, fy + 4, 12, 14);
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(62, fy + 16, 94, 8);
    }
    // Ground floor shop-house archway & warm lantern
    ctx.fillStyle = "#1e293b"; ctx.fillRect(94, 104, 32, 28);
    ctx.fillStyle = "#ef4444"; ctx.beginPath(); ctx.arc(110, 100, 5, 0, Math.PI * 2); ctx.fill();
    return;
  }

  if (style === "zen") {
    // Bamboo stalks
    ctx.fillStyle = "#15803d";
    for (const bx of [24, 32, 188, 196]) ctx.fillRect(bx, 48, 4, 82);
    // Main white plaster & dark cedar timber house
    ctx.fillStyle = "#f8fafc"; ctx.fillRect(46, 68, 128, 64);
    ctx.fillStyle = "#451a03"; ctx.fillRect(44, 120, 132, 12); // engawa porch
    // Swooping dark slate Japanese tiled roofs (2-tier)
    ctx.fillStyle = "#1e293b";
    ctx.beginPath(); ctx.moveTo(32, 72); ctx.quadraticCurveTo(110, 58, 188, 72); ctx.lineTo(164, 52); ctx.lineTo(56, 52); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(52, 54); ctx.quadraticCurveTo(110, 42, 168, 54); ctx.lineTo(140, 32); ctx.lineTo(80, 32); ctx.closePath(); ctx.fill();
    // Warm glowing Shoji paper sliding doors
    ctx.fillStyle = "#fef08a";
    ctx.fillRect(64, 82, 92, 38);
    ctx.strokeStyle = "#78350f"; ctx.lineWidth = 2;
    for (let sx = 64; sx <= 156; sx += 15) {
      ctx.beginPath(); ctx.moveTo(sx, 82); ctx.lineTo(sx, 120); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(64, 95); ctx.lineTo(156, 95); ctx.moveTo(64, 108); ctx.lineTo(156, 108); ctx.stroke();
    return;
  }

  if (style === "modern") {
    drawTree(ctx, 22, 100);
    drawTree(ctx, 198, 100);
    // Cantilevered minimalist white concrete & glass villa
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(42, 76, 136, 56);
    ctx.fillRect(58, 40, 108, 38);
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(166, 76, 12, 56);
    ctx.fillRect(156, 40, 10, 38);
    // Floor-to-ceiling glowing blue architectural glass walls
    const gg = ctx.createLinearGradient(0, 46, 0, 128);
    gg.addColorStop(0, "#7dd3fc"); gg.addColorStop(1, "#0284c7");
    ctx.fillStyle = gg;
    ctx.fillRect(66, 48, 84, 24);
    ctx.fillRect(50, 84, 56, 44);
    ctx.fillRect(126, 84, 34, 32);
    // Wood entrance door & rooftop greenery
    ctx.fillStyle = "#b45309"; ctx.fillRect(108, 92, 16, 40);
    ctx.fillStyle = "#22c55e"; ctx.fillRect(60, 34, 36, 6);
    return;
  }

  if (style === "cyber") {
    // Futuristic Cyber Neon Loft Tower
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(46, 26, 128, 106);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(34, 64, 152, 68);
    // Electric neon cyan & pink architectural piping
    ctx.fillStyle = "#00f0ff";
    ctx.fillRect(46, 26, 128, 3);
    ctx.fillRect(34, 64, 152, 3);
    ctx.fillRect(34, 64, 3, 68);
    ctx.fillRect(183, 64, 3, 68);
    ctx.fillStyle = "#ff2a85";
    ctx.fillRect(58, 36, 104, 22);
    ctx.fillStyle = "#090e24";
    ctx.fillRect(61, 39, 98, 16);
    ctx.fillStyle = "#00f0ff";
    for (let wx = 44; wx <= 162; wx += 22) ctx.fillRect(wx, 76, 14, 24);
    // Glowing portal door
    ctx.fillStyle = "#a855f7"; ctx.fillRect(96, 102, 28, 30);
    ctx.fillStyle = "#00f0ff"; ctx.fillRect(100, 106, 20, 26);
    return;
  }

  if (style === "manor") {
    drawTree(ctx, 18, 98);
    drawTree(ctx, 202, 98);
    // Twin-wing brick & cream manor estate
    ctx.fillStyle = "#fef3c7"; ctx.fillRect(34, 62, 152, 70);
    ctx.fillStyle = "#1e3a8a";
    ctx.beginPath(); ctx.moveTo(28, 64); ctx.lineTo(110, 26); ctx.lineTo(192, 64); ctx.closePath(); ctx.fill();
    // Pillared grand portico
    ctx.fillStyle = "#ffffff";
    for (const px of [88, 98, 120, 130]) ctx.fillRect(px, 78, 5, 54);
    ctx.fillStyle = "#1e293b"; ctx.fillRect(104, 96, 14, 36);
    // Symmetrical estate windows
    for (const wx of [44, 64, 142, 162]) {
      ctx.fillStyle = "#fde047";
      ctx.fillRect(wx, 74, 14, 18);
      ctx.fillRect(wx, 102, 14, 18);
    }
    return;
  }

  // Grand Starlight Castle!
  ctx.fillStyle = "#e2e8f0";
  ctx.fillRect(46, 56, 128, 76);
  // Twin Castle Turrets + Central Keep
  ctx.fillStyle = "#cbd5e1";
  ctx.fillRect(32, 34, 26, 98);
  ctx.fillRect(162, 34, 26, 98);
  ctx.fillRect(88, 24, 44, 52);
  // Royal purple & gold conical roofs + flags
  for (const [rx, ry, rw, rh] of [[28, 34, 34, 24], [158, 34, 34, 24], [82, 24, 56, 24]]) {
    ctx.fillStyle = "#6b21a8";
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx + rw / 2, ry - rh); ctx.lineTo(rx + rw, ry); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(rx + rw / 2 - 1, ry - rh - 10, 2, 10);
    ctx.fillStyle = "#ff2a85";
    ctx.fillRect(rx + rw / 2 + 1, ry - rh - 10, 9, 5);
  }
  // Golden arched castle gate & glowing stained glass
  ctx.fillStyle = "#78350f";
  ctx.beginPath(); ctx.roundRect(94, 94, 32, 38, [16, 16, 0, 0]); ctx.fill();
  ctx.fillStyle = "#fde047";
  ctx.fillRect(106, 40, 8, 16);
  ctx.fillRect(41, 56, 8, 14);
  ctx.fillRect(171, 56, 8, 14);
}

/**
 * Renders a cached 32-bit house exterior (or land plot / 24h construction site) data-URL image.
 */
export function renderHouseExteriorImg(style, { status = "complete", alt = "House" } = {}) {
  const key = `${style}:${status}`;
  if (!_houseCache.has(key)) {
    const c = document.createElement("canvas");
    c.width = HOUSE_W;
    c.height = HOUSE_H;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    drawHouseScene(ctx, style, status);
    _houseCache.set(key, c.toDataURL("image/png"));
  }
  const safeAlt = String(alt || style).replace(/"/g, "&quot;");
  return `<img class="city-house-img" src="${_houseCache.get(key)}" alt="${safeAlt}" loading="lazy" />`;
}

// =========================================================================
// 32-BIT HOUSEHOLD FURNITURE SPRITES (80x80)
// =========================================================================
function drawFurnitureItem(ctx, id) {
  ctx.clearRect(0, 0, FURN_W, FURN_H);
  // Subtle contact shadow
  ctx.fillStyle = "rgba(4, 8, 24, 0.38)";
  ctx.beginPath(); ctx.ellipse(40, 68, 26, 6, 0, 0, Math.PI * 2); ctx.fill();

  if (id === "furn_plant") {
    ctx.fillStyle = "#c2410c"; ctx.beginPath(); ctx.moveTo(28, 46); ctx.lineTo(52, 46); ctx.lineTo(48, 66); ctx.lineTo(32, 66); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ea580c"; ctx.fillRect(26, 43, 28, 5);
    ctx.fillStyle = "#15803d";
    ctx.beginPath(); ctx.ellipse(26, 32, 13, 8, -0.5, 0, Math.PI * 2); ctx.ellipse(54, 32, 13, 8, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#22c55e";
    ctx.beginPath(); ctx.ellipse(40, 24, 11, 15, 0, 0, Math.PI * 2); ctx.fill();
    return;
  }

  if (id === "furn_rug") {
    ctx.fillStyle = "#6b21a8"; ctx.beginPath(); ctx.ellipse(40, 52, 32, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#fde047"; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = "#00f0ff"; ctx.beginPath(); ctx.ellipse(40, 52, 16, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fde047"; ctx.fillRect(36, 49, 8, 6);
    return;
  }

  if (id === "furn_bed") {
    ctx.fillStyle = "#78350f"; ctx.fillRect(14, 28, 8, 38); ctx.fillRect(58, 42, 8, 24);
    ctx.fillStyle = "#f8fafc"; ctx.fillRect(22, 40, 38, 18);
    ctx.fillStyle = "#38bdf8"; ctx.fillRect(34, 40, 26, 18); // cozy quilt
    ctx.fillStyle = "#fde047"; ctx.fillRect(43, 45, 8, 8); // star
    ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.roundRect(23, 35, 12, 8, 3); ctx.fill(); // pillow
    ctx.fillStyle = "#92400e"; ctx.fillRect(14, 56, 52, 6);
    return;
  }

  if (id === "furn_desk") {
    ctx.fillStyle = "#92400e"; ctx.fillRect(14, 38, 52, 6);
    ctx.fillStyle = "#78350f"; ctx.fillRect(18, 44, 6, 22); ctx.fillRect(56, 44, 6, 22);
    ctx.fillStyle = "#b45309"; ctx.fillRect(44, 44, 14, 16);
    // Glowing golden reading lamp
    ctx.fillStyle = "#334155"; ctx.fillRect(24, 24, 3, 14);
    ctx.fillStyle = "#fbbf24"; ctx.beginPath(); ctx.moveTo(18, 26); ctx.lineTo(32, 26); ctx.lineTo(29, 16); ctx.lineTo(21, 16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#38bdf8"; ctx.fillRect(38, 31, 16, 7); // open textbook
    return;
  }

  if (id === "furn_table") {
    ctx.fillStyle = "#b45309"; ctx.beginPath(); ctx.ellipse(40, 42, 28, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#78350f"; ctx.fillRect(36, 48, 8, 18); ctx.fillRect(26, 63, 28, 4);
    ctx.fillStyle = "#f8fafc"; ctx.fillRect(26, 36, 10, 5); ctx.fillRect(45, 36, 10, 5);
    ctx.fillStyle = "#ff2a85"; ctx.beginPath(); ctx.arc(40, 36, 4, 0, Math.PI * 2); ctx.fill();
    return;
  }

  if (id === "furn_bookshelf") {
    ctx.fillStyle = "#78350f"; ctx.fillRect(18, 14, 44, 54);
    ctx.fillStyle = "#451a03"; ctx.fillRect(22, 18, 36, 46);
    const cols = ["#ef4444", "#38bdf8", "#fde047", "#34d399", "#c084fc", "#f97316"];
    for (let shelf = 0; shelf < 3; shelf += 1) {
      const sy = 20 + shelf * 15;
      ctx.fillStyle = "#92400e"; ctx.fillRect(22, sy + 11, 36, 3);
      for (let b = 0; b < 6; b += 1) {
        ctx.fillStyle = cols[(shelf * 2 + b) % cols.length];
        ctx.fillRect(24 + b * 5.5, sy + (b % 2), 4, 11 - (b % 2));
      }
    }
    return;
  }

  if (id === "furn_sofa") {
    ctx.fillStyle = "#be185d"; ctx.beginPath(); ctx.roundRect(14, 30, 52, 24, 7); ctx.fill();
    ctx.fillStyle = "#ec4899"; ctx.beginPath(); ctx.roundRect(18, 42, 44, 16, 5); ctx.fill();
    ctx.fillStyle = "#9d174d"; ctx.beginPath(); ctx.roundRect(10, 38, 10, 22, 4); ctx.roundRect(60, 38, 10, 22, 4); ctx.fill();
    ctx.fillStyle = "#fde047"; ctx.fillRect(22, 38, 9, 8); ctx.fillRect(49, 38, 9, 8);
    ctx.fillStyle = "#451a03"; ctx.fillRect(16, 60, 5, 6); ctx.fillRect(59, 60, 5, 6);
    return;
  }

  if (id === "furn_fridge") {
    ctx.fillStyle = "#bae6fd"; ctx.beginPath(); ctx.roundRect(22, 16, 36, 50, 5); ctx.fill();
    ctx.fillStyle = "#7dd3fc"; ctx.fillRect(22, 36, 36, 2);
    ctx.fillStyle = "#0284c7"; ctx.fillRect(50, 23, 3, 9); ctx.fillRect(50, 42, 3, 12);
    ctx.fillStyle = "#ff2a85"; ctx.fillRect(28, 22, 6, 6); // cute fridge magnet
    return;
  }

  if (id === "furn_wardrobe") {
    ctx.fillStyle = "#92400e"; ctx.fillRect(18, 14, 44, 54);
    ctx.fillStyle = "#b45309"; ctx.fillRect(22, 18, 17, 44); ctx.fillRect(41, 18, 17, 44);
    ctx.fillStyle = "#fde047"; ctx.fillRect(36, 38, 2, 5); ctx.fillRect(42, 38, 2, 5);
    return;
  }

  if (id === "furn_tv") {
    ctx.fillStyle = "#0f172a"; ctx.fillRect(12, 18, 56, 34);
    const sg = ctx.createLinearGradient(15, 21, 65, 49);
    sg.addColorStop(0, "#00f0ff"); sg.addColorStop(0.5, "#6366f1"); sg.addColorStop(1, "#ff2a85");
    ctx.fillStyle = sg; ctx.fillRect(15, 21, 50, 28);
    ctx.fillStyle = "#334155"; ctx.fillRect(35, 52, 10, 6); ctx.fillRect(24, 58, 32, 6);
    return;
  }

  if (id === "furn_aquarium") {
    ctx.fillStyle = "#1e293b"; ctx.fillRect(14, 46, 52, 20);
    ctx.fillStyle = "#0284c7"; ctx.fillRect(16, 18, 48, 28);
    ctx.fillStyle = "#38bdf8"; ctx.fillRect(18, 20, 44, 22);
    ctx.fillStyle = "#22c55e"; ctx.fillRect(22, 32, 4, 12); ctx.fillRect(52, 30, 4, 14);
    ctx.fillStyle = "#f97316"; ctx.fillRect(32, 27, 8, 5); // clownfish!
    ctx.fillStyle = "#ffffff"; ctx.fillRect(35, 27, 2, 5);
    return;
  }

  if (id === "furn_arcade") {
    ctx.fillStyle = "#312e81"; ctx.fillRect(22, 14, 36, 54);
    ctx.fillStyle = "#ff2a85"; ctx.fillRect(24, 16, 32, 8);
    ctx.fillStyle = "#00f0ff"; ctx.fillRect(26, 27, 28, 16);
    ctx.fillStyle = "#fde047"; ctx.fillRect(28, 46, 6, 4); ctx.fillRect(46, 46, 4, 4);
    ctx.fillStyle = "#0f172a"; ctx.fillRect(34, 54, 12, 8);
    return;
  }

  if (id === "furn_piano") {
    ctx.fillStyle = "#0f172a";
    ctx.beginPath(); ctx.roundRect(14, 22, 52, 30, [6, 18, 4, 4]); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.fillRect(18, 42, 44, 8);
    ctx.fillStyle = "#0f172a";
    for (let kx = 21; kx <= 57; kx += 6) ctx.fillRect(kx, 42, 3, 5);
    ctx.fillRect(18, 52, 5, 14); ctx.fillRect(57, 52, 5, 14);
    return;
  }

  // furn_chandelier
  ctx.fillStyle = "#f59e0b"; ctx.fillRect(38, 10, 4, 16);
  ctx.fillStyle = "#fbbf24"; ctx.beginPath(); ctx.ellipse(40, 32, 24, 8, 0, 0, Math.PI * 2); ctx.fill();
  for (const cx of [20, 30, 40, 50, 60]) {
    ctx.fillStyle = "#fef9c3"; ctx.beginPath(); ctx.arc(cx, 25, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#bae6fd"; ctx.fillRect(cx - 1, 36, 3, 10);
  }
}

export function renderFurnitureSprite(itemId, name = "") {
  if (!_furnCache.has(itemId)) {
    const c = document.createElement("canvas");
    c.width = FURN_W;
    c.height = FURN_H;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    drawFurnitureItem(ctx, itemId);
    _furnCache.set(itemId, c.toDataURL("image/png"));
  }
  const safeAlt = String(name || itemId).replace(/"/g, "&quot;");
  return `
    <div class="sprite-stage">
      <div class="stage-aura"></div>
      <img class="sprite-img-pixel" src="${_furnCache.get(itemId)}" alt="${safeAlt}" loading="lazy" />
      <div class="stage-sheen"></div>
    </div>`;
}

export function getFurnitureDataUrl(itemId) {
  if (!_furnCache.has(itemId)) {
    const c = document.createElement("canvas");
    c.width = FURN_W;
    c.height = FURN_H;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    drawFurnitureItem(ctx, itemId);
    _furnCache.set(itemId, c.toDataURL("image/png"));
  }
  return _furnCache.get(itemId);
}
