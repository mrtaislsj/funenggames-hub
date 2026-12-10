import { startSiteWideChristmasBgm } from "./xmas-midi.js?v=5";

/**
 * AAA-Grade Seasonal Festival Side-HUD Decorations (Zero SVG)
 * -----------------------------------------------------------
 * - Christmas (Dec 18 – Jan 1 HKT, or ?xmas_preview=1):
 *   Richly shaded multi-layered evergreen pine garlands, crimson velvet bows,
 *   frosted pinecones, glossy 3D glass baubles, golden bells, live volumetric
 *   flickering red/green/white/gold fairy lights, drifting snow, + scape_santa.mid (20%).
 * - Lunar New Year (Feb 1 – Feb 15 HKT, or ?lny_preview=1):
 *   Swaying ornate crimson & imperial-gold silk palace lanterns with volumetric
 *   candlelight glow, gold filigree caps, animated silk tassels, blooming plum
 *   blossom branches, and rising imperial-gold & royal-purple embers.
 */

export function isChristmasHudSeason(nowMs = Date.now()) {
  if (typeof window !== "undefined") {
    try {
      const p = new URLSearchParams(window.location.search);
      if (p.get("xmas_preview") === "1") return true;
      if (p.get("lny_preview") === "1") return false;
    } catch {
      // ignore
    }
  }
  const hk = new Date(nowMs + 8 * 3600 * 1000);
  const month = hk.getUTCMonth() + 1;
  const day = hk.getUTCDate();
  return (month === 12 && day >= 18 && day <= 31) || (month === 1 && day === 1);
}

export function isLunarNewYearHudSeason(nowMs = Date.now()) {
  if (typeof window !== "undefined") {
    try {
      const p = new URLSearchParams(window.location.search);
      if (p.get("lny_preview") === "1") return true;
      if (p.get("xmas_preview") === "1") return false;
    } catch {
      // ignore
    }
  }
  const hk = new Date(nowMs + 8 * 3600 * 1000);
  const month = hk.getUTCMonth() + 1;
  const day = hk.getUTCDate();
  return month === 2 && day >= 1 && day <= 15;
}

function ensureSeasonalHudStyles() {
  if (document.getElementById("xmasHudInlineStyles")) return;
  const st = document.createElement("style");
  st.id = "xmasHudInlineStyles";
  st.textContent = `
    .xmas-side-hud-layer { position: fixed; inset: 0; pointer-events: none; z-index: 40; overflow: hidden; }
    .xmas-hud-canvas { position: fixed; inset: 0; width: 100%; height: 100%; pointer-events: none; }
    .xmas-bgm-pill { position: fixed; bottom: 12px; left: 12px; z-index: 45; pointer-events: auto; min-height: 0; padding: 6px 12px; border-radius: 999px; border: 1.5px solid rgba(253, 224, 71, 0.78); background: rgba(15, 23, 42, 0.88); backdrop-filter: blur(8px); color: #fef08a; font-size: 11.5px; font-weight: 800; cursor: pointer; box-shadow: 0 4px 14px rgba(0,0,0,0.5); }
  `;
  document.head.appendChild(st);
}

/**
 * Builds a high-DPI offscreen AAA Christmas Pine Garland sprite (no blocky ovals!)
 */
function buildChristmasGarlandSprite(heightPx) {
  const W = 128;
  const H = Math.max(420, Math.min(920, Math.round(heightPx)));
  const off = document.createElement("canvas");
  off.width = W;
  off.height = H;
  const g = off.getContext("2d");

  // Deterministic pseudo-random for rich organic pine needles
  let seed = 1225;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // 1. Deep shadow pine needle clusters along a gentle S-curve
  const spineX = (y) => 36 + Math.sin(y * 0.015) * 10;

  for (let pass = 0; pass < 3; pass += 1) {
    const colors = [
      ["#052e16", "#064e3b", "#0f3d24"],
      ["#14532d", "#166534", "#15803d"],
      ["#22c55e", "#4ade80", "#d1fae5"]
    ][pass];
    const needleCount = pass === 2 ? 170 : 280;
    for (let i = 0; i < needleCount; i += 1) {
      const y = 34 + (i / needleCount) * (H - 68);
      const cx = spineX(y) + (rand() - 0.5) * 26;
      const angle = (rand() - 0.5) * Math.PI * 1.4 + (cx > 36 ? 0.45 : -0.45);
      const len = (pass === 0 ? 22 : pass === 1 ? 17 : 11) + rand() * 8;
      g.strokeStyle = colors[Math.floor(rand() * colors.length)];
      g.lineWidth = pass === 2 ? 1.4 : 2.2;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(cx, y);
      g.lineTo(cx + Math.cos(angle) * len, y + Math.sin(angle) * len);
      g.stroke();
    }
  }

  // 2. Frosted pinecones
  for (let y = 135; y < H - 100; y += 165) {
    const px = spineX(y) + 12;
    g.save();
    g.translate(px, y);
    g.rotate(0.28);
    const coneGrad = g.createRadialGradient(-2, -3, 1, 0, 0, 12);
    coneGrad.addColorStop(0, "#b45309");
    coneGrad.addColorStop(0.6, "#78350f");
    coneGrad.addColorStop(1, "#451a03");
    g.fillStyle = coneGrad;
    g.beginPath();
    g.ellipse(0, 0, 7, 11, 0, 0, Math.PI * 2);
    g.fill();
    // Frost tips
    g.strokeStyle = "rgba(240, 249, 255, 0.72)";
    g.lineWidth = 1.2;
    for (let s = -6; s <= 6; s += 4) {
      g.beginPath();
      g.arc(0, s, 4.5, 0.2, Math.PI - 0.2);
      g.stroke();
    }
    g.restore();
  }

  // 3. Glossy 3D glass baubles + golden bells
  const baubleStyles = [
    ["#ff7b93", "#dc2626", "#7f1d1d"], // Ruby Red
    ["#fef08a", "#eab308", "#854d0e"], // Imperial Gold
    ["#86efac", "#16a34a", "#14532d"], // Emerald Green
    ["#ffffff", "#cbd5e1", "#64748b"]  // Frost Pearl
  ];
  let idx = 0;
  for (let y = 105; y < H - 70; y += 92) {
    const bx = spineX(y) + (idx % 2 === 0 ? 18 : -6);
    const r = idx % 3 === 0 ? 11.5 : 9.5;
    const pal = baubleStyles[idx % baubleStyles.length];

    // Gold cap
    g.fillStyle = "#facc15";
    g.fillRect(bx - 3, y - r - 3, 6, 4);

    // 3D sphere gradient
    const bGrad = g.createRadialGradient(bx - r * 0.35, y - r * 0.35, 1.5, bx, y, r);
    bGrad.addColorStop(0, pal[0]);
    bGrad.addColorStop(0.55, pal[1]);
    bGrad.addColorStop(1, pal[2]);
    g.fillStyle = bGrad;
    g.beginPath();
    g.arc(bx, y, r, 0, Math.PI * 2);
    g.fill();

    // Crisp glass specular highlight
    g.fillStyle = "rgba(255,255,255,0.88)";
    g.beginPath();
    g.ellipse(bx - r * 0.32, y - r * 0.34, r * 0.26, r * 0.16, -0.5, 0, Math.PI * 2);
    g.fill();

    // Holly berries next to alternate baubles
    if (idx % 2 === 1) {
      for (const [dx, dy] of [[12, -6], [16, -2], [11, 0]]) {
        g.fillStyle = "#ef4444";
        g.beginPath();
        g.arc(bx + dx, y + dy, 3.2, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = "#fecaca";
        g.fillRect(bx + dx - 1.2, y + dy - 1.5, 1.4, 1.4);
      }
    }
    idx += 1;
  }

  // 4. Grand Crimson Velvet Bow at top
  const bowX = spineX(42) + 4;
  const bowY = 44;
  // Draped ribbon tails
  g.fillStyle = "#991b1b";
  g.beginPath();
  g.moveTo(bowX - 6, bowY + 4);
  g.lineTo(bowX - 20, bowY + 44);
  g.lineTo(bowX - 10, bowY + 38);
  g.lineTo(bowX - 2, bowY + 46);
  g.lineTo(bowX - 1, bowY + 6);
  g.fill();

  g.beginPath();
  g.moveTo(bowX + 6, bowY + 4);
  g.lineTo(bowX + 22, bowY + 46);
  g.lineTo(bowX + 12, bowY + 39);
  g.lineTo(bowX + 4, bowY + 46);
  g.lineTo(bowX + 1, bowY + 6);
  g.fill();

  // Left & Right velvet loops
  for (const dir of [-1, 1]) {
    const lx = bowX + dir * 18;
    const lg = g.createRadialGradient(lx - dir * 3, bowY - 4, 2, lx, bowY, 20);
    lg.addColorStop(0, "#fb7185");
    lg.addColorStop(0.45, "#dc2626");
    lg.addColorStop(1, "#7f1d1d");
    g.fillStyle = lg;
    g.beginPath();
    g.ellipse(lx, bowY, 18, 12, dir * 0.22, 0, Math.PI * 2);
    g.fill();
    // Gold edge trim
    g.strokeStyle = "rgba(253, 224, 71, 0.7)";
    g.lineWidth = 1.2;
    g.stroke();
  }
  // Center velvet knot
  const kg = g.createRadialGradient(bowX - 2, bowY - 2, 1, bowX, bowY, 9);
  kg.addColorStop(0, "#fda4af");
  kg.addColorStop(0.5, "#b91c1c");
  kg.addColorStop(1, "#450a0a");
  g.fillStyle = kg;
  g.beginPath();
  g.arc(bowX, bowY, 7.5, 0, Math.PI * 2);
  g.fill();

  return off;
}

/**
 * Draws an AAA-grade glowing Crimson & Imperial Gold Silk Palace Lantern
 */
function drawLnyPalaceLantern(ctx, x, y, scale, swayRad, glowPulse) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(swayRad);
  ctx.scale(scale, scale);

  // Hanging gold cord + Chinese mystic knot
  ctx.strokeStyle = "#fbbf24";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(0, -14);
  ctx.stroke();

  ctx.fillStyle = "#dc2626";
  ctx.strokeStyle = "#fde047";
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.lineTo(6, -18);
  ctx.lineTo(0, -12);
  ctx.lineTo(-6, -18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Volumetric warm lantern halo
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const halo = ctx.createRadialGradient(0, 14, 4, 0, 14, 58);
  halo.addColorStop(0, `rgba(255, 215, 70, ${(0.42 * glowPulse).toFixed(3)})`);
  halo.addColorStop(0.45, `rgba(239, 68, 68, ${(0.24 * glowPulse).toFixed(3)})`);
  halo.addColorStop(1, "rgba(168, 85, 247, 0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 14, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Lantern silk body (3D luminous crimson-to-gold gradient)
  const bodyGrad = ctx.createRadialGradient(0, 12, 3, 0, 14, 28);
  bodyGrad.addColorStop(0, "#fef08a");
  bodyGrad.addColorStop(0.32, "#f97316");
  bodyGrad.addColorStop(0.68, "#dc2626");
  bodyGrad.addColorStop(1, "#7f1d1d");
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.ellipse(0, 14, 24, 20, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ornate gold silk ribs
  ctx.strokeStyle = "rgba(253, 224, 71, 0.72)";
  ctx.lineWidth = 1.25;
  for (const rx of [-14, -7, 7, 14]) {
    ctx.beginPath();
    ctx.ellipse(0, 14, Math.abs(rx), 20, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Center gold diamond medallion
  ctx.fillStyle = "#fde047";
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.lineTo(8, 14);
  ctx.lineTo(0, 23);
  ctx.lineTo(-8, 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#991b1b";
  ctx.fillRect(-3.5, 10.5, 7, 7);

  // Top & Bottom Gold Filigree Caps
  const capGrad = ctx.createLinearGradient(-12, 0, 12, 0);
  capGrad.addColorStop(0, "#b45309");
  capGrad.addColorStop(0.5, "#fef08a");
  capGrad.addColorStop(1, "#b45309");
  ctx.fillStyle = capGrad;
  ctx.fillRect(-11, -8, 22, 6);
  ctx.fillRect(-10, 32, 20, 6);

  // Flowing Crimson & Gold Silk Tassel
  const tasselSway = Math.sin(swayRad * 3.5) * 3;
  ctx.strokeStyle = "#fde047";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 38);
  ctx.lineTo(tasselSway, 48);
  ctx.stroke();

  ctx.fillStyle = "#fbbf24";
  ctx.beginPath();
  ctx.arc(tasselSway, 48, 3.2, 0, Math.PI * 2);
  ctx.fill();

  for (let i = -3; i <= 3; i += 1) {
    ctx.strokeStyle = i % 2 === 0 ? "#ef4444" : "#f59e0b";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(tasselSway + i * 0.7, 50);
    ctx.quadraticCurveTo(tasselSway * 1.4 + i * 1.5, 64, tasselSway * 1.8 + i * 2.1, 78);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draws blooming Plum Blossom twigs peeking from the upper sides for LNY
 */
function drawPlumBlossomCorner(ctx, x, y, mirror = false) {
  ctx.save();
  ctx.translate(x, y);
  if (mirror) ctx.scale(-1, 1);

  // Dark gnarled branch
  ctx.strokeStyle = "#451a03";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-6, 0);
  ctx.quadraticCurveTo(22, 12, 54, 4);
  ctx.moveTo(18, 9);
  ctx.quadraticCurveTo(34, 24, 46, 36);
  ctx.stroke();

  // Pink/Magenta 5-petal blossoms with gold stamens
  const blossoms = [
    [16, 4, 7],
    [34, 8, 8.5],
    [52, 4, 6.5],
    [28, 22, 7.5],
    [44, 34, 7]
  ];
  for (const [bx, by, r] of blossoms) {
    for (let p = 0; p < 5; p += 1) {
      const a = (p / 5) * Math.PI * 2;
      const px = bx + Math.cos(a) * (r * 0.65);
      const py = by + Math.sin(a) * (r * 0.65);
      ctx.fillStyle = p % 2 === 0 ? "#f472b6" : "#fbcfe8";
      ctx.beginPath();
      ctx.arc(px, py, r * 0.48, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#fde047";
    ctx.beginPath();
    ctx.arc(bx, by, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Draws an AAA-grade Southern Lion Dance Head (醒獅頭) with blinking eyes,
 * golden horn, forehead mirror, fluffy white fur trim, and celebratory bounce.
 */
function drawLnyLionHead(ctx, x, y, scale, tSec, phase = 0) {
  const bounce = Math.abs(Math.sin(tSec * 2.9 + phase)) * -6;
  const tilt = Math.sin(tSec * 2.1 + phase) * 0.08;
  const blink = Math.sin(tSec * 1.45 + phase * 2.3) > 0.96;

  ctx.save();
  ctx.translate(x, y + bounce);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);

  // Warm auspicious aura behind lion head
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, 38);
  aura.addColorStop(0, "rgba(255, 208, 0, 0.3)");
  aura.addColorStop(0.6, "rgba(220, 38, 38, 0.14)");
  aura.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, 38, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Wiggling ornate ears
  const earWiggle = Math.sin(tSec * 6.5 + phase) * 0.14;
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.translate(dir * 20, -14);
    ctx.rotate(dir * (0.35 + earWiggle));
    ctx.fillStyle = "#b91c1c";
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#10b981";
    ctx.beginPath();
    ctx.ellipse(0, 1, 4, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Fluffy white fur ruff backing
  ctx.fillStyle = "#f8fafc";
  for (let a = 0; a < 12; a += 1) {
    const ang = (a / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(ang) * 20, Math.sin(ang) * 18 + 2, 7.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Main Crimson & Gold Lacquer Crown/Face
  const faceGrad = ctx.createRadialGradient(0, -6, 3, 0, 0, 24);
  faceGrad.addColorStop(0, "#fbbf24");
  faceGrad.addColorStop(0.38, "#ef4444");
  faceGrad.addColorStop(1, "#7f1d1d");
  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, 21, 19, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#fde047";
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Golden Forehead Horn + Red Pom-Pom
  const hornGrad = ctx.createLinearGradient(0, -30, 0, -12);
  hornGrad.addColorStop(0, "#fef08a");
  hornGrad.addColorStop(0.6, "#f59e0b");
  hornGrad.addColorStop(1, "#b45309");
  ctx.fillStyle = hornGrad;
  ctx.beginPath();
  ctx.moveTo(-6, -15);
  ctx.quadraticCurveTo(0, -32, 6, -15);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#78350f";
  ctx.lineWidth = 1;
  ctx.stroke();

  // Red pom-pom bobbing at tip of horn
  ctx.fillStyle = "#ef4444";
  ctx.beginPath();
  ctx.arc(0, -29, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fef08a";
  ctx.beginPath();
  ctx.arc(-1.2, -30.2, 1.3, 0, Math.PI * 2);
  ctx.fill();

  // Forehead Mirror (明鏡)
  const mirGrad = ctx.createRadialGradient(-1, -11, 1, 0, -10, 5.5);
  mirGrad.addColorStop(0, "#ffffff");
  mirGrad.addColorStop(0.6, "#bae6fd");
  mirGrad.addColorStop(1, "#0284c7");
  ctx.fillStyle = mirGrad;
  ctx.beginPath();
  ctx.arc(0, -10, 4.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#fde047";
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // Expressive Blinking Lion Eyes + Fluffy White Eyebrows
  for (const dir of [-1, 1]) {
    const ex = dir * 9.5;
    const ey = -1;
    // White fluffy eyebrow
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(ex, ey - 7, 7, 3.2, dir * -0.22, 0, Math.PI * 2);
    ctx.fill();

    // Eye socket
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(ex, ey, 5.8, blink ? 1.4 : 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!blink) {
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(ex, ey + 0.5, 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(ex - 1.1, ey - 1.0, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Green & Gold Painted Snout + Happy Open Mouth
  ctx.fillStyle = "#10b981";
  ctx.strokeStyle = "#fde047";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(0, 6.5, 7.5, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#450a0a";
  ctx.beginPath();
  ctx.arc(0, 11.5, 9.5, 0, Math.PI);
  ctx.fill();
  // Cute white/gold lion teeth
  ctx.fillStyle = "#fef9c3";
  for (const tx of [-5.5, -1.8, 1.8, 5.5]) {
    ctx.fillRect(tx - 1.2, 11.5, 2.4, 3);
  }
  // Fluffy white chin beard
  ctx.fillStyle = "#ffffff";
  for (const bx of [-7, -2.5, 2.5, 7]) {
    ctx.beginPath();
    ctx.arc(bx, 20.5, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Draws a crisp Hong Kong Diamond Red Faichun (揮春) with gold foil calligraphy
 */
function drawLnyFaichun(ctx, x, y, scale, swayRad, charText = "福") {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(swayRad);
  ctx.scale(scale, scale);

  // Tiny gold hanging string
  ctx.strokeStyle = "#fde047";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(0, -24);
  ctx.stroke();

  // Crimson diamond paper
  ctx.save();
  ctx.rotate(Math.PI / 4);
  const paperGrad = ctx.createLinearGradient(-20, -20, 20, 20);
  paperGrad.addColorStop(0, "#ef4444");
  paperGrad.addColorStop(0.55, "#b91c1c");
  paperGrad.addColorStop(1, "#7f1d1d");
  ctx.fillStyle = paperGrad;
  ctx.shadowColor = "rgba(0,0,0,0.55)";
  ctx.shadowBlur = 10;
  ctx.fillRect(-19, -19, 38, 38);
  ctx.shadowBlur = 0;

  // Double gold foil border
  ctx.strokeStyle = "#fde047";
  ctx.lineWidth = 1.8;
  ctx.strokeRect(-17.5, -17.5, 35, 35);
  ctx.strokeStyle = "rgba(254, 240, 138, 0.55)";
  ctx.lineWidth = 0.9;
  ctx.strokeRect(-14, -14, 28, 28);
  ctx.restore();

  // Brushed Imperial Gold character
  ctx.font = '900 22px "Noto Sans TC", "PingFang HK", serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(69, 10, 10, 0.7)";
  ctx.fillText(charText, 1.2, 1.5);
  ctx.fillStyle = "#fef08a";
  ctx.fillText(charText, 0, 0);

  ctx.restore();
}

/**
 * Draws a glossy Crimson & Gold Foil Laisee (利是 / Red Packet)
 */
function drawLnyLaisee(ctx, x, y, scale, swayRad, shimmerPhase = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(swayRad);
  ctx.scale(scale, scale);

  // Packet body
  const grad = ctx.createLinearGradient(-15, -22, 15, 22);
  grad.addColorStop(0, "#ef4444");
  grad.addColorStop(0.5, "#dc2626");
  grad.addColorStop(1, "#991b1b");
  ctx.fillStyle = grad;
  ctx.shadowColor = "rgba(0,0,0,0.48)";
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.roundRect(-14, -20, 28, 40, 4);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Gold foil trim
  ctx.strokeStyle = "#fde047";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(-12, -18, 24, 36, 3);
  ctx.stroke();

  // Curved top envelope flap
  ctx.fillStyle = "#b91c1c";
  ctx.beginPath();
  ctx.moveTo(-14, -14);
  ctx.quadraticCurveTo(0, -2, 14, -14);
  ctx.lineTo(14, -20);
  ctx.lineTo(-14, -20);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#fbbf24";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-14, -14);
  ctx.quadraticCurveTo(0, -2, 14, -14);
  ctx.stroke();

  // Embossed Gold Medallion Coin Seal
  const sealGrad = ctx.createRadialGradient(-1.5, -6, 1, 0, -5, 7);
  sealGrad.addColorStop(0, "#fef9c3");
  sealGrad.addColorStop(0.6, "#facc15");
  sealGrad.addColorStop(1, "#b45309");
  ctx.fillStyle = sealGrad;
  ctx.beginPath();
  ctx.arc(0, -5, 6.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#991b1b";
  ctx.fillRect(-2.2, -7.2, 4.4, 4.4);

  // Subtle animated gold foil glint
  const glint = Math.max(0, Math.sin(shimmerPhase));
  if (glint > 0.2) {
    ctx.fillStyle = `rgba(255, 255, 255, ${(glint * 0.35).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(-6 + glint * 12, -10 + glint * 18, 3, 9, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function initChristmasSideHud() {
  const isXmas = isChristmasHudSeason();
  const isLny = !isXmas && isLunarNewYearHudSeason();
  if (!isXmas && !isLny) return { active: false, mode: "none" };

  let bgmCtrl = null;
  if (isXmas) {
    bgmCtrl = startSiteWideChristmasBgm({ volume: 0.2 });
  }
  if (document.getElementById("xmasSideHudLayer")) {
    return { active: true, mode: isXmas ? "xmas" : "lny", bgm: bgmCtrl };
  }

  ensureSeasonalHudStyles();
  const layer = document.createElement("div");
  layer.id = "xmasSideHudLayer";
  layer.className = "xmas-side-hud-layer";
  layer.setAttribute("aria-hidden", "true");
  layer.innerHTML = `
    <canvas id="xmasHudCanvas" class="xmas-hud-canvas"></canvas>
    ${isXmas ? `
      <button type="button" id="xmasBgmToggleBtn" class="xmas-bgm-pill" title="Toggle Christmas Theme (20% volume)">
        ${bgmCtrl?.isMuted() ? "🎄 BGM Off" : "🎄 Xmas BGM (20%)"}
      </button>
    ` : ""}
  `;
  document.body.appendChild(layer);

  if (isXmas && bgmCtrl) {
    const bgmBtn = layer.querySelector("#xmasBgmToggleBtn");
    bgmBtn?.addEventListener("click", () => {
      bgmCtrl.setMuted(!bgmCtrl.isMuted());
      if (bgmBtn) bgmBtn.textContent = bgmCtrl.isMuted() ? "🎄 BGM Off" : "🎄 Xmas BGM (20%)";
    });
    bgmCtrl.getPlayer?.()?.subscribe((st) => {
      if (bgmBtn) bgmBtn.textContent = st.muted ? "🎄 BGM Off" : "🎄 Xmas BGM (20%)";
    });
  }

  const cvs = layer.querySelector("#xmasHudCanvas");
  const ctx = cvs.getContext("2d");

  let W = window.innerWidth;
  let H = window.innerHeight;
  let garlandSprite = isXmas ? buildChristmasGarlandSprite(H - 110) : null;

  const BULB_COLORS = ["#ff1e42", "#00e676", "#ffffff", "#fde047", "#ff1e42", "#00e676"];
  const snowflakes = Array.from({ length: 52 }, (_, i) => ({
    side: i % 2 === 0 ? "left" : "right",
    xFrac: Math.random(),
    y: Math.random(),
    speed: 0.035 + Math.random() * 0.065,
    drift: Math.random() * Math.PI * 2,
    size: i % 3 === 0 ? 3.8 : 2.4,
    color: i % 5 === 0 ? "#fef08a" : "#ffffff"
  }));

  const lnyEmbers = Array.from({ length: 56 }, (_, i) => ({
    side: i % 2 === 0 ? "left" : "right",
    xFrac: Math.random(),
    y: Math.random(),
    speed: 0.03 + Math.random() * 0.055,
    drift: Math.random() * Math.PI * 2,
    size: i % 4 === 0 ? 4.2 : 2.5,
    kind: i % 5 === 0 ? "petal" : i % 3 === 0 ? "purple" : "gold"
  }));

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = window.innerWidth;
    H = window.innerHeight;
    cvs.width = Math.floor(W * dpr);
    cvs.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (isXmas) {
      garlandSprite = buildChristmasGarlandSprite(H - 110);
    }
  }
  resize();
  window.addEventListener("resize", resize);

  let lastTs = performance.now();
  function loop(ts) {
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    ctx.clearRect(0, 0, W, H);

    if (!document.body.classList.contains("fx-off")) {
      const t = ts / 1000;
      const showGarlands = W >= 1180;
      const sideBand = Math.min(108, Math.max(46, W * 0.085));

      if (isXmas) {
        // 1. AAA Evergreen Pine Garlands on left & right sides (wide screens)
        if (showGarlands && garlandSprite) {
          ctx.drawImage(garlandSprite, -6, 62);
          ctx.save();
          ctx.translate(W + 6, 62);
          ctx.scale(-1, 1);
          ctx.drawImage(garlandSprite, 0, 0);
          ctx.restore();
        }

        // 2. Volumetric flickering Christmas fairy bulbs
        const bulbCount = Math.max(9, Math.floor(H / 54));
        for (const side of [0, 1]) {
          for (let i = 0; i < bulbCount; i += 1) {
            const by = 44 + i * 52;
            const sway = Math.sin(by * 0.025 + side * 2) * 10;
            const bx = side === 0 ? (showGarlands ? 32 : 16) + sway : W - (showGarlands ? 32 : 16) - sway;
            const col = BULB_COLORS[(i + side * 2) % BULB_COLORS.length];
            const shimmer = 0.5 + 0.5 * (Math.sin(t * 3.6 + i * 1.15 + side) * 0.5 + 0.5);
            const flicker = Math.sin(t * 21.0 + i * 7.3) > 0.93 ? 0.38 : 1.0;
            const alpha = shimmer * flicker;

            ctx.save();
            ctx.globalCompositeOperation = "lighter";
            const halo = ctx.createRadialGradient(bx, by, 1, bx, by, 16);
            halo.addColorStop(0, col);
            halo.addColorStop(1, "rgba(0,0,0,0)");
            ctx.globalAlpha = alpha * 0.65;
            ctx.fillStyle = halo;
            ctx.beginPath();
            ctx.arc(bx, by, 16, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            ctx.fillStyle = col;
            ctx.globalAlpha = 0.75 + alpha * 0.25;
            ctx.beginPath();
            ctx.arc(bx, by, 3.6, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#ffffff";
            ctx.globalAlpha = alpha * 0.95;
            ctx.beginPath();
            ctx.arc(bx - 1, by - 1, 1.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // 3. Drifting winter snow crystals & warm sparkles
        snowflakes.forEach((sf) => {
          sf.y += sf.speed * dt;
          if (sf.y > 1.03) {
            sf.y = -0.02;
            sf.xFrac = Math.random();
          }
          const xBase = sf.side === "left" ? sf.xFrac * sideBand : W - sf.xFrac * sideBand;
          const px = xBase + Math.sin(t * 1.7 + sf.drift) * 10;
          const py = sf.y * H;
          ctx.fillStyle = sf.color;
          ctx.globalAlpha = 0.45 + 0.45 * (Math.sin(t * 3.1 + sf.drift) * 0.5 + 0.5);
          ctx.beginPath();
          ctx.arc(px, py, sf.size * 0.55, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.globalAlpha = 1;
      } else if (isLny) {
        // 1. Blooming Plum Blossom branches at upper corners
        if (showGarlands) {
          drawPlumBlossomCorner(ctx, 0, 74, false);
          drawPlumBlossomCorner(ctx, W, 74, true);
        }

        // 2. Swaying AAA Crimson & Imperial Gold Palace Lanterns
        const lanternScale = showGarlands ? 0.96 : 0.7;
        const lx = showGarlands ? 44 : 26;
        const rx = W - lx;
        const pulseA = 0.88 + 0.12 * Math.sin(t * 4.2) * (Math.sin(t * 17) > 0.94 ? 0.7 : 1);
        const pulseB = 0.88 + 0.12 * Math.sin(t * 3.7 + 1.8) * (Math.sin(t * 19 + 2) > 0.94 ? 0.7 : 1);

        drawLnyPalaceLantern(ctx, lx, 114, lanternScale, Math.sin(t * 1.35) * 0.065, pulseA);
        drawLnyPalaceLantern(ctx, rx, 114, lanternScale, Math.sin(t * 1.35 + 1.4) * 0.065, pulseB);

        // 3. Little Lion Dance Heads (醒獅頭), Diamond Faichuns (揮春) & Floating Laisees (利是)
        if (showGarlands) {
          // Diamond Faichuns below top lanterns
          drawLnyFaichun(ctx, lx - 2, 248, 0.92, Math.sin(t * 1.6 + 0.4) * 0.07, "福");
          drawLnyFaichun(ctx, rx + 2, 248, 0.92, Math.sin(t * 1.6 + 2.0) * 0.07, "吉");

          // Bouncing Little Lion Dance Heads
          if (H > 480) {
            drawLnyLionHead(ctx, lx + 2, 348, 0.92, t, 0);
            drawLnyLionHead(ctx, rx - 2, 348, 0.92, t, 1.5);
          }

          // Glossy Floating Laisees (Red Packets)
          if (H > 580) {
            drawLnyLaisee(ctx, lx - 4, 444 + Math.sin(t * 2.0) * 5, 0.95, -0.14 + Math.sin(t * 1.4) * 0.06, t * 2.4);
            drawLnyLaisee(ctx, rx + 4, 444 + Math.cos(t * 2.0) * 5, 0.95, 0.14 + Math.sin(t * 1.4 + 1.2) * 0.06, t * 2.4 + 1.8);
          }

          // Lower festive Faichuns & Laisee pair on tall screens
          if (H > 700) {
            drawLnyFaichun(ctx, lx, 540, 0.85, Math.sin(t * 1.4 + 1.1) * 0.06, "春");
            drawLnyFaichun(ctx, rx, 540, 0.85, Math.sin(t * 1.4 + 2.6) * 0.06, "旺");
          }
        } else {
          // Compact side lion heads & laisees on smaller screens
          drawLnyLionHead(ctx, lx, 250, 0.68, t, 0);
          drawLnyLionHead(ctx, rx, 250, 0.68, t, 1.5);
          drawLnyLaisee(ctx, lx, 336 + Math.sin(t * 2.1) * 4, 0.72, -0.1, t * 2.2);
          drawLnyLaisee(ctx, rx, 336 + Math.cos(t * 2.1) * 4, 0.72, 0.1, t * 2.2 + 1.5);
        }

        // 3. Rising Imperial Gold embers, Royal Purple sparkles & drifting Plum Petals
        lnyEmbers.forEach((em) => {
          if (em.kind === "petal") {
            em.y += em.speed * 0.85 * dt;
            if (em.y > 1.03) {
              em.y = -0.02;
              em.xFrac = Math.random();
            }
          } else {
            em.y -= em.speed * dt;
            if (em.y < -0.03) {
              em.y = 1.02;
              em.xFrac = Math.random();
            }
          }
          const xBase = em.side === "left" ? em.xFrac * sideBand : W - em.xFrac * sideBand;
          const px = xBase + Math.sin(t * 2.1 + em.drift) * 11;
          const py = em.y * H;
          const alpha = 0.45 + 0.5 * (Math.sin(t * 4.0 + em.drift) * 0.5 + 0.5);

          ctx.save();
          ctx.globalAlpha = alpha;
          if (em.kind === "petal") {
            ctx.translate(px, py);
            ctx.rotate(t * 1.2 + em.drift);
            ctx.fillStyle = "#f9a8d4";
            ctx.beginPath();
            ctx.ellipse(0, 0, em.size, em.size * 0.55, 0, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = em.kind === "purple" ? "#c084fc" : "#fde047";
            ctx.shadowColor = em.kind === "purple" ? "#a855f7" : "#f59e0b";
            ctx.shadowBlur = 8;
            ctx.beginPath();
            ctx.arc(px, py, em.size * 0.52, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        });
      }
    }

    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  return { active: true, mode: isXmas ? "xmas" : "lny", bgm: bgmCtrl };
}
