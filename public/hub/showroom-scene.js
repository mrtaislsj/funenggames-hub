// High-Production 32-Bit Animated Panoramic Background Engine (480x225 logical pixels)
// Supports all 24 backgrounds: 3 Free Defaults (SLSJ School, Meadow, Classroom),
// 15-Stock Limited Christmas Wonderland, Generic Classics, World Cities,
// Neon/Futuristic Cities, and Absurd Outer Space / Inside Planets!

const W = 480;
const H = 225;

// Deterministic seeded stars & particles
const STARS = Array.from({ length: 72 }, (_, i) => ({
  x: (i * 67 + 19) % W,
  y: (i * 37 + 11) % 135,
  phase: i * 5,
  big: i % 8 === 0
}));

const PARTICLES = Array.from({ length: 34 }, (_, i) => ({
  x: (i * 43 + 13) % W,
  y: (i * 29 + 7) % H,
  speed: 0.6 + (i % 4) * 0.35,
  phase: i * 11,
  size: i % 5 === 0 ? 3 : 2
}));

// Helper: smooth 32-bit vertical sky gradient with subtle pixel banding
function fillSkyBands(ctx, colors, height = H) {
  const g = ctx.createLinearGradient(0, 0, 0, height);
  colors.forEach((c, idx) => g.addColorStop(idx / Math.max(1, colors.length - 1), c));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, height);
}

function drawStars(ctx, tick, maxY = 125, tint = "#e0f2fe") {
  for (const s of STARS) {
    if (s.y > maxY) continue;
    const on = (tick + s.phase) % 24 < 17;
    if (!on) continue;
    ctx.fillStyle = s.big ? "#fef08a" : tint;
    ctx.fillRect(s.x, s.y, s.big ? 2 : 1, s.big ? 2 : 1);
    if (s.big && (tick + s.phase) % 24 < 9) {
      ctx.fillStyle = "rgba(255,255,255,0.5)";
      ctx.fillRect(s.x - 1, s.y, 4, 1);
      ctx.fillRect(s.x, s.y - 1, 1, 4);
    }
  }
}

function drawClouds(ctx, tick, color = "rgba(255,255,255,0.82)", yBase = 24, count = 5) {
  ctx.fillStyle = color;
  for (let i = 0; i < count; i += 1) {
    const cx = Math.floor(((i * 112 + tick * (0.28 + (i % 2) * 0.14)) % (W + 90)) - 45);
    const cy = yBase + (i % 3) * 16;
    ctx.beginPath();
    ctx.roundRect(cx, cy, 52, 11, 5);
    ctx.roundRect(cx + 10, cy - 8, 30, 11, 5);
    ctx.roundRect(cx + 24, cy - 4, 22, 9, 4);
    ctx.fill();
  }
}

function drawWaterReflections(ctx, yStart, height, baseColor, colA, colB, tick) {
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, yStart, W, height);
  for (let i = 0; i < 36; i += 1) {
    const rx = Math.floor((i * 23 + Math.sin(tick * 0.2 + i) * 5 + W) % W);
    const ry = yStart + 2 + (i % Math.max(2, Math.floor(height / 3))) * 3;
    ctx.fillStyle = i % 2 === 0 ? colA : colB;
    ctx.globalAlpha = 0.42;
    ctx.fillRect(rx, ry, 10 + (i % 9), 2);
  }
  ctx.globalAlpha = 1;
}

// Subtle integrated ground staging pads + right glass display case pedestal
function drawShowroomStageOverlay(ctx, { floorY = 148, accentA = "#00f0ff", accentB = "#ff2a85", glassTint = "rgba(192,132,252,0.16)", hasEmperorCrown = false, tick = 0, showGlassCase = true }) {
  // Left Vehicle Pad subtle underglow
  ctx.fillStyle = "rgba(6, 12, 28, 0.34)";
  ctx.beginPath();
  ctx.ellipse(98, 194, 62, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = hasEmperorCrown ? "#fde047" : accentA;
  ctx.lineWidth = 1.5;
  ctx.globalAlpha = 0.65;
  ctx.beginPath();
  ctx.ellipse(98, 194, 58, 9, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Center Student Spotlight Shadow Ring
  ctx.strokeStyle = hasEmperorCrown ? "#fbbf24" : accentB;
  ctx.beginPath();
  ctx.ellipse(235, 199, 36, 6, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Right Holographic Glass Display Pedestal built seamlessly into the scene
  if (showGlassCase) {
    const px = 374, py = 182;
    ctx.fillStyle = "rgba(15, 23, 42, 0.84)";
    ctx.fillRect(px, py, 64, 16);
    ctx.fillStyle = hasEmperorCrown ? "#fde047" : accentA;
    ctx.fillRect(px, py, 64, 2);
    // Transparent glass cabinet
    ctx.fillStyle = glassTint;
    ctx.fillRect(px + 5, py - 68, 54, 68);
    ctx.strokeStyle = "rgba(255,255,255,0.42)";
    ctx.lineWidth = 1;
    ctx.strokeRect(px + 5.5, py - 67.5, 53, 67);
    // Diagonal glass shine
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.beginPath();
    ctx.moveTo(px + 10, py - 18);
    ctx.lineTo(px + 34, py - 64);
    ctx.lineTo(px + 42, py - 64);
    ctx.lineTo(px + 18, py - 18);
    ctx.closePath();
    ctx.fill();
  }

  // Emperor Mode Fireworks in the Sky!
  if (hasEmperorCrown) {
    const bursts = [
      { bx: 105, by: 42, col: "#fde047", off: 0 },
      { bx: 245, by: 34, col: "#00f0ff", off: 10 },
      { bx: 365, by: 46, col: "#ff2a85", off: 20 }
    ];
    for (const b of bursts) {
      const f = (tick + b.off) % 30;
      if (f < 18) {
        const r = f * 1.7;
        for (let a = 0; a < 10; a += 1) {
          const ang = (a / 10) * Math.PI * 2;
          ctx.fillStyle = f % 2 === 0 ? "#ffffff" : b.col;
          ctx.fillRect(Math.round(b.bx + Math.cos(ang) * r), Math.round(b.by + Math.sin(ang) * r), 3, 3);
        }
      }
    }
  }
}

// =========================================================================
// 3 FREE DEFAULT BACKGROUNDS
// =========================================================================

// 1. Outside Shek Lei St. John's Catholic Primary School
function drawSlsjSchool(ctx, tick, hasCrown) {
  fillSkyBands(ctx, ["#38bdf8", "#7dd3fc", "#bae6fd", "#e0f2fe"], 150);
  // Warm morning sun
  ctx.fillStyle = "#fef08a";
  ctx.beginPath(); ctx.arc(412, 34, 18, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(412, 34, 12, 0, Math.PI * 2); ctx.fill();
  drawClouds(ctx, tick, "rgba(255,255,255,0.88)", 20, 4);

  // Lush Kwai Chung / Shek Lei green hillside behind school
  ctx.fillStyle = "#15803d";
  ctx.beginPath();
  ctx.moveTo(0, 145);
  ctx.quadraticCurveTo(95, 78, 220, 118);
  ctx.quadraticCurveTo(345, 72, 480, 115);
  ctx.lineTo(480, 155);
  ctx.lineTo(0, 155);
  ctx.closePath();
  ctx.fill();

  // Distant Shek Lei estate towers on the hill
  for (const [bx, by, bw, bh] of [[18, 76, 22, 54], [46, 86, 18, 44], [412, 74, 24, 56], [442, 82, 20, 48]]) {
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(bx + bw - 5, by, 5, bh);
    ctx.fillStyle = "#64748b";
    for (let wy = by + 5; wy < by + bh - 6; wy += 6) {
      ctx.fillRect(bx + 3, wy, bw - 10, 2);
    }
  }

  // Main Shek Lei St. John's Catholic Primary School Campus Building
  ctx.fillStyle = "#fef3c7"; // warm cream stucco
  ctx.fillRect(88, 56, 294, 96);
  ctx.fillStyle = "#e2c799"; // side depth shadow
  ctx.fillRect(368, 56, 14, 96);
  // Blue & terracotta HK school accent roof trim & horizontal bands
  ctx.fillStyle = "#1d4ed8";
  ctx.fillRect(84, 52, 302, 7);
  ctx.fillStyle = "#2563eb";
  ctx.fillRect(88, 82, 280, 4);
  ctx.fillRect(88, 112, 280, 4);

  // Catholic Cross Emblem on top of the school building
  ctx.fillStyle = "#fbbf24";
  ctx.fillRect(233, 30, 4, 22);
  ctx.fillRect(226, 36, 18, 4);

  // Classroom windows across 3 storeys
  for (let floor = 0; floor < 3; floor += 1) {
    const wy = 63 + floor * 29;
    for (let wx = 100; wx <= 346; wx += 26) {
      ctx.fillStyle = "#1e3a8a";
      ctx.fillRect(wx, wy, 18, 15);
      ctx.fillStyle = "#7dd3fc";
      ctx.fillRect(wx + 2, wy + 2, 14, 11);
      ctx.fillStyle = "rgba(255,255,255,0.5)";
      ctx.fillRect(wx + 3, wy + 3, 4, 9);
    }
  }

  // School Entrance Canopy & Signboard
  ctx.fillStyle = "#1e3a8a";
  ctx.fillRect(156, 122, 158, 18);
  ctx.strokeStyle = "#fde047";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(157, 123, 156, 16);
  ctx.fillStyle = "#fef08a";
  ctx.font = "bold 8px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("SHEK LEI ST. JOHN'S CATHOLIC P.S.", 235, 134);

  // School Gate Pillars & Brick Perimeter Fence
  ctx.fillStyle = "#dc2626";
  ctx.fillRect(0, 144, 154, 12);
  ctx.fillRect(316, 144, 164, 12);
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(146, 136, 12, 22);
  ctx.fillRect(312, 136, 12, 22);

  // Lush Green Schoolyard Banyan Trees
  for (const [tx, ty] of [[42, 124], [84, 130], [420, 124], [456, 132]]) {
    ctx.fillStyle = "#78350f";
    ctx.fillRect(tx - 4, ty + 6, 8, 22);
    ctx.fillStyle = "#15803d";
    ctx.beginPath(); ctx.arc(tx, ty, 19, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#22c55e";
    ctx.beginPath(); ctx.arc(tx - 4, ty - 4, 13, 0, Math.PI * 2); ctx.fill();
  }

  // Sunlit School Forecourt / Paved Courtyard Floor
  ctx.fillStyle = "#cbd5e1";
  ctx.fillRect(0, 156, W, H - 156);
  ctx.fillStyle = "#94a3b8";
  for (let fy = 166; fy < H; fy += 14) {
    ctx.fillRect(0, fy, W, 1);
  }
  // Red & white school safety curb
  for (let cx = 0; cx < W; cx += 24) {
    ctx.fillStyle = (cx / 24) % 2 === 0 ? "#ef4444" : "#f8fafc";
    ctx.fillRect(cx, 154, 24, 4);
  }

  // Soaring birds in the sky
  const bx = (tick * 2 + 60) % (W + 40) - 20;
  ctx.strokeStyle = "#1e293b";
  ctx.lineWidth = 1.5;
  const wing = Math.sin(tick * 0.5) * 3;
  ctx.beginPath();
  ctx.moveTo(bx - 5, 42 + wing); ctx.lineTo(bx, 40); ctx.lineTo(bx + 5, 42 + wing);
  ctx.stroke();

  drawShowroomStageOverlay(ctx, { accentA: "#2563eb", accentB: "#f59e0b", glassTint: "rgba(186,230,253,0.22)", hasEmperorCrown: hasCrown, tick });
}

// 2. Sunny Emerald Meadow
function drawMeadow(ctx, tick, hasCrown) {
  fillSkyBands(ctx, ["#2563eb", "#60a5fa", "#bae6fd", "#fef9c3"], 145);
  drawClouds(ctx, tick, "rgba(255,255,255,0.9)", 18, 5);

  // Distant blue mountain range
  ctx.fillStyle = "#64748b";
  ctx.beginPath();
  ctx.moveTo(0, 140); ctx.lineTo(70, 82); ctx.lineTo(155, 130); ctx.lineTo(255, 72); ctx.lineTo(355, 125); ctx.lineTo(435, 86); ctx.lineTo(480, 130); ctx.lineTo(480, 148); ctx.lineTo(0, 148);
  ctx.fill();
  // Snow caps
  ctx.fillStyle = "#f8fafc";
  ctx.beginPath();
  ctx.moveTo(255, 72); ctx.lineTo(238, 86); ctx.lineTo(250, 83); ctx.lineTo(260, 88); ctx.lineTo(271, 84); ctx.closePath();
  ctx.fill();

  // Rolling emerald hills
  ctx.fillStyle = "#16a34a";
  ctx.beginPath();
  ctx.moveTo(0, 140);
  ctx.quadraticCurveTo(120, 102, 260, 134);
  ctx.quadraticCurveTo(385, 106, 480, 136);
  ctx.lineTo(480, 175); ctx.lineTo(0, 175);
  ctx.fill();

  // Wooden fence along ridge
  ctx.fillStyle = "#92400e";
  ctx.fillRect(0, 142, W, 2);
  ctx.fillRect(0, 148, W, 2);
  for (let fx = 12; fx < W; fx += 28) {
    ctx.fillRect(fx, 136, 4, 18);
  }

  // Lush foreground grass meadow
  const gg = ctx.createLinearGradient(0, 150, 0, H);
  gg.addColorStop(0, "#22c55e");
  gg.addColorStop(0.5, "#16a34a");
  gg.addColorStop(1, "#15803d");
  ctx.fillStyle = gg;
  ctx.fillRect(0, 150, W, H - 150);

  // Swaying wildflowers
  const sway = Math.round(Math.sin(tick * 0.22) * 1.5);
  const fCols = ["#fde047", "#ff66b2", "#ffffff", "#fb923c", "#c084fc"];
  for (let i = 0; i < 28; i += 1) {
    const fx = (i * 37 + 14) % W;
    const fy = 158 + (i % 6) * 10;
    ctx.fillStyle = "#14532d";
    ctx.fillRect(fx, fy + 2, 2, 5);
    ctx.fillStyle = fCols[i % fCols.length];
    ctx.fillRect(fx - 1 + sway, fy, 4, 3);
  }

  // Animated fluttering butterflies & drifting dandelion seeds
  for (let b = 0; b < 3; b += 1) {
    const bx = (tick * (1.2 + b * 0.4) + b * 160) % (W + 20) - 10;
    const by = 110 + b * 18 + Math.sin(tick * 0.35 + b) * 10;
    const flap = tick % 4 < 2 ? 4 : 2;
    ctx.fillStyle = b === 0 ? "#fde047" : b === 1 ? "#f472b6" : "#38bdf8";
    ctx.fillRect(bx - flap, by, flap, 3);
    ctx.fillRect(bx + 1, by, flap, 3);
  }

  drawShowroomStageOverlay(ctx, { accentA: "#fde047", accentB: "#34d399", glassTint: "rgba(255,255,255,0.22)", hasEmperorCrown: hasCrown, tick });
}

// 3. SLSJ Primary Classroom
function drawClassroom(ctx, tick, hasCrown) {
  // Warm cream classroom wall
  fillSkyBands(ctx, ["#fef3c7", "#fde68a", "#fcd34d"], 154);

  // Large sunlit classroom windows on left wall
  ctx.fillStyle = "#bae6fd";
  ctx.fillRect(18, 22, 108, 92);
  ctx.fillStyle = "#22c55e";
  ctx.beginPath(); ctx.arc(54, 114, 32, Math.PI, 0); ctx.arc(98, 114, 28, Math.PI, 0); ctx.fill();
  ctx.strokeStyle = "#78350f";
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 22, 108, 92);
  ctx.fillStyle = "#78350f";
  ctx.fillRect(70, 22, 4, 92);
  ctx.fillRect(18, 66, 108, 4);

  // Classic Green Chalkboard in center
  ctx.fillStyle = "#14532d";
  ctx.fillRect(146, 26, 214, 92);
  ctx.strokeStyle = "#92400e";
  ctx.lineWidth = 5;
  ctx.strokeRect(146, 26, 214, 92);
  // Chalk writing on board
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.font = "bold 9px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("ENGLISH ARCADE · CLASS 3A & 4A", 253, 48);
  ctx.fillStyle = "#fde047";
  ctx.fillText("★ GOOD JOB! KEEP PRACTISING! ★", 253, 66);
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.fillRect(172, 78, 68, 2);
  ctx.fillRect(172, 86, 52, 2);
  ctx.fillRect(262, 78, 72, 2);
  ctx.fillRect(262, 86, 58, 2);
  // Chalk & duster on rail
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(210, 114, 12, 3);
  ctx.fillStyle = "#f97316";
  ctx.fillRect(280, 112, 16, 5);

  // Wall Clock & Cork Bulletin Board on right
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(406, 36, 13, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#1e293b"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(405, 29, 2, 7);
  ctx.fillRect(406, 35, 6, 2);

  ctx.fillStyle = "#b45309";
  ctx.fillRect(380, 60, 82, 58);
  ctx.fillStyle = "#fef08a"; ctx.fillRect(388, 68, 20, 24);
  ctx.fillStyle = "#bae6fd"; ctx.fillRect(414, 68, 22, 20);
  ctx.fillStyle = "#fbcfe8"; ctx.fillRect(398, 94, 24, 18);
  ctx.fillStyle = "#bbf7d0"; ctx.fillRect(438, 86, 18, 24);

  // Wainscoting & Warm Wooden Classroom Floor Planks
  ctx.fillStyle = "#d97706";
  ctx.fillRect(0, 132, W, 22);
  ctx.fillStyle = "#92400e";
  ctx.fillRect(0, 152, W, 3);
  const fg = ctx.createLinearGradient(0, 155, 0, H);
  fg.addColorStop(0, "#b45309");
  fg.addColorStop(1, "#78350f");
  ctx.fillStyle = fg;
  ctx.fillRect(0, 155, W, H - 155);
  ctx.fillStyle = "rgba(69, 26, 3, 0.4)";
  for (let py = 165; py < H; py += 12) ctx.fillRect(0, py, W, 1);

  // Diagonal Warm Sunbeams from Window
  ctx.fillStyle = "rgba(254, 249, 195, 0.14)";
  ctx.beginPath();
  ctx.moveTo(20, 24); ctx.lineTo(124, 24); ctx.lineTo(220, H); ctx.lineTo(80, H);
  ctx.closePath();
  ctx.fill();

  drawShowroomStageOverlay(ctx, { accentA: "#fbbf24", accentB: "#38bdf8", glassTint: "rgba(255,255,255,0.22)", hasEmperorCrown: hasCrown, tick });
}

// =========================================================================
// LIMITED EDITION (15 STOCK ONLY!) — CHRISTMAS WONDERLAND
// =========================================================================
function drawChristmasLimited(ctx, tick, hasCrown) {
  fillSkyBands(ctx, ["#040b24", "#0c1c4a", "#1e3a8a", "#312e81"], 152);
  drawStars(ctx, tick, 115, "#fef08a");

  // Shimmering Northern Lights Aurora Ribbon
  for (let x = 0; x < W; x += 6) {
    const ay = 34 + Math.sin(x * 0.025 + tick * 0.14) * 10;
    ctx.fillStyle = "rgba(52, 211, 153, 0.24)";
    ctx.fillRect(x, ay, 6, 22);
    ctx.fillStyle = "rgba(244, 114, 182, 0.14)";
    ctx.fillRect(x, ay - 8, 6, 12);
  }

  // Giant Glowing Christmas Eve Moon
  ctx.fillStyle = "#fef9c3";
  ctx.beginPath(); ctx.arc(380, 44, 22, 0, Math.PI * 2); ctx.fill();

  // Animated Santa's Sleigh & Reindeer Silhouette flying across the sky!
  const sx = ((W + 100) - ((tick * 2.2) % (W + 140)));
  const sy = 42 + Math.sin(tick * 0.2) * 5;
  ctx.fillStyle = "#0f172a";
  // Sleigh + Santa
  ctx.fillRect(sx, sy, 14, 7);
  ctx.fillRect(sx + 4, sy - 4, 6, 5);
  ctx.fillStyle = "#ef4444"; ctx.fillRect(sx + 5, sy - 4, 4, 3);
  // Reindeer
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(sx - 14, sy + 1, 8, 5);
  ctx.fillRect(sx - 26, sy, 8, 5);
  ctx.fillStyle = "#ef4444"; ctx.fillRect(sx - 27, sy + 1, 2, 2); // Rudolph's glowing red nose!

  // Snowy Hills & Cozy Lit Village Cabins
  ctx.fillStyle = "#cbd5e1";
  ctx.beginPath();
  ctx.moveTo(0, 148);
  ctx.quadraticCurveTo(130, 112, 250, 142);
  ctx.quadraticCurveTo(370, 110, 480, 144);
  ctx.lineTo(480, 165); ctx.lineTo(0, 165);
  ctx.fill();

  // Cozy snowy cabins with warm golden windows
  for (const [cx, cy] of [[34, 118], [406, 120]]) {
    ctx.fillStyle = "#7c2d12";
    ctx.fillRect(cx, cy, 44, 30);
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath(); ctx.moveTo(cx - 5, cy + 2); ctx.lineTo(cx + 22, cy - 16); ctx.lineTo(cx + 49, cy + 2); ctx.fill();
    ctx.fillStyle = "#fde047";
    ctx.fillRect(cx + 8, cy + 9, 10, 10);
    ctx.fillRect(cx + 26, cy + 9, 10, 10);
  }

  // Giant Twinkling Christmas Tree (center-left backdrop)
  const tx = 176, ty = 62;
  ctx.fillStyle = "#78350f"; ctx.fillRect(tx - 6, ty + 76, 12, 16);
  for (let tier = 0; tier < 4; tier += 1) {
    const tw = 22 + tier * 12;
    const yy = ty + tier * 18;
    ctx.fillStyle = tier % 2 === 0 ? "#15803d" : "#166534";
    ctx.beginPath();
    ctx.moveTo(tx, yy); ctx.lineTo(tx - tw, yy + 28); ctx.lineTo(tx + tw, yy + 28);
    ctx.closePath(); ctx.fill();
  }
  // Golden Star on top + twinkling ornaments
  ctx.fillStyle = tick % 8 < 4 ? "#fef08a" : "#fbbf24";
  ctx.fillRect(tx - 4, ty - 6, 8, 8);
  const ornCols = ["#ef4444", "#fde047", "#38bdf8", "#ff2a85"];
  for (let o = 0; o < 12; o += 1) {
    const ox = tx + ((o * 17) % 34) - 17;
    const oy = ty + 20 + (o * 5);
    ctx.fillStyle = ornCols[(o + Math.floor(tick / 5)) % ornCols.length];
    ctx.fillRect(ox, oy, 3, 3);
  }

  // Candy Canes & Snow Ground
  const sg = ctx.createLinearGradient(0, 148, 0, H);
  sg.addColorStop(0, "#f1f5f9");
  sg.addColorStop(1, "#94a3b8");
  ctx.fillStyle = sg;
  ctx.fillRect(0, 148, W, H - 148);

  // Falling 32-bit Snowflakes!
  ctx.fillStyle = "#ffffff";
  for (const p of PARTICLES) {
    const px = Math.floor((p.x + Math.sin(tick * 0.1 + p.phase) * 8 + W) % W);
    const py = Math.floor((p.y + tick * p.speed * 1.4) % H);
    ctx.fillRect(px, py, p.size, p.size);
  }

  drawShowroomStageOverlay(ctx, { accentA: "#ef4444", accentB: "#fde047", glassTint: "rgba(186,230,253,0.28)", hasEmperorCrown: hasCrown, tick });
}

// =========================================================================
// TIER 1: GENERIC SCENIC CLASSICS (40 – 90 Coins)
// =========================================================================
function drawSunsetHill(ctx, tick, hasCrown) {
  fillSkyBands(ctx, ["#1e1042", "#6d1f5f", "#c23b56", "#f97316", "#fde047"], 156);
  ctx.fillStyle = "#fef9c3";
  ctx.beginPath(); ctx.arc(240, 118, 30, 0, Math.PI * 2); ctx.fill();
  drawClouds(ctx, tick, "rgba(253, 186, 116, 0.45)", 32, 4);

  ctx.fillStyle = "#3b1745";
  ctx.beginPath();
  ctx.moveTo(0, 145); ctx.quadraticCurveTo(130, 102, 260, 138); ctx.quadraticCurveTo(380, 104, 480, 138);
  ctx.lineTo(480, H); ctx.lineTo(0, H); ctx.fill();
  ctx.fillStyle = "#1f0d2b";
  ctx.fillRect(0, 154, W, H - 154);

  // Glowing golden fireflies
  for (const p of PARTICLES.slice(0, 16)) {
    const fx = (p.x + Math.sin(tick * 0.12 + p.phase) * 14 + W) % W;
    const fy = 128 + ((p.y + Math.cos(tick * 0.1 + p.phase) * 10) % 75);
    ctx.fillStyle = (tick + p.phase) % 10 < 5 ? "#fde047" : "#fb923c";
    ctx.fillRect(fx, fy, 2, 2);
  }
  drawShowroomStageOverlay(ctx, { accentA: "#fbbf24", accentB: "#ff2a85", hasEmperorCrown: hasCrown, tick });
}

function drawSeaside(ctx, tick, hasCrown) {
  fillSkyBands(ctx, ["#0284c7", "#38bdf8", "#bae6fd"], 108);
  drawClouds(ctx, tick, "rgba(255,255,255,0.88)", 16, 4);
  // Sparkling ocean
  drawWaterReflections(ctx, 108, 44, "#0369a1", "#38bdf8", "#ffffff", tick);
  // Red & white lighthouse on rocky headland
  ctx.fillStyle = "#64748b";
  ctx.fillRect(392, 92, 54, 24);
  ctx.fillStyle = "#ffffff"; ctx.fillRect(410, 52, 16, 42);
  ctx.fillStyle = "#ef4444"; ctx.fillRect(410, 62, 16, 8); ctx.fillRect(410, 78, 16, 8);
  ctx.fillStyle = "#fde047"; ctx.fillRect(413, 46, 10, 6);
  // Warm sandy beach & wooden boardwalk
  ctx.fillStyle = "#fde68a";
  ctx.fillRect(0, 148, W, 20);
  ctx.fillStyle = "#92400e";
  ctx.fillRect(0, 164, W, H - 164);
  ctx.fillStyle = "#78350f";
  for (let px = 0; px < W; px += 22) ctx.fillRect(px, 164, 2, H - 164);
  // Palm tree silhouette on left
  ctx.fillStyle = "#78350f"; ctx.fillRect(28, 72, 8, 92);
  ctx.fillStyle = "#16a34a";
  ctx.beginPath(); ctx.ellipse(16, 72, 22, 7, -0.3, 0, Math.PI * 2); ctx.ellipse(46, 72, 22, 7, 0.3, 0, Math.PI * 2); ctx.fill();
  drawShowroomStageOverlay(ctx, { accentA: "#38bdf8", accentB: "#fbbf24", hasEmperorCrown: hasCrown, tick });
}

function drawSakuraPark(ctx, tick, hasCrown) {
  fillSkyBands(ctx, ["#7dd3fc", "#fbcfe8", "#fdf2f8"], 145);
  drawWaterReflections(ctx, 132, 24, "#38bdf8", "#fbcfe8", "#ffffff", tick);
  // Lush Sakura trees framing both sides
  for (const [tx, ty] of [[42, 74], [110, 64], [380, 68], [442, 78]]) {
    ctx.fillStyle = "#5c3a21"; ctx.fillRect(tx - 5, ty + 18, 10, 62);
    ctx.fillStyle = "#f472b6"; ctx.beginPath(); ctx.arc(tx, ty, 32, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fbcfe8"; ctx.beginPath(); ctx.arc(tx - 8, ty - 8, 22, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = "#86efac"; ctx.fillRect(0, 152, W, H - 152);
  ctx.fillStyle = "#e2e8f0"; ctx.fillRect(0, 166, W, H - 166);
  // Drifting Sakura petals
  ctx.fillStyle = "#f472b6";
  for (const p of PARTICLES) {
    const px = (p.x + tick * 1.1) % W;
    const py = (p.y + tick * p.speed) % H;
    ctx.fillRect(px, py, 3, 2);
  }
  drawShowroomStageOverlay(ctx, { accentA: "#f472b6", accentB: "#38bdf8", hasEmperorCrown: hasCrown, tick });
}

function drawAutumnForest(ctx, tick, hasCrown) {
  fillSkyBands(ctx, ["#7c2d12", "#ea580c", "#fbbf24", "#fef3c7"], 150);
  const cols = ["#dc2626", "#ea580c", "#f59e0b", "#b91c1c"];
  for (let i = 0; i < 8; i += 1) {
    const tx = 28 + i * 62;
    ctx.fillStyle = "#451a03"; ctx.fillRect(tx - 4, 86, 8, 70);
    ctx.fillStyle = cols[i % cols.length];
    ctx.beginPath(); ctx.arc(tx, 74 + (i % 2) * 12, 30, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = "#78350f"; ctx.fillRect(0, 150, W, H - 150);
  ctx.fillStyle = "#b45309"; ctx.fillRect(0, 154, W, 16);
  for (const p of PARTICLES) {
    ctx.fillStyle = cols[p.phase % cols.length];
    ctx.fillRect((p.x + tick * 0.9) % W, (p.y + tick * p.speed) % H, 3, 3);
  }
  drawShowroomStageOverlay(ctx, { accentA: "#f59e0b", accentB: "#ef4444", hasEmperorCrown: hasCrown, tick });
}

// =========================================================================
// TIER 2: WORLD CITIES (250 – 850 Coins)
// =========================================================================
function drawCitySkyline(ctx, buildings, horizonY, windowCol = "#fef08a", accent = "#38bdf8") {
  for (const b of buildings) {
    const top = horizonY - b.h;
    ctx.fillStyle = b.col || "#0f172a";
    ctx.fillRect(b.x, top, b.w, b.h);
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.3;
    ctx.fillRect(b.x, top, 1, b.h);
    ctx.globalAlpha = 1;
    if (b.boc) {
      ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 1;
      for (let y = top + 8; y < horizonY - 8; y += 16) {
        ctx.beginPath(); ctx.moveTo(b.x + 2, y); ctx.lineTo(b.x + b.w - 2, y + 14);
        ctx.moveTo(b.x + b.w - 2, y); ctx.lineTo(b.x + 2, y + 14); ctx.stroke();
      }
    }
    if (b.spire) {
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(b.x + Math.floor(b.w / 2) - 1, top - 16, 2, 16);
    }
    for (let wy = top + 5; wy < horizonY - 4; wy += 6) {
      for (let wx = b.x + 3; wx < b.x + b.w - 4; wx += 5) {
        if ((wx * 7 + wy * 11) % 5 !== 0) {
          ctx.fillStyle = (wx + wy) % 3 === 0 ? windowCol : "#7dd3fc";
          ctx.fillRect(wx, wy, 2, 3);
        }
      }
    }
  }
}

function drawHongKong(ctx, tick, hasCrown) {
  fillSkyBands(ctx, ["#070b24", "#172554", "#3b1d6e", "#831843"], 130);
  drawStars(ctx, tick, 85);
  // Victoria Peak silhouette behind skyline
  ctx.fillStyle = "#090f24";
  ctx.beginPath(); ctx.moveTo(0, 130); ctx.quadraticCurveTo(160, 56, 330, 118); ctx.lineTo(480, 102); ctx.lineTo(480, 130); ctx.fill();
  drawCitySkyline(ctx, [
    { x: 16, w: 22, h: 52 }, { x: 46, w: 30, h: 96, spire: true }, // IFC
    { x: 84, w: 20, h: 58 }, { x: 112, w: 28, h: 88, boc: true, spire: true }, // BOC Tower
    { x: 148, w: 24, h: 66 }, { x: 180, w: 28, h: 78, spire: true },
    { x: 218, w: 22, h: 54 }, { x: 250, w: 32, h: 82 }, { x: 292, w: 24, h: 64 },
    { x: 326, w: 28, h: 90, boc: true }, { x: 364, w: 24, h: 58 }, { x: 398, w: 30, h: 72 }, { x: 438, w: 26, h: 56 }
  ], 130);
  drawWaterReflections(ctx, 130, 26, "#08122b", "#00f0ff", "#ff2a85", tick);
  // Gliding Star Ferry
  const fx = (tick * 0.9) % (W + 40) - 20;
  ctx.fillStyle = "#f8fafc"; ctx.fillRect(fx, 136, 20, 5);
  ctx.fillStyle = "#16a34a"; ctx.fillRect(fx + 2, 141, 16, 3);
  // Tsim Sha Tsui Waterfront Promenade
  ctx.fillStyle = "#1e293b"; ctx.fillRect(0, 156, W, H - 156);
  ctx.fillStyle = "#00f0ff"; ctx.fillRect(0, 156, W, 2);
  drawShowroomStageOverlay(ctx, { accentA: "#00f0ff", accentB: "#ff2a85", hasEmperorCrown: hasCrown, tick });
}

function drawTokyo(ctx, tick, hasCrown) {
  fillSkyBands(ctx, ["#0f172a", "#4c1d95", "#be185d", "#fb923c"], 144);
  drawStars(ctx, tick, 70);
  // Mount Fuji in distance
  ctx.fillStyle = "#312e81";
  ctx.beginPath(); ctx.moveTo(40, 144); ctx.lineTo(136, 62); ctx.lineTo(232, 144); ctx.fill();
  ctx.fillStyle = "#f8fafc";
  ctx.beginPath(); ctx.moveTo(136, 62); ctx.lineTo(114, 82); ctx.lineTo(128, 78); ctx.lineTo(142, 84); ctx.lineTo(158, 82); ctx.fill();

  // Iconic Red-and-White Tokyo Tower (right-center)
  const tx = 340;
  ctx.fillStyle = "#ef4444";
  ctx.beginPath(); ctx.moveTo(tx, 22); ctx.lineTo(tx - 24, 144); ctx.lineTo(tx + 24, 144); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(tx - 7, 56, 14, 10);
  ctx.fillRect(tx - 14, 96, 28, 12);
  ctx.fillStyle = "#fde047"; ctx.fillRect(tx - 10, 84, 20, 6);

  drawCitySkyline(ctx, [
    { x: 12, w: 28, h: 44 }, { x: 48, w: 22, h: 36 }, { x: 240, w: 26, h: 48 },
    { x: 274, w: 22, h: 40 }, { x: 384, w: 28, h: 52 }, { x: 420, w: 32, h: 42 }
  ], 144, "#fde047", "#ff2a85");
  ctx.fillStyle = "#1e1b4b"; ctx.fillRect(0, 144, W, H - 144);
  ctx.fillStyle = "#f43f5e"; ctx.fillRect(0, 144, W, 2);
  drawShowroomStageOverlay(ctx, { accentA: "#f43f5e", accentB: "#fde047", hasEmperorCrown: hasCrown, tick });
}

function drawParis(ctx, tick, hasCrown) {
  fillSkyBands(ctx, ["#090d26", "#1e1b4b", "#3b2166", "#7c2d6e"], 136);
  drawStars(ctx, tick, 95);
  // Iconic Eiffel Tower in center
  const ex = 240;
  ctx.fillStyle = "#451a03";
  ctx.beginPath();
  ctx.moveTo(ex, 16); ctx.lineTo(ex - 30, 136); ctx.lineTo(ex - 14, 136);
  ctx.quadraticCurveTo(ex, 104, ex + 14, 136); ctx.lineTo(ex + 30, 136);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#fbbf24";
  ctx.fillRect(ex - 16, 86, 32, 4);
  ctx.fillRect(ex - 10, 58, 20, 3);
  // Sparkling Eiffel lights!
  for (let i = 0; i < 14; i += 1) {
    if ((tick + i * 3) % 8 < 4) {
      ctx.fillStyle = "#fef9c3";
      ctx.fillRect(ex + ((i * 11) % 24) - 12, 34 + i * 7, 2, 2);
    }
  }
  drawWaterReflections(ctx, 136, 20, "#0c1438", "#fde047", "#c084fc", tick);
  ctx.fillStyle = "#1e293b"; ctx.fillRect(0, 156, W, H - 156);
  // Parisian golden streetlamps
  for (const lx of [52, 428]) {
    ctx.fillStyle = "#0f172a"; ctx.fillRect(lx, 104, 3, 52);
    ctx.fillStyle = "#fef08a"; ctx.beginPath(); ctx.arc(lx + 1.5, 102, 5, 0, Math.PI * 2); ctx.fill();
  }
  drawShowroomStageOverlay(ctx, { accentA: "#fde047", accentB: "#c084fc", hasEmperorCrown: hasCrown, tick });
}

function drawLondon(ctx, tick, hasCrown) {
  fillSkyBands(ctx, ["#0f172a", "#1e3a8a", "#475569", "#f59e0b"], 136);
  drawClouds(ctx, tick, "rgba(226,232,240,0.3)", 22, 4);
  // Big Ben Clock Tower (left-center)
  ctx.fillStyle = "#78350f"; ctx.fillRect(102, 46, 24, 90);
  ctx.fillStyle = "#451a03";
  ctx.beginPath(); ctx.moveTo(100, 46); ctx.lineTo(114, 18); ctx.lineTo(128, 46); ctx.fill();
  ctx.fillStyle = "#fef9c3"; ctx.beginPath(); ctx.arc(114, 62, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#0f172a"; ctx.fillRect(113, 58, 2, 5); ctx.fillRect(114, 61, 4, 2);
  // Tower Bridge (right)
  ctx.fillStyle = "#334155";
  ctx.fillRect(280, 64, 18, 72); ctx.fillRect(376, 64, 18, 72);
  ctx.fillStyle = "#38bdf8";
  ctx.fillRect(298, 76, 78, 5); ctx.fillRect(240, 114, 194, 6);
  // Red double-decker bus driving across bridge!
  const busX = 246 + ((tick * 1.4) % 170);
  ctx.fillStyle = "#dc2626"; ctx.fillRect(busX, 104, 18, 10);
  ctx.fillStyle = "#fef08a"; ctx.fillRect(busX + 2, 106, 14, 3);
  drawWaterReflections(ctx, 136, 22, "#0f172a", "#fbbf24", "#94a3b8", tick);
  ctx.fillStyle = "#1e293b"; ctx.fillRect(0, 158, W, H - 158);
  drawShowroomStageOverlay(ctx, { accentA: "#ef4444", accentB: "#fbbf24", hasEmperorCrown: hasCrown, tick });
}

function drawNewYork(ctx, tick, hasCrown) {
  fillSkyBands(ctx, ["#030712", "#0f172a", "#1e1b4b", "#312e81"], 136);
  drawStars(ctx, tick, 85);
  drawCitySkyline(ctx, [
    { x: 14, w: 28, h: 62 }, { x: 48, w: 30, h: 82 }, { x: 86, w: 24, h: 58 },
    { x: 118, w: 34, h: 98, spire: true }, // Empire State
    { x: 162, w: 26, h: 72 }, { x: 196, w: 30, h: 86 },
    { x: 236, w: 24, h: 64 }, { x: 268, w: 36, h: 92, spire: true }, // One WTC
    { x: 314, w: 28, h: 74 }, { x: 350, w: 26, h: 66 }, { x: 384, w: 32, h: 84 }, { x: 424, w: 36, h: 60 }
  ], 136, "#fde047", "#38bdf8");
  // Glowing Broadway Billboards
  ctx.fillStyle = "#ff2a85"; ctx.fillRect(198, 92, 24, 14);
  ctx.fillStyle = "#00f0ff"; ctx.fillRect(316, 98, 22, 12);
  ctx.fillStyle = "#fde047"; ctx.fillRect(50, 102, 24, 12);
  drawWaterReflections(ctx, 136, 20, "#090e24", "#fde047", "#00f0ff", tick);
  ctx.fillStyle = "#111827"; ctx.fillRect(0, 156, W, H - 156);
  drawShowroomStageOverlay(ctx, { accentA: "#fde047", accentB: "#00f0ff", hasEmperorCrown: hasCrown, tick });
}

function drawSydney(ctx, tick, hasCrown) {
  fillSkyBands(ctx, ["#0f172a", "#4c1d95", "#db2777", "#fb923c"], 134);
  // Harbour Bridge steel arch behind
  ctx.strokeStyle = "#1e293b"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(170, 140, 88, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = "#1e293b"; ctx.fillRect(72, 118, 196, 6);
  // Iconic Sydney Opera House white sail shells!
  ctx.fillStyle = "#f8fafc";
  for (const [ox, oh] of [[270, 44], [306, 52], [344, 38], [374, 30]]) {
    ctx.beginPath();
    ctx.moveTo(ox, 134);
    ctx.quadraticCurveTo(ox + 12, 134 - oh, ox + 36, 134 - oh * 0.72);
    ctx.lineTo(ox + 28, 134);
    ctx.closePath(); ctx.fill();
  }
  drawWaterReflections(ctx, 134, 24, "#0c1938", "#fb923c", "#f8fafc", tick);
  ctx.fillStyle = "#1e293b"; ctx.fillRect(0, 158, W, H - 158);
  drawShowroomStageOverlay(ctx, { accentA: "#fb923c", accentB: "#38bdf8", hasEmperorCrown: hasCrown, tick });
}

// =========================================================================
// TIER 3: NEON CITIES & FUTURISTIC PLACES (1,500 – 6,500 Coins)
// =========================================================================
function drawNeonCyberHk(ctx, tick, hasCrown) {
  fillSkyBands(ctx, ["#050214", "#150734", "#2e0b4f", "#4a0e5c"], 144);
  drawCitySkyline(ctx, [
    { x: 10, w: 38, h: 112, col: "#0b0720" }, { x: 56, w: 42, h: 128, col: "#120a2e", spire: true },
    { x: 106, w: 32, h: 92, col: "#0b0720" }, { x: 146, w: 48, h: 134, col: "#140b36", boc: true },
    { x: 204, w: 36, h: 102, col: "#0b0720" }, { x: 250, w: 46, h: 122, col: "#120a2e", spire: true },
    { x: 306, w: 38, h: 98, col: "#0b0720" }, { x: 354, w: 50, h: 130, col: "#140b36" }, { x: 414, w: 48, h: 108, col: "#0b0720" }
  ], 144, "#00f0ff", "#ff2a85");

  // Glowing Neon Cyberpunk Billboards & Holograms
  const signs = [
    [22, 62, 14, 34, "#ff2a85"], [70, 48, 16, 40, "#00f0ff"],
    [164, 54, 18, 36, "#fde047"], [266, 56, 16, 38, "#ff2a85"], [372, 48, 18, 42, "#00f0ff"]
  ];
  for (const [sx, sy, sw, sh, col] of signs) {
    ctx.fillStyle = col;
    ctx.fillRect(sx, sy, sw, sh);
    ctx.fillStyle = "#09051a";
    ctx.fillRect(sx + 2, sy + 2, sw - 4, sh - 4);
    ctx.fillStyle = col;
    for (let ly = sy + 5; ly < sy + sh - 4; ly += 6) ctx.fillRect(sx + 4, ly, sw - 8, 2);
  }
  // Flying spinner traffic light trails!
  for (let t = 0; t < 5; t += 1) {
    const lx = ((tick * (4 + t) + t * 90) % (W + 60)) - 30;
    ctx.fillStyle = t % 2 === 0 ? "#00f0ff" : "#ff2a85";
    ctx.fillRect(lx, 88 + t * 10, 18, 2);
  }
  // Rain-slicked neon reflective deck
  ctx.fillStyle = "#08061a"; ctx.fillRect(0, 144, W, H - 144);
  ctx.fillStyle = "#00f0ff"; ctx.fillRect(0, 144, W, 2);
  ctx.fillStyle = "rgba(255,42,133,0.14)";
  for (let gy = 156; gy < H; gy += 14) ctx.fillRect(0, gy, W, 1);
  drawShowroomStageOverlay(ctx, { accentA: "#00f0ff", accentB: "#ff2a85", hasEmperorCrown: hasCrown, tick });
}

function drawFloatingSkycity(ctx, tick, hasCrown) {
  fillSkyBands(ctx, ["#0284c7", "#38bdf8", "#a5f3fc", "#fef9c3"], 160);
  drawClouds(ctx, tick, "rgba(255,255,255,0.92)", 118, 7);

  // Floating Anti-Gravity Crystal Islands with Futuristic Spires!
  const bob = Math.sin(tick * 0.2) * 3;
  for (const [ix, iy, iw] of [[78, 72 + bob, 72], [240, 56 - bob, 92], [396, 78 + bob, 68]]) {
    ctx.fillStyle = "#334155";
    ctx.beginPath(); ctx.moveTo(ix - iw / 2, iy); ctx.lineTo(ix + iw / 2, iy); ctx.lineTo(ix, iy + 32); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#00f0ff"; ctx.fillRect(ix - iw * 0.35, iy + 8, iw * 0.7, 3);
    // White-and-gold spires
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(ix - 18, iy - 32, 10, 32);
    ctx.fillRect(ix - 5, iy - 48, 12, 48);
    ctx.fillRect(ix + 10, iy - 26, 9, 26);
    ctx.fillStyle = "#38bdf8"; ctx.fillRect(ix - 2, iy - 42, 6, 36);
  }
  // Futuristic marble & glass observation deck floor
  ctx.fillStyle = "#e0f2fe"; ctx.fillRect(0, 152, W, H - 152);
  ctx.fillStyle = "#0284c7"; ctx.fillRect(0, 152, W, 3);
  ctx.fillStyle = "rgba(2,132,199,0.2)";
  for (let gx = 0; gx < W; gx += 32) ctx.fillRect(gx, 155, 2, H - 155);
  drawShowroomStageOverlay(ctx, { accentA: "#00f0ff", accentB: "#fbbf24", glassTint: "rgba(186,230,253,0.28)", hasEmperorCrown: hasCrown, tick });
}

function drawUnderwaterDome(ctx, tick, hasCrown) {
  fillSkyBands(ctx, ["#041b36", "#073b66", "#0e6b8a", "#082f49"], 160);
  // Shimmering ocean sunbeams from above
  ctx.fillStyle = "rgba(103, 232, 249, 0.1)";
  for (let s = 0; s < 4; s += 1) {
    ctx.beginPath();
    ctx.moveTo(50 + s * 110, 0); ctx.lineTo(90 + s * 110, 0);
    ctx.lineTo(130 + s * 110, 160); ctx.lineTo(70 + s * 110, 160);
    ctx.fill();
  }
  // Curved Crystal Underwater Dome Ribs
  ctx.strokeStyle = "rgba(186, 230, 253, 0.35)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(240, 178, 220, Math.PI, 0); ctx.stroke();
  ctx.beginPath(); ctx.arc(240, 178, 150, Math.PI, 0); ctx.stroke();
  // Animated Glowing Jellyfish & Manta Ray swimming outside dome!
  for (let j = 0; j < 4; j += 1) {
    const jx = (j * 124 + 40) % W;
    const jy = 52 + (j % 2) * 28 + Math.sin(tick * 0.25 + j) * 10;
    ctx.fillStyle = j % 2 === 0 ? "#f472b6" : "#67e8f9";
    ctx.beginPath(); ctx.arc(jx, jy, 9, Math.PI, 0); ctx.fill();
    ctx.fillRect(jx - 6, jy, 2, 10); ctx.fillRect(jx, jy, 2, 12); ctx.fillRect(jx + 5, jy, 2, 10);
  }
  // Rising bubbles
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  for (const p of PARTICLES.slice(0, 18)) {
    const by = H - ((p.y + tick * p.speed * 1.4) % H);
    ctx.fillRect(p.x, by, 2, 2);
  }
  ctx.fillStyle = "#08203e"; ctx.fillRect(0, 154, W, H - 154);
  ctx.fillStyle = "#22d3ee"; ctx.fillRect(0, 154, W, 2);
  drawShowroomStageOverlay(ctx, { accentA: "#22d3ee", accentB: "#f472b6", hasEmperorCrown: hasCrown, tick });
}

function drawOrbitalStation(ctx, tick, hasCrown) {
  fillSkyBands(ctx, ["#02040d", "#050b1f", "#0c183d"], 156);
  drawStars(ctx, tick, 140);
  // Giant glowing Planet Earth curve below observation window!
  const eg = ctx.createRadialGradient(240, 290, 90, 240, 290, 220);
  eg.addColorStop(0, "#1d4ed8");
  eg.addColorStop(0.75, "#0284c7");
  eg.addColorStop(0.92, "#38bdf8");
  eg.addColorStop(1, "rgba(56, 189, 248, 0)");
  ctx.fillStyle = eg;
  ctx.beginPath(); ctx.arc(240, 295, 215, Math.PI, 0); ctx.fill();
  // Earth green continents & white cloud wisps
  ctx.fillStyle = "rgba(52, 211, 153, 0.55)";
  ctx.fillRect(150, 110, 48, 20); ctx.fillRect(265, 118, 64, 24);
  // Starship Window Frame Struts
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(0, 0, W, 14);
  for (const sx of [96, 384]) {
    ctx.beginPath(); ctx.moveTo(sx, 14); ctx.lineTo(sx + 10, 14); ctx.lineTo(sx + (sx < 240 ? -18 : 28), 152); ctx.lineTo(sx + (sx < 240 ? -28 : 18), 152); ctx.fill();
  }
  // High-Tech Hangar Deck Floor
  ctx.fillStyle = "#0f172a"; ctx.fillRect(0, 152, W, H - 152);
  ctx.fillStyle = "#38bdf8"; ctx.fillRect(0, 152, W, 2);
  drawShowroomStageOverlay(ctx, { accentA: "#38bdf8", accentB: "#00f0ff", hasEmperorCrown: hasCrown, tick });
}

// =========================================================================
// TIER 4: ABSURD OUTER SPACE & INSIDE PLANETS (15,000 – 120,000 Coins)
// =========================================================================
function drawMoonBase(ctx, tick, hasCrown) {
  fillSkyBands(ctx, ["#020308", "#050714", "#0b0f24"], 148);
  drawStars(ctx, tick, 142);
  // Iconic Glowing Blue Earthrise!
  const eg = ctx.createRadialGradient(352, 54, 6, 360, 62, 34);
  eg.addColorStop(0, "#7dd3fc"); eg.addColorStop(0.6, "#2563eb"); eg.addColorStop(1, "#1e3a8a");
  ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(360, 62, 32, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#34d399"; ctx.fillRect(346, 52, 16, 12); ctx.fillRect(366, 60, 14, 14);
  ctx.fillStyle = "rgba(255,255,255,0.65)"; ctx.fillRect(340, 48, 24, 4); ctx.fillRect(354, 72, 22, 4);
  // Cratered Silver Lunar Surface
  ctx.fillStyle = "#94a3b8"; ctx.fillRect(0, 146, W, H - 146);
  ctx.fillStyle = "#64748b";
  for (const [cx, cy, rx] of [[68, 174, 24], [186, 162, 18], [320, 182, 28], [428, 168, 16]]) {
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, rx * 0.35, 0, 0, Math.PI * 2); ctx.fill();
  }
  drawShowroomStageOverlay(ctx, { accentA: "#38bdf8", accentB: "#fde047", hasEmperorCrown: hasCrown, tick });
}

function drawInsideJupiter(ctx, tick, hasCrown) {
  // Swirling colossal banded crimson/ochre/cream gas-giant atmosphere!
  const bands = ["#451a03", "#9a3412", "#ea580c", "#fbbf24", "#c2410c", "#7c2d12", "#f97316", "#451a03"];
  const bh = Math.ceil(165 / bands.length);
  bands.forEach((col, i) => {
    const wave = Math.round(Math.sin(tick * 0.16 + i) * 4);
    ctx.fillStyle = col;
    ctx.fillRect(0, i * bh + wave, W, bh + 6);
  });
  // Colossal Great Red Spot Vortex swirling!
  const vx = 240 + Math.sin(tick * 0.08) * 10;
  ctx.fillStyle = "#b91c1c";
  ctx.beginPath(); ctx.ellipse(vx, 88, 92, 42, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ef4444";
  ctx.beginPath(); ctx.ellipse(vx, 88, 62, 26, 0.08, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fb923c";
  ctx.beginPath(); ctx.ellipse(vx, 88, 30, 12, -0.1, 0, Math.PI * 2); ctx.fill();
  // Megavolt Lightning Flash!
  if (tick % 16 === 0 || tick % 16 === 1) {
    ctx.strokeStyle = "#fef9c3"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(110, 10); ctx.lineTo(126, 54); ctx.lineTo(106, 86); ctx.lineTo(130, 144); ctx.stroke();
  }
  // Floating Antigravity Storm Platform
  ctx.fillStyle = "#1c1917"; ctx.fillRect(0, 156, W, H - 156);
  ctx.fillStyle = "#f97316"; ctx.fillRect(0, 156, W, 3);
  drawShowroomStageOverlay(ctx, { accentA: "#fb923c", accentB: "#fde047", hasEmperorCrown: hasCrown, tick });
}

function drawInsideSaturn(ctx, tick, hasCrown) {
  fillSkyBands(ctx, ["#030510", "#0e1029", "#1e1b4b"], 160);
  drawStars(ctx, tick, 145);
  // Giant Golden-Banded Globe of Saturn dominating the sky!
  const sg = ctx.createLinearGradient(240, 18, 240, 165);
  sg.addColorStop(0, "#fef3c7"); sg.addColorStop(0.3, "#eab308"); sg.addColorStop(0.6, "#ca8a04"); sg.addColorStop(1, "#713f12");
  ctx.fillStyle = sg;
  ctx.beginPath(); ctx.arc(240, 134, 105, Math.PI, 0); ctx.fill();
  // Sweeping Diagonal Golden & Ice Mega-Rings!
  ctx.strokeStyle = "rgba(253, 224, 71, 0.52)"; ctx.lineWidth = 14;
  ctx.beginPath(); ctx.ellipse(240, 124, 245, 36, -0.14, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "rgba(186, 230, 253, 0.4)"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(240, 124, 215, 28, -0.14, 0, Math.PI * 2); ctx.stroke();
  // Orbiting icy crystal shards & diamond sparkles!
  for (const p of PARTICLES.slice(0, 22)) {
    const rx = (p.x + tick * (1.5 + p.speed)) % W;
    const ry = 76 + (p.y % 72);
    ctx.fillStyle = p.phase % 2 === 0 ? "#bae6fd" : "#fef08a";
    ctx.fillRect(rx, ry, p.size + 1, p.size);
  }
  ctx.fillStyle = "#172554"; ctx.fillRect(0, 154, W, H - 154);
  ctx.fillStyle = "#fde047"; ctx.fillRect(0, 154, W, 2);
  drawShowroomStageOverlay(ctx, { accentA: "#fde047", accentB: "#38bdf8", hasEmperorCrown: hasCrown, tick });
}

function drawInsideUranus(ctx, tick, hasCrown) {
  // Surreal luminous cyan-turquoise ice giant atmosphere
  fillSkyBands(ctx, ["#042f2e", "#0e7490", "#22d3ee", "#a5f3fc"], 160);
  // Tilted Vertical Ice Ring Arc across the sky!
  ctx.strokeStyle = "rgba(255,255,255,0.45)"; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.ellipse(240, 92, 46, 140, 0.18, 0, Math.PI * 2); ctx.stroke();
  // Sparkling Pixel Diamond Rain!!
  for (const p of PARTICLES) {
    const dx = (p.x + tick * 0.4) % W;
    const dy = (p.y + tick * p.speed * 2.2) % 165;
    ctx.fillStyle = (tick + p.phase) % 6 < 3 ? "#ffffff" : "#67e8f9";
    ctx.beginPath();
    ctx.moveTo(dx, dy - 4); ctx.lineTo(dx + 3, dy); ctx.lineTo(dx, dy + 4); ctx.lineTo(dx - 3, dy);
    ctx.closePath(); ctx.fill();
  }
  // Frosted Crystal Ice-Core Deck
  const dg = ctx.createLinearGradient(0, 154, 0, H);
  dg.addColorStop(0, "#67e8f9"); dg.addColorStop(1, "#083344");
  ctx.fillStyle = dg; ctx.fillRect(0, 154, W, H - 154);
  drawShowroomStageOverlay(ctx, { accentA: "#ffffff", accentB: "#22d3ee", glassTint: "rgba(207,250,254,0.3)", hasEmperorCrown: hasCrown, tick });
}

function drawBlackHole(ctx, tick, hasCrown) {
  fillSkyBands(ctx, ["#020108", "#0c0321", "#1e0738"], 160);
  drawStars(ctx, tick, 148, "#fbcfe8");
  const cx = 240, cy = 86;
  // Glowing golden-magenta gravitational lensing halo
  const halo = ctx.createRadialGradient(cx, cy, 26, cx, cy, 96);
  halo.addColorStop(0, "#000000");
  halo.addColorStop(0.32, "#fde047");
  halo.addColorStop(0.55, "#f97316");
  halo.addColorStop(0.75, "rgba(255, 42, 133, 0.5)");
  halo.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(cx, cy, 96, 0, Math.PI * 2); ctx.fill();
  // Swirling blazing horizontal accretion disk
  ctx.strokeStyle = "#fef08a"; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.ellipse(cx, cy, 135, 18, -0.06, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "#f97316"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(cx, cy, 165, 24, -0.06, 0, Math.PI * 2); ctx.stroke();
  // Event Horizon Singularity Core
  ctx.fillStyle = "#000000";
  ctx.beginPath(); ctx.arc(cx, cy, 29, 0, Math.PI * 2); ctx.fill();
  // Orbiting light streaks
  for (let i = 0; i < 10; i += 1) {
    const ang = tick * 0.14 + (i / 10) * Math.PI * 2;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(Math.round(cx + Math.cos(ang) * 118), Math.round(cy + Math.sin(ang) * 18), 5, 2);
  }
  ctx.fillStyle = "#090418"; ctx.fillRect(0, 154, W, H - 154);
  ctx.fillStyle = "#fbbf24"; ctx.fillRect(0, 154, W, 2);
  drawShowroomStageOverlay(ctx, { accentA: "#fbbf24", accentB: "#ff2a85", hasEmperorCrown: hasCrown, tick });
}

function drawMultiverseNebula(ctx, tick, hasCrown) {
  const g = ctx.createLinearGradient(0, 0, W, 160);
  g.addColorStop(0, "#1e1b4b");
  g.addColorStop(0.28, "#7e22ce");
  g.addColorStop(0.55, "#db2777");
  g.addColorStop(0.8, "#0284c7");
  g.addColorStop(1, "#0f172a");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, 160);
  drawStars(ctx, tick, 150, "#fef08a");
  // Twin colliding spiral galaxies
  for (const [gx, gy, col] of [[126, 62, "#00f0ff"], [348, 56, "#fde047"]]) {
    const gg = ctx.createRadialGradient(gx, gy, 3, gx, gy, 48);
    gg.addColorStop(0, "#ffffff"); gg.addColorStop(0.4, col); gg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = gg;
    ctx.beginPath(); ctx.ellipse(gx, gy, 54, 24, 0.3, 0, Math.PI * 2); ctx.fill();
  }
  // Shooting comet
  const cx = (tick * 6) % (W + 120) - 60;
  ctx.strokeStyle = "#fef08a"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(cx, 24); ctx.lineTo(cx - 28, 38); ctx.stroke();
  // Starlight mirror deck floor
  ctx.fillStyle = "#0b0724"; ctx.fillRect(0, 154, W, H - 154);
  ctx.fillStyle = "#c084fc"; ctx.fillRect(0, 154, W, 2);
  drawShowroomStageOverlay(ctx, { accentA: "#00f0ff", accentB: "#fde047", hasEmperorCrown: hasCrown, tick });
}

const SCENE_DRAWERS = {
  bg_slsj_school: drawSlsjSchool,
  bg_meadow: drawMeadow,
  bg_classroom: drawClassroom,
  bg_christmas_limited: drawChristmasLimited,
  bg_sunset_hill: drawSunsetHill,
  bg_seaside: drawSeaside,
  bg_sakura_park: drawSakuraPark,
  bg_autumn_forest: drawAutumnForest,
  bg_hong_kong: drawHongKong,
  bg_tokyo: drawTokyo,
  bg_paris: drawParis,
  bg_london: drawLondon,
  bg_new_york: drawNewYork,
  bg_sydney: drawSydney,
  bg_neon_cyber_hk: drawNeonCyberHk,
  bg_floating_skycity: drawFloatingSkycity,
  bg_underwater_dome: drawUnderwaterDome,
  bg_orbital_station: drawOrbitalStation,
  bg_moon_base: drawMoonBase,
  bg_inside_jupiter: drawInsideJupiter,
  bg_inside_saturn: drawInsideSaturn,
  bg_inside_uranus: drawInsideUranus,
  bg_black_hole: drawBlackHole,
  bg_multiverse_nebula: drawMultiverseNebula
};

export function drawBackgroundById(ctx, bgId, tick = 0, hasEmperorCrown = false) {
  const fn = SCENE_DRAWERS[bgId] || SCENE_DRAWERS.bg_slsj_school;
  ctx.clearRect(0, 0, W, H);
  fn(ctx, tick, hasEmperorCrown);
}

/**
 * Live 32-bit animated panoramic canvas for the Profile Showroom.
 */
export function createPanoramaCanvas({ backgroundId = "bg_slsj_school", hasEmperorCrown = false } = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  canvas.className = "panorama-bg-canvas";
  canvas.setAttribute("aria-hidden", "true");

  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  const state = {
    backgroundId: backgroundId || "bg_slsj_school",
    hasEmperorCrown: Boolean(hasEmperorCrown),
    tick: 0
  };

  let lastMs = 0;
  const INTERVAL = 95;

  function renderNow() {
    drawBackgroundById(ctx, state.backgroundId, state.tick, state.hasEmperorCrown);
  }

  function loop(ts) {
    if (!canvas.isConnected) return;
    if (ts - lastMs >= INTERVAL) {
      lastMs = ts;
      state.tick += 1;
      renderNow();
    }
    requestAnimationFrame(loop);
  }

  canvas._sceneCtrl = {
    setBackground(nextId) {
      state.backgroundId = nextId || "bg_slsj_school";
      renderNow();
    }
  };

  renderNow();
  requestAnimationFrame((ts) => {
    lastMs = ts;
    requestAnimationFrame(loop);
  });

  return canvas;
}

const _thumbCache = new Map();

/**
 * Render a cached crisp 32-bit thumbnail preview image for any background card in the Background Shop!
 */
export function renderBackgroundThumbnail(bgId, name = "") {
  if (!_thumbCache.has(bgId)) {
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    drawBackgroundById(ctx, bgId, 12, false);
    _thumbCache.set(bgId, c.toDataURL("image/png"));
  }
  const safeAlt = String(name || bgId).replace(/"/g, "&quot;");
  return `<img class="bg-thumb-img" src="${_thumbCache.get(bgId)}" alt="${safeAlt}" loading="lazy" />`;
}
