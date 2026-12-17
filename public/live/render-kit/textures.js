// StageRenderKit — Pre-Baked Offscreen Procedural Surface Textures & Material Primitives
// Pre-bakes all paper, wood, brushed metal, stone, parchment, marble, and holographic tiles ONCE at startup.
// Strictly ZERO per-frame getImageData loops, ZERO SVG, ZERO Unicode emojis, ZERO pure #000000/#FFFFFF.

import { hexAlpha, lerpHex } from "./palettes.js";

const _texCache = new Map();
const _patCache = new WeakMap();
let _baked = false;

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeTile(w, h, drawFn) {
  if (typeof document === "undefined") return null;
  const cvs = document.createElement("canvas");
  cvs.width = w;
  cvs.height = h;
  const ctx = cvs.getContext("2d");
  if (ctx) drawFn(ctx, w, h);
  return cvs;
}

export function prebakeRenderKitTextures() {
  if (_baked || typeof document === "undefined") return;
  _baked = true;

  // 1. Cold-press watercolor paper & canvas weave (PAINTERLY_STORYBOOK)
  _texCache.set(
    "watercolor_paper",
    makeTile(96, 96, (ctx, w, h) => {
      const rnd = mulberry32(104729);
      ctx.fillStyle = "#f4ebd6";
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 420; i += 1) {
        const x = rnd() * w;
        const y = rnd() * h;
        const r = 0.8 + rnd() * 2.4;
        ctx.fillStyle = rnd() > 0.5 ? "rgba(218, 202, 174, 0.34)" : "rgba(252, 246, 232, 0.42)";
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = "rgba(182, 165, 138, 0.18)";
      ctx.lineWidth = 0.8;
      for (let y = 2; y < h; y += 6) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(w * 0.33, y + (rnd() - 0.5) * 2, w * 0.66, y + (rnd() - 0.5) * 2, w, y);
        ctx.stroke();
      }
    })
  );

  // 2. Fibrous cardstock & backlit washi parchment (PAPERCRAFT_SHADOWTHEATER)
  _texCache.set(
    "washi_cardstock",
    makeTile(96, 96, (ctx, w, h) => {
      const rnd = mulberry32(223007);
      ctx.fillStyle = "#efe1c6";
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 240; i += 1) {
        const x = rnd() * w;
        const y = rnd() * h;
        const ang = rnd() * Math.PI * 2;
        const len = 4 + rnd() * 11;
        ctx.strokeStyle = rnd() > 0.45 ? "rgba(176, 138, 96, 0.24)" : "rgba(252, 243, 224, 0.38)";
        ctx.lineWidth = 0.7 + rnd() * 0.9;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(
          x + Math.cos(ang + 0.4) * len * 0.5,
          y + Math.sin(ang + 0.4) * len * 0.5,
          x + Math.cos(ang) * len,
          y + Math.sin(ang) * len
        );
        ctx.stroke();
      }
    })
  );

  // 3. Brushed steel & brass anisotropy (BRUSHED_TACTILE_DIORAMA)
  _texCache.set(
    "brushed_metal",
    makeTile(96, 64, (ctx, w, h) => {
      const rnd = mulberry32(339811);
      ctx.fillStyle = "#3f4b66";
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 1) {
        const light = rnd() > 0.5;
        ctx.fillStyle = light ? "rgba(214, 232, 250, 0.13)" : "rgba(20, 25, 42, 0.16)";
        ctx.fillRect(0, y, w, 1);
      }
      for (let i = 0; i < 90; i += 1) {
        const x = rnd() * w;
        const y = Math.floor(rnd() * h);
        const sw = 12 + rnd() * 34;
        ctx.fillStyle = rnd() > 0.4 ? "rgba(245, 240, 222, 0.18)" : "rgba(18, 22, 38, 0.2)";
        ctx.fillRect(x, y, sw, 1);
      }
    })
  );

  // 4. Varnished oak wood grain (BRUSHED_TACTILE_DIORAMA / PAINTERLY)
  _texCache.set(
    "oak_wood",
    makeTile(96, 64, (ctx, w, h) => {
      const rnd = mulberry32(448913);
      ctx.fillStyle = "#7d4e2d";
      ctx.fillRect(0, 0, w, h);
      for (let y = 1; y < h; y += 3) {
        ctx.strokeStyle = y % 6 === 0 ? "rgba(54, 30, 18, 0.36)" : "rgba(184, 126, 74, 0.25)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(w * 0.3, y + Math.sin(y * 0.3) * 2.4, w * 0.7, y - Math.cos(y * 0.25) * 2.4, w, y);
        ctx.stroke();
      }
      for (let i = 0; i < 6; i += 1) {
        const kx = 12 + rnd() * (w - 24);
        const ky = 8 + rnd() * (h - 16);
        ctx.strokeStyle = "rgba(48, 25, 16, 0.28)";
        ctx.beginPath();
        ctx.ellipse(kx, ky, 6, 2.5, 0.1, 0, Math.PI * 2);
        ctx.stroke();
      }
    })
  );

  // 5. Veined dark obsidian marble & wet asphalt reflection grain (CINEMATIC_NOIR_VOLUMETRIC)
  _texCache.set(
    "noir_marble",
    makeTile(96, 96, (ctx, w, h) => {
      const rnd = mulberry32(551237);
      ctx.fillStyle = "#121a2e";
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 14; i += 1) {
        const x0 = rnd() * w;
        const y0 = rnd() * h;
        ctx.strokeStyle = i % 3 === 0 ? "rgba(130, 216, 248, 0.14)" : "rgba(46, 68, 104, 0.24)";
        ctx.lineWidth = 0.8 + rnd() * 1.1;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.bezierCurveTo(x0 + 22, y0 - 14 + rnd() * 28, x0 + 44, y0 - 18 + rnd() * 36, x0 + 68, y0 + (rnd() - 0.5) * 20);
        ctx.stroke();
      }
    })
  );

  // 6. Holographic hex-circuit mesh (NEON_HYPER_ARCADE)
  _texCache.set(
    "neon_circuit",
    makeTile(64, 64, (ctx, w, h) => {
      ctx.fillStyle = "#110d2b";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(38, 214, 248, 0.22)";
      ctx.lineWidth = 1;
      ctx.strokeRect(0.5, 0.5, w - 1, h - 1);
      ctx.beginPath();
      ctx.moveTo(0, h * 0.5);
      ctx.lineTo(w * 0.35, h * 0.5);
      ctx.lineTo(w * 0.5, h * 0.25);
      ctx.lineTo(w, h * 0.25);
      ctx.moveTo(w * 0.5, h);
      ctx.lineTo(w * 0.5, h * 0.65);
      ctx.lineTo(w * 0.75, h * 0.5);
      ctx.stroke();
      ctx.fillStyle = "rgba(250, 208, 44, 0.35)";
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.25, 2, 0, Math.PI * 2);
      ctx.arc(w * 0.75, h * 0.5, 2, 0, Math.PI * 2);
      ctx.fill();
    })
  );
}

export function getTextureTile(id) {
  prebakeRenderKitTextures();
  return _texCache.get(id) || null;
}

export const getProceduralTexture = getTextureTile;

export function getTexturePattern(ctx, id) {
  const tile = getTextureTile(id);
  if (!tile || !ctx || typeof ctx.createPattern !== "function") return null;
  let map = _patCache.get(ctx);
  if (!map) {
    map = new Map();
    _patCache.set(ctx, map);
  }
  if (!map.has(id)) {
    map.set(id, ctx.createPattern(tile, "repeat"));
  }
  return map.get(id);
}

export function traceRoundRect(ctx, x, y, w, h, r = 4) {
  const rad = Math.max(0, Math.min(r, w * 0.5, h * 0.5));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

/**
 * High-Craft Beveled Material Panel (Wood, Brushed Brass/Steel, Enamel, Stone, Marble, Holo-Plate)
 * Includes baked surface grain, top-left rim bevel, bottom-right cool AO, and recessed corner rivets.
 */
export function drawTexturedBevelPanel(
  ctx,
  x,
  y,
  w,
  h,
  {
    baseColor = "#2d3854",
    litColor = null,
    shadowColor = null,
    textureId = "brushed_metal",
    textureAlpha = 0.22,
    radius = 4,
    rivets = true,
    bevel = 1.6,
    outline = "#121528"
  } = {}
) {
  const hi = litColor || lerpHex(baseColor, "#fdf6e2", 0.38);
  const lo = shadowColor || lerpHex(baseColor, "#110f24", 0.46);
  ctx.save();
  traceRoundRect(ctx, x, y, w, h, radius);
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, hi);
  grad.addColorStop(0.18, baseColor);
  grad.addColorStop(0.84, baseColor);
  grad.addColorStop(1, lo);
  ctx.fillStyle = grad;
  ctx.fill();

  const pat = textureId ? getTexturePattern(ctx, textureId) : null;
  if (pat) {
    ctx.save();
    ctx.clip();
    ctx.globalAlpha = textureAlpha;
    ctx.fillStyle = pat;
    ctx.fillRect(x, y, w, h);
    // Diagonal specular sheen
    const sheen = ctx.createLinearGradient(x, y, x + w * 0.7, y + h);
    sheen.addColorStop(0, "rgba(253, 246, 226, 0.16)");
    sheen.addColorStop(0.45, "rgba(253, 246, 226, 0)");
    sheen.addColorStop(1, "rgba(14, 18, 36, 0.22)");
    ctx.globalAlpha = 1;
    ctx.fillStyle = sheen;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  }

  // Rim highlight & outline
  traceRoundRect(ctx, x + bevel * 0.5, y + bevel * 0.5, Math.max(2, w - bevel), Math.max(2, h - bevel), Math.max(1, radius - 1));
  ctx.strokeStyle = hexAlpha(hi, 0.55);
  ctx.lineWidth = Math.max(0.8, bevel * 0.7);
  ctx.stroke();

  traceRoundRect(ctx, x, y, w, h, radius);
  ctx.strokeStyle = outline;
  ctx.lineWidth = Math.max(1, bevel * 0.85);
  ctx.stroke();

  if (rivets && w >= 16 && h >= 12) {
    const pad = Math.min(4.5, Math.min(w, h) * 0.22);
    const rr = Math.max(1.1, Math.min(2.1, Math.min(w, h) * 0.07));
    const pts = [
      [x + pad, y + pad],
      [x + w - pad, y + pad],
      [x + pad, y + h - pad],
      [x + w - pad, y + h - pad]
    ];
    for (let i = 0; i < pts.length; i += 1) {
      const [rx, ry] = pts[i];
      ctx.fillStyle = lo;
      ctx.beginPath();
      ctx.arc(rx + 0.5, ry + 0.6, rr, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = hi;
      ctx.beginPath();
      ctx.arc(rx, ry, rr * 0.82, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/**
 * Layered Cut-Paper Polygon with True Air-Gap Offset Drop Shadow, Washi Grain,
 * Crease Facet Normal Shading, and Optional Gold-Foil Seam / Brass Brad.
 */
export function drawCutPaperLayer(
  ctx,
  points,
  {
    fill = "#d95b43",
    creaseSplit = false,
    elevation = 3.5,
    foilEdge = false,
    bradAt = null,
    inkOutline = "#2b1b2e"
  } = {}
) {
  if (!Array.isArray(points) || points.length < 3) return;
  ctx.save();

  // 1. Offset soft air-gap drop shadow
  ctx.save();
  ctx.translate(elevation * 0.72, elevation);
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) {
    ctx.lineTo(points[i][0], points[i][1]);
  }
  ctx.closePath();
  ctx.fillStyle = "rgba(24, 14, 28, 0.34)";
  ctx.fill();
  ctx.restore();

  // 2. Main cut-paper silhouette
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) {
    ctx.lineTo(points[i][0], points[i][1]);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();

  // 3. Washi fiber texture + optional facet fold normal shading
  ctx.save();
  ctx.clip();
  const pat = getTexturePattern(ctx, "washi_cardstock");
  let minX = points[0][0];
  let maxX = points[0][0];
  let minY = points[0][1];
  let maxY = points[0][1];
  for (let i = 1; i < points.length; i += 1) {
    minX = Math.min(minX, points[i][0]);
    maxX = Math.max(maxX, points[i][0]);
    minY = Math.min(minY, points[i][1]);
    maxY = Math.max(maxY, points[i][1]);
  }
  if (pat) {
    ctx.globalAlpha = 0.24;
    ctx.fillStyle = pat;
    ctx.fillRect(minX - 2, minY - 2, maxX - minX + 4, maxY - minY + 4);
  }
  if (creaseSplit && points.length >= 3) {
    const midX = (minX + maxX) * 0.5;
    ctx.globalAlpha = 0.2;
    ctx.fillStyle = "#fdf4de";
    ctx.fillRect(minX, minY, midX - minX, maxY - minY);
    ctx.fillStyle = "#26162b";
    ctx.fillRect(midX, minY, maxX - midX, maxY - minY);
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = foilEdge ? "#f5c85c" : lerpHex(fill, "#fdf4de", 0.5);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(midX, minY);
    ctx.lineTo(midX, maxY);
    ctx.stroke();
  }
  ctx.restore();

  // 4. Deckle / Gold-foil edge contour
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) {
    ctx.lineTo(points[i][0], points[i][1]);
  }
  ctx.closePath();
  ctx.strokeStyle = foilEdge ? "#f2c45a" : inkOutline;
  ctx.lineWidth = foilEdge ? 1.5 : 1.1;
  ctx.stroke();

  if (bradAt) {
    ctx.fillStyle = "#3b2318";
    ctx.beginPath();
    ctx.arc(bradAt[0] + 0.5, bradAt[1] + 0.6, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f2c45a";
    ctx.beginPath();
    ctx.arc(bradAt[0], bradAt[1], 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fdf4de";
    ctx.beginPath();
    ctx.arc(bradAt[0] - 0.6, bradAt[1] - 0.6, 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Hand-Painted Gouache Cluster / Foliage / Cloud Wash with Tapered Bezier Ink Accent (Zero SVG).
 */
export function drawGouacheCluster(
  ctx,
  cx,
  cy,
  rx,
  ry,
  {
    baseColor = "#3f8f7b",
    litColor = null,
    shadeColor = null,
    inkColor = "#241d36",
    dabs = 5,
    seed = 1
  } = {}
) {
  const hi = litColor || lerpHex(baseColor, "#fcf4dc", 0.42);
  const lo = shadeColor || lerpHex(baseColor, "#231c33", 0.42);
  ctx.save();
  // Bottom cool shadow underpainting
  ctx.fillStyle = lo;
  for (let i = 0; i < dabs; i += 1) {
    const a = (i / dabs) * Math.PI * 2 + seed;
    const ox = Math.cos(a) * rx * 0.42;
    const oy = Math.sin(a) * ry * 0.36 + ry * 0.16;
    ctx.beginPath();
    ctx.ellipse(cx + ox, cy + oy, rx * 0.58, ry * 0.52, a * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Rich midtone gouache body
  ctx.fillStyle = baseColor;
  for (let i = 0; i < dabs; i += 1) {
    const a = (i / dabs) * Math.PI * 2 + seed * 1.3;
    const ox = Math.cos(a) * rx * 0.35;
    const oy = Math.sin(a) * ry * 0.3;
    ctx.beginPath();
    ctx.ellipse(cx + ox, cy + oy, rx * 0.55, ry * 0.48, -a * 0.15, 0, Math.PI * 2);
    ctx.fill();
  }
  // Top-left sunlit stipple dabs
  ctx.fillStyle = hi;
  for (let i = 0; i < Math.max(2, dabs - 2); i += 1) {
    const ox = -rx * 0.28 + i * (rx * 0.24);
    const oy = -ry * 0.26 + (i % 2) * (ry * 0.12);
    ctx.beginPath();
    ctx.ellipse(cx + ox, cy + oy, rx * 0.34, ry * 0.28, -0.25, 0, Math.PI * 2);
    ctx.fill();
  }
  // Tapered Bezier ink contour arc
  ctx.strokeStyle = inkColor;
  ctx.lineWidth = 1.25;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(cx, cy + ry * 0.04, Math.max(rx, ry) * 0.78, Math.PI * 0.12, Math.PI * 0.88);
  ctx.stroke();
  ctx.restore();
}

/**
 * Real-Time Trapezoidal Volumetric Fresnel Light Cone (CINEMATIC_NOIR_VOLUMETRIC / DIORAMA / NEON).
 */
export function drawSmoothVolumetricCone(
  ctx,
  glowCtx,
  srcX,
  srcY,
  dstX,
  dstY,
  topW,
  botW,
  color = "#9ef2ff",
  alpha = 0.22
) {
  const dx = dstX - srcX;
  const dy = dstY - srcY;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;

  const traceCone = (c, wScale = 1) => {
    const tw = topW * 0.5 * wScale;
    const bw = botW * 0.5 * wScale;
    c.beginPath();
    c.moveTo(srcX + nx * tw, srcY + ny * tw);
    c.lineTo(srcX - nx * tw, srcY - ny * tw);
    c.lineTo(dstX - nx * bw, dstY - ny * bw);
    c.lineTo(dstX + nx * bw, dstY + ny * bw);
    c.closePath();
  };

  ctx.save();
  const grad = ctx.createLinearGradient(srcX, srcY, dstX, dstY);
  grad.addColorStop(0, hexAlpha(color, alpha * 1.25));
  grad.addColorStop(0.55, hexAlpha(color, alpha * 0.55));
  grad.addColorStop(1, hexAlpha(color, 0));
  traceCone(ctx, 1);
  ctx.fillStyle = grad;
  ctx.fill();

  // Inner hot Fresnel core
  const coreGrad = ctx.createLinearGradient(srcX, srcY, dstX, dstY);
  coreGrad.addColorStop(0, hexAlpha("#fdf6e2", alpha * 0.75));
  coreGrad.addColorStop(0.7, hexAlpha(color, alpha * 0.25));
  coreGrad.addColorStop(1, hexAlpha(color, 0));
  traceCone(ctx, 0.42);
  ctx.fillStyle = coreGrad;
  ctx.fill();
  ctx.restore();

  if (glowCtx) {
    glowCtx.save();
    const gGrad = glowCtx.createLinearGradient(srcX, srcY, dstX, dstY);
    gGrad.addColorStop(0, hexAlpha(color, alpha * 0.85));
    gGrad.addColorStop(1, hexAlpha(color, 0));
    traceCone(glowCtx, 0.85);
    glowCtx.fillStyle = gGrad;
    glowCtx.fill();
    glowCtx.restore();
  }
}
