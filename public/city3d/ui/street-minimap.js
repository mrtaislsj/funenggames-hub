// High-DPI 2D Canvas Overhead Interactive Street Minimap (Zero Extra WebGL Contexts)
// Displays Purchased Houses, FOR SALE Lots, Connected Hub Landmarks, and Player Heading Arrow.
// Tapping any plot or landmark flies the 3D camera directly to that spot. Zero vector markup, zero emojis.

import { CITY_PLOT_LAYOUT } from "../districts/main-street-world.js";
import { MAIN_STREET_LANDMARKS } from "../buildings/landmarks-builder.js";

const WORLD_X_MIN = -58;
const WORLD_X_MAX = 56;
const WORLD_Z_MIN = -28;
const WORLD_Z_MAX = 28;

export class StreetMinimap2D {
  constructor(parentEl, { onSelectPlot, onSelectLandmark } = {}) {
    this.onSelectPlot = onSelectPlot;
    this.onSelectLandmark = onSelectLandmark;

    this.wrap = document.createElement("div");
    this.wrap.className = "ch3d-minimap-card";

    const head = document.createElement("div");
    head.className = "ch3d-minimap-head";
    head.innerHTML = `<span>TOWN MAP</span><span class="ch3d-minimap-hint">TAP TO FLY</span>`;

    this.canvas = document.createElement("canvas");
    this.canvas.className = "ch3d-minimap-canvas";
    this.cssW = 196;
    this.cssH = 104;
    const dpr = typeof window !== "undefined" ? Math.min(window.devicePixelRatio || 1, 2) : 1;
    this.dpr = dpr;
    this.canvas.width = Math.round(this.cssW * dpr);
    this.canvas.height = Math.round(this.cssH * dpr);
    this.canvas.style.width = `${this.cssW}px`;
    this.canvas.style.height = `${this.cssH}px`;

    this.wrap.append(head, this.canvas);
    if (parentEl) parentEl.appendChild(this.wrap);

    this.plots = [];
    this.selectedId = null;
    this._hitZones = [];

    this._onClick = this._handleClick.bind(this);
    this.canvas.addEventListener("click", this._onClick);
  }

  _worldToMap(wx, wz) {
    const pad = 10;
    const nx = (wx - WORLD_X_MIN) / (WORLD_X_MAX - WORLD_X_MIN);
    const nz = (wz - WORLD_Z_MIN) / (WORLD_Z_MAX - WORLD_Z_MIN);
    return [
      pad + nx * (this.cssW - pad * 2),
      pad + nz * (this.cssH - pad * 2)
    ];
  }

  setPlots(plots = [], selectedId = null) {
    this.plots = plots;
    this.selectedId = selectedId;
  }

  _handleClick(e) {
    e.stopPropagation();
    const rect = this.canvas.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * this.cssW;
    const my = ((e.clientY - rect.top) / Math.max(1, rect.height)) * this.cssH;

    let best = null;
    let bestDist = 18;
    for (const z of this._hitZones) {
      const d = Math.hypot(mx - z.x, my - z.y);
      if (d < bestDist) {
        bestDist = d;
        best = z;
      }
    }
    if (!best) return;
    if (best.kind === "plot" && typeof this.onSelectPlot === "function") {
      this.onSelectPlot(best.id);
    } else if (best.kind === "landmark" && typeof this.onSelectLandmark === "function") {
      this.onSelectLandmark(best.id);
    }
  }

  render(playerPos, playerHeadingYaw = 0) {
    const ctx = this.canvas.getContext("2d");
    if (!ctx) return;
    const w = this.cssW;
    const h = this.cssH;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.clearRect(0, 0, w, h);

    // Parkland & South Harbour water strip
    ctx.fillStyle = "#1c2b26";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#173c57";
    ctx.fillRect(0, h - 16, w, 16);

    // Cobblestone Main Street cross-axes & Fountain roundabout
    const [r0x, r0y] = this._worldToMap(-54, 0);
    const [r1x] = this._worldToMap(52, 0);
    ctx.fillStyle = "#3a4559";
    ctx.fillRect(r0x, r0y - 6, r1x - r0x, 12);

    const [fx, fy] = this._worldToMap(-0.5, 0);
    ctx.beginPath();
    ctx.arc(fx, fy, 9, 0, Math.PI * 2);
    ctx.fillStyle = "#4c5a73";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(fx, fy, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = "#5ad8e6";
    ctx.fill();

    this._hitZones = [];

    // Landmarks (violet/cyan diamonds)
    for (const lm of MAIN_STREET_LANDMARKS) {
      const [lx, ly] = this._worldToMap(lm.x, lm.z);
      this._hitZones.push({ kind: "landmark", id: lm.id, x: lx, y: ly });
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(Math.PI * 0.25);
      ctx.fillStyle = "#a78bfa";
      ctx.fillRect(-4, -4, 8, 8);
      ctx.restore();
    }

    // 10 Plots (Emerald = My Plot, Gold = For Sale, Sky Blue = Classmate)
    for (const p of this.plots) {
      const lay = CITY_PLOT_LAYOUT[p.id];
      if (!lay) continue;
      const [px, py] = this._worldToMap(lay.x, lay.z);
      this._hitZones.push({ kind: "plot", id: p.id, x: px, y: py });

      const isMine = Boolean(p.owner?.isSelf);
      const isSelected = this.selectedId === p.id;
      const bw = p.size === "mansion" ? 15 : p.size === "large" ? 13 : 11;
      const bh = 9;

      ctx.fillStyle = !p.claimed ? "#f5b942" : isMine ? "#34d399" : "#60a5fa";
      ctx.fillRect(px - bw * 0.5, py - bh * 0.5, bw, bh);
      if (isSelected) {
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.8;
        ctx.strokeRect(px - bw * 0.5 - 1.5, py - bh * 0.5 - 1.5, bw + 3, bh + 3);
      }
    }

    // Live Player Position & Facing Arrow
    if (playerPos) {
      const [ax, ay] = this._worldToMap(playerPos.x, playerPos.z);
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(-playerHeadingYaw + Math.PI);
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(0, -5.5);
      ctx.lineTo(4.2, 4.2);
      ctx.lineTo(0, 2.2);
      ctx.lineTo(-4.2, 4.2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  dispose() {
    this.canvas.removeEventListener("click", this._onClick);
    if (this.wrap.parentNode) this.wrap.parentNode.removeChild(this.wrap);
  }
}
