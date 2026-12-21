// Engine E — High-DPI Artistic & Procedural Vector-Free Canvas 2D
// Powers Hand-Painted Gouache & Watercolor Storybooks, Illustrated Comic / Inked Blueprints,
// and serves as the universal zero-WebGL fallback engine for Engines A, B, C, and F.
// Native DPR capped at <= 2 (stepping down to 1.5 under heavy load), pre-baked paper/weave grain,
// tapered Bezier ink contours, and zero readable UI text inside the canvas buffer.

import { StageRenderer } from "../live-stage.js?v=7";
import { clamp } from "../render-kit/palettes.js?v=2";

export class ArtisticCanvas2DEngineAdapter {
  constructor() {
    this.id = "ENGINE_E_CANVAS_ART";
    this.badge = "ART 2D";
    this.container = null;
    this.canvas = null;
    this.stageRenderer = null;
    this.disposed = false;
    this.ready = false;
  }

  async mount(containerEl, modeModule, hostContext = {}) {
    this.container = containerEl;
    this.disposed = false;
    containerEl.innerHTML = "";

    const canvas = document.createElement("canvas");
    canvas.className = "live-theater-canvas live-engine-art-canvas2d";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    canvas.style.imageRendering = "auto";
    containerEl.appendChild(canvas);
    this.canvas = canvas;

    this.stageRenderer = new StageRenderer(canvas, {
      aspect: hostContext.aspect || "16:9",
      audio: hostContext.audio || null,
      isPreview: Boolean(hostContext.isPreview),
      suppressHudText: true
    });
    const resolvedPipeline =
      modeModule.pipeline && modeModule.pipeline !== "PIXEL_HD2D"
        ? modeModule.pipeline
        : "PAINTERLY_STORYBOOK";
    this.stageRenderer.registerMode(modeModule.id || "art_mode", {
      ...modeModule,
      pipeline: resolvedPipeline
    });
    this.stageRenderer.setMode(modeModule.id || "art_mode");
    this.stageRenderer.resize();

    this.ready = true;
    return true;
  }

  resize() {
    this.stageRenderer?.resize();
  }

  setRevealCalm(active) {
    if (this.stageRenderer) {
      this.stageRenderer.revealCalm = active ? 1 : 0;
    }
  }

  onEvent(ev) {
    if (this.stageRenderer?.modeRenderer?.onEvent) {
      this.stageRenderer.modeRenderer.onEvent(ev, this.stageRenderer);
    }
  }

  renderFrame(rawDt, snapshot) {
    if (!this.ready || this.disposed || !this.stageRenderer) return;
    const dt = clamp(rawDt, 0.001, 0.05);
    this.stageRenderer.updateSnapshot(snapshot);
    this.stageRenderer.renderSingleFrame(dt);
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.ready = false;
    this.stageRenderer?.stop();
    this.stageRenderer = null;
    if (this.container) {
      this.container.innerHTML = "";
    }
  }
}
