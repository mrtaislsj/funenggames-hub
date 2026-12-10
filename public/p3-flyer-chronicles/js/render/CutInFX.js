// Cross-Exam Chronicles — 16-Bit Full-Screen Canvas Comic Cut-Ins (ZERO SVG)

export class CutInFX {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.active = null;
    this.rafId = null;
    this.resize();
    window.addEventListener("resize", () => this.resize());
  }

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  // Trigger a dramatic 16-bit courtroom cut-in ("HOLD IT!", "OBJECTION!", "RED STRING!", etc.)
  play(text, theme = "blue", durationMs = 950) {
    const palettes = {
      blue: { bg: "#12347a", stripe: "#4ea1ff", text: "#fff7cc", border: "#ffd659" },
      crimson: { bg: "#8f111d", stripe: "#ff4d4d", text: "#fff5b8", border: "#ffd659" },
      gold: { bg: "#8c5708", stripe: "#ffd659", text: "#ffffff", border: "#fff0a8" },
      danger: { bg: "#4a080e", stripe: "#d91c2b", text: "#ff9e9e", border: "#ff4d4d" }
    };

    this.active = {
      text,
      palette: palettes[theme] || palettes.blue,
      start: performance.now(),
      duration: durationMs
    };

    // Apply damped camera shake to app shell
    const shell = document.getElementById("app-shell");
    if (shell) {
      shell.classList.remove("shake-heavy");
      void shell.offsetWidth;
      shell.classList.add("shake-heavy");
    }

    if (!this.rafId) {
      const tick = (now) => {
        if (!this.active) {
          this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
          this.rafId = null;
          return;
        }
        const elapsed = now - this.active.start;
        const p = elapsed / this.active.duration;
        if (p >= 1) {
          this.active = null;
          this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
          this.rafId = null;
          return;
        }
        this.renderFrame(p);
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }
  }

  renderFrame(p) {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const { text, palette } = this.active;

    ctx.clearRect(0, 0, w, h);

    // Entrance slam (0 -> 0.16), hold (0.16 -> 0.78), exit fade (0.78 -> 1.0)
    const enter = Math.min(1, p / 0.16);
    const exit = p > 0.78 ? 1 - (p - 0.78) / 0.22 : 1;
    const alpha = Math.min(enter, exit);

    ctx.save();
    ctx.globalAlpha = alpha;

    // Angled 16-bit comic banner strip across screen center
    const bandH = Math.min(148, h * 0.22);
    const cy = h * 0.44;
    ctx.translate(w / 2, cy);
    ctx.rotate(-0.075);

    const slideX = (1 - enter) * -w * 0.65;
    ctx.translate(slideX, 0);

    // Dark border bar
    ctx.fillStyle = "#0a0604";
    ctx.fillRect(-w, -bandH / 2 - 8, w * 2, bandH + 16);

    // Gold trim
    ctx.fillStyle = palette.border;
    ctx.fillRect(-w, -bandH / 2 - 4, w * 2, bandH + 8);

    // Core color bar
    ctx.fillStyle = palette.bg;
    ctx.fillRect(-w, -bandH / 2, w * 2, bandH);

    // Animated 16-bit speed lines inside banner
    ctx.fillStyle = palette.stripe;
    const offset = (p * 1100) % 160;
    for (let i = -8; i < 12; i++) {
      const yLine = -bandH / 2 + 12 + ((i * 19) % (bandH - 24));
      const xLine = -w + ((i * 230 + offset * 4) % (w * 2));
      ctx.fillRect(xLine, yLine, 120 + (i % 3) * 45, 4);
    }

    // Crisp 16-bit Pixel Typography with hard shadow
    const fontSize = Math.max(24, Math.min(54, Math.floor(w / 20)));
    ctx.font = `900 ${fontSize}px 'Press Start 2P', monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // Impact zoom scale on entrance
    const scale = 1 + (1 - enter) * 0.45;
    ctx.scale(scale, scale);

    ctx.fillStyle = "#080402";
    ctx.fillText(text, 6, 6);
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#140b07";
    ctx.strokeText(text, 0, 0);
    ctx.fillStyle = palette.text;
    ctx.fillText(text, 0, 0);

    ctx.restore();
  }
}
