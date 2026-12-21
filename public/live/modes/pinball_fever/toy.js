// Mode 36: Pinball Fever — Bespoke Beat 2 Live Left/Right Flipper Smack & Bumper Coil Tap Chore
// Right Answer: Snap Left or Right Flipper right as the glowing silver orb rolls into the flipper sweet zone!
// Wrong Answer: Tap 3 dimmed bumper coils to re-light jackpot power (tap physical repair gesture).
// Strictly ZERO canvas text, ZERO SVG, ZERO Unicode emojis, ZERO pure black/white hex literals.

import { clamp01, createSparkPool, createToyCanvas, el, mountChoreToy, onTap } from "../../ui/toy-kit.js?v=3";

export function mountToy(host, ctx) {
  const { submit, audio, snapshot } = ctx;
  const rIdx = Number(snapshot?.room?.current_index) || 0;
  let ballSide = rIdx % 2 === 0 ? "left_flipper" : "right_flipper";
  let ballProg = 0.08;
  let snappedSide = "";
  let sent = false;
  const sparks = createSparkPool();

  const stage = createToyCanvas(host, {
    aspect: 0.48,
    draw(c, w, h, t, dt) {
      c.fillStyle = "#140d2b";
      c.fillRect(0, 0, w, h);

      if (!sent) {
        ballProg += dt * 0.78;
        if (ballProg >= 1) {
          ballProg = 0.08;
          ballSide = ballSide === "left_flipper" ? "right_flipper" : "left_flipper";
        }
      }

      // 3 Spinning chrome-gold idol bumpers at top
      for (let i = 0; i < 3; i += 1) {
        const bx = w * (0.28 + i * 0.22);
        const by = 28 + (i === 1 ? -4 : 6);
        c.fillStyle = "#f59e0b";
        c.beginPath();
        c.arc(bx, by, 13 + Math.sin(t * 7 + i) * 1.5, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = "#fae27a";
        c.lineWidth = 2.5;
        c.stroke();
      }

      // Flipper sweet-spot ring near bottom
      const sweetY = h * 0.76;
      const laneX = ballSide === "left_flipper" ? w * 0.34 : w * 0.66;
      c.strokeStyle = "rgba(74, 222, 128, 0.55)";
      c.lineWidth = 2.5;
      c.beginPath();
      c.arc(laneX, sweetY, 16, 0, Math.PI * 2);
      c.stroke();

      // Left & Right flipper bats
      const drawBat = (x, dir, up) => {
        c.save();
        c.translate(x, h * 0.84);
        c.rotate(dir * (up ? -0.38 : 0.28));
        c.fillStyle = "#f43f5e";
        c.fillRect(dir > 0 ? 0 : -44, -5, 44, 10);
        c.restore();
      };
      drawBat(w * 0.22, 1, snappedSide === "left_flipper");
      drawBat(w * 0.78, -1, snappedSide === "right_flipper");

      // Rolling glowing silver temple orb
      const bx = laneX;
      const by = sent ? h * 0.24 : h * (0.16 + ballProg * 0.72);
      c.fillStyle = "#e2e8f0";
      c.beginPath();
      c.arc(bx, by, 9, 0, Math.PI * 2);
      c.fill();

      sparks.step(c, dt);
    }
  });

  const smack = (side) => {
    if (sent) return;
    sent = true;
    snappedSide = side;
    const rightSide = side === ballSide;
    const sweet = 1 - Math.min(1, Math.abs(ballProg - 0.82) * 2.2);
    const prec = rightSide ? clamp01(0.45 + sweet * 0.55) : 0.36;
    const fx = side === "left_flipper" ? stage.state.w * 0.34 : stage.state.w * 0.66;
    sparks.burst(fx, stage.state.h * 0.76, "#fae27a", 26);
    audio?.play?.("flipper_clack");
    if (rightSide && sweet > 0.45) audio?.play?.("bumper_ding");
    btns.forEach((b) => b.classList.toggle("is-picked", b.dataset.id === side));
    submit({ choice: side, precision: prec });
  };

  const offCvs = onTap(stage.canvas, (e) => {
    const p = stage.toLocal(e);
    smack(p.x < stage.state.w * 0.5 ? "left_flipper" : "right_flipper");
  });

  const row = el("div", "live-toy-choice-row");
  const offs = [];
  const btns = [
    { id: "left_flipper", label: "LEFT FLIPPER", col: "#38bdf8" },
    { id: "right_flipper", label: "RIGHT FLIPPER", col: "#f43f5e" }
  ].map((opt) => {
    const b = el("button", "live-toy-choice-btn", opt.label);
    b.type = "button";
    b.dataset.id = opt.id;
    b.style.setProperty("--toy-btn-color", opt.col);
    offs.push(onTap(b, () => smack(opt.id)));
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
    timeout: () => smack(ballSide)
  };
}

export function mountChore(host, ctx) {
  return mountChoreToy(host, ctx);
}
