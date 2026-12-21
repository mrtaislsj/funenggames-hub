// Mode 25: Scrap Magnet Bowl — Bespoke Beat 2 Polarity Switch Sweep & Copper Coil Crank Chore
// Right Answer: Pulse ATTRACT to pull heavy brass gears into your magnet core, or REPEL rival scrap off the pin line!
// Wrong Answer: Crank the copper coil wheel in a circle to restore gauss power (crank gesture).
// Strictly ZERO canvas text, ZERO SVG, ZERO Unicode emojis, ZERO pure black/white hex literals.

import { clamp01, createSparkPool, createToyCanvas, el, mountCrankChore, onTap } from "../../ui/toy-kit.js?v=3";

export function mountToy(host, ctx) {
  const { submit, audio, durationMs } = ctx;
  const started = typeof performance !== "undefined" ? performance.now() : Date.now();
  let polarity = "attract";
  let sent = false;
  const sparks = createSparkPool();
  const scraps = [
    { a: 0.4, r: 58, col: "#f59e0b" },
    { a: 1.6, r: 66, col: "#94a3b8" },
    { a: 2.8, r: 54, col: "#fae27a" },
    { a: 4.1, r: 68, col: "#38bdf8" },
    { a: 5.3, r: 60, col: "#fb7185" }
  ];

  const stage = createToyCanvas(host, {
    aspect: 0.42,
    draw(c, w, h, t, dt) {
      c.fillStyle = "#121826";
      c.fillRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.52;
      const isRepel = polarity === "repel";

      // Animated magnetic flux rings
      for (let i = 0; i < 3; i += 1) {
        const ph = ((t * 1.4 + i / 3) % 1);
        const rad = (isRepel ? ph : 1 - ph) * 76 + 16;
        c.strokeStyle = isRepel ? "rgba(244, 63, 94, 0.45)" : "rgba(56, 189, 248, 0.45)";
        c.lineWidth = 2;
        c.beginPath();
        c.arc(cx, cy, rad, 0, Math.PI * 2);
        c.stroke();
      }

      // Floating gears & ducks responding to polarity
      for (const s of scraps) {
        s.a += dt * 1.1;
        const targetR = sent ? (isRepel ? 96 : 22) : 58;
        s.r += (targetR - s.r) * Math.min(1, dt * 6);
        const sx = cx + Math.cos(s.a) * s.r;
        const sy = cy + Math.sin(s.a) * (s.r * 0.62);
        c.fillStyle = s.col;
        c.beginPath();
        c.arc(sx, sy, 7, 0, Math.PI * 2);
        c.fill();
      }

      // Central U-shaped electromagnet core
      c.fillStyle = "#dc2626";
      c.fillRect(cx - 18, cy - 14, 14, 28);
      c.fillStyle = "#2563eb";
      c.fillRect(cx + 4, cy - 14, 14, 28);
      c.fillStyle = "#cbd5e1";
      c.fillRect(cx - 18, cy + 8, 36, 8);

      sparks.step(c, dt);
    }
  });

  const fire = (mode) => {
    if (sent) return;
    sent = true;
    polarity = mode;
    const elapsed = (typeof performance !== "undefined" ? performance.now() : Date.now()) - started;
    const prec = clamp01(1 - (elapsed / Math.max(1400, durationMs)) * 0.68);
    sparks.burst(stage.state.w * 0.5, stage.state.h * 0.52, mode === "repel" ? "#f43f5e" : "#38bdf8", 26);
    audio?.play?.(mode === "repel" ? "metal_clang" : "magnet_clink");
    btns.forEach((b) => b.classList.toggle("is-picked", b.dataset.id === mode));
    submit({ choice: mode, precision: Math.max(0.42, prec) });
  };

  const row = el("div", "live-toy-choice-row");
  const offs = [];
  const btns = [
    { id: "attract", label: "ATTRACT (Pull Gears & Ducks)", col: "#38bdf8" },
    { id: "repel", label: "REPEL (Shove Rival Magnet!)", col: "#f43f5e" }
  ].map((opt) => {
    const b = el("button", "live-toy-choice-btn", opt.label);
    b.type = "button";
    b.dataset.id = opt.id;
    b.style.setProperty("--toy-btn-color", opt.col);
    offs.push(onTap(b, () => fire(opt.id)));
    row.appendChild(b);
    return b;
  });
  host.appendChild(row);

  return {
    destroy: () => {
      offs.forEach((f) => f());
      stage.destroy();
    },
    timeout: () => fire("attract")
  };
}

export function mountChore(host, ctx) {
  return mountCrankChore(host, ctx, {
    label: "WIND COPPER COIL",
    turns: 1.35,
    wheelColor: "#d97736"
  });
}
