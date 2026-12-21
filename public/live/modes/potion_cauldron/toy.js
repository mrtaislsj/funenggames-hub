// Mode 8: Potion Cauldron — Bespoke Beat 2 Elixir Shelf + Slime Hex Toy & Hearth Bellows Rhythm Chore
// Right Answer: Match the active Golden Elixir reagent (2x brew) or toss Sour Slime into the rival cauldron.
// Wrong Answer: Puff the leather hearth bellows on the glowing ember pulse (rhythm gesture).
// Strictly ZERO canvas text, ZERO SVG, ZERO Unicode emojis, ZERO pure black/white hex literals.

import { clamp01, createSparkPool, createToyCanvas, el, mountRhythmChore, onTap } from "../../ui/toy-kit.js?v=2";

const REAGENTS = Object.freeze([
  { id: "moonleaf", label: "Moonleaf (Emerald)", col: "#2ec486" },
  { id: "ember_root", label: "Ember Root (Ruby)", col: "#e85368" },
  { id: "frost_pearl", label: "Frost Pearl (Azure)", col: "#5ec8f8" },
  { id: "sour_slime", label: "Sour Slime Hex (Fog Rival!)", col: "#a8e038" }
]);

export function mountToy(host, ctx) {
  const { submit, audio, snapshot, durationMs } = ctx;
  const started = typeof performance !== "undefined" ? performance.now() : Date.now();
  const roundIdx = Number(snapshot?.room?.current_index) || 0;
  const wanted = REAGENTS[roundIdx % 3];
  let droppedCol = wanted.col;
  let sent = false;
  const sparks = createSparkPool();

  host.appendChild(
    el("div", "live-toy-counter", `GOLDEN ELIXIR RECIPE CALLS FOR: ${wanted.label.toUpperCase()}`)
  );

  const stage = createToyCanvas(host, {
    aspect: 0.4,
    draw(c, w, h, t, dt) {
      c.fillStyle = "#1f152e";
      c.fillRect(0, 0, w, h);

      // Top 4 glass reagent flasks on oak shelf
      c.fillStyle = "#5c3b24";
      c.fillRect(18, 42, w - 36, 6);
      for (let i = 0; i < REAGENTS.length; i += 1) {
        const fx = (w / 5) * (i + 1);
        const isTarget = REAGENTS[i].id === wanted.id;
        c.fillStyle = REAGENTS[i].col;
        c.beginPath();
        c.arc(fx, 28, isTarget ? 14 : 11, 0, Math.PI * 2);
        c.fill();
        if (isTarget) {
          c.strokeStyle = "#fae27a";
          c.lineWidth = 2.5;
          c.stroke();
        }
      }

      // Bubbling cast-iron cauldron below
      const cx = w * 0.5;
      const cy = h * 0.74;
      c.fillStyle = "#2b2838";
      c.beginPath();
      c.arc(cx, cy, 34, 0, Math.PI);
      c.fill();
      c.fillStyle = droppedCol;
      c.beginPath();
      c.ellipse(cx, cy, 32, 10, 0, 0, Math.PI * 2);
      c.fill();

      for (let b = 0; b < 4; b += 1) {
        const bx = cx - 18 + b * 12;
        const by = cy - 6 - ((t * 28 + b * 9) % 22);
        c.beginPath();
        c.arc(bx, by, 3.5, 0, Math.PI * 2);
        c.fill();
      }
      sparks.step(c, dt);
    }
  });

  const brew = (item) => {
    if (sent) return;
    sent = true;
    droppedCol = item.col;
    const nowTs = typeof performance !== "undefined" ? performance.now() : Date.now();
    const speed = clamp01(1 - (nowTs - started) / Math.max(1200, durationMs));
    const matchBonus = item.id === wanted.id || item.id === "sour_slime" ? 0.35 : 0;
    sparks.burst(stage.state.w * 0.5, stage.state.h * 0.68, item.col, 24);
    audio?.play?.(item.id === "sour_slime" ? "slime_splat" : item.id === wanted.id ? "potion_overflow" : "potion_bubble");
    submit({ choice: item.id, precision: clamp01(speed * 0.65 + matchBonus) });
  };

  const offTap = onTap(stage.canvas, (e) => {
    const idx = Math.min(3, Math.max(0, Math.floor((stage.toLocal(e).x / Math.max(1, stage.state.w)) * 4)));
    brew(REAGENTS[idx]);
  });

  const row = el("div", "live-toy-choice-row");
  const offs = [];
  REAGENTS.forEach((rg) => {
    const b = el("button", "live-toy-choice-btn", rg.label);
    b.type = "button";
    b.style.setProperty("--toy-btn-color", rg.col);
    offs.push(onTap(b, () => { b.classList.add("is-picked"); brew(rg); }));
    row.appendChild(b);
  });
  host.appendChild(row);

  return {
    destroy: () => { offTap(); offs.forEach((f) => f()); stage.destroy(); },
    timeout: () => brew(wanted)
  };
}

export function mountChore(host, ctx) {
  return mountRhythmChore(host, ctx, {
    label: "FAN HEARTH FIRE",
    buttonLabel: "PUFF BELLOWS ON EMBER PULSE!",
    beatCue: "burner_whoosh"
  });
}
