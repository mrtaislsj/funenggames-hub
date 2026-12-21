// Mode 19: Neon Domino Chain — Bespoke Beat 2 Branch-Track Domino Placement & Tilted Slab Tap Chore
// Right Answer: Slot your glowing domino onto Fast Loop, Shortcut Bridge, or Sabotage Bumper toward the brass gong.
// Wrong Answer: Tap 3 tilted neon slabs to steady the chain before an early topple (tap physical repair gesture).
// Strictly ZERO canvas text, ZERO SVG, ZERO Unicode emojis, ZERO pure black/white hex literals.

import { clamp01, createSparkPool, createToyCanvas, el, mountChoreToy, onTap } from "../../ui/toy-kit.js?v=3";

const BRANCHES = [
  { id: "fast_loop", label: "Fast Loop (+Chain)", y01: 0.24, col: "#14c2e8" },
  { id: "shortcut", label: "Shortcut Bridge (+2 Surge)", y01: 0.5, col: "#fae27a" },
  { id: "bumper", label: "Sabotage Bumper (Jolt Rival)", y01: 0.76, col: "#f02e7e" }
];

export function mountToy(host, ctx) {
  const { submit, audio, durationMs } = ctx;
  const started = typeof performance !== "undefined" ? performance.now() : Date.now();
  let pickedIdx = -1;
  let ripple = 0;
  let sent = false;
  const sparks = createSparkPool();

  const stage = createToyCanvas(host, {
    aspect: 0.44,
    draw(c, w, h, t, dt) {
      c.fillStyle = "#0b091e";
      c.fillRect(0, 0, w, h);

      if (pickedIdx >= 0) ripple = Math.min(1, ripple + dt * 3.5);

      // Suspended brass gong on right
      const gx = w - 34;
      const gy = h * 0.5;
      c.fillStyle = "#d99b26";
      c.beginPath();
      c.arc(gx, gy, 22, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = "#fae27a";
      c.lineWidth = 2.5;
      c.stroke();

      // 3 neon domino branch tracks converging on the gong
      for (let b = 0; b < 3; b += 1) {
        const br = BRANCHES[b];
        const y = br.y01 * h;
        c.strokeStyle = pickedIdx === b ? br.col : "rgba(148, 163, 184, 0.28)";
        c.lineWidth = pickedIdx === b ? 3.5 : 2;
        c.beginPath();
        c.moveTo(26, y);
        c.quadraticCurveTo(w * 0.62, y, gx - 20, gy);
        c.stroke();

        // Standing / toppling domino slabs along track
        for (let k = 0; k < 7; k += 1) {
          const u = k / 7;
          const sx = 32 + u * (w - 92);
          const sy = y + (gy - y) * u * u;
          const fallen = pickedIdx === b && ripple >= u;
          c.save();
          c.translate(sx, sy);
          c.rotate(fallen ? 0.58 : Math.sin(t * 3 + k + b) * 0.05);
          c.fillStyle = br.col;
          c.fillRect(-3, -10, 6, 20);
          c.restore();
        }
      }
      sparks.step(c, dt);
    }
  });

  const choose = (idx) => {
    if (sent) return;
    sent = true;
    pickedIdx = idx;
    const br = BRANCHES[idx];
    const elapsed = (typeof performance !== "undefined" ? performance.now() : Date.now()) - started;
    const prec = clamp01(1 - elapsed / Math.max(1400, durationMs) * 0.75);
    sparks.burst(stage.state.w - 38, stage.state.h * 0.5, br.col, 24);
    audio?.play?.(br.id === "bumper" ? "neon_zap" : br.id === "shortcut" ? "gong_resonance" : "domino_click");
    btns.forEach((btn, i) => btn.classList.toggle("is-picked", i === idx));
    submit({ choice: br.id, precision: prec });
  };

  const offCanvas = onTap(stage.canvas, (e) => {
    const p = stage.toLocal(e);
    const y01 = clamp01(p.y / Math.max(1, stage.state.h));
    choose(y01 < 0.37 ? 0 : y01 > 0.63 ? 2 : 1);
  });

  const row = el("div", "live-toy-choice-row");
  const offs = [];
  const btns = BRANCHES.map((br, idx) => {
    const b = el("button", "live-toy-choice-btn", br.label);
    b.type = "button";
    b.style.setProperty("--toy-btn-color", br.col);
    offs.push(onTap(b, () => choose(idx)));
    row.appendChild(b);
    return b;
  });
  host.appendChild(row);

  return {
    destroy: () => {
      offCanvas();
      offs.forEach((f) => f());
      stage.destroy();
    },
    timeout: () => choose(1)
  };
}

export function mountChore(host, ctx) {
  return mountChoreToy(host, ctx);
}
