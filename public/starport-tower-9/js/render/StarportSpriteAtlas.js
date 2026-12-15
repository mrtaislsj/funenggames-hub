// StarportSpriteAtlas.js - Procedural 32-Bit Pixel-Art & HD-2D Sprite Renderer
// Strict Zero-SVG, Zero-Emoji module (100% HTML5 Canvas 2D)

export function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function drawTowerCrest(canvas) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Deep orbital badge frame
  px(ctx, 2, 2, w - 4, h - 4, "#071326");
  px(ctx, 4, 4, w - 8, h - 8, "#0d2240");
  ctx.strokeStyle = "#22d3ee";
  ctx.lineWidth = 2;
  ctx.strokeRect(3, 3, w - 6, h - 6);

  // Golden corner rivets
  for (const [rx, ry] of [
    [5, 5],
    [w - 8, 5],
    [5, h - 8],
    [w - 8, h - 8]
  ]) {
    px(ctx, rx, ry, 3, 3, "#fbbf24");
  }

  // Horizon planet arc & orbital ring
  px(ctx, 7, 30, 30, 7, "#1d4ed8");
  px(ctx, 10, 28, 24, 3, "#38bdf8");
  px(ctx, 6, 25, 32, 2, "rgba(251, 191, 36, 0.85)");

  // Tower 9 Spire silhouette + glowing ATC observation deck
  px(ctx, 19, 13, 6, 22, "#64748b");
  px(ctx, 20, 13, 4, 22, "#94a3b8");
  px(ctx, 13, 14, 18, 6, "#1e293b");
  px(ctx, 14, 15, 16, 4, "#22d3ee");
  px(ctx, 16, 16, 4, 2, "#ecfeff");

  // Spire antenna & beacon
  px(ctx, 21, 7, 2, 6, "#cbd5e1");
  px(ctx, 20, 5, 4, 3, "#f43f5e");
  px(ctx, 21, 6, 2, 1, "#ffe4e6");
}

export function drawPromotionStripes(canvas, stripes = 1) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Epaulette plate
  px(ctx, 1, 1, w - 2, h - 2, "#091529");
  ctx.strokeStyle = "#334155";
  ctx.lineWidth = 1;
  ctx.strokeRect(1.5, 1.5, w - 3, h - 3);

  const count = Math.max(1, Math.min(5, Number(stripes) || 1));
  const barW = 10;
  const gap = 3;
  const startX = 6;

  for (let i = 0; i < 5; i++) {
    const bx = startX + i * (barW + gap);
    const active = i < count;
    if (active) {
      // 32-bit shaded golden-cyan chevron stripe
      px(ctx, bx, 5, barW, h - 10, "#b45309");
      px(ctx, bx + 1, 5, barW - 2, h - 11, "#fbbf24");
      px(ctx, bx + 2, 6, barW - 4, 3, "#fef3c7");
      px(ctx, bx + 2, h - 9, barW - 4, 2, "#22d3ee");
    } else {
      px(ctx, bx, 6, barW, h - 12, "#1e293b");
      px(ctx, bx + 1, 7, barW - 2, h - 14, "#0f172a");
    }
  }
}

export function createPixelIconCanvas(kind, size = 20) {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  c.className = "pixel-icon";
  c.setAttribute("aria-hidden", "true");
  drawPixelIcon(c, kind);
  return c;
}

export function mountPixelIcon(slotEl, kind, size = 20) {
  if (!slotEl) return;
  slotEl.innerHTML = "";
  const c = createPixelIconCanvas(kind, size);
  if (c) slotEl.appendChild(c);
}

export function drawPixelIcon(canvas, kind) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  const s = canvas.width;
  ctx.clearRect(0, 0, s, s);

  if (kind === "congestion") {
    // Radar warning wave bars
    px(ctx, 2, 12, 3, 6, "#38bdf8");
    px(ctx, 6, 9, 3, 9, "#fbbf24");
    px(ctx, 10, 6, 3, 12, "#f97316");
    px(ctx, 14, 3, 4, 15, "#ef4444");
    px(ctx, 15, 4, 2, 3, "#fecaca");
  } else if (kind === "safety") {
    // 32-bit orbital shield emblem
    px(ctx, 4, 2, 12, 12, "#059669");
    px(ctx, 6, 14, 8, 3, "#059669");
    px(ctx, 8, 17, 4, 2, "#047857");
    px(ctx, 5, 3, 10, 10, "#10b981");
    px(ctx, 9, 5, 2, 7, "#ecfdf5");
    px(ctx, 7, 7, 6, 2, "#ecfdf5");
  } else if (kind === "credits") {
    // Golden starport credit chip
    px(ctx, 3, 4, 14, 12, "#b45309");
    px(ctx, 4, 5, 12, 10, "#fbbf24");
    px(ctx, 6, 7, 8, 6, "#fef3c7");
    px(ctx, 8, 8, 4, 4, "#d97706");
  } else if (kind === "lock") {
    // Heavy crimson comms switch lock
    px(ctx, 6, 3, 8, 6, "#94a3b8");
    px(ctx, 8, 5, 4, 4, "#091326");
    px(ctx, 4, 9, 12, 9, "#dc2626");
    px(ctx, 5, 10, 10, 7, "#ef4444");
    px(ctx, 9, 12, 2, 3, "#fee2e2");
  } else if (kind === "unlock") {
    // Open emerald comms switch
    px(ctx, 10, 2, 6, 6, "#34d399");
    px(ctx, 12, 4, 2, 4, "#091326");
    px(ctx, 4, 9, 12, 9, "#059669");
    px(ctx, 5, 10, 10, 7, "#10b981");
    px(ctx, 8, 12, 4, 3, "#ecfdf5");
  } else if (kind === "ping") {
    // Cyan radar target crosshair
    px(ctx, 4, 4, 12, 12, "#0891b2");
    px(ctx, 6, 6, 8, 8, "#0f172a");
    px(ctx, 8, 8, 4, 4, "#22d3ee");
    px(ctx, 9, 1, 2, 18, "#67e8f9");
    px(ctx, 1, 9, 18, 2, "#67e8f9");
  } else if (kind === "filter") {
    // Amber vector filter prism
    px(ctx, 2, 3, 16, 3, "#f59e0b");
    px(ctx, 5, 6, 10, 4, "#fbbf24");
    px(ctx, 8, 10, 4, 7, "#fde68a");
  } else {
    // Default tech module chip
    px(ctx, 3, 3, 14, 14, "#0284c7");
    px(ctx, 5, 5, 10, 10, "#38bdf8");
    px(ctx, 8, 8, 4, 4, "#e0f2fe");
  }
}

/**
 * Draws a rich 32-bit pixel-art spacecraft centered at (cx, cy)
 */
export function drawSpacecraft32(ctx, cx, cy, {
  shipClass = "HAULER",
  scale = 2,
  thrustPhase = 0,
  bankAngle = 0,
  diverting = false,
  landed = false,
  quarantined = false,
  highlightOpen = false
} = {}) {
  ctx.save();
  ctx.translate(Math.round(cx), Math.round(cy));
  if (bankAngle) ctx.rotate(bankAngle);
  ctx.scale(scale, scale);

  const pulse = 0.5 + 0.5 * Math.sin(thrustPhase * 7);
  const plumeLen = landed ? 2 : diverting ? 16 + pulse * 8 : 8 + pulse * 5;

  // Engine plasma exhaust (left side trailing, ship faces right toward bay pad or nose-in)
  if (!landed) {
    const outerColor = diverting ? "rgba(249, 115, 22, 0.85)" : "rgba(34, 211, 238, 0.8)";
    const coreColor = diverting ? "#fef08a" : "#ecfeff";
    px(ctx, -24 - plumeLen, -6, plumeLen, 4, outerColor);
    px(ctx, -24 - plumeLen * 0.6, -5, plumeLen * 0.6, 2, coreColor);
    px(ctx, -24 - plumeLen, 3, plumeLen, 4, outerColor);
    px(ctx, -24 - plumeLen * 0.6, 4, plumeLen * 0.6, 2, coreColor);
  }

  if (shipClass === "HAULER") {
    // Heavy Dual-Pod Orbital Cargo Freighter
    px(ctx, -24, -8, 6, 16, "#334155"); // engine block
    px(ctx, -18, -10, 32, 20, "#475569"); // main cargo spine
    px(ctx, -16, -8, 28, 7, "#64748b"); // upper bevel
    // 32-bit shaded cargo containers (amber & cyan pods)
    px(ctx, -14, -7, 8, 5, "#d97706");
    px(ctx, -13, -6, 6, 2, "#fbbf24");
    px(ctx, -4, -7, 8, 5, "#0284c7");
    px(ctx, -3, -6, 6, 2, "#38bdf8");
    px(ctx, -14, 2, 8, 5, "#059669");
    px(ctx, -4, 2, 8, 5, "#d97706");
    // Forward command bridge
    px(ctx, 14, -6, 10, 12, "#94a3b8");
    px(ctx, 18, -4, 6, 8, "#38bdf8");
    px(ctx, 20, -3, 3, 3, "#e0f2fe");
  } else if (shipClass === "CORVETTE") {
    // Sleek Smuggler / Customs Interceptor
    px(ctx, -23, -11, 16, 22, "#312e81"); // swept delta wings
    px(ctx, -19, -8, 30, 16, "#4f46e5");
    px(ctx, -14, -5, 34, 10, "#818cf8");
    px(ctx, -8, -3, 28, 6, "#c7d2fe");
    // Forward needle nose & tinted canopy
    px(ctx, 20, -2, 8, 4, "#e0e7ff");
    px(ctx, 8, -3, 9, 5, "#fb7185");
    px(ctx, 10, -2, 4, 2, "#ffe4e6");
  } else if (shipClass === "TANKER") {
    // Armored Solar-Shield Tanker
    px(ctx, -22, -7, 8, 14, "#475569");
    px(ctx, -14, -9, 26, 18, "#78350f");
    // Spherical pressurized fuel cells
    px(ctx, -12, -8, 10, 7, "#f59e0b");
    px(ctx, -10, -7, 6, 3, "#fef3c7");
    px(ctx, 0, -8, 10, 7, "#f59e0b");
    px(ctx, 2, -7, 6, 3, "#fef3c7");
    px(ctx, -12, 1, 10, 7, "#d97706");
    px(ctx, 0, 1, 10, 7, "#d97706");
    // Heat-shield prow
    px(ctx, 12, -7, 11, 14, "#cbd5e1");
    px(ctx, 17, -4, 6, 8, "#22d3ee");
  } else {
    // SHUTTLE: Gleaming White-Cyan Beach Party Cruiser
    px(ctx, -22, -9, 14, 18, "#0284c7");
    px(ctx, -18, -6, 36, 12, "#e2e8f0");
    px(ctx, -15, -5, 32, 5, "#ffffff");
    px(ctx, -12, 1, 28, 4, "#94a3b8");
    // Panoramic passenger windows
    for (let wx = -10; wx <= 6; wx += 5) {
      px(ctx, wx, -3, 3, 3, "#22d3ee");
    }
    px(ctx, 14, -4, 9, 8, "#38bdf8");
    px(ctx, 17, -3, 4, 3, "#ecfeff");
  }

  // Blinking port/starboard nav strobes
  if (Math.sin(thrustPhase * 5) > 0) {
    px(ctx, -16, -11, 2, 2, "#ef4444");
    px(ctx, -16, 9, 2, 2, "#10b981");
  }

  // Status aura ring around hull
  if (quarantined) {
    ctx.strokeStyle = "rgba(251, 191, 36, 0.92)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-26, -13, 55, 26);
  } else if (highlightOpen) {
    ctx.strokeStyle = "rgba(52, 211, 153, 0.78)";
    ctx.lineWidth = 1;
    ctx.strokeRect(-26, -13, 55, 26);
  }

  ctx.restore();
}
