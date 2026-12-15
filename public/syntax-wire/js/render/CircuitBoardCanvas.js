// CircuitBoardCanvas.js - Interactive 32-Bit Bomb PCB, 7-Segment LED Timer, 4 Clickable Wires & Cutter Physics
// Strict Zero-SVG, Zero-Emoji module

import { WIRE_CHANNELS } from "../../data/prepositions_p3.js";

const LOGICAL_W = 780;
const LOGICAL_H = 350;

// 7-segment bitmask: [top, topRight, bottomRight, bottom, bottomLeft, topLeft, middle]
const SEGMENTS = {
  "0": [1, 1, 1, 1, 1, 1, 0],
  "1": [0, 1, 1, 0, 0, 0, 0],
  "2": [1, 1, 0, 1, 1, 0, 1],
  "3": [1, 1, 1, 1, 0, 0, 1],
  "4": [0, 1, 1, 0, 0, 1, 1],
  "5": [1, 0, 1, 1, 0, 1, 1],
  "6": [1, 0, 1, 1, 1, 1, 1],
  "7": [1, 1, 1, 0, 0, 0, 0],
  "8": [1, 1, 1, 1, 1, 1, 1],
  "9": [1, 1, 1, 1, 0, 1, 1]
};

function cubicPoint(p0, p1, p2, p3, t) {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;
  return {
    x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
    y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y
  };
}

export class CircuitBoardCanvas {
  constructor(canvas, { onWireSelect, onWireHover } = {}) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext("2d") : null;
    this.onWireSelect = onWireSelect || null;
    this.onWireHover = onWireHover || null;

    this.time = 0;
    this.hoveredWire = -1;
    this.externalHoverWire = -1;
    this.snapshot = null;
    this.reducedMotion = false;

    // Active snip / short-circuit animation state
    this.snipAnim = null;

    this.traces = [
      [{ x: 240, y: 112 }, { x: 320, y: 112 }, { x: 345, y: 136 }, { x: 520, y: 136 }, { x: 555, y: 118 }, { x: 635, y: 118 }],
      [{ x: 235, y: 185 }, { x: 300, y: 185 }, { x: 325, y: 165 }, { x: 470, y: 165 }, { x: 500, y: 192 }, { x: 635, y: 192 }],
      [{ x: 240, y: 248 }, { x: 335, y: 248 }, { x: 360, y: 226 }, { x: 515, y: 226 }, { x: 545, y: 252 }, { x: 635, y: 252 }],
      [{ x: 235, y: 308 }, { x: 355, y: 308 }, { x: 380, y: 290 }, { x: 530, y: 290 }, { x: 560, y: 310 }, { x: 635, y: 310 }]
    ];

    this.setupHiDpi();
    this.bindPointerEvents();
  }

  setupHiDpi() {
    if (!this.canvas || typeof window === "undefined") return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = LOGICAL_W * dpr;
    this.canvas.height = LOGICAL_H * dpr;
    if (this.ctx) {
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  setExternalHover(index) {
    this.externalHoverWire = Number.isInteger(index) ? index : -1;
  }

  setReducedMotion(flag) {
    this.reducedMotion = Boolean(flag);
  }

  syncSnapshot(snapshot) {
    const prevCircuitId = this.snapshot?.circuit?.id;
    this.snapshot = snapshot;
    if (snapshot?.state === "ACTIVE_WIRE" && snapshot?.circuit?.id !== prevCircuitId) {
      this.snipAnim = null;
    }
    if (snapshot?.state === "ACTIVE_WIRE" && !snapshot?.lastSnip) {
      this.snipAnim = null;
    }
  }

  triggerSnipAnimation({ chosenIndex, correctIndex, correct }) {
    this.snipAnim = {
      chosenIndex,
      correctIndex,
      correct,
      elapsed: 0
    };
  }

  getWireCurves(circuitId = 1) {
    // Subtle per-circuit curve variation so each node's wiring harness feels alive
    const shift = ((circuitId * 7) % 5) - 2;
    const leftX = 204;
    const rightX = 612;
    const baseYs = [132, 186, 240, 294];
    const archOffsets = [
      { c1y: -22 + shift * 3, c2y: 18 - shift * 2 },
      { c1y: 20 - shift * 2, c2y: -24 + shift * 3 },
      { c1y: -18 + shift * 2, c2y: 22 + shift * 2 },
      { c1y: 22 + shift * 2, c2y: -18 - shift * 3 }
    ];

    return WIRE_CHANNELS.map((ch, i) => {
      const y0 = baseYs[i];
      const y3 = baseYs[i];
      return {
        channel: ch,
        index: i,
        badgeRect: { x: 34, y: y0 - 18, w: 158, h: 36 },
        p0: { x: leftX, y: y0 },
        p1: { x: leftX + 128, y: y0 + archOffsets[i].c1y },
        p2: { x: rightX - 128, y: y3 + archOffsets[i].c2y },
        p3: { x: rightX, y: y3 }
      };
    });
  }

  clientToLogical(clientX, clientY) {
    if (!this.canvas) return { x: -1, y: -1 };
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: -1, y: -1 };
    return {
      x: ((clientX - rect.left) / rect.width) * LOGICAL_W,
      y: ((clientY - rect.top) / rect.height) * LOGICAL_H
    };
  }

  getWireMidpointScreenPos(wireIndex) {
    if (!this.canvas) return null;
    const rect = this.canvas.getBoundingClientRect();
    const curves = this.getWireCurves(this.snapshot?.circuit?.id || 1);
    const c = curves[wireIndex];
    if (!c) return null;
    const mid = cubicPoint(c.p0, c.p1, c.p2, c.p3, 0.5);
    return {
      x: rect.left + (mid.x / LOGICAL_W) * rect.width,
      y: rect.top + (mid.y / LOGICAL_H) * rect.height
    };
  }

  hitTestWire(lx, ly) {
    const curves = this.getWireCurves(this.snapshot?.circuit?.id || 1);
    let bestIdx = -1;
    let bestDist = 20;

    for (const c of curves) {
      // Check left terminal badge box
      const b = c.badgeRect;
      if (lx >= b.x && lx <= b.x + b.w && ly >= b.y && ly <= b.y + b.h) {
        return c.index;
      }
      // Sample 28 points along cubic Bezier wire
      for (let s = 0; s <= 28; s++) {
        const pt = cubicPoint(c.p0, c.p1, c.p2, c.p3, s / 28);
        const dx = lx - pt.x;
        const dy = ly - pt.y;
        const dist = Math.hypot(dx, dy);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = c.index;
        }
      }
    }
    return bestIdx;
  }

  bindPointerEvents() {
    if (!this.canvas) return;

    this.canvas.addEventListener("pointermove", (e) => {
      if (this.snapshot?.state !== "ACTIVE_WIRE") {
        if (this.hoveredWire !== -1) {
          this.hoveredWire = -1;
          this.canvas.style.cursor = "default";
          if (this.onWireHover) this.onWireHover(-1);
        }
        return;
      }
      const pt = this.clientToLogical(e.clientX, e.clientY);
      const hit = this.hitTestWire(pt.x, pt.y);
      if (hit !== this.hoveredWire) {
        this.hoveredWire = hit;
        this.canvas.style.cursor = hit >= 0 ? "pointer" : "default";
        if (this.onWireHover) this.onWireHover(hit);
      }
    });

    this.canvas.addEventListener("pointerleave", () => {
      if (this.hoveredWire !== -1) {
        this.hoveredWire = -1;
        this.canvas.style.cursor = "default";
        if (this.onWireHover) this.onWireHover(-1);
      }
    });

    this.canvas.addEventListener("pointerdown", (e) => {
      if (this.snapshot?.state !== "ACTIVE_WIRE") return;
      const pt = this.clientToLogical(e.clientX, e.clientY);
      const hit = this.hitTestWire(pt.x, pt.y);
      if (hit >= 0 && this.onWireSelect) {
        e.preventDefault();
        this.onWireSelect(hit);
      }
    });
  }

  render(dt = 0.016) {
    const ctx = this.ctx;
    if (!ctx) return;

    const mult = this.snapshot?.clockMultiplier || 1;
    this.time += dt * (this.reducedMotion ? 0.25 : 1);
    if (this.snipAnim) {
      this.snipAnim.elapsed += dt;
    }

    ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

    this.drawOuterChassis(ctx);
    this.drawTopTelemetryFaceplate(ctx, mult);
    this.drawPcbSubstrateAndTraces(ctx, mult);
    this.drawWiresAndTerminals(ctx, mult);
  }

  drawOuterChassis(ctx) {
    // Heavy gunmetal bomb housing
    const grad = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
    grad.addColorStop(0, "#243044");
    grad.addColorStop(0.5, "#131b2b");
    grad.addColorStop(1, "#0b101b");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    // Metallic bevel border
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, LOGICAL_W - 4, LOGICAL_H - 4);

    // Hazard stripe trim top-right & bottom-right
    ctx.save();
    ctx.beginPath();
    ctx.rect(14, 6, LOGICAL_W - 28, 5);
    ctx.clip();
    for (let x = -20; x < LOGICAL_W + 20; x += 22) {
      ctx.fillStyle = (x / 22) % 2 === 0 ? "#f59e0b" : "#0f172a";
      ctx.beginPath();
      ctx.moveTo(x, 6);
      ctx.lineTo(x + 12, 6);
      ctx.lineTo(x + 6, 11);
      ctx.lineTo(x - 6, 11);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 4 Corner hex bolts
    const bolts = [
      [12, 14],
      [LOGICAL_W - 12, 14],
      [12, LOGICAL_H - 12],
      [LOGICAL_W - 12, LOGICAL_H - 12]
    ];
    for (const [bx, by] of bolts) {
      ctx.fillStyle = "#090d16";
      ctx.beginPath();
      ctx.arc(bx, by, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#64748b";
      ctx.beginPath();
      ctx.arc(bx, by, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(bx - 3, by - 1, 6, 2);
    }
  }

  drawTopTelemetryFaceplate(ctx, mult) {
    // Recessed dark faceplate bar
    ctx.fillStyle = "#070b13";
    ctx.fillRect(22, 18, LOGICAL_W - 44, 64);
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(22, 18, LOGICAL_W - 44, 64);

    // 1. Left: 7-Segment LED Countdown Display
    ctx.fillStyle = "#02040a";
    ctx.fillRect(32, 25, 206, 50);
    ctx.strokeStyle = mult >= 4 ? "#ef4444" : mult >= 2 ? "#f59e0b" : "#1e293b";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(32, 25, 206, 50);

    const rem = Math.max(0, this.snapshot?.remainingSec ?? 180);
    const mins = Math.floor(rem / 60);
    const secs = Math.floor(rem % 60);
    const tenths = Math.floor((rem * 10) % 10);
    const digits = [
      String(Math.floor(mins / 10)),
      String(mins % 10),
      ":",
      String(Math.floor(secs / 10)),
      String(secs % 10),
      ".",
      String(tenths)
    ];

    const ledColor =
      this.snapshot?.state === "EXPLANATION_PAUSE"
        ? "#38bdf8"
        : mult >= 4 || rem <= 20
          ? "#ef4444"
          : mult >= 2 || rem <= 45
            ? "#f59e0b"
            : "#10b981";

    let cursorX = 45;
    for (const ch of digits) {
      if (ch === ":") {
        const blink = this.snapshot?.state === "EXPLANATION_PAUSE" || Math.sin(this.time * 8) > -0.3;
        ctx.fillStyle = blink ? ledColor : "rgba(148, 163, 184, 0.12)";
        ctx.fillRect(cursorX + 2, 39, 4, 4);
        ctx.fillRect(cursorX + 2, 53, 4, 4);
        cursorX += 11;
      } else if (ch === ".") {
        ctx.fillStyle = ledColor;
        ctx.fillRect(cursorX + 1, 61, 4, 4);
        cursorX += 9;
      } else {
        this.drawSevenSegDigit(ctx, cursorX, 32, 20, 34, ch, ledColor);
        cursorX += 27;
      }
    }

    // 2. Center: 20-Circuit Vault LED Matrix
    ctx.fillStyle = "#040812";
    ctx.fillRect(250, 25, 310, 50);
    ctx.strokeStyle = "#1e293b";
    ctx.strokeRect(250, 25, 310, 50);

    const sectorCode = this.snapshot?.sector?.code || "SEC-01";
    const nodeCode = this.snapshot?.circuit?.code || "NODE-01";
    const pausedTag = this.snapshot?.state === "EXPLANATION_PAUSE" ? " // TIMER PAUSED" : "";
    ctx.fillStyle = "#94a3b8";
    ctx.font = "bold 10px monospace";
    ctx.textAlign = "left";
    ctx.fillText(`${sectorCode} :: ${nodeCode}${pausedTag}`, 262, 38);

    const total = this.snapshot?.totalCircuits || 20;
    const history = this.snapshot?.history || [];
    const curIdx = this.snapshot?.currentIndex || 0;
    const cols = Math.min(10, total);
    for (let i = 0; i < total; i++) {
      const row = Math.floor(i / 10);
      const col = i % 10;
      const lx = 262 + col * 29;
      const ly = total > 10 ? 45 + row * 13 : 50;
      const rec = history[i];

      let fill = "#1e293b";
      if (rec) {
        fill = rec.correct ? "#10b981" : "#ef4444";
      } else if (i === curIdx && this.snapshot?.state === "ACTIVE_WIRE") {
        fill = Math.sin(this.time * 7) > 0 ? "#e2e8f0" : "#38bdf8";
      }
      ctx.fillStyle = fill;
      ctx.fillRect(lx, ly, 21, 8);
    }

    // 3. Right: Clock Speed Hazard Gauge (1X / 2X / 4X / 8X)
    ctx.fillStyle = "#040812";
    ctx.fillRect(572, 25, 174, 50);
    ctx.strokeStyle = mult >= 2 ? "#f59e0b" : "#1e293b";
    ctx.strokeRect(572, 25, 174, 50);

    ctx.fillStyle = mult >= 4 ? "#fca5a5" : "#94a3b8";
    ctx.font = "bold 10px monospace";
    ctx.textAlign = "left";
    ctx.fillText("CLOCK DRAIN RATE", 582, 38);

    const tiers = [1, 2, 4, 8];
    tiers.forEach((tier, idx) => {
      const tx = 582 + idx * 40;
      const ty = 44;
      const active = mult === tier;
      const passed = mult >= tier;
      const bg = active
        ? tier >= 4
          ? "#ef4444"
          : tier === 2
            ? "#f59e0b"
            : "#10b981"
        : passed
          ? "#451a03"
          : "#0f172a";

      ctx.fillStyle = bg;
      ctx.fillRect(tx, ty, 34, 24);
      ctx.strokeStyle = active ? "#ffffff" : "#334155";
      ctx.lineWidth = 1;
      ctx.strokeRect(tx, ty, 34, 24);

      ctx.fillStyle = active ? "#020617" : "#64748b";
      ctx.font = "bold 11px monospace";
      ctx.textAlign = "center";
      ctx.fillText(`${tier}X`, tx + 17, ty + 16);
    });
  }

  drawSevenSegDigit(ctx, x, y, w, h, char, litColor) {
    const mask = SEGMENTS[char] || SEGMENTS["0"];
    const dimColor = "rgba(148, 163, 184, 0.09)";
    const t = 3.6;
    const half = h / 2;

    const rects = [
      [x + t, y, w - t * 2, t], // top
      [x + w - t, y + t, t, half - t * 1.5], // topRight
      [x + w - t, y + half + t * 0.5, t, half - t * 1.5], // bottomRight
      [x + t, y + h - t, w - t * 2, t], // bottom
      [x, y + half + t * 0.5, t, half - t * 1.5], // bottomLeft
      [x, y + t, t, half - t * 1.5], // topLeft
      [x + t, y + half - t * 0.5, w - t * 2, t] // middle
    ];

    rects.forEach(([rx, ry, rw, rh], idx) => {
      ctx.fillStyle = mask[idx] ? litColor : dimColor;
      ctx.fillRect(rx, ry, rw, rh);
    });
  }

  drawPcbSubstrateAndTraces(ctx, mult) {
    // Recessed dark emerald-obsidian PCB board
    const pcbGrad = ctx.createLinearGradient(22, 92, 22, 332);
    pcbGrad.addColorStop(0, "#06211d");
    pcbGrad.addColorStop(0.5, "#041715");
    pcbGrad.addColorStop(1, "#03100f");
    ctx.fillStyle = pcbGrad;
    ctx.fillRect(22, 92, LOGICAL_W - 44, 240);

    ctx.strokeStyle = "#0f3d36";
    ctx.lineWidth = 2;
    ctx.strokeRect(22, 92, LOGICAL_W - 44, 240);

    // Subtle solder-mask grid dots
    ctx.fillStyle = "rgba(45, 212, 191, 0.08)";
    for (let gx = 220; gx < 610; gx += 24) {
      for (let gy = 106; gy < 324; gy += 24) {
        ctx.fillRect(gx, gy, 2, 2);
      }
    }

    // Surface-mounted microchips on the PCB beneath the wires
    this.drawMicrochip(ctx, 356, 134, 96, 46, "PREPO-MCU", "32-BIT");
    this.drawMicrochip(ctx, 368, 232, 76, 38, "VAULT-ROM", "P3-ENG");

    // Gold/teal PCB copper traces + animated electron pulse packets
    ctx.lineWidth = 2.2;
    this.traces.forEach((pts, idx) => {
      ctx.strokeStyle = "rgba(20, 184, 166, 0.24)";
      ctx.beginPath();
      pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();

      // Animated data packet traveling along trace
      const segIndex = Math.floor((this.time * (1.5 + mult * 0.5) + idx * 1.3) % (pts.length - 1));
      const segFrac = (this.time * (1.5 + mult * 0.5) + idx * 1.3) % 1;
      const a = pts[segIndex];
      const b = pts[segIndex + 1];
      if (a && b) {
        const px = a.x + (b.x - a.x) * segFrac;
        const py = a.y + (b.y - a.y) * segFrac;
        ctx.fillStyle = mult >= 4 ? "#fca5a5" : "#5eead4";
        ctx.fillRect(px - 3, py - 2, 6, 4);
      }
    });

    // Right-hand Detonator Core Bus Block
    ctx.fillStyle = "#111827";
    ctx.fillRect(622, 102, 122, 218);
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 2;
    ctx.strokeRect(622, 102, 122, 218);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "bold 10px monospace";
    ctx.textAlign = "center";
    ctx.fillText("DETONATOR BUS", 683, 118);
  }

  drawMicrochip(ctx, x, y, w, h, line1, line2) {
    // IC legs
    ctx.fillStyle = "#94a3b8";
    for (let lx = x + 8; lx < x + w - 6; lx += 10) {
      ctx.fillRect(lx, y - 4, 4, 4);
      ctx.fillRect(lx, y + h, 4, 4);
    }
    ctx.fillStyle = "#090f1a";
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, w, h);

    ctx.fillStyle = "#64748b";
    ctx.font = "bold 9px monospace";
    ctx.textAlign = "center";
    ctx.fillText(line1, x + w / 2, y + h / 2 - 2);
    ctx.fillStyle = "#38bdf8";
    ctx.fillText(line2, x + w / 2, y + h / 2 + 10);
  }

  drawWiresAndTerminals(ctx, mult) {
    const circuit = this.snapshot?.circuit;
    const options = circuit?.options || ["in", "on", "under", "to"];
    const curves = this.getWireCurves(circuit?.id || 1);
    const activeHover = this.hoveredWire >= 0 ? this.hoveredWire : this.externalHoverWire;
    const isInteractive = this.snapshot?.state === "ACTIVE_WIRE";

    curves.forEach((c, idx) => {
      const ch = c.channel;
      const word = options[idx] || "";
      const isHovered = isInteractive && activeHover === idx;
      const isChosenSnip = this.snipAnim && this.snipAnim.chosenIndex === idx;
      const isRevealedSafe =
        this.snipAnim && !this.snipAnim.correct && this.snipAnim.correctIndex === idx;

      // 1. Left Preposition Terminal Tag Badge ([A] in)
      const b = c.badgeRect;
      ctx.fillStyle = isHovered ? "#1e293b" : "#0b1322";
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.strokeStyle = isHovered || isRevealedSafe ? ch.glow : ch.hex;
      ctx.lineWidth = isHovered || isRevealedSafe ? 2.5 : 1.5;
      ctx.strokeRect(b.x, b.y, b.w, b.h);

      // Colored letter pill on left of badge
      ctx.fillStyle = ch.hex;
      ctx.fillRect(b.x + 4, b.y + 4, 28, b.h - 8);
      ctx.fillStyle = "#020617";
      ctx.font = "bold 14px monospace";
      ctx.textAlign = "center";
      ctx.fillText(ch.letter, b.x + 18, b.y + 23);

      // Preposition option text on PCB lug
      ctx.fillStyle = isHovered ? "#ffffff" : "#e2e8f0";
      ctx.font = "bold 16px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(word, b.x + 42, b.y + 24);

      // Brass screw lug at p0 and p3
      this.drawBrassLug(ctx, c.p0.x, c.p0.y);
      this.drawBrassLug(ctx, c.p3.x, c.p3.y);

      // Right-hand Detonator Status SMD LED
      let ledFill = "#1e293b";
      if (isChosenSnip) {
        ledFill = this.snipAnim.correct ? "#10b981" : "#ef4444";
      } else if (isRevealedSafe) {
        ledFill = "#10b981";
      }
      ctx.fillStyle = ledFill;
      ctx.fillRect(640, c.p3.y - 8, 16, 16);
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = 1;
      ctx.strokeRect(640, c.p3.y - 8, 16, 16);

      ctx.fillStyle = isChosenSnip || isRevealedSafe ? "#e2e8f0" : "#64748b";
      ctx.font = "bold 10px monospace";
      ctx.textAlign = "left";
      const statusText = isChosenSnip
        ? this.snipAnim.correct
          ? "SNIPPED"
          : "SHORT!"
        : isRevealedSafe
          ? "SAFE KEY"
          : `CH-0${idx + 1}`;
      ctx.fillText(statusText, 664, c.p3.y + 4);

      // 2. Wire Cable Rendering (Intact vs Severed vs Short-Circuited)
      if (isChosenSnip && this.snipAnim.correct) {
        this.drawSeveredSafeWire(ctx, c, this.snipAnim.elapsed);
      } else {
        this.drawIntactWire(ctx, c, {
          isHovered,
          isShorted: Boolean(isChosenSnip && !this.snipAnim.correct),
          isRevealedSafe,
          mult,
          shortElapsed: isChosenSnip ? this.snipAnim.elapsed : 0
        });
      }

      // 3. Hover Wire-Cutter Reticle Preview
      if (isHovered) {
        const mid = cubicPoint(c.p0, c.p1, c.p2, c.p3, 0.5);
        this.drawWireCutterSprite(ctx, mid.x, mid.y, 0.38, ch.glow);
      }
    });
  }

  drawBrassLug(ctx, x, y) {
    ctx.fillStyle = "#78350f";
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.arc(x, y, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fef3c7";
    ctx.fillRect(x - 3, y - 1, 6, 2);
  }

  drawIntactWire(ctx, c, { isHovered, isShorted, isRevealedSafe, mult, shortElapsed }) {
    const ch = c.channel;
    const jitter =
      !this.reducedMotion && mult >= 4
        ? Math.sin(this.time * 36 + c.index * 2.1) * (mult >= 8 ? 2.2 : 1.1)
        : 0;

    const p1 = { x: c.p1.x, y: c.p1.y + jitter };
    const p2 = { x: c.p2.x, y: c.p2.y - jitter };

    // PCB drop shadow
    ctx.save();
    ctx.strokeStyle = "rgba(0, 0, 0, 0.55)";
    ctx.lineWidth = 13;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(c.p0.x, c.p0.y + 7);
    ctx.bezierCurveTo(p1.x, p1.y + 7, p2.x, p2.y + 7, c.p3.x, c.p3.y + 7);
    ctx.stroke();

    // Hover or revealed-safe halo
    if (isHovered || isRevealedSafe) {
      ctx.strokeStyle = isRevealedSafe ? "rgba(16, 185, 129, 0.55)" : ch.glow;
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(c.p0.x, c.p0.y);
      ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, c.p3.x, c.p3.y);
      ctx.stroke();
    }

    // Dark outer cable outline
    ctx.strokeStyle = isShorted ? "#1f2937" : ch.dark;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(c.p0.x, c.p0.y);
    ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, c.p3.x, c.p3.y);
    ctx.stroke();

    // Main colored PVC insulation jacket
    ctx.strokeStyle = isShorted ? "#4b5563" : ch.hex;
    ctx.lineWidth = 8.5;
    ctx.beginPath();
    ctx.moveTo(c.p0.x, c.p0.y);
    ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, c.p3.x, c.p3.y);
    ctx.stroke();

    // Braided 32-bit stripe segments
    ctx.strokeStyle = "rgba(15, 23, 42, 0.28)";
    ctx.lineWidth = 8;
    ctx.setLineDash([5, 9]);
    ctx.beginPath();
    ctx.moveTo(c.p0.x, c.p0.y);
    ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, c.p3.x, c.p3.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Specular highlight along top edge
    ctx.strokeStyle = "rgba(255, 255, 255, 0.42)";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(c.p0.x, c.p0.y - 2);
    ctx.bezierCurveTo(p1.x, p1.y - 2, p2.x, p2.y - 2, c.p3.x, c.p3.y - 2);
    ctx.stroke();

    // Short-circuit plasma arc surge along wire
    if (isShorted && shortElapsed < 1.1) {
      ctx.strokeStyle = shortElapsed % 0.12 < 0.06 ? "#ffffff" : "#ef4444";
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let s = 0; s <= 18; s++) {
        const pt = cubicPoint(c.p0, p1, p2, c.p3, s / 18);
        const jagX = pt.x + (Math.sin(s * 13 + this.time * 60) * 6);
        const jagY = pt.y + (Math.cos(s * 17 + this.time * 55) * 9);
        if (s === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(jagX, jagY);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  drawSeveredSafeWire(ctx, c, elapsed) {
    const ch = c.channel;
    const recoil = Math.min(1, elapsed * 5.5);
    const gapSpread = 16 + recoil * 18;
    const curlLift = recoil * 16;

    const mid = cubicPoint(c.p0, c.p1, c.p2, c.p3, 0.5);
    const leftTip = { x: mid.x - gapSpread, y: mid.y - curlLift };
    const rightTip = { x: mid.x + gapSpread, y: mid.y + curlLift * 0.85 };

    ctx.save();
    ctx.lineCap = "round";

    // Draw two severed halves
    const halves = [
      { a: c.p0, ctrl: { x: c.p1.x - 24, y: c.p1.y - curlLift * 0.5 }, b: leftTip },
      { a: c.p3, ctrl: { x: c.p2.x + 24, y: c.p2.y + curlLift * 0.5 }, b: rightTip }
    ];

    for (const h of halves) {
      ctx.strokeStyle = "rgba(0, 0, 0, 0.48)";
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(h.a.x, h.a.y + 6);
      ctx.quadraticCurveTo(h.ctrl.x, h.ctrl.y + 6, h.b.x, h.b.y + 6);
      ctx.stroke();

      ctx.strokeStyle = ch.dark;
      ctx.lineWidth = 11.5;
      ctx.beginPath();
      ctx.moveTo(h.a.x, h.a.y);
      ctx.quadraticCurveTo(h.ctrl.x, h.ctrl.y, h.b.x, h.b.y);
      ctx.stroke();

      ctx.strokeStyle = ch.hex;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(h.a.x, h.a.y);
      ctx.quadraticCurveTo(h.ctrl.x, h.ctrl.y, h.b.x, h.b.y);
      ctx.stroke();

      // Exposed gleaming copper core strands at severed tip
      ctx.fillStyle = "#fb923c";
      ctx.fillRect(h.b.x - 4, h.b.y - 3, 8, 6);
      ctx.fillStyle = "#fde68a";
      ctx.fillRect(h.b.x - 2, h.b.y - 2, 4, 4);
    }

    // Animated clamping wire-cutter jaws during initial 0.45s of snip
    if (elapsed < 0.48) {
      const jawOpen = elapsed < 0.12 ? 0.35 * (1 - elapsed / 0.12) : 0.04;
      const fade = elapsed > 0.32 ? 1 - (elapsed - 0.32) / 0.16 : 1;
      ctx.globalAlpha = Math.max(0, fade);
      this.drawWireCutterSprite(ctx, mid.x, mid.y, jawOpen, "#6ee7b7");
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  drawWireCutterSprite(ctx, x, y, jawAngleRad = 0.3, ringColor = "#38bdf8") {
    ctx.save();
    ctx.translate(x, y);

    // Tactical targeting reticle ring
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = 1.8;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Left & right steel cutter blades + insulated handles
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.rotate(side * jawAngleRad);
      // Blade
      ctx.fillStyle = "#e2e8f0";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(side * 9, -18);
      ctx.lineTo(side * 2, -20);
      ctx.closePath();
      ctx.fill();
      // Insulated handle
      ctx.fillStyle = side < 0 ? "#ef4444" : "#10b981";
      ctx.fillRect(side < 0 ? -10 : 3, 4, 7, 20);
      ctx.restore();
    });

    // Pivot bolt
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#94a3b8";
    ctx.beginPath();
    ctx.arc(0, 0, 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
