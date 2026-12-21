// Mode 16: Crown Island — Bespoke Beat 2 Safe Stone Step vs. Swinging Zip-Hook & Rope Cinch Slider Chore
// Right Answer: Pick Safe Stone Step (+1, locked) OR fire the swinging Zip-Hook at the upper sky ledge (+2).
// Wrong Answer: Pull the climbing-rope cinch slider into the carabiner lock (slider gesture).
// Strictly ZERO canvas text, ZERO SVG, ZERO Unicode emojis, ZERO pure black/white hex literals.

import { clamp01, createSparkPool, createToyCanvas, el, mountSliderChore, onTap } from "../../ui/toy-kit.js?v=2";

export function mountToy(host, ctx) {
  const { submit, audio } = ctx;
  let hookX01 = 0.5;
  let sent = false;
  const sparks = createSparkPool();

  const stage = createToyCanvas(host, {
    aspect: 0.42,
    draw(c, w, h, t, dt) {
      const sky = c.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#38689c");
      sky.addColorStop(1, "#9cc9b8");
      c.fillStyle = sky;
      c.fillRect(0, 0, w, h);

      // Lower Safe Stone Step ledge (left) & High Zip-Hook Crown Ledge (upper centre)
      c.fillStyle = "#6e7a68";
      c.fillRect(w * 0.16 - 30, h * 0.62, 60, 16);
      c.fillStyle = "#4da878";
      c.fillRect(w * 0.62 - 36, h * 0.24, 72, 16);
      c.strokeStyle = "#f2c14e";
      c.lineWidth = 3;
      c.strokeRect(w * 0.62 - 36, h * 0.24, 72, 16);

      // Swinging golden zip-hook aiming line from climber at bottom
      if (!sent) hookX01 = 0.62 + 0.28 * Math.sin(t * 2.6);
      const bx = w * 0.42;
      const by = h * 0.88;
      c.strokeStyle = "#f2c14e";
      c.lineWidth = 2.5;
      c.beginPath();
      c.moveTo(bx, by);
      c.lineTo(hookX01 * w, h * 0.26);
      c.stroke();
      c.fillStyle = "#fae27a";
      c.beginPath();
      c.arc(hookX01 * w, h * 0.26, 7, 0, Math.PI * 2);
      c.fill();
      sparks.step(c, dt);
    }
  });

  const row = el("div", "live-toy-choice-row");
  const safeBtn = el("button", "live-toy-choice-btn", "Safe Stone Step (+1, Locked)");
  safeBtn.type = "button";
  safeBtn.style.setProperty("--toy-btn-color", "#4da878");
  const zipBtn = el("button", "live-toy-fire-btn", "FIRE ZIP-HOOK LEDGE (+2)!");
  zipBtn.type = "button";
  row.append(safeBtn, zipBtn);
  host.appendChild(row);

  const pickSafe = () => {
    if (sent) return;
    sent = true;
    safeBtn.classList.add("is-picked");
    sparks.burst(stage.state.w * 0.16, stage.state.h * 0.62, "#4da878", 20);
    audio?.play?.("wood_clack");
    submit({ choice: "safe_step", precision: 0.86 });
  };

  const pickZip = () => {
    if (sent) return;
    sent = true;
    const prec = clamp01(1 - Math.abs(hookX01 - 0.62) * 3.1);
    sparks.burst(hookX01 * stage.state.w, stage.state.h * 0.26, "#f2c14e", 26);
    audio?.play?.("grapple_zip");
    submit({ choice: "zip_hook", precision: prec });
  };

  const offSafe = onTap(safeBtn, pickSafe);
  const offZip = onTap(zipBtn, pickZip);
  const offCvs = onTap(stage.canvas, pickZip);
  return {
    destroy: () => { offSafe(); offZip(); offCvs(); stage.destroy(); },
    timeout: pickSafe
  };
}

export function mountChore(host, ctx) {
  return mountSliderChore(host, ctx, {
    label: "CINCH CLIMBING KNOT",
    target01: 0.78,
    doneCue: "grapple_zip"
  });
}
