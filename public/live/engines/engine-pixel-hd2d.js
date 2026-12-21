// Engine D — HD-2D 32-Bit Integer Pixel Buffer (`Canvas 2D`, `imageSmoothingEnabled = false`)
// Renders crisp 480x270 (16:9 Host), 480x360 (4:3 Student/MP), and 160x90 (Preview) integer pixel
// scenes upscaled with CSS `image-rendering: pixelated`, 4x4 Bayer dithering, scanline reflections,
// subtractive darkness pools, and additive pixel bloom — keeping ALL readable UI text on the DOM plane.

import { StageRenderer } from "../live-stage.js?v=7";
import { clamp } from "../render-kit/palettes.js?v=2";

export class PixelHd2dEngineAdapter {
  constructor() {
    this.id = "ENGINE_D_PIXEL_HD2D";
    this.badge = "HD-2D";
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
    canvas.className = "live-theater-canvas live-engine-pixel-hd2d";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    canvas.style.imageRendering = "pixelated";
    containerEl.appendChild(canvas);
    this.canvas = canvas;

    this.stageRenderer = new StageRenderer(canvas, {
      aspect: hostContext.aspect || "16:9",
      audio: hostContext.audio || null,
      isPreview: Boolean(hostContext.isPreview),
      suppressHudText: true
    });
    const pixelModule = { ...modeModule, pipeline: "PIXEL_HD2D" };
    this.stageRenderer.registerMode(modeModule.id || "pixel_mode", pixelModule);
    this.stageRenderer.setMode(modeModule.id || "pixel_mode");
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
