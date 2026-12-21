// Mode 15: Laser Floor — Bespoke Beat 2 Sweep Beam Hop / Duck / Diagonal Dash & Alarm Jammer Slider Chore
// Right Answer: Hop a low laser, Duck a high laser, or Diagonal Dash off cracking obsidian glass right on sweep!
// Wrong Answer: Slide the frequency jammer into the pulsing red sensor band (slider gesture).
// Strictly ZERO canvas text, ZERO SVG, ZERO Unicode emojis, ZERO pure black/white hex literals.

import { clamp01, createSparkPool, createToyCanvas, el, mountSliderChore, onTap } from "../../ui/toy-kit.js?v=2";

export function mountToy(host, ctx) {
  const { submit, audio } = ctx;
  let sweep01 = 0;
  let sent = false;
  const sparks = createSparkPool();

  const stage = createToyCanvas(host, {
    aspect: 0.4,
    draw(c, w, h, t, dt) {
      c.fillStyle = "#0e101c";
      c.fillRect(0, 0, w, h);

      // Etched obsidian 4-pad vault floor
      for (let i = 0; i < 4; i += 1) {
        const px = 22 + i * ((w - 44) / 4);
        const pw = (w - 56) / 4;
        c.fillStyle = i === 1 ? "rgba(217, 56, 90, 0.2)" : "rgba(158, 242, 255, 0.14)";
        c.fillRect(px, h * 0.52, pw, h * 0.34);
        c.strokeStyle = i === 1 ? "#d9385a" : "#5ec8f8";
        c.lineWidth = 2;
        c.strokeRect(px, h * 0.52, pw, h * 0.34);
      }

      // Runner avatar at centre-left pad
      const ax = w * 0.5;
      const ay = h * 0.66;
      c.fillStyle = "#9ef2ff";
      c.beginPath();
      c.arc(ax, ay, 13, 0, Math.PI * 2);
      c.fill();

      // Sweeping crimson laser beam crossing the avatar at sweep01 === 0.5
      if (!sent) sweep01 = (t * 0.88) % 1;
      const lx = 16 + (w - 32) * sweep01;
      c.strokeStyle = "#f43f5e";
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(lx, 10);
      c.lineTo(lx, h - 10);
      c.stroke();
      sparks.step(c, dt);
    }
  });

  const dodge = (move) => {
    if (sent) return;
    sent = true;
    const prec = clamp01(1 - Math.abs(sweep01 - 0.5) * 2.1);
    sparks.burst(stage.state.w * 0.5, stage.state.h * 0.64, "#9ef2ff", 24);
    audio?.play?.(move === "dash" ? "shield_tap" : "laser_zap");
    submit({ choice: move, precision: Math.max(0.35, prec) });
  };

  const row = el("div", "live-toy-choice-row");
  const offs = [];
  [
    { id: "hop", label: "HOP Low Beam", col: "#5ec8f8" },
    { id: "duck", label: "DUCK High Beam", col: "#fae27a" },
    { id: "dash", label: "DIAGONAL DASH Shield", col: "#5be0a6" }
  ].forEach((m) => {
    const b = el("button", "live-toy-choice-btn", m.label);
    b.type = "button";
    b.style.setProperty("--toy-btn-color", m.col);
    offs.push(onTap(b, () => { b.classList.add("is-picked"); dodge(m.id); }));
    row.appendChild(b);
  });
  host.appendChild(row);

  return {
    destroy: () => { offs.forEach((f) => f()); stage.destroy(); },
    timeout: () => dodge("hop")
  };
}

export function mountChore(host, ctx) {
  return mountSliderChore(host, ctx, {
    label: "JAM ALARM SENSOR",
    target01: 0.68,
    doneCue: "shield_tap"
  });
}
