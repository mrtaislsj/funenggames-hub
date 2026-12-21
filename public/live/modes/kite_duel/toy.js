// Mode 27: Kite Duel — Bespoke Beat 2 Thermal Climb / String Cross-Slice & Wooden Spool Crank Chore
// Right Answer: Climb a golden thermal updraft, dive-slice across the rival kite line, or slack your line to dodge!
// Wrong Answer: Reel the wooden kite spool in a circle to recover taut line tension (crank gesture).
// Strictly ZERO canvas text, ZERO SVG, ZERO Unicode emojis, ZERO pure black/white hex literals.

import { clamp01, createSparkPool, createToyCanvas, el, mountCrankChore, onTap } from "../../ui/toy-kit.js?v=3";

const MOVES = [
  { id: "climb", label: "Climb Thermal (+Alt)", col: "#fae27a", cue: "wind_whoosh", y01: 0.24 },
  { id: "dive_slice", label: "Dive Slice (Cut Rival!)", col: "#f43f5e", cue: "spark_snap", y01: 0.5 },
  { id: "slack", label: "Slack Line (Dodge Gust)", col: "#38bdf8", cue: "kite_twang", y01: 0.76 }
];

export function mountToy(host, ctx) {
  const { submit, audio, durationMs } = ctx;
  const started = typeof performance !== "undefined" ? performance.now() : Date.now();
  let moveId = "";
  let sent = false;
  const sparks = createSparkPool();

  const stage = createToyCanvas(host, {
    aspect: 0.44,
    draw(c, w, h, t, dt) {
      const sky = c.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#1d4ed8");
      sky.addColorStop(1, "#7dd3fc");
      c.fillStyle = sky;
      c.fillRect(0, 0, w, h);

      // Rising golden thermal wind ribbon
      c.strokeStyle = "rgba(250, 226, 122, 0.55)";
      c.lineWidth = 3;
      c.beginPath();
      for (let x = 20; x < w - 20; x += 16) {
        const y = h * 0.28 + Math.sin(x * 0.04 - t * 4.5) * 9;
        if (x === 20) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.stroke();

      // Rival cyan diamond kite & taut string
      const rx = w * 0.68 + Math.sin(t * 2.2) * 12;
      const ry = h * 0.44;
      c.strokeStyle = "rgba(226, 232, 240, 0.75)";
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(w * 0.85, h);
      c.lineTo(rx, ry);
      c.stroke();
      c.fillStyle = "#0ea5e9";
      c.beginPath();
      c.moveTo(rx, ry - 15);
      c.lineTo(rx + 12, ry);
      c.lineTo(rx, ry + 15);
      c.lineTo(rx - 12, ry);
      c.closePath();
      c.fill();

      // Player sunburst kite
      const kx = moveId === "dive_slice" ? w * 0.64 : w * 0.36 + Math.cos(t * 2.5) * 10;
      const ky = moveId === "climb" ? h * 0.22 : moveId === "slack" ? h * 0.62 : h * 0.38;
      c.strokeStyle = "#fef3c7";
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(w * 0.18, h);
      c.quadraticCurveTo(w * 0.28, h * 0.72, kx, ky);
      c.stroke();
      c.fillStyle = "#f43f5e";
      c.beginPath();
      c.moveTo(kx, ky - 17);
      c.lineTo(kx + 14, ky);
      c.lineTo(kx, ky + 17);
      c.lineTo(kx - 14, ky);
      c.closePath();
      c.fill();

      sparks.step(c, dt);
    }
  });

  const lockMove = (mv) => {
    if (sent) return;
    sent = true;
    moveId = mv.id;
    const elapsed = (typeof performance !== "undefined" ? performance.now() : Date.now()) - started;
    const prec = clamp01(1 - (elapsed / Math.max(1400, durationMs)) * 0.68);
    sparks.burst(stage.state.w * 0.54, mv.y01 * stage.state.h, mv.col, 24);
    audio?.play?.(mv.cue);
    btns.forEach((b) => b.classList.toggle("is-picked", b.dataset.id === mv.id));
    submit({ choice: mv.id, precision: Math.max(0.42, prec) });
  };

  const row = el("div", "live-toy-choice-row");
  const offs = [];
  const btns = MOVES.map((mv) => {
    const b = el("button", "live-toy-choice-btn", mv.label);
    b.type = "button";
    b.dataset.id = mv.id;
    b.style.setProperty("--toy-btn-color", mv.col);
    offs.push(onTap(b, () => lockMove(mv)));
    row.appendChild(b);
    return b;
  });
  host.appendChild(row);

  return {
    destroy: () => {
      offs.forEach((f) => f());
      stage.destroy();
    },
    timeout: () => lockMove(MOVES[0])
  };
}

export function mountChore(host, ctx) {
  return mountCrankChore(host, ctx, {
    label: "REEL WOODEN KITE SPOOL",
    turns: 1.35,
    wheelColor: "#b4783c"
  });
}
