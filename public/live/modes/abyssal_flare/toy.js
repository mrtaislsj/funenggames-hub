// Mode 31: Abyssal Flare — Bespoke Beat 2 Blind Sonar Ping / Hull Weld / Dive Deeper & Rivet Tap Chore
// Right Answer: Ping Sonar (reveals hidden mines & pearls room-wide), Weld the Diving Bell hull, or Dive Deeper for 2x pearls!
// Wrong Answer: Tap 3 leaking hull rivets to conserve shared oxygen (tap physical spot-repair gesture).
// Strictly ZERO canvas text, ZERO SVG, ZERO Unicode emojis, ZERO pure black/white hex literals.

import { clamp01, createSparkPool, createToyCanvas, el, mountChoreToy, onTap } from "../../ui/toy-kit.js?v=3";

const DIVE_CMDS = [
  { id: "sonar_ping", label: "Sonar Ping (Reveal Room)", col: "#34d399", cue: "sonar_ping" },
  { id: "hull_weld", label: "Hull Weld (+Hull HP)", col: "#f59e0b", cue: "weld_spark" },
  { id: "dive_deeper", label: "Dive Deeper (2x Pearls)", col: "#38bdf8", cue: "bubble_burst" }
];

export function mountToy(host, ctx) {
  const { submit, audio, snapshot, durationMs } = ctx;
  const started = typeof performance !== "undefined" ? performance.now() : Date.now();
  const hullHp = Number(snapshot?.room?.mode_state?.hull_hp) || 90;
  let cmdId = "";
  let sent = false;
  const sparks = createSparkPool();

  const hud = el("div", "live-toy-counter", `DIVING BELL HULL: ${Math.round(hullHp)}%`);
  host.appendChild(hud);

  const stage = createToyCanvas(host, {
    aspect: 0.44,
    draw(c, w, h, t, dt) {
      c.fillStyle = "#06131f";
      c.fillRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.52;
      const r = Math.min(w, h) * 0.4;

      // Phosphor sonar rings
      for (let i = 1; i <= 3; i += 1) {
        c.strokeStyle = "rgba(52, 211, 153, 0.25)";
        c.lineWidth = 1.5;
        c.beginPath();
        c.arc(cx, cy, (r * i) / 3, 0, Math.PI * 2);
        c.stroke();
      }

      // Rotating radar sweep line
      const sweepA = t * 2.4;
      c.strokeStyle = "#34d399";
      c.lineWidth = 2.5;
      c.beginPath();
      c.moveTo(cx, cy);
      c.lineTo(cx + Math.cos(sweepA) * r, cy + Math.sin(sweepA) * r);
      c.stroke();

      // Hidden bioluminescent pearls & sea-mine blips illuminated by sweep
      const blips = [
        { a: 0.8, d: 0.65, col: "#fae27a" },
        { a: 2.3, d: 0.5, col: "#ef4444" },
        { a: 4.2, d: 0.75, col: "#38bdf8" },
        { a: 5.5, d: 0.55, col: "#fae27a" }
      ];
      for (const b of blips) {
        const bx = cx + Math.cos(b.a) * (r * b.d);
        const by = cy + Math.sin(b.a) * (r * b.d);
        c.fillStyle = b.col;
        c.beginPath();
        c.arc(bx, by, cmdId === "sonar_ping" ? 6 : 4, 0, Math.PI * 2);
        c.fill();
      }
      sparks.step(c, dt);
    }
  });

  const fire = (cmd) => {
    if (sent) return;
    sent = true;
    cmdId = cmd.id;
    const elapsed = (typeof performance !== "undefined" ? performance.now() : Date.now()) - started;
    const speedPrec = clamp01(1 - (elapsed / Math.max(1400, durationMs)) * 0.65);
    const smartBonus = hullHp < 55 && cmd.id === "hull_weld" ? 0.2 : 0.1;
    sparks.burst(stage.state.w * 0.5, stage.state.h * 0.52, cmd.col, 24);
    audio?.play?.(cmd.cue);
    btns.forEach((b) => b.classList.toggle("is-picked", b.dataset.id === cmd.id));
    submit({ choice: cmd.id, precision: clamp01(speedPrec * 0.8 + smartBonus) });
  };

  const row = el("div", "live-toy-choice-row");
  const offs = [];
  const btns = DIVE_CMDS.map((cmd) => {
    const b = el("button", "live-toy-choice-btn", cmd.label);
    b.type = "button";
    b.dataset.id = cmd.id;
    b.style.setProperty("--toy-btn-color", cmd.col);
    offs.push(onTap(b, () => fire(cmd)));
    row.appendChild(b);
    return b;
  });
  host.appendChild(row);

  return {
    destroy: () => {
      offs.forEach((f) => f());
      stage.destroy();
    },
    timeout: () => fire(hullHp < 50 ? DIVE_CMDS[1] : DIVE_CMDS[0])
  };
}

export function mountChore(host, ctx) {
  return mountChoreToy(host, ctx);
}
