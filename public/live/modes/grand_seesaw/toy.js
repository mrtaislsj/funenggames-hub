// Mode 26: Grand Seesaw — Bespoke Beat 2 Weight-Class & Fulcrum Placement & Fulcrum Bolt Slider Chore
// Right Answer: Drop Melon Far (long torque arm), Piano Near (heavy mass), or Balloon Lift onto the circus plank!
// Wrong Answer: Slide the fulcrum wrench tensioner into the golden alignment band (slider gesture).
// Strictly ZERO canvas text, ZERO SVG, ZERO Unicode emojis, ZERO pure black/white hex literals.

import { clamp01, createSparkPool, createToyCanvas, el, mountSliderChore, onTap } from "../../ui/toy-kit.js?v=3";

const WEIGHTS = [
  { id: "melon_far", label: "Melon Far (Long Lever)", slotX: 0.82, tilt: 0.24, col: "#4ade80", cue: "rubber_squeak" },
  { id: "piano_near", label: "Piano Near (Heavy Mass)", slotX: 0.66, tilt: 0.28, col: "#f59e0b", cue: "piano_plonk" },
  { id: "balloon_lift", label: "Balloon Lift (Float Rival)", slotX: 0.22, tilt: 0.2, col: "#f43f5e", cue: "whistle_drop" }
];

export function mountToy(host, ctx) {
  const { submit, audio, durationMs } = ctx;
  const started = typeof performance !== "undefined" ? performance.now() : Date.now();
  let picked = null;
  let plankAngle = 0.04;
  let sent = false;
  const sparks = createSparkPool();

  const stage = createToyCanvas(host, {
    aspect: 0.42,
    draw(c, w, h, t, dt) {
      c.fillStyle = "#1e1633";
      c.fillRect(0, 0, w, h);

      // Circus foam pit floor
      c.fillStyle = "#3b2352";
      c.fillRect(0, h - 22, w, 22);

      const cx = w * 0.5;
      const fy = h - 22;
      const targetAngle = picked ? picked.tilt : Math.sin(t * 2) * 0.08;
      plankAngle += (targetAngle - plankAngle) * Math.min(1, dt * 7);

      // Brass fulcrum triangle
      c.fillStyle = "#d99b26";
      c.beginPath();
      c.moveTo(cx, fy - 34);
      c.lineTo(cx + 22, fy);
      c.lineTo(cx - 22, fy);
      c.closePath();
      c.fill();

      // Tilting oak seesaw plank
      c.save();
      c.translate(cx, fy - 34);
      c.rotate(plankAngle);
      c.fillStyle = "#c28246";
      c.fillRect(-w * 0.38, -6, w * 0.76, 12);

      // Slot markers along plank
      for (const wt of WEIGHTS) {
        const lx = (wt.slotX - 0.5) * w * 0.85;
        c.fillStyle = wt.col;
        c.beginPath();
        c.arc(lx, -14, picked?.id === wt.id ? 12 : 7, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
      sparks.step(c, dt);
    }
  });

  const dropWeight = (wt) => {
    if (sent) return;
    sent = true;
    picked = wt;
    const elapsed = (typeof performance !== "undefined" ? performance.now() : Date.now()) - started;
    const prec = clamp01(1 - (elapsed / Math.max(1400, durationMs)) * 0.68);
    sparks.burst(wt.slotX * stage.state.w, stage.state.h * 0.45, wt.col, 24);
    audio?.play?.(wt.cue);
    btns.forEach((b) => b.classList.toggle("is-picked", b.dataset.id === wt.id));
    submit({ choice: wt.id, precision: Math.max(0.42, prec) });
  };

  const offCvs = onTap(stage.canvas, (e) => {
    const p = stage.toLocal(e);
    const x01 = clamp01(p.x / Math.max(1, stage.state.w));
    dropWeight(x01 < 0.42 ? WEIGHTS[2] : x01 < 0.74 ? WEIGHTS[1] : WEIGHTS[0]);
  });

  const row = el("div", "live-toy-choice-row");
  const offs = [];
  const btns = WEIGHTS.map((wt) => {
    const b = el("button", "live-toy-choice-btn", wt.label);
    b.type = "button";
    b.dataset.id = wt.id;
    b.style.setProperty("--toy-btn-color", wt.col);
    offs.push(onTap(b, () => dropWeight(wt)));
    row.appendChild(b);
    return b;
  });
  host.appendChild(row);

  return {
    destroy: () => {
      offCvs();
      offs.forEach((f) => f());
      stage.destroy();
    },
    timeout: () => dropWeight(WEIGHTS[1])
  };
}

export function mountChore(host, ctx) {
  return mountSliderChore(host, ctx, {
    label: "FULCRUM BOLT TENSION",
    target01: 0.72,
    doneCue: "wood_creak"
  });
}
