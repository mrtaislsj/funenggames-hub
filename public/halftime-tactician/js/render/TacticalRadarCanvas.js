// TacticalRadarCanvas.js - Live 32-Bit Tactical Minimap & Radial Play-Clock Scope
// Strict Zero-SVG, Zero-Emoji module

export class TacticalRadarCanvas {
  constructor(canvas) {
    this.canvas = canvas;
    this.running = false;
    this.rafId = null;
    this.state = {
      playClock: 100,
      maxPlayClock: 100,
      whistleLocked: true,
      isTrueFalse: false,
      booLocked: false,
      answerStreak: 0
    };
  }

  syncState(snapshot) {
    if (!snapshot) return;
    this.state = {
      playClock: snapshot.playClock ?? 100,
      maxPlayClock: snapshot.maxPlayClock || 100,
      whistleLocked: Boolean(snapshot.whistleLocked),
      isTrueFalse: Boolean(snapshot.isTrueFalse),
      booLocked: Boolean(snapshot.booLocked),
      answerStreak: snapshot.answerStreak || 0
    };
  }

  start() {
    if (this.running || !this.canvas) return;
    this.running = true;
    let tick = 0;
    const loop = () => {
      if (!this.running) return;
      tick += 1;
      this._draw(tick);
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    if (this.rafId) cancelAnimationFrame(this.rafId);
  }

  _draw(tick) {
    const c = this.canvas;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const W = c.width;
    const H = c.height;
    const cx = W / 2;
    const cy = H / 2;
    const R = Math.min(W, H) / 2 - 10;

    ctx.clearRect(0, 0, W, H);

    // Outer tactical housing circle
    ctx.fillStyle = "#030b17";
    ctx.beginPath();
    ctx.arc(cx, cy, R + 6, 0, Math.PI * 2);
    ctx.fill();

    // Radial Play-Clock LED Arc
    const pct = Math.max(0, Math.min(1, this.state.playClock / Math.max(1, this.state.maxPlayClock)));
    const clockColor = this.state.booLocked
      ? "#ef4444"
      : pct > 0.5
        ? "#34d399"
        : pct > 0.25
          ? "#fbbf24"
          : "#ef4444";

    ctx.strokeStyle = "rgba(30, 41, 59, 0.9)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, R + 2, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = clockColor;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, R + 2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
    ctx.stroke();

    // Inner tactical turf grid
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R - 4, 0, Math.PI * 2);
    ctx.clip();

    ctx.fillStyle = "#042f2e";
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "rgba(52, 211, 153, 0.22)";
    ctx.lineWidth = 1;
    for (let g = 22; g < W; g += 22) {
      ctx.beginPath();
      ctx.moveTo(g, 0);
      ctx.lineTo(g, H);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, g);
      ctx.lineTo(W, g);
      ctx.stroke();
    }

    // Pitch center line & circle
    ctx.strokeStyle = "rgba(0, 240, 255, 0.35)";
    ctx.beginPath();
    ctx.moveTo(cx, 14);
    ctx.lineTo(cx, H - 14);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, Math.PI * 2);
    ctx.stroke();

    // Sweeping tactical scan beam
    const angle = (tick * 0.035) % (Math.PI * 2);
    ctx.fillStyle = this.state.booLocked
      ? "rgba(239, 68, 68, 0.22)"
      : "rgba(0, 240, 255, 0.16)";
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, R - 4, angle, angle + 0.55);
    ctx.closePath();
    ctx.fill();

    // Squad blips (cyan/gold) vs Rival blips (crimson)
    const unlocked = !this.state.whistleLocked || this.state.isTrueFalse;
    const homeNodes = [
      [cx - 32, cy - 14],
      [cx - 12, cy + 18],
      [cx - 44, cy + 8],
      [cx + (unlocked ? 14 : -4), cy - 22]
    ];
    homeNodes.forEach(([nx, ny], i) => {
      const drift = Math.sin(tick * 0.08 + i) * 2;
      ctx.fillStyle = i === 0 ? "#00f0ff" : "#fde047";
      ctx.fillRect(Math.round(nx + drift - 3), Math.round(ny - 3), 6, 6);
    });

    const awayNodes = [
      [cx + 20, cy - 12],
      [cx + 28, cy + 16],
      [cx + 42, cy + 2]
    ];
    awayNodes.forEach(([nx, ny], i) => {
      const drift = Math.cos(tick * 0.07 + i) * 2;
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(Math.round(nx - 3), Math.round(ny + drift - 3), 5, 5);
    });

    ctx.restore();

    // Center bottom Play-Clock digital readout pill
    ctx.fillStyle = "rgba(2, 6, 23, 0.88)";
    ctx.fillRect(cx - 34, H - 30, 68, 16);
    ctx.fillStyle = clockColor;
    ctx.font = "bold 10px monospace";
    ctx.textAlign = "center";
    ctx.fillText(`CLK ${this.state.playClock}S`, cx, H - 19);
  }
}
