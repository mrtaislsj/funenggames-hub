// Mode 20: Cyber Sumo Ring — Bespoke Beat 2 Directional Vector Swipe Slam & Boot Coil Hold Chore
// Right Answer: Swipe a launch vector arrow across the hover-ring to slam straight or flank-angle the rival puck!
// Wrong Answer: Press and hold the magnetic floor coil to re-magnetise hover-boot traction (hold gesture).
// Strictly ZERO canvas text, ZERO SVG, ZERO Unicode emojis, ZERO pure black/white hex literals.

import { bindDrag, clamp01, createSparkPool, createToyCanvas, el, mountHoldChore, onTap } from "../../ui/toy-kit.js?v=3";

const VECTORS = [
  { id: "feint_left", label: "Angle Left Flank", col: "#38bdf8", dx: -0.65, dy: -0.75 },
  { id: "bull_rush", label: "Bull Rush Slam", col: "#f97316", dx: 0, dy: -1 },
  { id: "feint_right", label: "Angle Right Flank", col: "#4ade80", dx: 0.65, dy: -0.75 }
];

export function mountToy(host, ctx) {
  const { submit, audio } = ctx;
  let dragVec = { dx: 0, dy: -0.82, power: 0.72 };
  let dragging = false;
  let startPt = null;
  let sent = false;
  const sparks = createSparkPool();

  const hud = el("div", "live-toy-counter", "SWIPE FROM YOUR HOVER-PUCK TO LAUNCH A SLAM VECTOR!");
  host.appendChild(hud);

  const stage = createToyCanvas(host, {
    aspect: 0.48,
    draw(c, w, h, t, dt) {
      c.fillStyle = "#0c0921";
      c.fillRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.52;
      const ringR = Math.min(w, h) * 0.43;

      // Shrinking plasma bumper ring
      c.strokeStyle = "#f02e7e";
      c.lineWidth = 4;
      c.beginPath();
      c.arc(cx, cy, ringR - Math.sin(t * 4) * 2, 0, Math.PI * 2);
      c.stroke();

      // Rival puck oscillating near top of ring
      const rx = cx + Math.sin(t * 2.3) * 32;
      const ry = cy - ringR * 0.45;
      c.fillStyle = "#14c2e8";
      c.beginPath();
      c.arc(rx, ry, 15, 0, Math.PI * 2);
      c.fill();

      // Player hover-puck at bottom of ring
      const px = cx;
      const py = cy + ringR * 0.48;
      c.fillStyle = "#f97316";
      c.beginPath();
      c.arc(px, py, 17, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = "#fae27a";
      c.lineWidth = 2.5;
      c.stroke();

      // Live directional vector arrow
      const len = (28 + dragVec.power * 44) * (dragging ? 1.08 : 0.95);
      const ax = px + dragVec.dx * len;
      const ay = py + dragVec.dy * len;
      c.strokeStyle = "#fae27a";
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(px, py);
      c.lineTo(ax, ay);
      c.stroke();
      c.fillStyle = "#fae27a";
      c.beginPath();
      c.arc(ax, ay, 6, 0, Math.PI * 2);
      c.fill();

      sparks.step(c, dt);
    }
  });

  const fireVector = (choiceId, power01) => {
    if (sent) return;
    sent = true;
    const pwr = clamp01(power01);
    sparks.burst(stage.state.w * 0.5, stage.state.h * 0.46, "#f97316", 26);
    audio?.play?.(choiceId === "bull_rush" ? "sumo_bump" : "plasma_zap");
    btns.forEach((b) => b.classList.toggle("is-picked", b.dataset.id === choiceId));
    submit({ choice: choiceId, precision: Math.max(0.42, pwr) });
  };

  const classifyVec = () => {
    if (dragVec.dx < -0.26) return "feint_left";
    if (dragVec.dx > 0.26) return "feint_right";
    return "bull_rush";
  };

  const offDrag = bindDrag(stage.canvas, {
    onStart(e) {
      if (sent) return;
      dragging = true;
      startPt = stage.toLocal(e);
    },
    onMove(e) {
      if (sent || !startPt) return;
      const p = stage.toLocal(e);
      let vx = p.x - startPt.x;
      let vy = p.y - startPt.y;
      const mag = Math.hypot(vx, vy);
      if (mag > 8) {
        // Always aim forward into the ring even if student drags slightly downward
        if (vy > -6) vy = -Math.abs(vy) - 14;
        const norm = Math.hypot(vx, vy) || 1;
        dragVec = { dx: vx / norm, dy: vy / norm, power: clamp01(mag / 78) };
      }
    },
    onEnd() {
      if (sent) return;
      dragging = false;
      fireVector(classifyVec(), Math.max(0.55, dragVec.power));
    }
  });

  const row = el("div", "live-toy-choice-row");
  const offs = [];
  const btns = VECTORS.map((v) => {
    const b = el("button", "live-toy-choice-btn", v.label);
    b.type = "button";
    b.dataset.id = v.id;
    b.style.setProperty("--toy-btn-color", v.col);
    offs.push(
      onTap(b, () => {
        dragVec = { dx: v.dx, dy: v.dy, power: 0.88 };
        fireVector(v.id, 0.88);
      })
    );
    row.appendChild(b);
    return b;
  });
  host.appendChild(row);

  return {
    destroy: () => {
      offDrag();
      offs.forEach((f) => f());
      stage.destroy();
    },
    timeout: () => fireVector(classifyVec(), dragVec.power)
  };
}

export function mountChore(host, ctx) {
  return mountHoldChore(host, ctx, {
    label: "MAGNETIC BOOT COILS",
    buttonLabel: "HOLD FLOOR COIL TO RE-MAGNETISE",
    holdSec: 1.25,
    tickCue: "coil_hum",
    doneCue: "plasma_zap"
  });
}
