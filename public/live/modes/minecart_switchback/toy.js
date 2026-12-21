// Mode 10: Minecart Switchback — Bespoke Beat 2 Y-Junction Vote + Canyon Nitro Toy & Axle Grease Crank Chore
// Right Answer: Throw the Y-junction track switch (Left Safe Gems vs. Right Hazard Ramp) and fire Nitro at the lip.
// Wrong Answer: Spin the brass grease wheel in a circle to oil the cart axles (crank gesture).
// Strictly ZERO canvas text, ZERO SVG, ZERO Unicode emojis, ZERO pure black/white hex literals.

import { clamp01, createSparkPool, createToyCanvas, el, mountCrankChore, onTap } from "../../ui/toy-kit.js?v=2";

export function mountToy(host, ctx) {
  const { submit, audio } = ctx;
  let branch = "right_ramp";
  let cart01 = 0;
  let sent = false;
  const sparks = createSparkPool();

  const row = el("div", "live-toy-choice-row");
  const leftBtn = el("button", "live-toy-choice-btn", "Switch LEFT: Safe Gem Tunnel");
  leftBtn.type = "button";
  leftBtn.style.setProperty("--toy-btn-color", "#5ec8f8");
  const rightBtn = el("button", "live-toy-choice-btn is-picked", "Switch RIGHT: Canyon Relic Ramp");
  rightBtn.type = "button";
  rightBtn.style.setProperty("--toy-btn-color", "#f78e2c");

  const offL = onTap(leftBtn, () => {
    if (sent) return;
    branch = "left_safe";
    leftBtn.classList.add("is-picked");
    rightBtn.classList.remove("is-picked");
    audio?.play?.("winch_ratchet");
  });
  const offR = onTap(rightBtn, () => {
    if (sent) return;
    branch = "right_ramp";
    rightBtn.classList.add("is-picked");
    leftBtn.classList.remove("is-picked");
    audio?.play?.("winch_ratchet");
  });
  row.append(leftBtn, rightBtn);
  host.appendChild(row);

  const stage = createToyCanvas(host, {
    aspect: 0.4,
    draw(c, w, h, t, dt) {
      c.fillStyle = "#1a1321";
      c.fillRect(0, 0, w, h);

      // Forking iron rails
      c.strokeStyle = "#8a94a8";
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(16, h * 0.65);
      c.lineTo(w * 0.45, h * 0.65);
      c.stroke();

      // Left safe tunnel branch (upper) vs Right ramp branch (lower)
      c.strokeStyle = branch === "left_safe" ? "#5ec8f8" : "rgba(138, 148, 168, 0.35)";
      c.beginPath();
      c.moveTo(w * 0.45, h * 0.65);
      c.quadraticCurveTo(w * 0.68, h * 0.34, w - 20, h * 0.32);
      c.stroke();

      c.strokeStyle = branch === "right_ramp" ? "#f78e2c" : "rgba(138, 148, 168, 0.35)";
      c.beginPath();
      c.moveTo(w * 0.45, h * 0.65);
      c.quadraticCurveTo(w * 0.68, h * 0.78, w - 28, h * 0.48);
      c.stroke();

      // Glowing Nitro jump zone near right lip
      const lipX = w * 0.78;
      const lipY = branch === "left_safe" ? h * 0.34 : h * 0.62;
      c.fillStyle = "rgba(250, 226, 122, 0.35)";
      c.beginPath();
      c.arc(lipX, lipY, 18, 0, Math.PI * 2);
      c.fill();

      // Rolling minecart
      if (!sent) cart01 = (t * 0.62) % 1;
      const cx = 20 + (w - 52) * cart01;
      const cy =
        cart01 < 0.45
          ? h * 0.62
          : branch === "left_safe"
            ? h * (0.62 - (cart01 - 0.45) * 0.54)
            : h * (0.62 - Math.sin((cart01 - 0.45) * 3.2) * 0.14);
      c.fillStyle = "#d97724";
      c.fillRect(cx - 14, cy - 12, 28, 16);
      c.strokeStyle = "#fae27a";
      c.lineWidth = 2;
      c.strokeRect(cx - 14, cy - 12, 28, 16);
      sparks.step(c, dt);
    }
  });

  const nitroBtn = el("button", "live-toy-fire-btn", "PUMP NITRO AT THE GLOW RING!");
  nitroBtn.type = "button";
  host.appendChild(nitroBtn);

  const fire = () => {
    if (sent) return;
    sent = true;
    const prec = clamp01(1 - Math.abs(cart01 - 0.76) * 2.2);
    sparks.burst(stage.state.w * 0.78, stage.state.h * 0.52, "#fae27a", 24);
    audio?.play?.(branch === "right_ramp" ? "canyon_jump" : "minecart_rail");
    nitroBtn.disabled = true;
    submit({ choice: branch, precision: Math.max(0.35, prec) });
  };
  const offBtn = onTap(nitroBtn, fire);
  const offCvs = onTap(stage.canvas, fire);

  return {
    destroy: () => { offL(); offR(); offBtn(); offCvs(); stage.destroy(); },
    timeout: fire
  };
}

export function mountChore(host, ctx) {
  return mountCrankChore(host, ctx, {
    label: "GREASE AXLE CRANK",
    turns: 1.3,
    crankCue: "minecart_rail"
  });
}
