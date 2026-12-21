// Mode 46: Bluff Bounty — Bespoke Beat 2 Hidden Silver Cloche Bluff & Tea Kettle Hold Chore
// Right Answer: Secretly hide a Golden Feast, a Pepper Trap, or Swap Seat under your gleaming silver cloche.
// Wrong Answer: Press and hold the brass kettle to pour steaming tea and bank a bounty (hold gesture).
// ZERO canvas text, ZERO SVG, ZERO Unicode emojis, ZERO pure black/white hex literals.

import { clamp01, createSparkPool, createToyCanvas, el, mountHoldChore, onTap } from "../../ui/toy-kit.js?v=3";

const DISHES = [
  { id: "golden_feast", label: "Golden Feast (+Bounty)", col: "#fad02c", cue: "feast_chime" },
  { id: "pepper_trap", label: "Pepper Trap (Prank!)", col: "#ef4444", cue: "pepper_sizzle" },
  { id: "swap_seat", label: "Swap Seat (Shuffle)", col: "#a78bfa", cue: "cloche_ring" }
];

export function mountToy(host, ctx) {
  const { submit, audio, snapshot, durationMs } = ctx;
  const started = typeof performance !== "undefined" ? performance.now() : Date.now();
  const pool = Math.round(Number(snapshot?.room?.mode_state?.bounty_pool) || 100);
  let pickedIdx = -1;
  let lift = 0;
  let sent = false;
  const sparks = createSparkPool();

  host.appendChild(el("div", "live-toy-counter", `BANQUET BOUNTY POOL: ${pool} // KEEP YOUR DISH SECRET!`));

  const stage = createToyCanvas(host, {
    aspect: 0.42,
    draw(c, w, h, t, dt) {
      c.fillStyle = "#2b1622";
      c.fillRect(0, 0, w, h);
      // Candle glow
      for (let i = 0; i < 2; i += 1) {
        const cx = i === 0 ? 30 : w - 30;
        const fl = 0.7 + Math.sin(t * 9 + i) * 0.15;
        c.fillStyle = `rgba(250, 190, 90, ${0.28 * fl})`;
        c.beginPath();
        c.arc(cx, h * 0.3, 26, 0, Math.PI * 2);
        c.fill();
      }
      // Tablecloth
      c.fillStyle = "#7f1d1d";
      c.fillRect(0, h * 0.72, w, h * 0.28);
      if (pickedIdx >= 0) lift = Math.min(1, lift + dt * 2.5);
      for (let i = 0; i < 3; i += 1) {
        const cx = (w / 4) * (i + 1);
        const by = h * 0.74;
        c.fillStyle = "#e5e7eb";
        c.beginPath();
        c.ellipse(cx, by, 34, 7, 0, 0, Math.PI * 2);
        c.fill();
        if (pickedIdx === i) {
          c.fillStyle = DISHES[i].col;
          c.beginPath();
          c.arc(cx, by - 8, 12, 0, Math.PI * 2);
          c.fill();
        }
        const up = pickedIdx === i ? lift * 26 : Math.sin(t * 2 + i) * 1.2;
        const dome = c.createLinearGradient(cx - 28, 0, cx + 28, 0);
        dome.addColorStop(0, "#94a3b8");
        dome.addColorStop(0.45, "#f1f5f9");
        dome.addColorStop(1, "#64748b");
        c.fillStyle = dome;
        c.beginPath();
        c.ellipse(cx, by - 4 - up, 28, 24, 0, Math.PI, 0);
        c.fill();
        c.fillStyle = "#cbd5e1";
        c.beginPath();
        c.arc(cx, by - 30 - up, 4, 0, Math.PI * 2);
        c.fill();
      }
      sparks.step(c, dt);
    }
  });

  const hide = (idx) => {
    if (sent) return;
    sent = true;
    pickedIdx = idx;
    const d = DISHES[idx];
    const elapsed = (typeof performance !== "undefined" ? performance.now() : Date.now()) - started;
    sparks.burst((stage.state.w / 4) * (idx + 1), stage.state.h * 0.55, d.col, 24);
    audio?.play?.("cloche_ring");
    audio?.play?.(d.cue);
    btns.forEach((b, i) => b.classList.toggle("is-picked", i === idx));
    submit({ choice: d.id, precision: clamp01(1 - (elapsed / Math.max(1400, durationMs)) * 0.6) });
  };

  const row = el("div", "live-toy-choice-row");
  const offs = [];
  const btns = DISHES.map((d, idx) => {
    const b = el("button", "live-toy-choice-btn", d.label);
    b.type = "button";
    b.style.setProperty("--toy-btn-color", d.col);
    offs.push(onTap(b, () => hide(idx)));
    row.appendChild(b);
    return b;
  });
  host.appendChild(row);

  return {
    destroy: () => {
      offs.forEach((f) => f());
      stage.destroy();
    },
    timeout: () => hide(0)
  };
}

export function mountChore(host, ctx) {
  return mountHoldChore(host, ctx, {
    label: "POUR HOT TEA",
    buttonLabel: "HOLD BRASS KETTLE TO POUR",
    holdSec: 1.25,
    tickCue: "steam_hiss",
    doneCue: "feast_chime"
  });
}
