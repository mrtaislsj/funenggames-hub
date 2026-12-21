// Mode 35: Mega Claw — Bespoke True 2-Axis Gantry Aim (Lock X Rail -> Lock Y Depth -> Drop) & PSI Hold Chore
// Right Answer (2-Step with gentler window & graceful auto-lock/drop on timeout):
//   Step 1: Lock X-rail carriage over Left Capsule, Crown Relic, or Right Capsule.
//   Step 2: Lock Y-depth carriage over the prize row and drop the claw!
// Wrong Answer: Press and hold the hydraulic pump to raise claw grip PSI (hold gesture).
// Strictly ZERO canvas text, ZERO SVG, ZERO Unicode emojis, ZERO pure black/white hex literals.

import { bindDrag, clamp01, createSparkPool, createToyCanvas, el, mountHoldChore, onTap } from "../../ui/toy-kit.js?v=3";

const PRIZES = [
  { id: "capsule_left", x01: 0.24, y01: 0.56, col: "#38bdf8" },
  { id: "crown_relic", x01: 0.5, y01: 0.48, col: "#fae27a" },
  { id: "capsule_right", x01: 0.76, y01: 0.56, col: "#f472b6" }
];

export function mountToy(host, ctx) {
  const { submit, audio } = ctx;
  let step = 1; // 1 = sweeping X, 2 = sweeping Y, 3 = dropped
  let x01 = 0.2;
  let y01 = 0.22;
  let xDir = 1;
  let yDir = 1;
  let manualX = false;
  let sent = false;
  const sparks = createSparkPool();

  const hud = el("div", "live-toy-counter", "STEP 1: TAP TO LOCK X-RAIL OVER A PRIZE!");
  host.appendChild(hud);

  const stage = createToyCanvas(host, {
    aspect: 0.48,
    draw(c, w, h, t, dt) {
      c.fillStyle = "#15122b";
      c.fillRect(0, 0, w, h);

      if (!sent) {
        if (step === 1 && !manualX) {
          x01 += xDir * dt * 0.68;
          if (x01 >= 0.86) {
            x01 = 0.86;
            xDir = -1;
          } else if (x01 <= 0.14) {
            x01 = 0.14;
            xDir = 1;
          }
        } else if (step === 2) {
          y01 += yDir * dt * 0.72;
          if (y01 >= 0.84) {
            y01 = 0.84;
            yDir = -1;
          } else if (y01 <= 0.18) {
            y01 = 0.18;
            yDir = 1;
          }
        }
      }

      // Top-down acrylic prize cabinet grid
      c.strokeStyle = "rgba(148, 163, 184, 0.22)";
      c.lineWidth = 1;
      c.strokeRect(18, 14, w - 36, h - 28);

      // 3 Glowing Prize Capsules (Crown Relic in centre)
      for (const pr of PRIZES) {
        const px = pr.x01 * w;
        const py = pr.y01 * h;
        const r = pr.id === "crown_relic" ? 17 : 14;
        c.fillStyle = pr.col;
        c.beginPath();
        c.arc(px, py, r, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = "#e2e8f0";
        c.lineWidth = 2;
        c.stroke();
      }

      // Gantry X-rail & Y-bridge bars
      const gx = x01 * w;
      const gy = (step === 1 ? 0.52 : y01) * h;
      c.strokeStyle = step === 1 ? "#38bdf8" : "#4ade80";
      c.lineWidth = 2.5;
      c.beginPath();
      c.moveTo(gx, 14);
      c.lineTo(gx, h - 14);
      if (step >= 2) {
        c.moveTo(18, gy);
        c.lineTo(w - 18, gy);
      }
      c.stroke();

      // 3-prong claw shadow reticle
      c.strokeStyle = "#fae27a";
      c.lineWidth = 3;
      c.beginPath();
      c.arc(gx, gy, 15, 0, Math.PI * 2);
      c.stroke();

      sparks.step(c, dt);
    }
  });

  const dropClaw = (fromTimeout = false) => {
    if (sent) return;
    sent = true;
    step = 3;
    if (fromTimeout && y01 < 0.25) y01 = 0.52;
    let best = PRIZES[0];
    let bestD = Infinity;
    for (const pr of PRIZES) {
      const d = Math.hypot(pr.x01 - x01, pr.y01 - y01);
      if (d < bestD) {
        bestD = d;
        best = pr;
      }
    }
    const prec = clamp01(1 - bestD * 2.8);
    sparks.burst(x01 * stage.state.w, y01 * stage.state.h, best.col, 28);
    audio?.play?.(prec >= 0.62 ? (best.id === "crown_relic" ? "gold_chime" : "capsule_pop") : "gantry_click");
    btn.disabled = true;
    submit({ choice: best.id, precision: Math.max(0.35, prec) });
  };

  const advanceAxis = () => {
    if (sent) return;
    if (step === 1) {
      step = 2;
      y01 = 0.2;
      hud.textContent = "STEP 2: TAP TO LOCK Y-DEPTH & DROP CLAW!";
      btn.textContent = "2. LOCK Y-DEPTH & DROP CLAW!";
      audio?.play?.("gantry_click");
    } else {
      dropClaw(false);
    }
  };

  const offDrag = bindDrag(stage.canvas, {
    onStart(e) {
      if (sent) return;
      const p = stage.toLocal(e);
      if (step === 1) {
        manualX = true;
        x01 = clamp01(p.x / Math.max(1, stage.state.w));
      } else if (step === 2) {
        y01 = clamp01(p.y / Math.max(1, stage.state.h));
      }
    },
    onMove(e) {
      if (sent) return;
      const p = stage.toLocal(e);
      if (step === 1 && manualX) x01 = clamp01(p.x / Math.max(1, stage.state.w));
      else if (step === 2) y01 = clamp01(p.y / Math.max(1, stage.state.h));
    },
    onEnd() {
      advanceAxis();
    }
  });

  const btn = el("button", "live-toy-fire-btn", "1. LOCK X-RAIL!");
  btn.type = "button";
  const offBtn = onTap(btn, advanceAxis);
  host.appendChild(btn);

  return {
    destroy: () => {
      offDrag();
      offBtn();
      stage.destroy();
    },
    timeout: () => dropClaw(true)
  };
}

export function mountChore(host, ctx) {
  return mountHoldChore(host, ctx, {
    label: "CHARGE HYDRAULIC PSI",
    buttonLabel: "HOLD HYDRAULIC PUMP TO RAISE PSI",
    holdSec: 1.3,
    tickCue: "claw_whir",
    doneCue: "gantry_click"
  });
}
