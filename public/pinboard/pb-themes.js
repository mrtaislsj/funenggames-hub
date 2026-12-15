// 14 Curated Static & Live-Animated 5-Layer Canvas Board Environments for Class Pinboard
// Caches procedural offscreen surface textures for locked 60-120 FPS performance on iPads.
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this module.

export const PINBOARD_THEME_CATALOG = Object.freeze([
  // 7 Static Studio & Classroom Surfaces
  {
    id: "cork_studio",
    label: "Warm Oak & Woven Corkboard",
    category: "static",
    darkUi: false,
    accent: "#f59e0b",
    moteColor: "rgba(255, 243, 214, 0.30)",
    dustColor: "rgba(214, 168, 112, 0.72)",
    swatch: ["#78350f", "#c2854c", "#f59e0b"]
  },
  {
    id: "chalkboard_classic",
    label: "Emerald Classroom Chalkboard",
    category: "static",
    darkUi: true,
    accent: "#34d399",
    moteColor: "rgba(241, 245, 249, 0.28)",
    dustColor: "rgba(241, 245, 249, 0.75)",
    swatch: ["#0f291e", "#1e4735", "#d97706"]
  },
  {
    id: "linen_gallery",
    label: "Museum Warm Linen Wall",
    category: "static",
    darkUi: false,
    accent: "#d97706",
    moteColor: "rgba(255, 250, 240, 0.28)",
    dustColor: "rgba(226, 214, 195, 0.72)",
    swatch: ["#b8ab96", "#dfd6c7", "#f59e0b"]
  },
  {
    id: "pastel_grid",
    label: "Soft Dot-Grid Bullet Journal",
    category: "static",
    darkUi: false,
    accent: "#fb7185",
    moteColor: "rgba(251, 113, 133, 0.18)",
    dustColor: "rgba(226, 232, 240, 0.75)",
    swatch: ["#e7e5e4", "#fafaf7", "#fb7185"]
  },
  {
    id: "blueprint_draft",
    label: "Architect Blueprint Wall",
    category: "static",
    darkUi: true,
    accent: "#38bdf8",
    moteColor: "rgba(186, 230, 253, 0.25)",
    dustColor: "rgba(125, 211, 252, 0.65)",
    swatch: ["#0b2545", "#134074", "#38bdf8"]
  },
  {
    id: "terracotta_plaster",
    label: "Mediterranean Sunlit Plaster",
    category: "static",
    darkUi: false,
    accent: "#ea580c",
    moteColor: "rgba(255, 237, 213, 0.34)",
    dustColor: "rgba(234, 179, 138, 0.72)",
    swatch: ["#9a4a2a", "#d98a63", "#fed7aa"]
  },
  {
    id: "pegboard_workshop",
    label: "Brushed Birch Pegboard",
    category: "static",
    darkUi: false,
    accent: "#0284c7",
    moteColor: "rgba(254, 243, 199, 0.28)",
    dustColor: "rgba(214, 190, 152, 0.74)",
    swatch: ["#a17c52", "#dfc49b", "#38bdf8"]
  },

  // 7 Live-Animated 2D/2.5D Canvas Environments
  {
    id: "anim_starlight",
    label: "Starlit Observatory Dome",
    category: "animated",
    darkUi: true,
    accent: "#818cf8",
    moteColor: "rgba(199, 210, 254, 0.42)",
    dustColor: "rgba(165, 180, 252, 0.68)",
    swatch: ["#090d24", "#1e1b4b", "#818cf8"]
  },
  {
    id: "anim_sakura",
    label: "Kyoto Sakura Breeze",
    category: "animated",
    darkUi: false,
    accent: "#f472b6",
    moteColor: "rgba(251, 207, 232, 0.35)",
    dustColor: "rgba(251, 207, 232, 0.78)",
    swatch: ["#4c1d4b", "#f472b6", "#fde68a"]
  },
  {
    id: "anim_rainy_cafe",
    label: "Rainy Harbor Window",
    category: "animated",
    darkUi: true,
    accent: "#fbbf24",
    moteColor: "rgba(253, 230, 138, 0.25)",
    dustColor: "rgba(148, 163, 184, 0.68)",
    swatch: ["#0f172a", "#1e293b", "#fbbf24"]
  },
  {
    id: "anim_synthwave",
    label: "Sunset Synthwave Horizon",
    category: "animated",
    darkUi: true,
    accent: "#e879f9",
    moteColor: "rgba(232, 121, 249, 0.38)",
    dustColor: "rgba(34, 211, 238, 0.68)",
    swatch: ["#14052b", "#be185d", "#22d3ee"]
  },
  {
    id: "anim_coral_reef",
    label: "Sunlit Coral Lagoon",
    category: "animated",
    darkUi: true,
    accent: "#2dd4bf",
    moteColor: "rgba(153, 246, 228, 0.38)",
    dustColor: "rgba(94, 234, 212, 0.65)",
    swatch: ["#042f40", "#0e7490", "#2dd4bf"]
  },
  {
    id: "anim_lantern_sky",
    label: "Mid-Autumn Sky Lanterns",
    category: "animated",
    darkUi: true,
    accent: "#fb923c",
    moteColor: "rgba(254, 215, 170, 0.44)",
    dustColor: "rgba(251, 146, 60, 0.68)",
    swatch: ["#130c24", "#7c2d12", "#fbbf24"]
  },
  {
    id: "anim_aurora_night",
    label: "Arctic Aurora Borealis",
    category: "animated",
    darkUi: true,
    accent: "#34d399",
    moteColor: "rgba(167, 243, 208, 0.38)",
    dustColor: "rgba(203, 213, 225, 0.72)",
    swatch: ["#051024", "#065f46", "#a855f7"]
  }
]);

const THEME_BY_ID = new Map(PINBOARD_THEME_CATALOG.map((t) => [t.id, t]));
const LEGACY_MAP = {
  corkboard: "cork_studio",
  chalkboard: "chalkboard_classic",
  ocean: "anim_coral_reef",
  arcade: "anim_synthwave"
};

export function getThemeMeta(themeId) {
  const raw = String(themeId || "").trim().toLowerCase();
  const mapped = LEGACY_MAP[raw] || raw;
  return THEME_BY_ID.get(mapped) || THEME_BY_ID.get("cork_studio");
}

function seededNoise(i) {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

// Pre-seeded deterministic props for animated scenes so zero allocations occur per frame
const STARS = Array.from({ length: 110 }, (_, i) => ({
  nx: seededNoise(i * 3 + 1),
  ny: seededNoise(i * 3 + 2) * 0.78,
  r: 0.7 + seededNoise(i * 3 + 3) * 1.9,
  phase: seededNoise(i * 7) * Math.PI * 2,
  speed: 1.2 + seededNoise(i * 11) * 2.4
}));

const CONSTELLATIONS = [
  [0.14, 0.18, 0.21, 0.13, 0.28, 0.2, 0.24, 0.29],
  [0.68, 0.15, 0.74, 0.22, 0.82, 0.19, 0.87, 0.27],
  [0.42, 0.11, 0.49, 0.17, 0.55, 0.12]
];

const SAKURA_PETALS = Array.from({ length: 52 }, (_, i) => ({
  nx: seededNoise(i * 5 + 1),
  ny: seededNoise(i * 5 + 2),
  size: 5 + seededNoise(i * 5 + 3) * 6.5,
  speedX: 24 + seededNoise(i * 5 + 4) * 36,
  speedY: 20 + seededNoise(i * 5 + 5) * 28,
  phase: seededNoise(i * 13) * Math.PI * 2,
  layer: i % 3 === 0 ? 4 : 1
}));

const RAINDROPS = Array.from({ length: 68 }, (_, i) => ({
  nx: seededNoise(i * 4 + 1),
  ny: seededNoise(i * 4 + 2),
  len: 18 + seededNoise(i * 4 + 3) * 34,
  speed: 220 + seededNoise(i * 4 + 4) * 260,
  alpha: 0.16 + seededNoise(i * 9) * 0.26
}));

const HARBOR_BOKEH = Array.from({ length: 34 }, (_, i) => ({
  nx: 0.04 + (i / 34) * 0.92 + (seededNoise(i * 2) - 0.5) * 0.03,
  ny: 0.54 + (seededNoise(i * 6 + 1) - 0.5) * 0.14,
  r: 8 + seededNoise(i * 6 + 2) * 22,
  color: ["#fbbf24", "#38bdf8", "#fb7185", "#f59e0b", "#22d3ee"][i % 5],
  phase: seededNoise(i * 17) * Math.PI * 2
}));

const LAGOON_BUBBLES = Array.from({ length: 48 }, (_, i) => ({
  nx: seededNoise(i * 6 + 1),
  ny: seededNoise(i * 6 + 2),
  r: 2.2 + seededNoise(i * 6 + 3) * 5.8,
  speed: 24 + seededNoise(i * 6 + 4) * 44,
  wobble: seededNoise(i * 6 + 5) * Math.PI * 2
}));

const SKY_LANTERNS = Array.from({ length: 28 }, (_, i) => ({
  nx: 0.05 + seededNoise(i * 8 + 1) * 0.9,
  ny: seededNoise(i * 8 + 2),
  scale: 0.45 + seededNoise(i * 8 + 3) * 0.85,
  speedY: 12 + seededNoise(i * 8 + 4) * 22,
  drift: seededNoise(i * 8 + 5) * Math.PI * 2,
  fg: i % 5 === 0
}));

export class PinboardThemeRenderer {
  constructor() {
    this.patternCache = new Map();
  }

  _getSurfacePattern(ctx, themeId) {
    if (this.patternCache.has(themeId)) {
      return this.patternCache.get(themeId);
    }
    if (typeof document === "undefined") return null;

    const tile = document.createElement("canvas");
    tile.width = 160;
    tile.height = 160;
    const tctx = tile.getContext("2d");

    if (themeId === "cork_studio") {
      tctx.fillStyle = "#b97c43";
      tctx.fillRect(0, 0, 160, 160);
      const colors = ["#9e632e", "#cfa165", "#8a5222", "#d9ae77", "#734218"];
      for (let i = 0; i < 620; i += 1) {
        tctx.fillStyle = colors[i % colors.length];
        tctx.globalAlpha = 0.22 + seededNoise(i) * 0.35;
        const x = seededNoise(i * 2 + 1) * 160;
        const y = seededNoise(i * 2 + 2) * 160;
        const w = 1.5 + seededNoise(i * 3) * 4.2;
        const h = 1.2 + seededNoise(i * 5) * 3.0;
        tctx.beginPath();
        tctx.ellipse(x, y, w, h, seededNoise(i * 7) * Math.PI, 0, Math.PI * 2);
        tctx.fill();
      }
    } else if (themeId === "chalkboard_classic") {
      tctx.fillStyle = "#163828";
      tctx.fillRect(0, 0, 160, 160);
      for (let i = 0; i < 240; i += 1) {
        tctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.035)" : "rgba(8,22,15,0.08)";
        const x = seededNoise(i * 3) * 160;
        const y = seededNoise(i * 3 + 1) * 160;
        tctx.fillRect(x, y, 6 + seededNoise(i) * 18, 1.5);
      }
    } else if (themeId === "linen_gallery") {
      tctx.fillStyle = "#e6dfd3";
      tctx.fillRect(0, 0, 160, 160);
      tctx.strokeStyle = "rgba(145, 128, 104, 0.14)";
      tctx.lineWidth = 1;
      for (let x = 0; x < 160; x += 4) {
        tctx.beginPath();
        tctx.moveTo(x + 0.5, 0);
        tctx.lineTo(x + 0.5, 160);
        tctx.stroke();
      }
      tctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
      for (let y = 0; y < 160; y += 4) {
        tctx.beginPath();
        tctx.moveTo(0, y + 0.5);
        tctx.lineTo(160, y + 0.5);
        tctx.stroke();
      }
    } else if (themeId === "pastel_grid") {
      tctx.fillStyle = "#fbfaf6";
      tctx.fillRect(0, 0, 160, 160);
      for (let y = 16; y < 160; y += 32) {
        for (let x = 16; x < 160; x += 32) {
          tctx.fillStyle = (x + y) % 64 === 0 ? "rgba(244, 114, 182, 0.34)" : "rgba(16, 185, 129, 0.30)";
          tctx.beginPath();
          tctx.arc(x, y, 1.65, 0, Math.PI * 2);
          tctx.fill();
        }
      }
    } else if (themeId === "blueprint_draft") {
      tctx.fillStyle = "#0e3563";
      tctx.fillRect(0, 0, 160, 160);
      tctx.strokeStyle = "rgba(186, 230, 253, 0.11)";
      tctx.lineWidth = 1;
      for (let p = 0; p < 160; p += 16) {
        tctx.beginPath();
        tctx.moveTo(p + 0.5, 0);
        tctx.lineTo(p + 0.5, 160);
        tctx.moveTo(0, p + 0.5);
        tctx.lineTo(160, p + 0.5);
        tctx.stroke();
      }
      tctx.strokeStyle = "rgba(186, 230, 253, 0.26)";
      tctx.strokeRect(0.5, 0.5, 159, 159);
    } else if (themeId === "terracotta_plaster") {
      tctx.fillStyle = "#d8926a";
      tctx.fillRect(0, 0, 160, 160);
      for (let i = 0; i < 95; i += 1) {
        tctx.fillStyle = i % 2 === 0 ? "rgba(255, 228, 196, 0.08)" : "rgba(154, 74, 42, 0.07)";
        tctx.beginPath();
        tctx.arc(seededNoise(i * 2) * 160, seededNoise(i * 2 + 1) * 160, 12 + seededNoise(i) * 26, 0, Math.PI * 2);
        tctx.fill();
      }
    } else if (themeId === "pegboard_workshop") {
      tctx.fillStyle = "#dfc69e";
      tctx.fillRect(0, 0, 160, 160);
      tctx.strokeStyle = "rgba(161, 124, 82, 0.12)";
      for (let y = 0; y < 160; y += 6) {
        tctx.beginPath();
        tctx.moveTo(0, y);
        tctx.lineTo(160, y + (seededNoise(y) - 0.5) * 3);
        tctx.stroke();
      }
      for (let y = 20; y < 160; y += 40) {
        for (let x = 20; x < 160; x += 40) {
          tctx.fillStyle = "rgba(255, 255, 255, 0.45)";
          tctx.beginPath();
          tctx.arc(x + 0.8, y + 1, 4.3, 0, Math.PI * 2);
          tctx.fill();
          tctx.fillStyle = "#5c4328";
          tctx.beginPath();
          tctx.arc(x, y, 3.8, 0, Math.PI * 2);
          tctx.fill();
        }
      }
    } else {
      return null;
    }

    const pat = ctx.createPattern(tile, "repeat");
    this.patternCache.set(themeId, pat);
    return pat;
  }

  // Layer 0: Deep Atmospheric Backdrop
  drawLayer0(ctx, viewW, viewH, time, themeId) {
    const grad = ctx.createLinearGradient(0, 0, 0, viewH);
    switch (themeId) {
      case "cork_studio":
        grad.addColorStop(0, "#2c190e");
        grad.addColorStop(0.5, "#3b2314");
        grad.addColorStop(1, "#1e1109");
        break;
      case "chalkboard_classic":
        grad.addColorStop(0, "#0b1912");
        grad.addColorStop(0.6, "#12271d");
        grad.addColorStop(1, "#09130e");
        break;
      case "linen_gallery":
        grad.addColorStop(0, "#cfc5b4");
        grad.addColorStop(1, "#a89b87");
        break;
      case "pastel_grid":
        grad.addColorStop(0, "#f3EFE6");
        grad.addColorStop(1, "#dfd9cc");
        break;
      case "blueprint_draft":
        grad.addColorStop(0, "#061830");
        grad.addColorStop(1, "#0a2547");
        break;
      case "terracotta_plaster":
        grad.addColorStop(0, "#b86743");
        grad.addColorStop(0.55, "#c97a53");
        grad.addColorStop(1, "#8c4324");
        break;
      case "pegboard_workshop":
        grad.addColorStop(0, "#7c5c3b");
        grad.addColorStop(1, "#4f3820");
        break;
      case "anim_starlight":
        grad.addColorStop(0, "#040717");
        grad.addColorStop(0.55, "#11163b");
        grad.addColorStop(1, "#1e1b4b");
        break;
      case "anim_sakura":
        grad.addColorStop(0, "#3b1d4a");
        grad.addColorStop(0.48, "#9d4edd");
        grad.addColorStop(0.78, "#f48fb1");
        grad.addColorStop(1, "#fde68a");
        break;
      case "anim_rainy_cafe":
        grad.addColorStop(0, "#070d19");
        grad.addColorStop(0.58, "#152238");
        grad.addColorStop(1, "#1f2937");
        break;
      case "anim_synthwave":
        grad.addColorStop(0, "#09021a");
        grad.addColorStop(0.48, "#3b0764");
        grad.addColorStop(0.72, "#be185d");
        grad.addColorStop(1, "#1e1b4b");
        break;
      case "anim_coral_reef":
        grad.addColorStop(0, "#0891b2");
        grad.addColorStop(0.45, "#0e7490");
        grad.addColorStop(1, "#042f40");
        break;
      case "anim_lantern_sky":
        grad.addColorStop(0, "#0c0821");
        grad.addColorStop(0.55, "#2e1538");
        grad.addColorStop(0.85, "#7c2d12");
        grad.addColorStop(1, "#1c1917");
        break;
      case "anim_aurora_night":
      default:
        grad.addColorStop(0, "#030816");
        grad.addColorStop(0.6, "#081c30");
        grad.addColorStop(1, "#0b2733");
        break;
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, viewW, viewH);

    // Subtle animated atmospheric nebula / cloud wash on animated themes
    if (themeId === "anim_starlight") {
      const neb = ctx.createRadialGradient(
        viewW * (0.35 + Math.sin(time * 0.12) * 0.05),
        viewH * 0.32,
        20,
        viewW * 0.4,
        viewH * 0.35,
        viewW * 0.52
      );
      neb.addColorStop(0, "rgba(129, 140, 248, 0.20)");
      neb.addColorStop(0.5, "rgba(192, 132, 252, 0.09)");
      neb.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = neb;
      ctx.fillRect(0, 0, viewW, viewH);
    }
  }

  // Layer 1: Far Parallax & Volumetric God-Rays
  drawLayer1(ctx, viewW, viewH, time, cam, themeId) {
    const px = -cam.x * 0.14;
    const py = -cam.y * 0.1;

    ctx.save();
    if (themeId === "anim_starlight") {
      // Twinkling stars
      for (const st of STARS) {
        const sx = ((st.nx * viewW + px * 0.5) % viewW + viewW) % viewW;
        const sy = ((st.ny * viewH + py * 0.4) % viewH + viewH) % viewH;
        const tw = 0.45 + 0.55 * Math.sin(time * st.speed + st.phase);
        ctx.globalAlpha = tw;
        ctx.fillStyle = "#e0e7ff";
        ctx.beginPath();
        ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
        ctx.fill();
      }
      // Glowing constellation lines
      ctx.globalAlpha = 0.28 + Math.sin(time * 0.7) * 0.08;
      ctx.strokeStyle = "#818cf8";
      ctx.lineWidth = 1.2;
      for (const poly of CONSTELLATIONS) {
        ctx.beginPath();
        for (let i = 0; i < poly.length; i += 2) {
          const x = poly[i] * viewW + px * 0.35;
          const y = poly[i + 1] * viewH + py * 0.35;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      // Observatory dome arch silhouette
      ctx.globalAlpha = 0.45;
      ctx.strokeStyle = "#312e81";
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(viewW * 0.5 + px * 0.2, viewH * 1.12, viewW * 0.68, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else if (themeId === "anim_sakura") {
      // Warm twilight sun
      const sunX = viewW * 0.74 + px * 0.25;
      const sunY = viewH * 0.3 + py * 0.2;
      const sunGrad = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 150);
      sunGrad.addColorStop(0, "rgba(254, 249, 195, 0.92)");
      sunGrad.addColorStop(0.45, "rgba(251, 146, 60, 0.35)");
      sunGrad.addColorStop(1, "rgba(251, 146, 60, 0)");
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 150, 0, Math.PI * 2);
      ctx.fill();

      // Distant Kyoto ridge + pagoda silhouette
      ctx.fillStyle = "rgba(59, 20, 64, 0.52)";
      ctx.beginPath();
      ctx.moveTo(0, viewH);
      for (let x = 0; x <= viewW; x += 40) {
        const h = Math.sin((x - px * 0.4) * 0.0045) * 45 + Math.cos((x - px * 0.2) * 0.011) * 22;
        ctx.lineTo(x, viewH * 0.72 - h);
      }
      ctx.lineTo(viewW, viewH);
      ctx.closePath();
      ctx.fill();

      // Pagoda roof tiers on ridge
      const pgX = viewW * 0.18 + px * 0.45;
      const pgY = viewH * 0.68;
      ctx.fillStyle = "rgba(42, 12, 48, 0.68)";
      for (let tier = 0; tier < 4; tier += 1) {
        const w = 58 - tier * 10;
        const y = pgY - tier * 16;
        ctx.beginPath();
        ctx.moveTo(pgX - w, y);
        ctx.quadraticCurveTo(pgX, y - 10, pgX + w, y);
        ctx.lineTo(pgX + w * 0.7, y + 6);
        ctx.lineTo(pgX - w * 0.7, y + 6);
        ctx.closePath();
        ctx.fill();
      }

      // Far sakura petals
      this._drawSakuraPetals(ctx, viewW, viewH, time, 1);
    } else if (themeId === "anim_rainy_cafe") {
      // Blurred Victoria Harbour skyline & bokeh lights
      ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
      for (let i = 0; i < 22; i += 1) {
        const bw = 28 + (i % 4) * 16;
        const bh = 80 + ((i * 37) % 150);
        const bx = ((i * 78 + px * 0.35) % (viewW + 80)) - 40;
        ctx.fillRect(bx, viewH * 0.66 - bh, bw, bh + viewH * 0.34);
      }
      for (const b of HARBOR_BOKEH) {
        const bx = ((b.nx * viewW + px * 0.4) % viewW + viewW) % viewW;
        const by = b.ny * viewH + py * 0.2;
        const pulse = 0.55 + 0.45 * Math.sin(time * 1.4 + b.phase);
        const g = ctx.createRadialGradient(bx, by, 1, bx, by, b.r);
        g.addColorStop(0, b.color);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.globalAlpha = 0.34 * pulse;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(bx, by, b.r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (themeId === "anim_synthwave") {
      // Retro segmented horizon sun
      const sunX = viewW * 0.5 + px * 0.2;
      const sunY = viewH * 0.54 + py * 0.15;
      const sunR = Math.min(viewW, viewH) * 0.22;
      ctx.save();
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
      ctx.clip();
      const sg = ctx.createLinearGradient(0, sunY - sunR, 0, sunY + sunR);
      sg.addColorStop(0, "#fde047");
      sg.addColorStop(0.55, "#fb7185");
      sg.addColorStop(1, "#c026d3");
      ctx.fillStyle = sg;
      ctx.fillRect(sunX - sunR, sunY - sunR, sunR * 2, sunR * 2);
      // Scanline cuts
      ctx.fillStyle = "#240642";
      for (let cut = 0; cut < 7; cut += 1) {
        const cy = sunY + cut * (sunR * 0.14) + ((time * 12) % (sunR * 0.14));
        ctx.fillRect(sunX - sunR, cy, sunR * 2, 2 + cut * 1.3);
      }
      ctx.restore();

      // Perspective neon grid floor
      const horizonY = viewH * 0.62 + py * 0.15;
      ctx.fillStyle = "#100322";
      ctx.fillRect(0, horizonY, viewW, viewH - horizonY);
      ctx.strokeStyle = "rgba(34, 211, 238, 0.38)";
      ctx.lineWidth = 1.3;
      const vpX = viewW * 0.5 + px * 0.35;
      for (let i = -14; i <= 14; i += 1) {
        ctx.beginPath();
        ctx.moveTo(vpX + i * 18, horizonY);
        ctx.lineTo(vpX + i * 145, viewH);
        ctx.stroke();
      }
      const scroll = (time * 0.65) % 1;
      for (let r = 0; r < 10; r += 1) {
        const frac = Math.pow((r + scroll) / 10, 2.1);
        const gy = horizonY + frac * (viewH - horizonY);
        ctx.strokeStyle = `rgba(232, 121, 249, ${(0.18 + frac * 0.45).toFixed(2)})`;
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(viewW, gy);
        ctx.stroke();
      }
    } else if (themeId === "anim_coral_reef") {
      // Volumetric underwater caustic god-rays
      for (let i = 0; i < 6; i += 1) {
        const rx = viewW * (0.12 + i * 0.16) + Math.sin(time * 0.5 + i) * 35 + px * 0.25;
        const ray = ctx.createLinearGradient(rx, 0, rx + 70, viewH * 0.85);
        ray.addColorStop(0, "rgba(165, 243, 252, 0.22)");
        ray.addColorStop(1, "rgba(165, 243, 252, 0)");
        ctx.fillStyle = ray;
        ctx.beginPath();
        ctx.moveTo(rx - 28, 0);
        ctx.lineTo(rx + 36, 0);
        ctx.lineTo(rx + 135, viewH * 0.9);
        ctx.lineTo(rx - 65, viewH * 0.9);
        ctx.closePath();
        ctx.fill();
      }
      // Swaying kelp silhouettes
      ctx.strokeStyle = "rgba(4, 38, 52, 0.55)";
      ctx.lineCap = "round";
      for (let k = 0; k < 14; k += 1) {
        const kx = ((k * 128 + px * 0.5) % (viewW + 100)) - 50;
        const kh = 110 + (k % 4) * 42;
        ctx.lineWidth = 9 + (k % 3) * 3;
        ctx.beginPath();
        ctx.moveTo(kx, viewH);
        const sway = Math.sin(time * 1.3 + k) * 26;
        ctx.quadraticCurveTo(kx + sway, viewH - kh * 0.55, kx + sway * 1.4, viewH - kh);
        ctx.stroke();
      }
    } else if (themeId === "anim_lantern_sky") {
      // Full Mid-Autumn moon halo
      const mx = viewW * 0.8 + px * 0.2;
      const my = viewH * 0.2 + py * 0.15;
      const mg = ctx.createRadialGradient(mx, my, 12, mx, my, 110);
      mg.addColorStop(0, "#fef9c3");
      mg.addColorStop(0.35, "rgba(253, 224, 71, 0.45)");
      mg.addColorStop(1, "rgba(253, 224, 71, 0)");
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(mx, my, 110, 0, Math.PI * 2);
      ctx.fill();

      // Ascending far paper lanterns
      this._drawLanterns(ctx, viewW, viewH, time, px, false);
    } else if (themeId === "anim_aurora_night") {
      // Crisp arctic stars
      for (let i = 0; i < 65; i += 1) {
        const st = STARS[i];
        ctx.globalAlpha = 0.35 + 0.55 * Math.sin(time * st.speed + st.phase);
        ctx.fillStyle = "#f1f5f9";
        ctx.beginPath();
        ctx.arc(st.nx * viewW, st.ny * viewH * 0.65, st.r * 0.85, 0, Math.PI * 2);
        ctx.fill();
      }
      // Undulating emerald & violet aurora borealis curtains
      for (let band = 0; band < 3; band += 1) {
        const baseY = viewH * (0.22 + band * 0.09) + py * 0.18;
        const ag = ctx.createLinearGradient(0, baseY - 90, 0, baseY + 110);
        if (band === 1) {
          ag.addColorStop(0, "rgba(168, 85, 247, 0)");
          ag.addColorStop(0.5, "rgba(168, 85, 247, 0.26)");
          ag.addColorStop(1, "rgba(52, 211, 153, 0)");
        } else {
          ag.addColorStop(0, "rgba(16, 185, 129, 0)");
          ag.addColorStop(0.5, "rgba(52, 211, 153, 0.32)");
          ag.addColorStop(1, "rgba(45, 212, 191, 0)");
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = ag;
        ctx.beginPath();
        ctx.moveTo(0, baseY + 110);
        for (let x = 0; x <= viewW; x += 32) {
          const wave =
            Math.sin(x * 0.005 + time * (0.7 + band * 0.2) + band * 2) * 38 +
            Math.cos(x * 0.011 - time * 0.45) * 18;
          ctx.lineTo(x, baseY + wave);
        }
        ctx.lineTo(viewW, baseY + 110);
        ctx.closePath();
        ctx.fill();
      }
      // Snowy pine silhouettes
      ctx.fillStyle = "#04101d";
      for (let t = 0; t < 26; t += 1) {
        const tx = ((t * 72 + px * 0.45) % (viewW + 80)) - 40;
        const th = 55 + (t % 4) * 22;
        ctx.beginPath();
        ctx.moveTo(tx, viewH - th);
        ctx.lineTo(tx - 24, viewH);
        ctx.lineTo(tx + 24, viewH);
        ctx.closePath();
        ctx.fill();
      }
    } else if (themeId === "terracotta_plaster" || themeId === "cork_studio" || themeId === "linen_gallery") {
      // Soft volumetric studio / window key-light shafts
      const beam = ctx.createLinearGradient(viewW * 0.15, 0, viewW * 0.72, viewH * 0.9);
      beam.addColorStop(0, "rgba(255, 247, 237, 0.16)");
      beam.addColorStop(1, "rgba(255, 247, 237, 0)");
      ctx.fillStyle = beam;
      ctx.fillRect(0, 0, viewW, viewH);
    }
    ctx.restore();
  }

  // Layer 2: Midground Board Surface, Frame, Ledge & Directional Key Lighting (in World Space)
  drawLayer2(ctx, boardRect, time, themeId, columns = []) {
    const { x, y, w, h } = boardRect;
    const isAnim = themeId.startsWith("anim_");

    ctx.save();

    // Outer deep wall drop shadow of the physical board
    ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
    ctx.beginPath();
    ctx.roundRect(x - 16, y - 10, w + 36, h + 42, 26);
    ctx.fill();

    // Physical outer frame (oak / slate / gallery / frosted acrylic)
    if (!isAnim) {
      let frameFill = "#6b3e1b";
      let frameRim = "#9c6234";
      if (themeId === "chalkboard_classic") {
        frameFill = "#7c4a1d";
        frameRim = "#b07035";
      } else if (themeId === "linen_gallery") {
        frameFill = "#c4b69f";
        frameRim = "#ede6da";
      } else if (themeId === "pastel_grid") {
        frameFill = "#d6d3cb";
        frameRim = "#ffffff";
      } else if (themeId === "blueprint_draft") {
        frameFill = "#08203e";
        frameRim = "#38bdf8";
      } else if (themeId === "terracotta_plaster") {
        frameFill = "#7c371b";
        frameRim = "#c26d48";
      } else if (themeId === "pegboard_workshop") {
        frameFill = "#855e37";
        frameRim = "#c89d6c";
      }

      ctx.fillStyle = frameFill;
      ctx.beginPath();
      ctx.roundRect(x - 22, y - 22, w + 44, h + 44, 22);
      ctx.fill();

      ctx.strokeStyle = frameRim;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(x - 20, y - 20, w + 40, h + 40, 20);
      ctx.stroke();

      // Patterned board interior
      const pat = this._getSurfacePattern(ctx, themeId);
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 12);
      ctx.clip();
      ctx.fillStyle = pat || "#b97c43";
      ctx.fillRect(x, y, w, h);

      // Directional overhead studio spotlight & inner bevel shadow
      const keyLight = ctx.createRadialGradient(x + w * 0.48, y + h * 0.12, 40, x + w * 0.5, y + h * 0.45, w * 0.72);
      keyLight.addColorStop(0, "rgba(255, 251, 235, 0.18)");
      keyLight.addColorStop(0.65, "rgba(255, 251, 235, 0.03)");
      keyLight.addColorStop(1, "rgba(0, 0, 0, 0.24)");
      ctx.fillStyle = keyLight;
      ctx.fillRect(x, y, w, h);

      if (themeId === "blueprint_draft") {
        // Architect corner technical registration ticks
        ctx.strokeStyle = "rgba(186, 230, 253, 0.55)";
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 18, y + 18, w - 36, h - 36);
      }
      ctx.restore();

      // Chalkboard honey-oak ledge with procedural chalk sticks & felt eraser
      if (themeId === "chalkboard_classic") {
        ctx.fillStyle = "#5c3412";
        ctx.fillRect(x + 40, y + h + 14, w - 80, 16);
        // White & yellow chalk sticks
        ctx.fillStyle = "#f8fafc";
        ctx.fillRect(x + 160, y + h + 8, 44, 7);
        ctx.fillStyle = "#fde047";
        ctx.fillRect(x + 225, y + h + 8, 36, 7);
        // Felt eraser
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(x + 310, y + h + 5, 64, 10);
        ctx.fillStyle = "#92400e";
        ctx.fillRect(x + 310, y + h + 1, 64, 5);
      }
    } else {
      // Translucent glass / studio stage board for live-animated environments
      const glassFill =
        themeId === "anim_sakura"
          ? "rgba(255, 245, 250, 0.22)"
          : themeId === "anim_synthwave"
            ? "rgba(15, 6, 36, 0.46)"
            : "rgba(10, 18, 36, 0.38)";
      ctx.fillStyle = glassFill;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 20);
      ctx.fill();

      // Subtle inner grid dots so spatial alignment stays crisp
      ctx.fillStyle = themeId === "anim_sakura" ? "rgba(88, 28, 79, 0.14)" : "rgba(255, 255, 255, 0.10)";
      for (let gy = y + 48; gy < y + h - 32; gy += 64) {
        for (let gx = x + 48; gx < x + w - 32; gx += 64) {
          ctx.beginPath();
          ctx.arc(gx, gy, 1.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Luminous rim border
      const meta = getThemeMeta(themeId);
      ctx.strokeStyle = meta.accent;
      ctx.globalAlpha = 0.52 + Math.sin(time * 1.8) * 0.12;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 20);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Optional column dividers if board uses split_2 or columns layout
    if (Array.isArray(columns) && columns.length >= 2) {
      const colW = w / columns.length;
      const meta = getThemeMeta(themeId);
      for (let i = 0; i < columns.length; i += 1) {
        const cx = x + i * colW;
        if (i > 0) {
          ctx.save();
          ctx.setLineDash([8, 8]);
          ctx.strokeStyle = meta.darkUi ? "rgba(255,255,255,0.22)" : "rgba(30,41,59,0.22)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(cx, y + 24);
          ctx.lineTo(cx, y + h - 24);
          ctx.stroke();
          ctx.restore();
        }
        // Column header plaque
        const plaqueW = Math.min(colW - 36, 260);
        const px = cx + (colW - plaqueW) * 0.5;
        const py = y + 18;
        ctx.fillStyle = meta.darkUi ? "rgba(15, 23, 42, 0.78)" : "rgba(255, 255, 255, 0.86)";
        ctx.beginPath();
        ctx.roundRect(px, py, plaqueW, 36, 10);
        ctx.fill();
        ctx.fillStyle = meta.darkUi ? "#f8fafc" : "#1e293b";
        ctx.font = "800 15px system-ui, -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(columns[i] || ""), px + plaqueW * 0.5, py + 18);
      }
    }

    ctx.restore();
  }

  // Layer 4: Foreground Animated Elements & Edge Vignette (Screen Space)
  drawLayer4(ctx, viewW, viewH, time, cam, themeId) {
    ctx.save();
    if (themeId === "anim_sakura") {
      this._drawSakuraPetals(ctx, viewW, viewH, time, 4);
    } else if (themeId === "anim_rainy_cafe") {
      // Animated raindrop streaks on foreground cafe window
      ctx.strokeStyle = "rgba(186, 230, 253, 0.34)";
      ctx.lineWidth = 1.4;
      ctx.lineCap = "round";
      for (const rd of RAINDROPS) {
        const rx = ((rd.nx * viewW - time * 32) % viewW + viewW) % viewW;
        const ry = ((rd.ny * viewH + time * rd.speed) % (viewH + 60)) - 30;
        ctx.globalAlpha = rd.alpha;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 5, ry + rd.len);
        ctx.stroke();
      }
    } else if (themeId === "anim_coral_reef") {
      // Rising foreground bubble streams
      ctx.strokeStyle = "rgba(207, 250, 254, 0.62)";
      ctx.fillStyle = "rgba(236, 254, 255, 0.18)";
      ctx.lineWidth = 1.2;
      for (const b of LAGOON_BUBBLES) {
        const by = ((b.ny * viewH - time * b.speed) % (viewH + 40) + (viewH + 40)) % (viewH + 40) - 20;
        const bx = b.nx * viewW + Math.sin(time * 2.1 + b.wobble) * 14;
        ctx.beginPath();
        ctx.arc(bx, by, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (themeId === "anim_lantern_sky") {
      this._drawLanterns(ctx, viewW, viewH, time, -cam.x * 0.25, true);
    }

    // Soft studio cinematic edge vignette
    ctx.globalAlpha = 1;
    const vig = ctx.createRadialGradient(
      viewW * 0.5,
      viewH * 0.5,
      Math.min(viewW, viewH) * 0.38,
      viewW * 0.5,
      viewH * 0.5,
      Math.max(viewW, viewH) * 0.78
    );
    vig.addColorStop(0, "rgba(0, 0, 0, 0)");
    vig.addColorStop(1, "rgba(0, 0, 0, 0.34)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.restore();
  }

  // Offscreen Downsampled Bloom Contributions for Animated & Glowing Themes
  drawThemeGlow(glowCtx, glowW, glowH, time, cam, themeId) {
    glowCtx.save();
    if (themeId === "anim_synthwave") {
      const gx = glowW * 0.5 - cam.x * 0.04;
      const gy = glowH * 0.54;
      const g = glowCtx.createRadialGradient(gx, gy, 4, gx, gy, glowW * 0.24);
      g.addColorStop(0, "rgba(244, 114, 182, 0.55)");
      g.addColorStop(0.5, "rgba(34, 211, 238, 0.22)");
      g.addColorStop(1, "rgba(0, 0, 0, 0)");
      glowCtx.fillStyle = g;
      glowCtx.fillRect(0, 0, glowW, glowH);
    } else if (themeId === "anim_lantern_sky") {
      for (const l of SKY_LANTERNS) {
        const lx = ((l.nx * glowW + Math.sin(time * 0.7 + l.drift) * 8) % glowW + glowW) % glowW;
        const ly = ((l.ny * glowH - time * l.speedY * 0.35) % glowH + glowH) % glowH;
        const r = 10 * l.scale;
        const lg = glowCtx.createRadialGradient(lx, ly, 1, lx, ly, r * 2.2);
        lg.addColorStop(0, "rgba(251, 191, 36, 0.65)");
        lg.addColorStop(1, "rgba(251, 146, 60, 0)");
        glowCtx.fillStyle = lg;
        glowCtx.beginPath();
        glowCtx.arc(lx, ly, r * 2.2, 0, Math.PI * 2);
        glowCtx.fill();
      }
    } else if (themeId === "anim_aurora_night") {
      const ag = glowCtx.createLinearGradient(0, glowH * 0.1, 0, glowH * 0.48);
      ag.addColorStop(0, "rgba(52, 211, 153, 0)");
      ag.addColorStop(0.5, `rgba(52, 211, 153, ${(0.28 + Math.sin(time) * 0.08).toFixed(2)})`);
      ag.addColorStop(1, "rgba(168, 85, 247, 0)");
      glowCtx.fillStyle = ag;
      glowCtx.fillRect(0, 0, glowW, glowH * 0.55);
    } else if (themeId === "anim_starlight") {
      for (let i = 0; i < 18; i += 1) {
        const st = STARS[i];
        const pulse = 0.4 + 0.6 * Math.sin(time * st.speed + st.phase);
        glowCtx.fillStyle = `rgba(165, 180, 252, ${(0.45 * pulse).toFixed(2)})`;
        glowCtx.beginPath();
        glowCtx.arc(st.nx * glowW, st.ny * glowH, 5, 0, Math.PI * 2);
        glowCtx.fill();
      }
    }
    glowCtx.restore();
  }

  _drawSakuraPetals(ctx, viewW, viewH, time, targetLayer) {
    for (const p of SAKURA_PETALS) {
      if (p.layer !== targetLayer) continue;
      const x = ((p.nx * viewW + time * p.speedX + Math.sin(time * 1.4 + p.phase) * 26) % (viewW + 40)) - 20;
      const y = ((p.ny * viewH + time * p.speedY) % (viewH + 40)) - 20;
      const tumble = Math.cos(time * 2.6 + p.phase);

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(time * 1.1 + p.phase);
      ctx.scale(1, Math.max(0.25, Math.abs(tumble)));
      ctx.fillStyle = targetLayer === 4 ? "rgba(251, 207, 232, 0.88)" : "rgba(249, 168, 212, 0.58)";
      ctx.beginPath();
      ctx.moveTo(0, -p.size);
      ctx.bezierCurveTo(p.size * 0.9, -p.size * 0.5, p.size * 0.8, p.size * 0.7, 0, p.size);
      ctx.bezierCurveTo(-p.size * 0.8, p.size * 0.7, -p.size * 0.9, -p.size * 0.5, 0, -p.size);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawLanterns(ctx, viewW, viewH, time, parallaxX, foregroundOnly) {
    for (const l of SKY_LANTERNS) {
      if (Boolean(l.fg) !== foregroundOnly) continue;
      const x =
        ((l.nx * viewW + parallaxX * l.scale + Math.sin(time * 0.75 + l.drift) * 22) % (viewW + 80) +
          (viewW + 80)) %
          (viewW + 80) -
        40;
      const y =
        ((l.ny * viewH - time * l.speedY * (foregroundOnly ? 1.35 : 0.85)) % (viewH + 90) + (viewH + 90)) %
          (viewH + 90) -
        45;
      const w = 18 * l.scale;
      const h = 25 * l.scale;
      const flicker = 0.86 + 0.14 * Math.sin(time * 5.2 + l.drift);

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.sin(time * 0.9 + l.drift) * 0.08);

      // Warm outer halo
      const halo = ctx.createRadialGradient(0, 2, 2, 0, 2, w * 2.1);
      halo.addColorStop(0, `rgba(253, 224, 71, ${(0.45 * flicker).toFixed(2)})`);
      halo.addColorStop(1, "rgba(251, 146, 60, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 2, w * 2.1, 0, Math.PI * 2);
      ctx.fill();

      // Paper lantern body
      const bodyGrad = ctx.createLinearGradient(0, -h * 0.5, 0, h * 0.5);
      bodyGrad.addColorStop(0, "#ea580c");
      bodyGrad.addColorStop(0.55, "#fb923c");
      bodyGrad.addColorStop(1, "#fef08a");
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.roundRect(-w * 0.5, -h * 0.5, w, h, 5 * l.scale);
      ctx.fill();

      // Inner flame core
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(0, h * 0.32, Math.max(1.5, 2.8 * l.scale * flicker), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}
