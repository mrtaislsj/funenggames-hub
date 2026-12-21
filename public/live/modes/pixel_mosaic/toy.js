// Mode 43: Pixel Mosaic — Bespoke Beat 2 Collaborative Palette Swatch Stamp & Pencil Guide-Line Scrub Chore
// Right Answer: Pick Coral / Saffron / Jade / Cobalt / Plum and stamp fresh squares onto the shared class mural.
// Wrong Answer: Lightly sketch the pencil outline for the next mural square (scrub gesture).
// Swatch names live on native-DPR DOM. ZERO canvas text, ZERO SVG, ZERO emojis, ZERO pure black/white.

import { clamp01, createSparkPool, createToyCanvas, el, mountScrubChore, onTap } from "../../ui/toy-kit.js?v=3";

const SWATCHES = [
  { id: "coral", label: "Coral", col: "#fb7185" },
  { id: "saffron", label: "Saffron", col: "#fbbf24" },
  { id: "jade", label: "Jade", col: "#34d399" },
  { id: "cobalt", label: "Cobalt", col: "#3b82f6" },
  { id: "plum", label: "Plum", col: "#a855f7" }
];

export function mountToy(host, ctx) {
  const { submit, audio, snapshot, durationMs } = ctx;
  const started = typeof performance !== "undefined" ? performance.now() : Date.now();
  const revealed = Math.max(0, Math.min(1, Number(snapshot?.room?.mode_state?.mosaic_revealed) || 0));
  const COLS = 12;
  const ROWS = 6;
  const painted = new Array(COLS * ROWS).fill(null);
  const pre = Math.round(revealed * COLS * ROWS);
  for (let i = 0; i < pre; i += 1) painted[(i * 7) % painted.length] = SWATCHES[i % 5].col;
  let active = null;
  let fresh = [];
  let sent = false;
  const sparks = createSparkPool();

  host.appendChild(el("div", "live-toy-counter", `CLASS MURAL: ${Math.round(revealed * 100)}% REVEALED // PICK A SWATCH!`));

  const stage = createToyCanvas(host, {
    aspect: 0.44,
    draw(c, w, h, t, dt) {
      c.fillStyle = "#f5ecd8";
      c.fillRect(0, 0, w, h);
      const cell = Math.min((w - 20) / COLS, (h - 20) / ROWS);
      const ox = (w - cell * COLS) / 2;
      const oy = (h - cell * ROWS) / 2;
      for (let i = 0; i < painted.length; i += 1) {
        const x = ox + (i % COLS) * cell;
        const y = oy + Math.floor(i / COLS) * cell;
        c.fillStyle = painted[i] || "#e4d7bd";
        c.fillRect(x + 1, y + 1, cell - 2, cell - 2);
        if (fresh.includes(i)) {
          c.strokeStyle = `rgba(250, 226, 122, ${0.5 + Math.sin(t * 8) * 0.4})`;
          c.lineWidth = 2;
          c.strokeRect(x + 1, y + 1, cell - 2, cell - 2);
        }
      }
      sparks.step(c, dt);
    }
  });

  const stamp = (sw) => {
    if (sent) return;
    sent = true;
    active = sw;
    const empties = painted.map((p, i) => (p ? -1 : i)).filter((i) => i >= 0);
    fresh = empties.slice(0, 4);
    fresh.forEach((i) => {
      painted[i] = sw.col;
    });
    const elapsed = (typeof performance !== "undefined" ? performance.now() : Date.now()) - started;
    sparks.burst(stage.state.w * 0.5, stage.state.h * 0.5, sw.col, 24);
    audio?.play?.("palette_click");
    audio?.play?.("brush_dab");
    btns.forEach((b) => b.classList.toggle("is-picked", b.dataset.id === sw.id));
    submit({ choice: sw.id, precision: clamp01(1 - (elapsed / Math.max(1400, durationMs)) * 0.6) });
  };

  const row = el("div", "live-toy-choice-row");
  const offs = [];
  const btns = SWATCHES.map((sw) => {
    const b = el("button", "live-toy-choice-btn", sw.label);
    b.type = "button";
    b.dataset.id = sw.id;
    b.style.setProperty("--toy-btn-color", sw.col);
    offs.push(onTap(b, () => stamp(sw)));
    row.appendChild(b);
    return b;
  });
  host.appendChild(row);

  return {
    destroy: () => {
      offs.forEach((f) => f());
      stage.destroy();
    },
    timeout: () => stamp(active || SWATCHES[0])
  };
}

export function mountChore(host, ctx) {
  return mountScrubChore(host, ctx, {
    label: "SKETCH PENCIL OUTLINE",
    patchColor: "rgba(120, 113, 108, 0.32)",
    scrubCue: "brush_dab",
    doneCue: "sparkle_reveal"
  });
}
