// Big Wide 16-Bit Panoramic Showroom Scene Renderer
// Renders a crisp 320x150 pixel-art animated backdrop (Hong Kong Neon Harbour, Sunset Arcade, or Galaxy Deck)
// with spotlights, perspective showroom floor, garage turntable, glass display pedestal, and fireworks!

const SCENE_W = 320;
const SCENE_H = 150;

const THEMES = {
  harbour: {
    label: "🌆 Neon Harbour",
    sky: ["#070b22", "#0f1742", "#1e1b5c", "#3b1d6e", "#6b2378"],
    floorBase: "#0c132d",
    floorTile: "#132048",
    neonA: "#00f0ff",
    neonB: "#ff2a85",
    water: "#0a1638"
  },
  sunset: {
    label: "🌅 Sunset Terrace",
    sky: ["#1a103d", "#4c1d57", "#9d265a", "#e15b4b", "#fbbf24"],
    floorBase: "#1a112b",
    floorTile: "#281940",
    neonA: "#fde047",
    neonB: "#ff2a85",
    water: "#2d1438"
  },
  galaxy: {
    label: "🌌 Galaxy Deck",
    sky: ["#030510", "#070b24", "#0e133b", "#1b144d", "#2c165c"],
    floorBase: "#070c1f",
    floorTile: "#101a3d",
    neonA: "#38bdf8",
    neonB: "#c084fc",
    water: "#05091a"
  }
};

export const SCENE_THEME_LIST = Object.entries(THEMES).map(([id, t]) => ({ id, label: t.label }));

// Pre-seeded deterministic stars
const STARS = Array.from({ length: 46 }, (_, i) => ({
  x: (i * 53 + 17) % SCENE_W,
  y: (i * 29 + 7) % 58,
  phase: i * 7,
  big: i % 9 === 0
}));

// Hong Kong Skyline buildings (x, width, height, style)
const BUILDINGS = [
  { x: 6, w: 14, h: 34, style: "box" },
  { x: 22, w: 18, h: 48, style: "ifc" },
  { x: 43, w: 12, h: 28, style: "box" },
  { x: 58, w: 16, h: 42, style: "spire" },
  { x: 78, w: 20, h: 54, style: "boc" }, // Bank of China triangles!
  { x: 102, w: 15, h: 35, style: "box" },
  { x: 120, w: 18, h: 44, style: "spire" },
  { x: 142, w: 14, h: 30, style: "box" },
  { x: 162, w: 22, h: 52, style: "ifc" },
  { x: 188, w: 14, h: 36, style: "box" },
  { x: 206, w: 18, h: 46, style: "boc" },
  { x: 228, w: 14, h: 32, style: "box" },
  { x: 246, w: 20, h: 49, style: "spire" },
  { x: 270, w: 16, h: 38, style: "box" },
  { x: 290, w: 22, h: 44, style: "ifc" }
];

function drawPanoramaFrame(ctx, { themeId = "harbour", hasEmperorCrown = false, tick = 0 }) {
  const theme = THEMES[themeId] || THEMES.harbour;
  const horizonY = 82;

  // 1. Banded 16-bit pixel sky
  const bandH = Math.ceil(horizonY / theme.sky.length);
  theme.sky.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(0, i * bandH, SCENE_W, bandH + 1);
  });

  // 2. Twinkling pixel stars
  for (const s of STARS) {
    const bright = (tick + s.phase) % 24 < 16;
    if (!bright) continue;
    ctx.fillStyle = s.big ? "#fef08a" : "#e0f2fe";
    ctx.fillRect(s.x, s.y, 1, 1);
    if (s.big && (tick + s.phase) % 24 < 8) {
      ctx.fillStyle = "rgba(254, 240, 138, 0.5)";
      ctx.fillRect(s.x - 1, s.y, 3, 1);
      ctx.fillRect(s.x, s.y - 1, 1, 3);
    }
  }

  // 3. Crescent Moon or Ringed Planet (Galaxy)
  if (themeId === "galaxy") {
    // Ringed Saturn planet
    ctx.fillStyle = "#a855f7";
    ctx.fillRect(256, 22, 16, 16);
    ctx.fillStyle = "#c084fc";
    ctx.fillRect(258, 24, 10, 10);
    ctx.fillStyle = "#fde047";
    ctx.fillRect(249, 29, 30, 2);
    ctx.fillRect(251, 31, 26, 1);
  } else {
    // Glowing pixel moon / sun
    const mx = 266, my = 20;
    ctx.fillStyle = themeId === "sunset" ? "#fde047" : "#fef9c3";
    ctx.fillRect(mx, my, 12, 12);
    ctx.fillRect(mx - 1, my + 2, 14, 8);
    ctx.fillRect(mx + 2, my - 1, 8, 14);
    if (themeId !== "sunset") {
      ctx.fillStyle = theme.sky[1];
      ctx.fillRect(mx + 5, my, 8, 9);
    }
  }

  // 4. Drifting 16-bit pixel clouds
  const cloudShift = Math.floor(tick * 0.25);
  const cloudColor = themeId === "sunset" ? "rgba(253, 186, 116, 0.32)" : "rgba(147, 197, 253, 0.16)";
  ctx.fillStyle = cloudColor;
  for (let c = 0; c < 4; c++) {
    const cx = ((c * 92 + cloudShift) % (SCENE_W + 48)) - 32;
    const cy = 26 + (c % 2) * 14;
    ctx.fillRect(cx, cy, 28, 4);
    ctx.fillRect(cx + 5, cy - 3, 16, 4);
  }

  // 5. Emperor Mode Pixel Fireworks in the Sky!
  if (hasEmperorCrown) {
    const bursts = [
      { bx: 68, by: 28, col: "#fde047", offset: 0 },
      { bx: 158, by: 22, col: "#00f0ff", offset: 11 },
      { bx: 232, by: 30, col: "#ff2a85", offset: 21 }
    ];
    for (const b of bursts) {
      const f = (tick + b.offset) % 30;
      if (f < 16) {
        const r = f * 1.1;
        for (let a = 0; a < 8; a++) {
          const ang = (a / 8) * Math.PI * 2;
          const fx = Math.round(b.bx + Math.cos(ang) * r);
          const fy = Math.round(b.by + Math.sin(ang) * r);
          ctx.fillStyle = f % 2 === 0 ? "#ffffff" : b.col;
          ctx.fillRect(fx, fy, 2, 2);
        }
      }
    }
  }

  // 6. Distant Skyline Silhouette (Harbour / Sunset) or Asteroid Belt (Galaxy)
  if (themeId !== "galaxy") {
    for (const b of BUILDINGS) {
      const topY = horizonY - b.h;
      ctx.fillStyle = "#0b1129";
      ctx.fillRect(b.x, topY, b.w, b.h);
      // Edge rim light
      ctx.fillStyle = theme.neonA;
      ctx.globalAlpha = 0.25;
      ctx.fillRect(b.x, topY, 1, b.h);
      ctx.globalAlpha = 1;

      if (b.style === "spire") {
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(b.x + Math.floor(b.w / 2), topY - 8, 2, 8);
        ctx.fillStyle = tick % 16 < 8 ? "#ff2a85" : "#fde047";
        ctx.fillRect(b.x + Math.floor(b.w / 2), topY - 9, 2, 2);
      }
      if (b.style === "boc") {
        // Iconic diagonal neon cross braces
        ctx.fillStyle = "#38bdf8";
        for (let d = 0; d < b.w; d += 3) {
          ctx.fillRect(b.x + d, topY + d + 4, 2, 1);
          ctx.fillRect(b.x + b.w - d - 2, topY + d + 4, 2, 1);
        }
      }
      // Lit pixel windows
      for (let wy = topY + 4; wy < horizonY - 4; wy += 5) {
        for (let wx = b.x + 3; wx < b.x + b.w - 3; wx += 4) {
          if ((wx * 7 + wy * 13) % 5 !== 0) {
            ctx.fillStyle = (wx + wy) % 3 === 0 ? "#fef08a" : "#7dd3fc";
            ctx.fillRect(wx, wy, 2, 2);
          }
        }
      }
    }
  }

  // 7. Harbour Water / Horizon Strip + Shimmering Reflections
  ctx.fillStyle = theme.water;
  ctx.fillRect(0, horizonY, SCENE_W, 12);
  for (let i = 0; i < 18; i++) {
    const rx = (i * 19 + (tick % 6)) % SCENE_W;
    const ry = horizonY + 2 + (i % 4) * 2;
    ctx.fillStyle = i % 2 === 0 ? theme.neonA : theme.neonB;
    ctx.globalAlpha = 0.35;
    ctx.fillRect(rx, ry, 6 + (i % 5), 1);
  }
  ctx.globalAlpha = 1;

  // 8. Panoramic Showroom Glass Railing & Curb
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(0, 92, SCENE_W, 3);
  ctx.fillStyle = theme.neonA;
  ctx.fillRect(0, 94, SCENE_W, 1);

  // 9. Perspective 16-Bit Showroom Floor (y: 95..150)
  ctx.fillStyle = theme.floorBase;
  ctx.fillRect(0, 95, SCENE_W, SCENE_H - 95);

  // Perspective horizontal floor grid lines
  const hLines = [99, 105, 113, 123, 136];
  ctx.fillStyle = theme.floorTile;
  for (const ly of hLines) {
    ctx.fillRect(0, ly, SCENE_W, 1);
  }
  // Subtle vertical perspective rays from center vanishing point
  ctx.strokeStyle = theme.floorTile;
  ctx.lineWidth = 1;
  for (let i = -8; i <= 8; i++) {
    ctx.beginPath();
    ctx.moveTo(160 + i * 22, 95);
    ctx.lineTo(160 + i * 54, SCENE_H);
    ctx.stroke();
  }

  // 10. Garage Turntable Pad (Left: centered around x=66, y=126)
  ctx.fillStyle = "rgba(0, 240, 255, 0.16)";
  ctx.fillRect(24, 118, 86, 18);
  ctx.fillStyle = "#081226";
  ctx.fillRect(28, 120, 78, 14);
  ctx.fillStyle = hasEmperorCrown ? "#fde047" : theme.neonA;
  ctx.fillRect(28, 120, 78, 1);
  ctx.fillRect(28, 133, 78, 1);
  // Animated rotating tick lights on garage pad
  const padLightX = 32 + ((tick * 3) % 70);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(padLightX, 133, 5, 1);

  // 11. Center Student Spotlight Stage (x=156, y=132)
  ctx.fillStyle = hasEmperorCrown ? "rgba(251, 191, 36, 0.22)" : "rgba(255, 42, 133, 0.18)";
  ctx.fillRect(128, 126, 56, 14);
  ctx.fillStyle = hasEmperorCrown ? "#fbbf24" : theme.neonB;
  ctx.fillRect(132, 139, 48, 1);

  // 12. Right Holographic Glass Display Pedestal (x=270, y=126)
  // Base plinth
  ctx.fillStyle = "#1e1b4b";
  ctx.fillRect(246, 122, 48, 14);
  ctx.fillStyle = "#312e81";
  ctx.fillRect(248, 123, 44, 11);
  ctx.fillStyle = "#c084fc";
  ctx.fillRect(246, 122, 48, 2);
  // Glass case frame rising behind the display item
  ctx.fillStyle = "rgba(192, 132, 252, 0.14)";
  ctx.fillRect(250, 76, 40, 46);
  ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
  ctx.fillRect(250, 76, 1, 46);
  ctx.fillRect(289, 76, 1, 46);
  ctx.fillRect(250, 76, 40, 1);
  // Diagonal glass shine streak
  ctx.fillStyle = "rgba(255, 255, 255, 0.18)";
  for (let g = 0; g < 18; g++) {
    ctx.fillRect(256 + g, 96 - g, 2, 1);
  }

  // 13. Overhead Steel Ceiling Truss & Volumetric Spotlights
  ctx.fillStyle = "#090e21";
  ctx.fillRect(0, 0, SCENE_W, 8);
  ctx.fillStyle = "#1e293b";
  for (let tx = 4; tx < SCENE_W; tx += 16) {
    ctx.fillRect(tx, 2, 10, 4);
  }
  // 3 Overhead Spotlight Fixtures + Soft Cones
  const lights = [
    { lx: 66, col: "rgba(0, 240, 255, 0.08)", lamp: "#00f0ff" },
    { lx: 156, col: hasEmperorCrown ? "rgba(253, 224, 71, 0.12)" : "rgba(255, 42, 133, 0.09)", lamp: hasEmperorCrown ? "#fde047" : "#ff2a85" },
    { lx: 270, col: "rgba(192, 132, 252, 0.1)", lamp: "#c084fc" }
  ];
  for (const l of lights) {
    ctx.fillStyle = l.lamp;
    ctx.fillRect(l.lx - 4, 7, 8, 2);
    ctx.fillStyle = l.col;
    ctx.beginPath();
    ctx.moveTo(l.lx - 4, 9);
    ctx.lineTo(l.lx + 4, 9);
    ctx.lineTo(l.lx + 36, 134);
    ctx.lineTo(l.lx - 36, 134);
    ctx.closePath();
    ctx.fill();
  }

  // 14. Ambient Floating Light Motes
  for (let m = 0; m < 10; m++) {
    const mx = (m * 37 + Math.floor(tick * 0.4)) % SCENE_W;
    const my = 40 + ((m * 23 + tick) % 90);
    ctx.fillStyle = m % 2 === 0 ? "rgba(255,255,255,0.45)" : "rgba(0,240,255,0.45)";
    ctx.fillRect(mx, my, 1, 1);
  }
}

/**
 * Creates a live animated 16-bit panoramic background canvas element.
 */
export function createPanoramaCanvas({ themeId = "harbour", hasEmperorCrown = false } = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = SCENE_W;
  canvas.height = SCENE_H;
  canvas.className = "panorama-bg-canvas";
  canvas.setAttribute("aria-hidden", "true");

  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  const state = {
    themeId,
    hasEmperorCrown: Boolean(hasEmperorCrown),
    tick: 0
  };

  let lastMs = 0;
  const INTERVAL = 110;

  function renderNow() {
    drawPanoramaFrame(ctx, state);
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
    setTheme(nextTheme) {
      state.themeId = nextTheme;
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
