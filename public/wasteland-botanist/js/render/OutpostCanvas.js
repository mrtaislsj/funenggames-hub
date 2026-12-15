// OutpostCanvas.js - Interactive 32-Bit HTML5 Canvas Outpost Map & Full-Bleed Atmospheric Parallax
// Strict Zero-SVG, Zero-Emoji module

import { BIOME_PLOTS } from "../../data/passage_may_alice.js";

function lerp(a, b, t) {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

function lerpRgb(c1, c2, t) {
  const r = Math.round(lerp(c1[0], c2[0], t));
  const g = Math.round(lerp(c1[1], c2[1], t));
  const b = Math.round(lerp(c1[2], c2[2], t));
  return `rgb(${r},${g},${b})`;
}

export class OutpostCanvas {
  constructor({ outpostCanvas, envCanvas, onInspectPlot }) {
    this.canvas = outpostCanvas;
    this.ctx = outpostCanvas ? outpostCanvas.getContext("2d") : null;
    this.envCanvas = envCanvas;
    this.envCtx = envCanvas ? envCanvas.getContext("2d") : null;
    this.onInspectPlot = onInspectPlot || (() => {});

    this.restoredSet = new Set();
    this.growthProgress = new Map();
    this.activePlotIndex = 0;
    this.hoveredPlotIndex = -1;
    this.freshwater = 100;
    this.soilVitality = 100;
    this.contaminationActive = false;
    this.reducedMotion = false;

    this.motes = Array.from({ length: 46 }, (_, i) => ({
      x: (i * 97) % 1000,
      y: (i * 61) % 600,
      vx: 0.18 + (i % 5) * 0.08,
      vy: -0.12 - (i % 4) * 0.05,
      size: 1.5 + (i % 3)
    }));

    this._bindEvents();
    this._resizeEnv();
    if (typeof window !== "undefined") {
      window.addEventListener("resize", () => this._resizeEnv());
    }
  }

  _resizeEnv() {
    if (!this.envCanvas || typeof window === "undefined") return;
    this.envCanvas.width = Math.max(320, window.innerWidth);
    this.envCanvas.height = Math.max(240, window.innerHeight);
  }

  _bindEvents() {
    if (!this.canvas) return;
    const pickPlot = (evt, triggerClick = false) => {
      const rect = this.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const mx = ((evt.clientX - rect.left) / rect.width) * this.canvas.width;
      const my = ((evt.clientY - rect.top) / rect.height) * this.canvas.height;

      let found = -1;
      let bestDist = 34;
      for (const plot of BIOME_PLOTS) {
        const px = plot.xPct * this.canvas.width;
        const py = plot.yPct * this.canvas.height;
        const d = Math.hypot(mx - px, my - py);
        if (d < bestDist) {
          bestDist = d;
          found = plot.index;
        }
      }

      if (found !== this.hoveredPlotIndex || triggerClick) {
        this.hoveredPlotIndex = found;
        if (found >= 0) {
          const plot = BIOME_PLOTS[found];
          this.onInspectPlot(plot, this.restoredSet.has(plot.id));
        }
      }
    };

    this.canvas.addEventListener("mousemove", (e) => pickPlot(e, false));
    this.canvas.addEventListener("click", (e) => pickPlot(e, true));
  }

  syncState(snapshot) {
    if (!snapshot) return;
    this.activePlotIndex = snapshot.question?.plotIndex ?? snapshot.qIndex ?? 0;
    this.freshwater = snapshot.freshwater ?? 100;
    this.soilVitality = snapshot.soilVitality ?? 100;
    this.contaminationActive = Boolean(snapshot.contaminationActive);

    const nextIds = (snapshot.restoredBiomes || []).map((b) => b.id);
    for (const id of nextIds) {
      if (!this.restoredSet.has(id)) {
        this.restoredSet.add(id);
        this.growthProgress.set(id, this.reducedMotion ? 1 : 0.05);
      }
    }
    if (nextIds.length === 0 && snapshot.state === "EVIDENCE_SCAN" && snapshot.qIndex === 0) {
      this.restoredSet.clear();
      this.growthProgress.clear();
    }
  }

  setCareerBiomes(biomeIds = []) {
    if (this.restoredSet.size > 0) return;
    for (const id of biomeIds) {
      this.restoredSet.add(id);
      this.growthProgress.set(id, 1);
    }
  }

  setReducedMotion(flag) {
    this.reducedMotion = Boolean(flag);
  }

  getPlotCanvasCoords(plotIndex) {
    const plot = BIOME_PLOTS[plotIndex] || BIOME_PLOTS[0];
    if (!this.canvas) return { x: 330, y: 150 };
    return {
      x: plot.xPct * this.canvas.width,
      y: plot.yPct * this.canvas.height
    };
  }

  renderFrame(ts = 0) {
    const ratio = Math.min(1, this.restoredSet.size / BIOME_PLOTS.length);

    // Advance smooth biome sprout growth curves
    for (const [id, val] of this.growthProgress.entries()) {
      if (val < 1) {
        this.growthProgress.set(id, Math.min(1, val + (this.reducedMotion ? 1 : 0.032)));
      }
    }

    this._renderEnvParallax(ts, ratio);
    this._renderOutpostScene(ts, ratio);
  }

  _renderEnvParallax(ts, ratio) {
    if (!this.envCtx || !this.envCanvas) return;
    const ctx = this.envCtx;
    const w = this.envCanvas.width;
    const h = this.envCanvas.height;

    // Sky transitions from scorched ochre twilight to lush emerald-cyan dawn
    const topCol = lerpRgb([36, 19, 12], [9, 44, 38], ratio);
    const midCol = lerpRgb([64, 34, 18], [16, 78, 62], ratio);
    const botCol = lerpRgb([14, 18, 15], [8, 24, 19], ratio);

    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, topCol);
    grad.addColorStop(0.52, midCol);
    grad.addColorStop(1, botCol);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Volumetric sunbeams through greenhouse atmosphere
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const beamX = w * (0.2 + i * 0.28) + (this.reducedMotion ? 0 : Math.sin(ts * 0.0004 + i) * 24);
      const beamGrad = ctx.createLinearGradient(beamX, 0, beamX + 120, h * 0.85);
      const alpha = 0.04 + ratio * 0.06;
      beamGrad.addColorStop(0, `rgba(253, 230, 138, ${alpha})`);
      beamGrad.addColorStop(1, "rgba(16, 185, 129, 0)");
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(beamX - 40, 0);
      ctx.lineTo(beamX + 70, 0);
      ctx.lineTo(beamX + 220, h);
      ctx.lineTo(beamX + 30, h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Drifting ash motes -> golden pollen & emerald spores as biomes bloom
    const moteColor = ratio > 0.45 ? "rgba(167, 243, 208, 0.35)" : "rgba(251, 191, 36, 0.24)";
    ctx.fillStyle = moteColor;
    for (const m of this.motes) {
      if (!this.reducedMotion) {
        m.x = (m.x + m.vx + 1000) % 1000;
        m.y = (m.y + m.vy + 600) % 600;
      }
      const px = (m.x / 1000) * w;
      const py = (m.y / 600) * h;
      ctx.fillRect(px, py, m.size, m.size);
    }
  }

  _renderOutpostScene(ts, ratio) {
    if (!this.ctx || !this.canvas) return;
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;

    // 1. Panoramic Sky Backdrop
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.52);
    skyGrad.addColorStop(0, lerpRgb([72, 34, 18], [14, 88, 78], ratio));
    skyGrad.addColorStop(1, lerpRgb([146, 78, 36], [52, 168, 126], ratio));
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h * 0.54);

    // Sun disc
    const sunY = lerp(64, 42, ratio);
    const sunGlow = ctx.createRadialGradient(w * 0.78, sunY, 6, w * 0.78, sunY, 58);
    sunGlow.addColorStop(0, "rgba(254, 240, 138, 0.95)");
    sunGlow.addColorStop(0.35, "rgba(251, 191, 36, 0.42)");
    sunGlow.addColorStop(1, "rgba(251, 191, 36, 0)");
    ctx.fillStyle = sunGlow;
    ctx.fillRect(w * 0.78 - 64, sunY - 64, 128, 128);

    // 2. Distant Mesa & Pre-Blight Ruined Aqueduct Silhouette
    ctx.fillStyle = lerpRgb([58, 33, 22], [20, 68, 52], ratio);
    ctx.beginPath();
    ctx.moveTo(0, 126);
    ctx.lineTo(75, 96);
    ctx.lineTo(145, 96);
    ctx.lineTo(190, 118);
    ctx.lineTo(430, 115);
    ctx.lineTo(485, 88);
    ctx.lineTo(565, 88);
    ctx.lineTo(620, 112);
    ctx.lineTo(w, 108);
    ctx.lineTo(w, 140);
    ctx.lineTo(0, 140);
    ctx.closePath();
    ctx.fill();

    // Aqueduct arches on left horizon
    ctx.fillStyle = "#44332a";
    for (let ax = 24; ax < 210; ax += 32) {
      ctx.fillRect(ax, 106, 8, 26);
      ctx.fillRect(ax, 104, 32, 5);
    }

    // 3. Outpost Ground Plane (shifts from cracked ochre dust to rich dark loam & grass)
    const groundGrad = ctx.createLinearGradient(0, 124, 0, h);
    groundGrad.addColorStop(0, lerpRgb([88, 53, 32], [24, 82, 52], ratio));
    groundGrad.addColorStop(1, lerpRgb([46, 28, 18], [11, 46, 31], ratio));
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, 124, w, h - 124);

    // Cracked wasteland lines fade out as restoration rises
    if (ratio < 0.85) {
      ctx.strokeStyle = `rgba(28, 16, 10, ${(1 - ratio) * 0.45})`;
      ctx.lineWidth = 1;
      for (let i = 0; i < 8; i++) {
        const cx = 40 + i * 82;
        ctx.beginPath();
        ctx.moveTo(cx, 145 + (i % 3) * 22);
        ctx.lineTo(cx + 22, 158 + (i % 2) * 18);
        ctx.lineTo(cx + 10, 178 + (i % 3) * 16);
        ctx.stroke();
      }
    }

    // 4. Irrigation Aqueduct Canal across mid-ground (water level reflects Freshwater Rations)
    ctx.fillStyle = "#292524";
    ctx.fillRect(0, 134, w, 12);
    const waterWidth = Math.round((w * Math.max(0, this.freshwater)) / 100);
    if (waterWidth > 0) {
      ctx.fillStyle = this.contaminationActive ? "#d97706" : "#0284c7";
      ctx.fillRect(0, 136, waterWidth, 8);
      // Shimmer ripples
      ctx.fillStyle = this.contaminationActive ? "#fde047" : "#7dd3fc";
      const offset = this.reducedMotion ? 0 : Math.floor((ts * 0.04) % 36);
      for (let rx = offset; rx < waterWidth - 12; rx += 36) {
        ctx.fillRect(rx, 138, 12, 2);
      }
    }

    // 5. Central 32-Bit Geodesic Glass Greenhouse Dome
    this._drawGreenhouseDome(ctx, 326, 136, ratio, ts);

    // 6. Render All 10 Interactive Biome & Crop Plots (sorted back-to-front by y)
    const sortedPlots = [...BIOME_PLOTS].sort((a, b) => a.yPct - b.yPct);
    for (const plot of sortedPlots) {
      const px = Math.round(plot.xPct * w);
      const py = Math.round(plot.yPct * h);
      const isRestored = this.restoredSet.has(plot.id);
      const growth = this.growthProgress.get(plot.id) ?? (isRestored ? 1 : 0);
      const isTarget = plot.index === this.activePlotIndex && !isRestored;
      const isHovered = plot.index === this.hoveredPlotIndex;

      this._drawPlotBed(ctx, px, py, plot, isRestored, growth, isTarget, isHovered, ts);
    }

    // 7. Hovering Autonomous Watering Drone Sprite
    const droneX = 326 + (this.reducedMotion ? 70 : Math.cos(ts * 0.0014) * 145);
    const droneY = 76 + (this.reducedMotion ? 0 : Math.sin(ts * 0.0032) * 8);
    this._drawWateringDrone(ctx, droneX, droneY, ts);

    // 8. Top-left HUD Telemetry Stamp on Canvas
    ctx.fillStyle = "rgba(6, 15, 11, 0.78)";
    ctx.fillRect(8, 8, 212, 24);
    ctx.strokeStyle = "#f59e0b";
    ctx.strokeRect(8, 8, 212, 24);
    ctx.fillStyle = "#fde68a";
    ctx.font = "bold 11px Courier New, monospace";
    ctx.fillText(`BIOSPHERE RESTORED: ${Math.round(ratio * 100)}% (${this.restoredSet.size}/10)`, 15, 24);
  }

  _drawGreenhouseDome(ctx, cx, baseY, ratio, ts) {
    // Stone foundation
    ctx.fillStyle = "#44403c";
    ctx.fillRect(cx - 66, baseY - 10, 132, 16);
    ctx.fillStyle = "#d97706";
    ctx.fillRect(cx - 64, baseY - 10, 128, 3);

    // Glass dome hemisphere
    const domeGrad = ctx.createRadialGradient(cx, baseY - 22, 8, cx, baseY - 28, 62);
    const innerGlow = ratio > 0.3 ? "rgba(52, 211, 153, 0.55)" : "rgba(251, 191, 36, 0.38)";
    domeGrad.addColorStop(0, innerGlow);
    domeGrad.addColorStop(1, "rgba(16, 64, 54, 0.82)");

    ctx.fillStyle = domeGrad;
    ctx.beginPath();
    ctx.arc(cx, baseY - 10, 58, Math.PI, 0);
    ctx.closePath();
    ctx.fill();

    // Interior nursery trees silhouette
    ctx.fillStyle = "#10b981";
    ctx.fillRect(cx - 28, baseY - 28, 12, 18);
    ctx.fillRect(cx - 6, baseY - 38, 14, 28);
    ctx.fillRect(cx + 16, baseY - 25, 12, 15);

    // Copper geodesic lattice ribs
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, baseY - 10, 58, Math.PI, 0);
    ctx.stroke();

    ctx.lineWidth = 1.2;
    for (const dx of [-36, -18, 0, 18, 36]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * 0.4, baseY - 66);
      ctx.lineTo(cx + dx * 1.45, baseY - 10);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(cx - 52, baseY - 34);
    ctx.lineTo(cx + 52, baseY - 34);
    ctx.stroke();

    // Beacon spire atop dome
    ctx.fillStyle = "#b45309";
    ctx.fillRect(cx - 2, baseY - 78, 4, 12);
    const pulse = this.reducedMotion ? 1 : 0.65 + 0.35 * Math.sin(ts * 0.006);
    ctx.fillStyle = `rgba(52, 211, 153, ${pulse})`;
    ctx.fillRect(cx - 3, baseY - 82, 6, 5);
  }

  _drawPlotBed(ctx, px, py, plot, isRestored, growth, isTarget, isHovered, ts) {
    // Isometric raised planter bed
    ctx.fillStyle = isRestored ? "#365314" : "#3f2e21";
    ctx.beginPath();
    ctx.ellipse(px, py + 4, 34, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isRestored ? plot.soilColor : "#291d15";
    ctx.beginPath();
    ctx.ellipse(px, py + 1, 30, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = isHovered ? "#fde047" : isRestored ? "#34d399" : "#78350f";
    ctx.lineWidth = isHovered ? 2.2 : 1.4;
    ctx.stroke();

    if (!isRestored) {
      // Blighted dry clods + brass stake marker
      ctx.fillStyle = "#574132";
      ctx.fillRect(px - 12, py - 2, 6, 4);
      ctx.fillRect(px + 6, py, 5, 3);

      ctx.fillStyle = "#b45309";
      ctx.fillRect(px - 1, py - 14, 2, 14);
      ctx.fillStyle = isTarget ? "#fde047" : "#78350f";
      ctx.fillRect(px - 8, py - 21, 16, 9);
      ctx.fillStyle = "#09100d";
      ctx.font = "bold 8px Courier New, monospace";
      ctx.fillText(String(plot.index + 1).padStart(2, "0"), px - 5, py - 14);

      if (isTarget) {
        const ringR = 22 + (this.reducedMotion ? 0 : Math.sin(ts * 0.007) * 3);
        ctx.strokeStyle = "rgba(250, 204, 21, 0.85)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(px, py + 1, ringR + 8, ringR * 0.42, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      return;
    }

    // Restored Biome Flora Render (scaled smoothly by growth 0..1)
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(growth, growth);
    const sway = this.reducedMotion ? 0 : Math.sin(ts * 0.003 + plot.index) * 1.6;
    this._drawCropSprite(ctx, plot.cropType, plot.accentColor, sway);
    ctx.restore();

    // Orbiting honey-pollinator pixel bee above restored flowers
    if (!this.reducedMotion && growth >= 0.95) {
      const bx = px + Math.cos(ts * 0.004 + plot.index * 2) * 16;
      const by = py - 18 + Math.sin(ts * 0.008 + plot.index) * 4;
      ctx.fillStyle = "#fde047";
      ctx.fillRect(bx, by, 3, 2);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(bx + 1, by - 1, 2, 1);
    }
  }

  _drawCropSprite(ctx, cropType, accent, sway) {
    if (cropType === "moss") {
      ctx.fillStyle = "#4d7c0f";
      ctx.fillRect(-18, -5, 36, 7);
      ctx.fillStyle = accent;
      ctx.fillRect(-14, -8, 10, 5);
      ctx.fillRect(2, -7, 12, 5);
    } else if (cropType === "reed") {
      for (const ox of [-12, -4, 4, 12]) {
        ctx.fillStyle = "#65a30d";
        ctx.fillRect(ox + sway * 0.4, -24, 3, 24);
        ctx.fillStyle = "#fde047";
        ctx.fillRect(ox - 1 + sway * 0.6, -28, 5, 6);
      }
    } else if (cropType === "shrub") {
      ctx.fillStyle = "#166534";
      ctx.fillRect(-16, -14, 32, 14);
      ctx.fillStyle = accent;
      ctx.fillRect(-12, -18, 24, 10);
    } else if (cropType === "fern") {
      ctx.fillStyle = "#059669";
      for (const dx of [-14, -7, 0, 7, 14]) {
        ctx.fillRect(dx + sway * 0.3, -18 + Math.abs(dx) * 0.4, 4, 16);
      }
      ctx.fillStyle = "#6ee7b7";
      ctx.fillRect(-6, -21, 12, 5);
    } else if (cropType === "pink_flower") {
      for (const ox of [-10, 0, 10]) {
        ctx.fillStyle = "#16a34a";
        ctx.fillRect(ox, -18, 2, 18);
        ctx.fillStyle = "#f472b6";
        ctx.fillRect(ox - 4 + sway * 0.4, -24, 10, 8);
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(ox - 1 + sway * 0.4, -21, 4, 3);
      }
    } else if (cropType === "blue_lupine") {
      for (const ox of [-9, 0, 9]) {
        ctx.fillStyle = "#15803d";
        ctx.fillRect(ox, -14, 3, 14);
        ctx.fillStyle = "#3b82f6";
        ctx.fillRect(ox - 2 + sway * 0.4, -26, 7, 13);
        ctx.fillStyle = "#93c5fd";
        ctx.fillRect(ox - 1 + sway * 0.4, -28, 5, 4);
      }
    } else if (cropType === "marigold") {
      for (const ox of [-11, 0, 11]) {
        ctx.fillStyle = "#15803d";
        ctx.fillRect(ox, -15, 2, 15);
        ctx.fillStyle = "#f97316";
        ctx.fillRect(ox - 4 + sway * 0.3, -21, 10, 7);
        ctx.fillStyle = "#fde047";
        ctx.fillRect(ox - 2 + sway * 0.3, -20, 6, 4);
      }
    } else if (cropType === "meadow") {
      ctx.fillStyle = "#22c55e";
      ctx.fillRect(-20, -8, 40, 9);
      ctx.fillStyle = "#fde047";
      ctx.fillRect(-13, -12, 4, 4);
      ctx.fillRect(1, -13, 4, 4);
      ctx.fillStyle = "#f472b6";
      ctx.fillRect(10, -11, 4, 4);
    } else if (cropType === "grove") {
      for (const ox of [-10, 8]) {
        ctx.fillStyle = "#78350f";
        ctx.fillRect(ox - 2, -18, 5, 18);
        ctx.fillStyle = "#047857";
        ctx.fillRect(ox - 11 + sway * 0.3, -34, 22, 18);
        ctx.fillStyle = "#34d399";
        ctx.fillRect(ox - 8 + sway * 0.3, -37, 16, 8);
      }
    } else {
      // Mythic Eden Biosphere Heart-Tree
      ctx.fillStyle = "#92400e";
      ctx.fillRect(-4, -24, 8, 24);
      ctx.fillStyle = "#0d9488";
      ctx.fillRect(-20 + sway * 0.3, -42, 40, 20);
      ctx.fillStyle = "#2dd4bf";
      ctx.fillRect(-14 + sway * 0.4, -48, 28, 12);
      ctx.fillStyle = "#fde047";
      ctx.fillRect(-10, -38, 4, 4);
      ctx.fillRect(6, -41, 4, 4);
      ctx.fillRect(-1, -45, 4, 4);
    }
  }

  _drawWateringDrone(ctx, x, y, ts) {
    const rx = Math.round(x);
    const ry = Math.round(y);
    // Rotor blur
    ctx.fillStyle = "rgba(224, 242, 254, 0.65)";
    ctx.fillRect(rx - 14, ry - 6, 10, 2);
    ctx.fillRect(rx + 4, ry - 6, 10, 2);
    // Brass chassis
    ctx.fillStyle = "#d97706";
    ctx.fillRect(rx - 7, ry - 4, 14, 7);
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(rx - 3, ry - 2, 6, 3);
    // Mist spray beneath drone
    if (!this.reducedMotion && Math.sin(ts * 0.005) > -0.2) {
      ctx.fillStyle = "rgba(125, 211, 252, 0.45)";
      ctx.fillRect(rx - 2, ry + 5, 2, 5);
      ctx.fillRect(rx + 2, ry + 7, 2, 5);
    }
  }
}
