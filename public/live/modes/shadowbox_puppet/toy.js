// Mode 24: Shadowbox Puppet Clash — Bespoke Beat 2 Stance Bluff + P.3/P.4 Win Matrix & Wick Hold Chore
// Right Answer: Secretly lock Crane High, Tiger Mid, or Serpent Low using the clear counter-play cue!
// Wrong Answer: Press and hold the oil lamp wick to brighten the backlit parchment screen (hold gesture).
// Strictly ZERO canvas text, ZERO SVG, ZERO Unicode emojis, ZERO pure black/white hex literals.

import { clamp01, createSparkPool, createToyCanvas, el, mountHoldChore, onTap } from "../../ui/toy-kit.js?v=3";

const STANCES = [
  { id: "crane_high", label: "Crane High (Beats Serpent)", poseY: -18, col: "#38bdf8" },
  { id: "tiger_mid", label: "Tiger Mid (Beats Crane)", poseY: 0, col: "#f59e0b" },
  { id: "serpent_low", label: "Serpent Low (Beats Tiger)", poseY: 16, col: "#4ade80" }
];

export function mountToy(host, ctx) {
  const { submit, audio, durationMs } = ctx;
  const started = typeof performance !== "undefined" ? performance.now() : Date.now();
  let selIdx = 0;
  let locked = false;
  const sparks = createSparkPool();

  // Crisp P.3/P.4 counter-play win matrix on native-DPR DOM card
  const matrix = el("div", "live-toy-win-matrix");
  matrix.append(
    el("span", "", "Crane beats Serpent"),
    el("span", "", "//"),
    el("span", "", "Serpent beats Tiger"),
    el("span", "", "//"),
    el("span", "", "Tiger beats Crane")
  );
  host.appendChild(matrix);

  const stage = createToyCanvas(host, {
    aspect: 0.4,
    draw(c, w, h, t, dt) {
      // Warm oil-lantern parchment screen
      const g = c.createRadialGradient(w * 0.5, h * 0.5, 10, w * 0.5, h * 0.5, w * 0.58);
      g.addColorStop(0, "#fae29c");
      g.addColorStop(0.7, "#d9933d");
      g.addColorStop(1, "#4a2416");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);

      // Central floating Jade Pearl
      const py = h * 0.5 + Math.sin(t * 3.2) * 5;
      c.fillStyle = "#34d399";
      c.beginPath();
      c.arc(w * 0.5, py, 12, 0, Math.PI * 2);
      c.fill();

      // Articulated shadow puppet silhouette on left
      const st = STANCES[selIdx];
      const sx = w * 0.28;
      const sy = h * 0.54 + st.poseY;
      c.fillStyle = "#1c1318";
      c.beginPath();
      c.arc(sx, sy - 14, 9, 0, Math.PI * 2);
      c.fill();
      c.fillRect(sx - 7, sy - 5, 14, 24);
      // Control rod & striking arm
      c.strokeStyle = "#1c1318";
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(sx + 5, sy);
      c.lineTo(sx + 28, sy + st.poseY * 0.55);
      c.moveTo(sx, sy + 18);
      c.lineTo(sx, h);
      c.stroke();

      // Mystery rival curtain on right
      c.fillStyle = "rgba(28, 19, 24, 0.76)";
      c.fillRect(w * 0.65, 14, w * 0.24, h - 28);
      sparks.step(c, dt);
    }
  });

  const lockStance = (idx) => {
    if (locked) return;
    locked = true;
    selIdx = idx;
    const st = STANCES[idx];
    const elapsed = (typeof performance !== "undefined" ? performance.now() : Date.now()) - started;
    const prec = clamp01(1 - (elapsed / Math.max(1400, durationMs)) * 0.65);
    sparks.burst(stage.state.w * 0.5, stage.state.h * 0.5, st.col, 22);
    audio?.play?.("puppet_clack");
    btns.forEach((b, i) => b.classList.toggle("is-picked", i === idx));
    submit({ choice: st.id, precision: Math.max(0.45, prec) });
  };

  const row = el("div", "live-toy-choice-row");
  const offs = [];
  const btns = STANCES.map((st, idx) => {
    const b = el("button", "live-toy-choice-btn", st.label);
    b.type = "button";
    b.style.setProperty("--toy-btn-color", st.col);
    offs.push(onTap(b, () => lockStance(idx)));
    row.appendChild(b);
    return b;
  });
  host.appendChild(row);

  return {
    destroy: () => {
      offs.forEach((f) => f());
      stage.destroy();
    },
    timeout: () => lockStance(selIdx)
  };
}

export function mountChore(host, ctx) {
  return mountHoldChore(host, ctx, {
    label: "TRIM LANTERN WICK",
    buttonLabel: "HOLD OIL LAMP WICK TO BRIGHTEN",
    holdSec: 1.25,
    tickCue: "lantern_whoosh",
    doneCue: "gong_resonance"
  });
}
