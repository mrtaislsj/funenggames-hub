// Engine F — Hardware-Accelerated CSS 3D Hybrid Stage (`perspective`, `preserve-3d`) + Canvas VFX Overlay
// Powers tactile physical craft & tabletop/dossier modes (Origami Fold-Off, Shadowbox Puppet Duel,
// High-Stakes Pyramid Vault, Bluff & Bounty Dossier Table, Blind Auction Mystery Crates).
// Pre-bakes fibrous washi cardstock, warm parchment, and varnished wood data-URL textures via
// offscreen Canvas (strictly ZERO SVGs, ZERO emojis!) and pairs hinged 3D DOM planes with a
// synced Canvas 2D particle/lighting VFX stage.

import { StageRenderer } from "../live-stage.js?v=7";
import { getProceduralTexture } from "../render-kit/textures.js?v=1";
import { clamp } from "../render-kit/palettes.js?v=2";

const _cssTexUrlCache = new Map();

export function getBakedCssTextureDataUrl(textureId = "washi_cardstock", tintHex = "#f5ebd6") {
  const key = `${textureId}:${tintHex}`;
  if (_cssTexUrlCache.has(key)) return _cssTexUrlCache.get(key);
  let dataUrl = "";
  if (typeof document !== "undefined" && typeof document.createElement === "function") {
    const c = document.createElement("canvas");
    c.width = 96;
    c.height = 96;
    const ctx = c.getContext("2d");
    if (ctx) {
      ctx.fillStyle = tintHex;
      ctx.fillRect(0, 0, 96, 96);
      const tile = getProceduralTexture(textureId);
      if (tile && typeof ctx.drawImage === "function") {
        ctx.globalAlpha = 0.28;
        ctx.drawImage(tile, 0, 0, 96, 96);
      }
      if (typeof c.toDataURL === "function") {
        try {
          dataUrl = c.toDataURL("image/png");
        } catch {
          dataUrl = "";
        }
      }
    }
  }
  _cssTexUrlCache.set(key, dataUrl);
  return dataUrl;
}

export class Css3DHybridEngineAdapter {
  constructor() {
    this.id = "ENGINE_F_CSS3D_HYBRID";
    this.badge = "CSS 3D";
    this.container = null;
    this.backdropCanvas = null;
    this.cssStageRoot = null;
    this.cssScenePivot = null;
    this.vfxCanvas = null;
    this.stageRenderer = null;
    this.modeModule = null;
    this.modeDomCtx = null;
    this.time = 0;
    this.disposed = false;
    this.ready = false;
  }

  async mount(containerEl, modeModule, hostContext = {}) {
    this.container = containerEl;
    this.modeModule = modeModule;
    this.disposed = false;
    containerEl.innerHTML = "";

    // 1. Rich 10-layer atmospheric tabletop/theater canvas backdrop + synced VFX layer
    const bgCanvas = document.createElement("canvas");
    bgCanvas.className = "live-theater-canvas live-engine-css3d-bg";
    bgCanvas.style.width = "100%";
    bgCanvas.style.height = "100%";
    bgCanvas.style.display = "block";
    containerEl.appendChild(bgCanvas);
    this.backdropCanvas = bgCanvas;

    this.stageRenderer = new StageRenderer(bgCanvas, {
      aspect: hostContext.aspect || "16:9",
      audio: hostContext.audio || null,
      isPreview: Boolean(hostContext.isPreview),
      suppressHudText: true
    });
    this.stageRenderer.registerMode(modeModule.id || "css3d_mode", {
      ...modeModule,
      pipeline: modeModule.pipeline || "PAPERCRAFT_SHADOWTHEATER"
    });
    this.stageRenderer.setMode(modeModule.id || "css3d_mode");

    // 2. Hardware-Accelerated CSS 3D Perspective Theater Plane (strictly behind DOM Readability Plane)
    if (!hostContext.isPreview) {
      const stageRoot = document.createElement("div");
      stageRoot.className = "live-engine-css3d-root";
      stageRoot.style.position = "absolute";
      stageRoot.style.inset = "0";
      stageRoot.style.perspective = "1050px";
      stageRoot.style.overflow = "hidden";
      stageRoot.style.pointerEvents = "none";

      const pivot = document.createElement("div");
      pivot.className = "live-engine-css3d-pivot";
      pivot.style.position = "absolute";
      pivot.style.inset = "0";
      pivot.style.transformStyle = "preserve-3d";
      stageRoot.appendChild(pivot);
      containerEl.appendChild(stageRoot);

      this.cssStageRoot = stageRoot;
      this.cssScenePivot = pivot;

      this.modeDomCtx = {
        root: stageRoot,
        pivot,
        getBakedCssTextureDataUrl,
        createPlane: ({
          width = "140px",
          height = "140px",
          left = "50%",
          top = "50%",
          tint = "#f5ebd6",
          textureId = "washi_cardstock",
          border = "2px solid rgba(232, 180, 76, 0.72)"
        } = {}) => {
          const el = document.createElement("div");
          el.className = "live-css3d-plane";
          el.style.position = "absolute";
          el.style.width = width;
          el.style.height = height;
          el.style.left = left;
          el.style.top = top;
          el.style.transformStyle = "preserve-3d";
          el.style.backfaceVisibility = "visible";
          el.style.backgroundColor = tint;
          const url = getBakedCssTextureDataUrl(textureId, tint);
          if (url) {
            el.style.backgroundImage = `url("${url}")`;
            el.style.backgroundSize = "96px 96px";
          }
          el.style.border = border;
          el.style.borderRadius = "6px";
          el.style.boxShadow = "0 18px 32px rgba(12, 10, 24, 0.58), inset 0 1px 0 rgba(250, 244, 232, 0.5)";
          pivot.appendChild(el);
          return el;
        }
      };

      if (typeof modeModule.setupCss3D === "function") {
        modeModule.setupCss3D(this.modeDomCtx);
      }
    }

    this.stageRenderer.resize();
    this.ready = true;
    return true;
  }

  resize() {
    this.stageRenderer?.resize();
  }

  setRevealCalm(active) {
    if (this.cssStageRoot) {
      this.cssStageRoot.style.opacity = active ? "0.78" : "1";
    }
    if (this.stageRenderer) {
      this.stageRenderer.revealCalm = active ? 1 : 0;
    }
    this._calmActive = Boolean(active);
  }

  onEvent(ev) {
    if (this.stageRenderer?.modeRenderer?.onEvent) {
      this.stageRenderer.modeRenderer.onEvent(ev, this.stageRenderer);
    }
    if (this.modeDomCtx && typeof this.modeModule?.onEventCss3D === "function") {
      this.modeModule.onEventCss3D(ev, this.modeDomCtx);
    }
  }

  renderFrame(rawDt, snapshot, tension = 0) {
    if (!this.ready || this.disposed) return;
    const dt = clamp(rawDt, 0.001, 0.05);
    this.time += dt;

    if (this.stageRenderer) {
      this.stageRenderer.updateSnapshot(snapshot);
      this.stageRenderer.renderSingleFrame(dt);
    }

    if (this.cssScenePivot) {
      const sway = this._calmActive ? 0.35 : 1;
      const tiltX = 8 + Math.sin(this.time * 0.65) * 2.2 * sway;
      const tiltY = Math.cos(this.time * 0.48) * 3.4 * sway;
      this.cssScenePivot.style.transform = `rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg)`;

      if (typeof this.modeModule?.updateCss3D === "function") {
        this.modeModule.updateCss3D({
          ...this.modeDomCtx,
          dt,
          time: this.time,
          tension,
          snapshot,
          modeState: snapshot?.room?.mode_state || {},
          players: snapshot?.players || []
        });
      }
    }
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.ready = false;
    this.stageRenderer?.stop();
    this.stageRenderer = null;
    this.cssStageRoot = null;
    this.cssScenePivot = null;
    this.modeDomCtx = null;
    if (this.container) {
      this.container.innerHTML = "";
    }
  }
}
