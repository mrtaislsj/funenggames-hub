// Mode 14: Ramen Rush — Bespoke Beat 2 Conveyor Bowl Topping Flick & Steamy Counter Scrub Chore
// Right Answer: Flick the exact missing customer-ticket topping into the sliding ceramic ramen bowl.
// Wrong Answer: Scrub the cloth across the fogged yatai counter until clean (scrub gesture).
// Strictly ZERO canvas text, ZERO SVG, ZERO Unicode emojis, ZERO pure black/white hex literals.

import { clamp01, createSparkPool, createToyCanvas, el, mountScrubChore, onTap } from "../../ui/toy-kit.js?v=2";

const TOPPINGS = Object.freeze([
  { id: "miso", label: "Rich Miso Tare", col: "#d98b3a" },
  { id: "egg", label: "Soft Ajitama Egg", col: "#fae27a" },
  { id: "spicy", label: "Chilli Rayu Oil", col: "#e84a5f" },
  { id: "chashu", label: "Braised Chashu", col: "#b85c48" }
]);

export function mountToy(host, ctx) {
  const { submit, audio, snapshot } = ctx;
  const roundIdx = Number(snapshot?.room?.current_index) || 0;
  const wantedId = snapshot?.room?.mode_state?.ticket_topping || TOPPINGS[roundIdx % 4].id;
  const wanted = TOPPINGS.find((x) => x.id === wantedId) || TOPPINGS[0];
  let bowlX01 = 0.5;
  let picked = wanted;
  let sent = false;
  const sparks = createSparkPool();

  host.appendChild(
    el("div", "live-toy-counter", `CUSTOMER TICKET MISSING: ${wanted.label.toUpperCase()}`)
  );

  const stage = createToyCanvas(host, {
    aspect: 0.4,
    draw(c, w, h, t, dt) {
      c.fillStyle = "#211618";
      c.fillRect(0, 0, w, h);

      // Hinoki wood yatai counter
      c.fillStyle = "#8c5b36";
      c.fillRect(0, h * 0.66, w, h * 0.34);

      if (!sent) bowlX01 = 0.5 + 0.34 * Math.sin(t * 2.35);
      const bx = bowlX01 * w;
      const by = h * 0.62;

      // Drop zone guide at centre
      c.strokeStyle = "rgba(250, 226, 122, 0.4)";
      c.setLineDash([4, 5]);
      c.beginPath();
      c.moveTo(w * 0.5, 16);
      c.lineTo(w * 0.5, by);
      c.stroke();
      c.setLineDash([]);

      // Sliding ceramic ramen bowl + rising steam
      c.fillStyle = "#d9264e";
      c.beginPath();
      c.arc(bx, by, 30, 0, Math.PI);
      c.fill();
      c.fillStyle = "#f2c166";
      c.beginPath();
      c.ellipse(bx, by, 28, 9, 0, 0, Math.PI * 2);
      c.fill();

      // Selected topping hovering at top centre ready to drop
      c.fillStyle = picked.col;
      c.beginPath();
      c.arc(w * 0.5, 24, 13, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = "#fae27a";
      c.lineWidth = 2;
      c.stroke();
      sparks.step(c, dt);
    }
  });

  const fling = (item) => {
    if (sent) return;
    sent = true;
    picked = item;
    const align = clamp01(1 - Math.abs(bowlX01 - 0.5) * 2.1);
    const matchBonus = item.id === wanted.id ? 0.38 : 0;
    sparks.burst(bowlX01 * stage.state.w, stage.state.h * 0.58, item.col, 24);
    audio?.play?.(item.id === wanted.id ? "register_ding" : "broth_sizzle");
    submit({ choice: item.id, precision: clamp01(align * 0.62 + matchBonus) });
  };

  const offCvs = onTap(stage.canvas, () => fling(picked));
  const row = el("div", "live-toy-choice-row");
  const offs = [];
  TOPPINGS.forEach((tp) => {
    const b = el("button", "live-toy-choice-btn", `Fling ${tp.label}`);
    b.type = "button";
    b.style.setProperty("--toy-btn-color", tp.col);
    offs.push(onTap(b, () => { b.classList.add("is-picked"); fling(tp); }));
    row.appendChild(b);
  });
  host.appendChild(row);

  return {
    destroy: () => { offCvs(); offs.forEach((f) => f()); stage.destroy(); },
    timeout: () => fling(wanted)
  };
}

export function mountChore(host, ctx) {
  return mountScrubChore(host, ctx, {
    label: "WIPE STEAMY COUNTER",
    patchColor: "rgba(232, 238, 248, 0.45)",
    scrubCue: "broth_sizzle",
    drawUnder(c, w, h) {
      c.fillStyle = "#7a4e2d";
      c.fillRect(14, 12, w - 28, h - 24);
    }
  });
}
