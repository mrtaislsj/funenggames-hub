// High-Production 32-Bit Panoramic Background Renderer
// Displays real 32-bit pixel-art raster PNG backgrounds (/hub/assets/backgrounds/<id>.png)
// with a live animated 32-bit ambient particle & display-pedestal overlay (snow, sakura petals,
// autumn leaves, fireflies, bubbles, diamond rain, neon sparks, and Emperor Mode fireworks!).

const W = 480;
const H = 270;
const ASSET_VER = "10";

const BG_PARTICLE_MODES = {
  bg_christmas_limited: "snow",
  bg_sakura_park: "sakura",
  bg_autumn_forest: "autumn",
  bg_meadow: "meadow",
  bg_slsj_school: "sunmotes",
  bg_classroom: "sunmotes",
  bg_sunset_hill: "fireflies",
  bg_seaside: "sparkles",
  bg_underwater_dome: "bubbles",
  bg_inside_uranus: "diamonds",
  bg_inside_saturn: "diamonds",
  bg_inside_jupiter: "sparks",
  bg_black_hole: "sparks",
  bg_multiverse_nebula: "stars",
  bg_neon_cyber_hk: "neon",
  bg_floating_skycity: "sparkles",
  bg_orbital_station: "stars",
  bg_moon_base: "stars"
};

const PARTICLES = Array.from({ length: 40 }, (_, i) => ({
  x: (i * 53 + 17) % W,
  y: (i * 37 + 11) % H,
  speed: 0.55 + (i % 5) * 0.28,
  phase: i * 9,
  size: i % 5 === 0 ? 3 : 2
}));

const _imgCache = new Map();

function getBackgroundImage(bgId) {
  const safeId = bgId || "bg_slsj_school";
  if (!_imgCache.has(safeId)) {
    const img = new Image();
    img.decoding = "async";
    img.src = `/hub/assets/backgrounds/${safeId}.png?v=${ASSET_VER}`;
    _imgCache.set(safeId, img);
  }
  return _imgCache.get(safeId);
}

function drawAmbientOverlay(ctx, bgId, tick, hasEmperorCrown) {
  const mode = BG_PARTICLE_MODES[bgId] || "sparkles";

  // Subtle grounded shadow pad under car, student, and subtle glass case on right
  ctx.fillStyle = "rgba(4, 8, 22, 0.28)";
  ctx.beginPath();
  ctx.ellipse(98, 234, 64, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(235, 240, 38, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Holographic Display Pedestal on right edge
  const px = 374, py = 218;
  ctx.fillStyle = "rgba(12, 18, 38, 0.78)";
  ctx.fillRect(px, py, 66, 18);
  ctx.fillStyle = hasEmperorCrown ? "#fde047" : "#38bdf8";
  ctx.fillRect(px, py, 66, 2);
  ctx.fillStyle = "rgba(186, 230, 253, 0.14)";
  ctx.fillRect(px + 5, py - 76, 56, 76);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.42)";
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 5.5, py - 75.5, 55, 75);
  ctx.fillStyle = "rgba(255, 255, 255, 0.15)";
  ctx.beginPath();
  ctx.moveTo(px + 10, py - 20);
  ctx.lineTo(px + 36, py - 72);
  ctx.lineTo(px + 44, py - 72);
  ctx.lineTo(px + 18, py - 20);
  ctx.closePath();
  ctx.fill();

  // Animated 32-bit ambient particles matching the environment!
  if (mode === "snow") {
    ctx.fillStyle = "#ffffff";
    for (const p of PARTICLES) {
      const x = Math.floor((p.x + Math.sin(tick * 0.1 + p.phase) * 10 + W) % W);
      const y = Math.floor((p.y + tick * p.speed * 1.45) % H);
      ctx.fillRect(x, y, p.size, p.size);
    }
  } else if (mode === "sakura") {
    for (const p of PARTICLES) {
      const x = Math.floor((p.x + tick * 1.15 + Math.sin(tick * 0.14 + p.phase) * 6) % W);
      const y = Math.floor((p.y + tick * p.speed * 1.1) % H);
      ctx.fillStyle = p.phase % 2 === 0 ? "#fbcfe8" : "#f472b6";
      ctx.fillRect(x, y, 3, 2);
    }
  } else if (mode === "autumn") {
    const cols = ["#ef4444", "#f97316", "#fbbf24", "#dc2626"];
    for (const p of PARTICLES.slice(0, 26)) {
      const x = Math.floor((p.x + tick * 0.95 + Math.sin(tick * 0.12 + p.phase) * 8) % W);
      const y = Math.floor((p.y + tick * p.speed * 1.1) % H);
      ctx.fillStyle = cols[p.phase % cols.length];
      ctx.fillRect(x, y, 3, 3);
    }
  } else if (mode === "meadow") {
    // Floating golden pollen & animated fluttering pixel butterflies!
    ctx.fillStyle = "rgba(254, 249, 195, 0.75)";
    for (const p of PARTICLES.slice(0, 16)) {
      const x = Math.floor((p.x + tick * 0.5) % W);
      const y = Math.floor((p.y + Math.sin(tick * 0.12 + p.phase) * 8 + H) % H);
      ctx.fillRect(x, y, 2, 2);
    }
    for (let b = 0; b < 3; b += 1) {
      const bx = Math.floor((tick * (1.2 + b * 0.35) + b * 160) % (W + 24) - 12);
      const by = Math.floor(135 + b * 24 + Math.sin(tick * 0.32 + b) * 12);
      const flap = tick % 4 < 2 ? 4 : 2;
      ctx.fillStyle = b === 0 ? "#fde047" : b === 1 ? "#f472b6" : "#38bdf8";
      ctx.fillRect(bx - flap, by, flap, 3);
      ctx.fillRect(bx + 1, by, flap, 3);
    }
  } else if (mode === "fireflies") {
    for (const p of PARTICLES.slice(0, 22)) {
      const x = Math.floor((p.x + Math.sin(tick * 0.1 + p.phase) * 14 + W) % W);
      const y = Math.floor(110 + ((p.y + Math.cos(tick * 0.08 + p.phase) * 10) % 130));
      ctx.fillStyle = (tick + p.phase) % 10 < 5 ? "#fde047" : "#fb923c";
      ctx.fillRect(x, y, 2, 2);
    }
  } else if (mode === "bubbles") {
    ctx.fillStyle = "rgba(224, 242, 254, 0.72)";
    for (const p of PARTICLES.slice(0, 24)) {
      const x = Math.floor((p.x + Math.sin(tick * 0.12 + p.phase) * 5 + W) % W);
      const y = Math.floor(H - ((p.y + tick * p.speed * 1.35) % H));
      ctx.fillRect(x, y, p.size, p.size);
    }
  } else if (mode === "diamonds") {
    for (const p of PARTICLES.slice(0, 28)) {
      const x = Math.floor((p.x + tick * 0.45) % W);
      const y = Math.floor((p.y + tick * p.speed * 2.0) % H);
      ctx.fillStyle = (tick + p.phase) % 6 < 3 ? "#ffffff" : "#67e8f9";
      ctx.fillRect(x, y - 2, 2, 5);
      ctx.fillRect(x - 1, y, 4, 2);
    }
  } else if (mode === "neon" || mode === "sparks") {
    for (const p of PARTICLES.slice(0, 20)) {
      const x = Math.floor((p.x + tick * (mode === "neon" ? 2.4 : 0.8)) % W);
      const y = Math.floor((p.y + Math.sin(tick * 0.15 + p.phase) * 6 + H) % H);
      ctx.fillStyle = p.phase % 2 === 0 ? "#00f0ff" : mode === "neon" ? "#ff2a85" : "#fde047";
      ctx.fillRect(x, y, mode === "neon" ? 6 : 2, 2);
    }
  } else {
    // Twinkling sunlit dust motes / stars
    for (const p of PARTICLES.slice(0, 18)) {
      if ((tick + p.phase) % 16 >= 10) continue;
      ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
      ctx.fillRect(p.x, p.y, 2, 2);
    }
  }

  // Emperor Mode Fireworks above ANY background!
  if (hasEmperorCrown) {
    const bursts = [
      { bx: 112, by: 48, col: "#fde047", off: 0 },
      { bx: 245, by: 38, col: "#00f0ff", off: 10 },
      { bx: 370, by: 52, col: "#ff2a85", off: 20 }
    ];
    for (const b of bursts) {
      const f = (tick + b.off) % 30;
      if (f < 18) {
        const r = f * 1.9;
        for (let a = 0; a < 10; a += 1) {
          const ang = (a / 10) * Math.PI * 2;
          ctx.fillStyle = f % 2 === 0 ? "#ffffff" : b.col;
          ctx.fillRect(Math.round(b.bx + Math.cos(ang) * r), Math.round(b.by + Math.sin(ang) * r), 3, 3);
        }
      }
    }
  }
}

/**
 * Live 32-bit animated panoramic canvas rendering the real 32-bit raster PNG background
 * plus crisp ambient particle animations on top!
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
  const INTERVAL = 90;

  function renderNow() {
    ctx.clearRect(0, 0, W, H);
    const img = getBackgroundImage(state.backgroundId);
    if (img.complete && img.naturalWidth > 0) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, 0, 0, W, H);
    } else {
      ctx.fillStyle = "#080d22";
      ctx.fillRect(0, 0, W, H);
      img.onload = () => renderNow();
    }
    drawAmbientOverlay(ctx, state.backgroundId, state.tick, state.hasEmperorCrown);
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

/**
 * Returns a direct crisp 32-bit raster PNG thumbnail for the Backgrounds Shop card.
 */
export function renderBackgroundThumbnail(bgId, name = "") {
  const safeId = String(bgId || "bg_slsj_school").replace(/[^a-z0-9_]/gi, "");
  const safeAlt = String(name || safeId).replace(/"/g, "&quot;");
  return `<img class="bg-thumb-img" src="/hub/assets/backgrounds/${safeId}.png?v=${ASSET_VER}" alt="${safeAlt}" loading="lazy" decoding="async" />`;
}
