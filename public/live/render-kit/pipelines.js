// StageRenderKit — 6 Cohesive AAA Canvas Rendering Pipelines & Style-Pure Stage Primitives
// Enforces 100% Style Purity: zero aliased pixel sprites in high-DPI pipelines, zero smooth blur in PIXEL_HD2D.
// Strictly ZERO SVG, ZERO Unicode emojis, ZERO pure #000000/#FFFFFF shading ramps.

import { getPipelinePalette, hexAlpha, lerpHex } from "./palettes.js";
import {
  drawCutPaperLayer,
  drawGouacheCluster,
  drawTexturedBevelPanel,
  getTexturePattern,
  traceRoundRect
} from "./textures.js";

export const PIPELINE_IDS = Object.freeze({
  PIXEL_HD2D: "PIXEL_HD2D",
  PAINTERLY_STORYBOOK: "PAINTERLY_STORYBOOK",
  PAPERCRAFT_SHADOWTHEATER: "PAPERCRAFT_SHADOWTHEATER",
  BRUSHED_TACTILE_DIORAMA: "BRUSHED_TACTILE_DIORAMA",
  CINEMATIC_NOIR_VOLUMETRIC: "CINEMATIC_NOIR_VOLUMETRIC",
  NEON_HYPER_ARCADE: "NEON_HYPER_ARCADE"
});

export const RENDER_PIPELINES = Object.freeze({
  PIXEL_HD2D: Object.freeze({
    id: "PIXEL_HD2D",
    pill: "PIXEL",
    badge: "PIXEL HD-2D",
    isPixel: true,
    bloomAlpha: 0.62,
    scanlineAlpha: 0.032,
    vignetteAlpha: 0.44,
    surfaceTexture: null,
    surfaceAlpha: 0
  }),
  PAINTERLY_STORYBOOK: Object.freeze({
    id: "PAINTERLY_STORYBOOK",
    pill: "PAINTERLY",
    badge: "PAINTERLY",
    isPixel: false,
    bloomAlpha: 0.36,
    scanlineAlpha: 0,
    vignetteAlpha: 0.34,
    surfaceTexture: "watercolor_paper",
    surfaceComposite: "multiply",
    surfaceAlpha: 0.16
  }),
  PAPERCRAFT_SHADOWTHEATER: Object.freeze({
    id: "PAPERCRAFT_SHADOWTHEATER",
    pill: "PAPERCRAFT",
    badge: "PAPERCRAFT",
    isPixel: false,
    bloomAlpha: 0.42,
    scanlineAlpha: 0,
    vignetteAlpha: 0.48,
    surfaceTexture: "washi_cardstock",
    surfaceComposite: "multiply",
    surfaceAlpha: 0.18
  }),
  BRUSHED_TACTILE_DIORAMA: Object.freeze({
    id: "BRUSHED_TACTILE_DIORAMA",
    pill: "DIORAMA",
    badge: "DIORAMA",
    isPixel: false,
    bloomAlpha: 0.48,
    scanlineAlpha: 0,
    vignetteAlpha: 0.38,
    surfaceTexture: "brushed_metal",
    surfaceComposite: "soft-light",
    surfaceAlpha: 0.08
  }),
  CINEMATIC_NOIR_VOLUMETRIC: Object.freeze({
    id: "CINEMATIC_NOIR_VOLUMETRIC",
    pill: "NOIR",
    badge: "NOIR VOLUMETRIC",
    isPixel: false,
    bloomAlpha: 0.72,
    scanlineAlpha: 0.022,
    vignetteAlpha: 0.58,
    surfaceTexture: "noir_marble",
    surfaceComposite: "soft-light",
    surfaceAlpha: 0.1
  }),
  NEON_HYPER_ARCADE: Object.freeze({
    id: "NEON_HYPER_ARCADE",
    pill: "NEON",
    badge: "NEON ARCADE",
    isPixel: false,
    bloomAlpha: 0.84,
    scanlineAlpha: 0.036,
    vignetteAlpha: 0.46,
    surfaceTexture: "neon_circuit",
    surfaceComposite: "screen",
    surfaceAlpha: 0.06
  })
});

const LEGACY_PIPELINE_ALIASES = Object.freeze({
  pixel32: "PIXEL_HD2D",
  PIXEL_HD2D: "PIXEL_HD2D",
  painted_epic: "PAINTERLY_STORYBOOK",
  PAINTERLY_STORYBOOK: "PAINTERLY_STORYBOOK",
  PAPERCRAFT_SHADOWTHEATER: "PAPERCRAFT_SHADOWTHEATER",
  tactile_studio: "BRUSHED_TACTILE_DIORAMA",
  BRUSHED_TACTILE_DIORAMA: "BRUSHED_TACTILE_DIORAMA",
  CINEMATIC_NOIR_VOLUMETRIC: "CINEMATIC_NOIR_VOLUMETRIC",
  neon_volumetric: "NEON_HYPER_ARCADE",
  NEON_HYPER_ARCADE: "NEON_HYPER_ARCADE"
});

export function resolvePipeline(styleOrId) {
  const key = LEGACY_PIPELINE_ALIASES[styleOrId] || "PIXEL_HD2D";
  return RENDER_PIPELINES[key] || RENDER_PIPELINES.PIXEL_HD2D;
}

/**
 * Layer 0 Native-DPR Atmospheric Dome (used by the 5 non-pixel pipelines).
 */
export function drawNativePipelineDome(ctx, W, H, pipelineId, skyStops, tension = 0, time = 0) {
  const pal = getPipelinePalette(pipelineId);
  const s0 = skyStops?.[0] || pal.skyTop;
  const s1 = skyStops?.[1] || pal.skyMid;
  const s2 = skyStops?.[2] || pal.skyHorizon;
  const urgentTint = pal.skyUrgent;

  const topCol = tension > 0.02 ? lerpHex(s0, urgentTint, tension * 0.55) : s0;
  const midCol = tension > 0.02 ? lerpHex(s1, urgentTint, tension * 0.42) : s1;
  const botCol = tension > 0.02 ? lerpHex(s2, "#d95b43", tension * 0.35) : s2;

  ctx.save();
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, topCol);
  grad.addColorStop(0.52, midCol);
  grad.addColorStop(1, botCol);
  ctx.fillStyle = grad;
  ctx.fillRect(-16, -16, W + 32, H + 32);

  if (pipelineId === "PAINTERLY_STORYBOOK") {
    // Soft aerial watercolor sun-wash pools
    const sunX = W * 0.72 + Math.sin(time * 0.3) * 10;
    const sunY = H * 0.26;
    const wash = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, W * 0.52);
    wash.addColorStop(0, hexAlpha("#fcf4dc", 0.34));
    wash.addColorStop(0.45, hexAlpha("#f7b977", 0.16));
    wash.addColorStop(1, hexAlpha(midCol, 0));
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, W, H);
  } else if (pipelineId === "PAPERCRAFT_SHADOWTHEATER") {
    // Warm oil-lamp center backlight behind translucent washi screen
    const lamp = ctx.createRadialGradient(W * 0.5, H * 0.48, 8, W * 0.5, H * 0.48, W * 0.56);
    lamp.addColorStop(0, hexAlpha("#faeed7", 0.36));
    lamp.addColorStop(0.5, hexAlpha("#e89c4c", 0.18));
    lamp.addColorStop(1, "rgba(24, 14, 28, 0)");
    ctx.fillStyle = lamp;
    ctx.fillRect(0, 0, W, H);
  } else if (pipelineId === "NEON_HYPER_ARCADE") {
    // Subtle horizon synth glow band
    const band = ctx.createLinearGradient(0, H * 0.35, 0, H * 0.72);
    band.addColorStop(0, "rgba(20, 194, 232, 0)");
    band.addColorStop(0.5, "rgba(240, 46, 126, 0.16)");
    band.addColorStop(1, "rgba(20, 194, 232, 0.08)");
    ctx.fillStyle = band;
    ctx.fillRect(0, H * 0.35, W, H * 0.4);
  }
  ctx.restore();
}

/**
 * Layer 7 Native-DPR Articulated Character Rig (for non-pixel pipelines).
 * Features breathing bob, articulated spring limbs, flowing secondary scarf/ribbon/cape,
 * grounded oval contact shadow, crown option, and crisp queued nameplate.
 */
export function drawNativePipelineAvatar(
  ctx,
  glowCtx,
  pipelineId,
  {
    x = 0,
    y = 0,
    scale = 1,
    color = "#3c84f5",
    label = "",
    pose = "idle",
    anim = 0,
    soot = false,
    staticGlitch = false,
    crowned = false,
    flash = false,
    roleClass = ""
  } = {}
) {
  const sc = Math.max(0.55, scale);
  const bob = Math.sin(anim * 5.2 + x * 0.1) * 1.4 * sc;
  const jump = pose === "cheer" ? Math.abs(Math.sin(anim * 8)) * 4.5 * sc : 0;
  const lean = pose === "pull_left" ? -0.24 : pose === "pull_right" ? 0.24 : Math.sin(anim * 2.6) * 0.04;
  const bodyCol = flash ? "#fdf6e2" : color;
  const hiCol = lerpHex(bodyCol, "#fdf6e2", 0.45);
  const loCol = lerpHex(bodyCol, "#131026", 0.48);

  ctx.save();
  // Grounded oval contact shadow
  ctx.fillStyle = "rgba(14, 12, 28, 0.38)";
  ctx.beginPath();
  ctx.ellipse(x, y + 7.5 * sc, 6.2 * sc, 2.1 * sc, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(x, y - jump + bob);
  ctx.rotate(lean);

  // Secondary motion: flowing scarf / ribbon / cape
  const wave = Math.sin(anim * 7.5 + x * 0.2) * 3.2 * sc;
  if (pipelineId === "PAPERCRAFT_SHADOWTHEATER") {
    drawCutPaperLayer(
      ctx,
      [
        [-2 * sc, -3 * sc],
        [-10 * sc, -1 * sc + wave * 0.4],
        [-8 * sc, 4 * sc + wave * 0.5],
        [-1 * sc, 2 * sc]
      ],
      { fill: lerpHex(bodyCol, "#e8b44c", 0.35), elevation: 2.2 * sc, foilEdge: true }
    );
    // Thin brass control rod behind puppet
    ctx.strokeStyle = "rgba(214, 174, 96, 0.45)";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(0, 2 * sc);
    ctx.lineTo(-1.5 * sc, 16 * sc);
    ctx.stroke();
    // Cut-paper torso & head
    drawCutPaperLayer(
      ctx,
      [
        [-4.5 * sc, -3.5 * sc],
        [4.5 * sc, -3.5 * sc],
        [5.5 * sc, 6.5 * sc],
        [-5.5 * sc, 6.5 * sc]
      ],
      { fill: bodyCol, creaseSplit: true, elevation: 2.6 * sc, bradAt: [0, 0] }
    );
    drawCutPaperLayer(
      ctx,
      [
        [0, -11.5 * sc],
        [4.4 * sc, -7.5 * sc],
        [0, -3.5 * sc],
        [-4.4 * sc, -7.5 * sc]
      ],
      { fill: "#faeed7", elevation: 2.8 * sc, foilEdge: crowned }
    );
  } else if (pipelineId === "PAINTERLY_STORYBOOK") {
    // Flowing watercolor cape
    ctx.fillStyle = lerpHex(bodyCol, "#d96b43", 0.28);
    ctx.beginPath();
    ctx.moveTo(-2 * sc, -3 * sc);
    ctx.bezierCurveTo(-9 * sc, -2 * sc, -11 * sc, 4 * sc + wave, -4 * sc, 6 * sc);
    ctx.closePath();
    ctx.fill();

    // Gouache tunic & limbs
    const tGrad = ctx.createLinearGradient(-4 * sc, -4 * sc, 5 * sc, 7 * sc);
    tGrad.addColorStop(0, hiCol);
    tGrad.addColorStop(0.55, bodyCol);
    tGrad.addColorStop(1, loCol);
    ctx.fillStyle = tGrad;
    ctx.beginPath();
    ctx.moveTo(-4.2 * sc, -3 * sc);
    ctx.quadraticCurveTo(0, -4.5 * sc, 4.2 * sc, -3 * sc);
    ctx.lineTo(5 * sc, 6.2 * sc);
    ctx.quadraticCurveTo(0, 7.2 * sc, -5 * sc, 6.2 * sc);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#241d36";
    ctx.lineWidth = 1.15;
    ctx.stroke();

    // Storybook head
    ctx.fillStyle = "#fae7c8";
    ctx.beginPath();
    ctx.arc(0, -7.2 * sc, 3.8 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Rosy cheek & expressive eyes
    ctx.fillStyle = "#241d36";
    ctx.beginPath();
    ctx.arc(-1.3 * sc, -7.4 * sc, 0.65 * sc, 0, Math.PI * 2);
    ctx.arc(1.5 * sc, -7.4 * sc, 0.65 * sc, 0, Math.PI * 2);
    ctx.fill();
  } else if (pipelineId === "CINEMATIC_NOIR_VOLUMETRIC") {
    // Rim-lit noir silhouette coat + glowing visor/badge
    ctx.fillStyle = "#10182b";
    ctx.strokeStyle = hiCol;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-4 * sc, -3.5 * sc);
    ctx.lineTo(4 * sc, -3.5 * sc);
    ctx.lineTo(5.4 * sc, 6.8 * sc);
    ctx.lineTo(-5.6 * sc, 6.8 * sc);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, -7.4 * sc, 3.6 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing noir visor slit
    ctx.fillStyle = hiCol;
    ctx.fillRect(-2.1 * sc, -8.1 * sc, 4.4 * sc, 1.4 * sc);
    if (glowCtx) {
      glowCtx.fillStyle = bodyCol;
      glowCtx.beginPath();
      glowCtx.arc(x, y - 7.4 * sc, 5 * sc, 0, Math.PI * 2);
      glowCtx.fill();
    }
  } else if (pipelineId === "NEON_HYPER_ARCADE") {
    // Chrome-and-neon cyber rig with energy trail
    ctx.fillStyle = hexAlpha(bodyCol, 0.35);
    ctx.beginPath();
    ctx.moveTo(-3 * sc, -1 * sc);
    ctx.lineTo(-11 * sc, 1 * sc + wave * 0.5);
    ctx.lineTo(-4 * sc, 4.5 * sc);
    ctx.closePath();
    ctx.fill();

    const cGrad = ctx.createLinearGradient(-4 * sc, -5 * sc, 4 * sc, 7 * sc);
    cGrad.addColorStop(0, "#eef8fc");
    cGrad.addColorStop(0.4, bodyCol);
    cGrad.addColorStop(1, "#18133b");
    ctx.fillStyle = cGrad;
    traceRoundRect(ctx, -4.4 * sc, -3.6 * sc, 8.8 * sc, 9.8 * sc, 2.4 * sc);
    ctx.fill();
    ctx.strokeStyle = hiCol;
    ctx.lineWidth = 1.1;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, -7.5 * sc, 3.7 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#fad02c";
    ctx.fillRect(-2.3 * sc, -8.2 * sc, 4.6 * sc, 1.5 * sc);
    if (glowCtx) {
      glowCtx.fillStyle = bodyCol;
      glowCtx.beginPath();
      glowCtx.arc(x, y - 2 * sc, 7 * sc, 0, Math.PI * 2);
      glowCtx.fill();
    }
  } else {
    // BRUSHED_TACTILE_DIORAMA — Glossy enamel & turned-oak tabletop pawn/figurine
    const pGrad = ctx.createLinearGradient(-4.5 * sc, -4 * sc, 4.5 * sc, 6 * sc);
    pGrad.addColorStop(0, hiCol);
    pGrad.addColorStop(0.45, bodyCol);
    pGrad.addColorStop(1, loCol);
    ctx.fillStyle = pGrad;
    traceRoundRect(ctx, -4.5 * sc, -3.4 * sc, 9 * sc, 9.6 * sc, 3.2 * sc);
    ctx.fill();
    ctx.strokeStyle = "#161b2e";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Brass collar ring
    ctx.fillStyle = "#f2c45a";
    ctx.fillRect(-3.6 * sc, -4.1 * sc, 7.2 * sc, 1.4 * sc);

    // Glossy turned head + specular glare bead
    ctx.fillStyle = "#f7e5c6";
    ctx.beginPath();
    ctx.arc(0, -7.5 * sc, 3.7 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "rgba(253, 246, 226, 0.72)";
    ctx.beginPath();
    ctx.arc(-1.3 * sc, -8.8 * sc, 1.05 * sc, 0, Math.PI * 2);
    ctx.fill();
  }

  // Role emblem badge if striker/medic/tank
  if (roleClass) {
    const badgeCol = roleClass === "medic" ? "#34d399" : roleClass === "tank" ? "#60a5fa" : "#f97316";
    ctx.fillStyle = badgeCol;
    ctx.beginPath();
    ctx.arc(0, 1.2 * sc, 1.9 * sc, 0, Math.PI * 2);
    ctx.fill();
  }

  if (crowned) {
    ctx.fillStyle = "#f7c631";
    ctx.strokeStyle = "#2b1b2e";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-3.6 * sc, -11.2 * sc);
    ctx.lineTo(-2.6 * sc, -14.6 * sc);
    ctx.lineTo(0, -12.4 * sc);
    ctx.lineTo(2.6 * sc, -14.6 * sc);
    ctx.lineTo(3.6 * sc, -11.2 * sc);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  if (soot) {
    ctx.fillStyle = "rgba(22, 18, 36, 0.65)";
    ctx.beginPath();
    ctx.arc(0, -3 * sc, 5.5 * sc, 0, Math.PI * 2);
    ctx.fill();
  }
  if (staticGlitch) {
    ctx.strokeStyle = "#ff7a8a";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-6 * sc, -5 * sc);
    ctx.lineTo(6 * sc, -5 * sc);
    ctx.moveTo(-5 * sc, 1 * sc);
    ctx.lineTo(5 * sc, 1 * sc);
    ctx.stroke();
  }
  ctx.restore();

  if (label && !ctx.__isReflection && !ctx.__isPreview && ctx.__hiDpiQueue) {
    const clean = String(label).trim().slice(0, 20);
    if (clean) {
      ctx.__hiDpiQueue.push({
        kind: "nameplate",
        x,
        y: y + 9.5 * sc,
        text: clean,
        textColor: "#fdf6e2",
        borderColor: color || "#8cf2ff",
        row: 0
      });
    }
  }
}

/**
 * Style-Pure Diegetic Gauge / Progress Bar for Native-DPR Pipelines.
 */
export function drawNativePipelineBar(
  ctx,
  glowCtx,
  pipelineId,
  {
    x,
    y,
    w,
    h,
    ratio = 0,
    colorA = "#12a8c9",
    colorB = "#8cf2ff",
    label = "",
    valueText = "",
    segments = 0,
    glow = true
  }
) {
  const clamped = Math.max(0, Math.min(1, Number(ratio) || 0));
  const texMap = {
    PAINTERLY_STORYBOOK: "watercolor_paper",
    PAPERCRAFT_SHADOWTHEATER: "washi_cardstock",
    BRUSHED_TACTILE_DIORAMA: "brushed_metal",
    CINEMATIC_NOIR_VOLUMETRIC: "noir_marble",
    NEON_HYPER_ARCADE: "neon_circuit"
  };

  drawTexturedBevelPanel(ctx, x, y, w, h, {
    baseColor: pipelineId === "PAPERCRAFT_SHADOWTHEATER" ? "#3b2333" : "#1a2038",
    textureId: texMap[pipelineId] || "brushed_metal",
    textureAlpha: 0.2,
    radius: pipelineId === "NEON_HYPER_ARCADE" ? 2 : 4,
    rivets: pipelineId === "BRUSHED_TACTILE_DIORAMA",
    bevel: 1.3
  });

  if (clamped > 0.005) {
    const pad = 1.6;
    const fw = Math.max(2, (w - pad * 2) * clamped);
    const fh = Math.max(2, h - pad * 2);
    ctx.save();
    traceRoundRect(ctx, x + pad, y + pad, fw, fh, 2.5);
    const fGrad = ctx.createLinearGradient(x, y, x, y + h);
    fGrad.addColorStop(0, lerpHex(colorB, "#fdf6e2", 0.35));
    fGrad.addColorStop(0.45, colorB);
    fGrad.addColorStop(1, colorA);
    ctx.fillStyle = fGrad;
    ctx.fill();
    ctx.restore();

    if (glowCtx && glow && clamped > 0.35) {
      glowCtx.save();
      glowCtx.fillStyle = hexAlpha(colorB, 0.55);
      traceRoundRect(glowCtx, x + pad, y + pad, fw, fh, 2.5);
      glowCtx.fill();
      glowCtx.restore();
    }
  }

  if (segments > 1) {
    ctx.save();
    ctx.strokeStyle = "rgba(14, 12, 28, 0.55)";
    ctx.lineWidth = 1;
    for (let s = 1; s < segments; s += 1) {
      const sx = x + (w / segments) * s;
      ctx.beginPath();
      ctx.moveTo(sx, y + 1.5);
      ctx.lineTo(sx, y + h - 1.5);
      ctx.stroke();
    }
    ctx.restore();
  }

  if ((label || valueText) && !ctx.__isReflection && !ctx.__isPreview && ctx.__hiDpiQueue) {
    ctx.__hiDpiQueue.push({
      kind: "bar_hud",
      x,
      y,
      w,
      h,
      label: String(label || ""),
      valueText: String(valueText || ""),
      labelColor: "#fdf6e2",
      valueColor: "#fff0a6",
      accentColor: colorB
    });
  }
}

/**
 * Layer 8 Style-Pure Foreground Parallax Framing Silhouettes for Native-DPR Pipelines.
 */
export function drawNativePipelineForeground(ctx, W, H, time, pipelineId, kind = "pillars") {
  const pal = getPipelinePalette(pipelineId);
  const dark = pal.ink;
  const sway = Math.sin(time * 1.6) * 3.5;

  ctx.save();
  if (pipelineId === "PAINTERLY_STORYBOOK" || kind === "ferns") {
    drawGouacheCluster(ctx, 18 + sway * 0.5, H - 10, 28, 18, { baseColor: "#233638", shadeColor: dark, dabs: 5 });
    drawGouacheCluster(ctx, W - 18 - sway * 0.5, H - 10, 28, 18, { baseColor: "#233638", shadeColor: dark, dabs: 5 });
    drawGouacheCluster(ctx, 14 + sway * 0.3, 8, 26, 12, { baseColor: "#283845", shadeColor: dark, dabs: 4 });
    drawGouacheCluster(ctx, W - 14 - sway * 0.3, 8, 26, 12, { baseColor: "#283845", shadeColor: dark, dabs: 4 });
  } else if (pipelineId === "PAPERCRAFT_SHADOWTHEATER") {
    // Layered cut-paper theater proscenium wings
    drawCutPaperLayer(
      ctx,
      [
        [-6, -6],
        [22 + sway * 0.4, -6],
        [14 + sway * 0.3, H * 0.5],
        [24 + sway * 0.4, H + 6],
        [-6, H + 6]
      ],
      { fill: "#2b1929", elevation: 4, foilEdge: true }
    );
    drawCutPaperLayer(
      ctx,
      [
        [W + 6, -6],
        [W - 22 - sway * 0.4, -6],
        [W - 14 - sway * 0.3, H * 0.5],
        [W - 24 - sway * 0.4, H + 6],
        [W + 6, H + 6]
      ],
      { fill: "#2b1929", elevation: 4, foilEdge: true }
    );
  } else if (pipelineId === "BRUSHED_TACTILE_DIORAMA") {
    // Dark beveled cabinet / tabletop framing corners with rivets
    drawTexturedBevelPanel(ctx, -4, -4, 16, H + 8, { baseColor: "#181e30", radius: 2, rivets: true });
    drawTexturedBevelPanel(ctx, W - 12, -4, 16, H + 8, { baseColor: "#181e30", radius: 2, rivets: true });
  } else if (pipelineId === "NEON_HYPER_ARCADE") {
    ctx.fillStyle = dark;
    ctx.fillRect(0, 0, 10, H);
    ctx.fillRect(W - 10, 0, 10, H);
    ctx.strokeStyle = "rgba(38, 214, 248, 0.36)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(10.5, 14);
    ctx.lineTo(10.5, H - 14);
    ctx.moveTo(W - 10.5, 14);
    ctx.lineTo(W - 10.5, H - 14);
    ctx.stroke();
  } else {
    // CINEMATIC_NOIR_VOLUMETRIC — architectural dark framing beams
    ctx.fillStyle = dark;
    ctx.fillRect(0, 0, 12, H);
    ctx.fillRect(W - 12, 0, 12, H);
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(36, 0);
    ctx.lineTo(12, 26);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(W - 12, 0);
    ctx.lineTo(W - 36, 0);
    ctx.lineTo(W - 12, 26);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Applies baked paper/cardstock/metal/marble texture overlay in Layer 9 for native-DPR styles.
 */
export function applyPipelineSurfaceOverlay(outCtx, pw, ph, pipeline) {
  if (!pipeline || pipeline.isPixel || !pipeline.surfaceTexture || pipeline.surfaceAlpha <= 0.005) {
    return;
  }
  const pat = getTexturePattern(outCtx, pipeline.surfaceTexture);
  if (!pat) return;
  outCtx.save();
  outCtx.globalCompositeOperation = pipeline.surfaceComposite || "multiply";
  outCtx.globalAlpha = pipeline.surfaceAlpha;
  outCtx.fillStyle = pat;
  outCtx.fillRect(0, 0, pw, ph);
  outCtx.restore();
}
