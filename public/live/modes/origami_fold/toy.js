// Mode 23: Origami Fold — Bespoke Beat 2 On-Sheet Directional Crease Swipes & Washi Wrinkle Scrub Chore
// Right Answer: Swipe directly across the washi sheet matching the 2 glowing crease directions (Valley -> Mountain -> Petal).
// Wrong Answer: Rub across the wrinkled washi sheet to press it flat (scrub gesture).
// Strictly ZERO canvas text, ZERO SVG, ZERO Unicode emojis, ZERO pure black/white hex literals.

import { bindDrag, clamp01, createSparkPool, createToyCanvas, el, mountScrubChore, onTap } from "../../ui/toy-kit.js?v=3";

const CREASES = [
  { id: "valley", label: "Diagonal Valley Crease", ax: 0.24, ay: 0.78, bx: 0.76, by: 0.22, col: "#f43f5e" },
  { id: "mountain", label: "Vertical Mountain Crease", ax: 0.5, ay: 0.16, bx: 0.5, by: 0.84, col: "#38bdf8" },
  { id: "petal", label: "Horizontal Petal Fold", ax: 0.2, ay: 0.5, bx: 0.8, by: 0.5, col: "#f59e0b" }
];

export function mountToy(host, ctx) {
  const { submit, audio, snapshot } = ctx;
  const rIdx = Number(snapshot?.room?.current_index) || 0;
  const targets = [CREASES[rIdx % 3], CREASES[(rIdx + 1) % 3]];
  const completed = [];
  let swipeStart = null;
  let swipeCur = null;
  let sent = false;
  const sparks = createSparkPool();

  const strip = el("div", "live-toy-sequence-strip");
  const chips = targets.map((tg, i) => {
    const ch = el("span", "live-toy-seq-chip", `Step ${i + 1}: ${tg.label}`);
    strip.appendChild(ch);
    return ch;
  });
  host.appendChild(strip);

  const stage = createToyCanvas(host, {
    aspect: 0.48,
    draw(c, w, h, t, dt) {
      c.fillStyle = "#1c1926";
      c.fillRect(0, 0, w, h);

      // Textured square washi sheet
      const sz = Math.min(w * 0.54, h * 0.82);
      const sx = (w - sz) * 0.5;
      const sy = (h - sz) * 0.5;
      c.fillStyle = "#f5ecd8";
      c.fillRect(sx, sy, sz, sz);
      c.strokeStyle = "#d4a359";
      c.lineWidth = 2.5;
      c.strokeRect(sx, sy, sz, sz);

      // Completed crease lines
      for (let i = 0; i < completed.length; i += 1) {
        const cr = targets[i];
        c.strokeStyle = "#16a34a";
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(sx + cr.ax * sz, sy + cr.ay * sz);
        c.lineTo(sx + cr.bx * sz, sy + cr.by * sz);
        c.stroke();
      }

      // Active target dashed crease guide arrow
      const active = targets[completed.length];
      if (active) {
        const x1 = sx + active.ax * sz;
        const y1 = sy + active.ay * sz;
        const x2 = sx + active.bx * sz;
        const y2 = sy + active.by * sz;
        c.save();
        c.setLineDash([7, 5]);
        c.strokeStyle = active.col;
        c.lineWidth = 3.5;
        c.beginPath();
        c.moveTo(x1, y1);
        c.lineTo(x2, y2);
        c.stroke();
        c.restore();

        const pulse = 6 + Math.sin(t * 7) * 2;
        c.fillStyle = active.col;
        c.beginPath();
        c.arc(x2, y2, pulse, 0, Math.PI * 2);
        c.fill();
      }

      // Live finger crease trail
      if (swipeStart && swipeCur) {
        c.strokeStyle = "#d97706";
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(swipeStart.x, swipeStart.y);
        c.lineTo(swipeCur.x, swipeCur.y);
        c.stroke();
      }
      sparks.step(c, dt);
    }
  });

  const advanceCrease = (matched) => {
    if (sent) return;
    const stepIdx = completed.length;
    const cur = targets[stepIdx];
    if (!cur) return;
    completed.push({ id: cur.id, exact: matched });
    chips[stepIdx]?.classList.add(matched ? "is-ok" : "is-miss");
    sparks.burst(stage.state.w * 0.5, stage.state.h * 0.5, cur.col, 18);
    audio?.play?.(matched ? "paper_fold" : "bamboo_clack");
    if (completed.length >= targets.length) {
      sent = true;
      const exactCnt = completed.filter((x) => x.exact).length;
      audio?.play?.("chime_spark");
      submit({
        choice: completed[0].id,
        sequence: completed.map((x) => x.id),
        precision: clamp01(0.45 + (exactCnt / targets.length) * 0.55)
      });
    }
  };

  const offDrag = bindDrag(stage.canvas, {
    onStart(e) {
      if (sent) return;
      swipeStart = stage.toLocal(e);
      swipeCur = swipeStart;
    },
    onMove(e) {
      if (sent || !swipeStart) return;
      swipeCur = stage.toLocal(e);
    },
    onEnd() {
      if (sent || !swipeStart || !swipeCur) return;
      const dx = swipeCur.x - swipeStart.x;
      const dy = swipeCur.y - swipeStart.y;
      swipeStart = null;
      swipeCur = null;
      if (Math.hypot(dx, dy) < 16) return;
      const active = targets[completed.length];
      if (!active) return;
      const adx = Math.abs(dx);
      const ady = Math.abs(dy);
      let swipedId = "valley";
      if (adx > ady * 1.65) swipedId = "petal";
      else if (ady > adx * 1.65) swipedId = "mountain";
      advanceCrease(swipedId === active.id);
    }
  });

  const row = el("div", "live-toy-choice-row");
  const offs = CREASES.map((cr) => {
    const b = el("button", "live-toy-choice-btn", cr.label);
    b.type = "button";
    b.style.setProperty("--toy-btn-color", cr.col);
    const off = onTap(b, () => {
      const active = targets[completed.length];
      if (active) advanceCrease(cr.id === active.id);
    });
    row.appendChild(b);
    return off;
  });
  host.appendChild(row);

  return {
    destroy: () => {
      offDrag();
      offs.forEach((f) => f());
      stage.destroy();
    },
    timeout: () => {
      if (sent) return;
      sent = true;
      const seq = completed.length ? completed.map((x) => x.id) : [targets[0].id];
      submit({ choice: seq[0], sequence: seq, precision: completed.length ? 0.65 : 0.35 });
    }
  };
}

export function mountChore(host, ctx) {
  return mountScrubChore(host, ctx, {
    label: "SMOOTH WASHI WRINKLES",
    patchColor: "rgba(212, 163, 89, 0.38)",
    scrubCue: "paper_fold",
    doneCue: "chime_spark"
  });
}
