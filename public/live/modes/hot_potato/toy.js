// Mode 47: Hot Potato — Bespoke Beat 2 Live Fuse Pass (Left / Right / Arm Deflect) & Coolant Wire Scrub Chore
// Right Answer: Pass the crackling fuse to the next ACTIVE classmate on your left or right, or arm a deflector.
// Active-player safeguard: the server only ever passes to connected, recently-active classmates; with no one
// else active, the pass safely self-cools the fuse instead (never a null holder).
// Wrong Answer: Rub the frosty coolant sponge along the fuse wire to add time (scrub gesture).
// Names live on native-DPR DOM. ZERO canvas text, ZERO SVG, ZERO emojis, ZERO pure black/white.

import { clamp01, createSparkPool, createToyCanvas, el, mountScrubChore, onTap } from "../../ui/toy-kit.js?v=3";

const MOVES = [
  { id: "pass_left", label: "Pass Left", col: "#38bdf8" },
  { id: "pass_right", label: "Pass Right", col: "#f472b6" },
  { id: "deflect", label: "Arm Deflect", col: "#4ade80" }
];

export function mountToy(host, ctx) {
  const { submit, audio, snapshot, durationMs } = ctx;
  const started = typeof performance !== "undefined" ? performance.now() : Date.now();
  const ms = snapshot?.room?.mode_state || {};
  const holder = String(ms.fuse_holder || "FUSE CORE");
  const charge01 = Math.max(0, Math.min(1, (Number(ms.fuse_charge) || 20) / 100));
  const nodes = Math.max(3, Math.min(8, (Array.isArray(snapshot?.players) ? snapshot.players.length : 4) || 4));
  let moveId = "";
  let anim = 0;
  let sent = false;
  const sparks = createSparkPool();

  host.appendChild(el("div", "live-toy-counter", `FUSE HOLDER: ${holder.toUpperCase()} // FUSE HEAT: ${Math.round(charge01 * 100)}%`));

  const stage = createToyCanvas(host, {
    aspect: 0.44,
    draw(c, w, h, t, dt) {
      c.fillStyle = "#0c0b20";
      c.fillRect(0, 0, w, h);
      const cx = w * 0.5;
      const cy = h * 0.52;
      const R = Math.min(w, h) * 0.36;
      // Ring of classmate circuit nodes
      for (let i = 0; i < nodes; i += 1) {
        const a = -Math.PI / 2 + (i / nodes) * Math.PI * 2;
        c.fillStyle = i === 0 ? "#fad02c" : "#334155";
        c.beginPath();
        c.arc(cx + Math.cos(a) * R, cy + Math.sin(a) * R, i === 0 ? 11 : 8, 0, Math.PI * 2);
        c.fill();
      }
      if (moveId) anim = Math.min(1, anim + dt * 2.2);
      const dir = moveId === "pass_left" ? -1 : moveId === "pass_right" ? 1 : 0;
      const a0 = -Math.PI / 2 + dir * anim * ((Math.PI * 2) / nodes);
      const fx = cx + Math.cos(a0) * R;
      const fy = cy + Math.sin(a0) * R;
      // Crackling fuse orb
      const pulse = 8 + Math.sin(t * 18) * 2 + charge01 * 6;
      c.fillStyle = moveId === "deflect" ? "#4ade80" : "#f97316";
      c.beginPath();
      c.arc(fx, fy, pulse, 0, Math.PI * 2);
      c.fill();
      if (moveId === "deflect") {
        c.strokeStyle = "rgba(74, 222, 128, 0.7)";
        c.lineWidth = 3;
        c.beginPath();
        c.arc(fx, fy, pulse + 10 + Math.sin(t * 6) * 3, 0, Math.PI * 2);
        c.stroke();
      }
      if (Math.random() < dt * 20) sparks.burst(fx, fy, "#fad02c", 2, 70);
      sparks.step(c, dt);
    }
  });

  const go = (mv) => {
    if (sent) return;
    sent = true;
    moveId = mv.id;
    const elapsed = (typeof performance !== "undefined" ? performance.now() : Date.now()) - started;
    audio?.play?.(mv.id === "deflect" ? "deflect_ping" : "fuse_pass_zip");
    btns.forEach((b) => b.classList.toggle("is-picked", b.dataset.id === mv.id));
    submit({ choice: mv.id, precision: clamp01(1 - (elapsed / Math.max(1400, durationMs)) * 0.6) });
  };

  const row = el("div", "live-toy-choice-row");
  const offs = [];
  const btns = MOVES.map((mv) => {
    const b = el("button", "live-toy-choice-btn", mv.label);
    b.type = "button";
    b.dataset.id = mv.id;
    b.style.setProperty("--toy-btn-color", mv.col);
    offs.push(onTap(b, () => go(mv)));
    row.appendChild(b);
    return b;
  });
  host.appendChild(row);

  return {
    destroy: () => {
      offs.forEach((f) => f());
      stage.destroy();
    },
    timeout: () => go(MOVES[2])
  };
}

export function mountChore(host, ctx) {
  return mountScrubChore(host, ctx, {
    label: "RUB COOLANT WIRE",
    patchColor: "rgba(125, 211, 252, 0.4)",
    scrubCue: "fuse_crackle",
    doneCue: "deflect_ping"
  });
}
