// Mode 21: Sandcastle Tide Duel — Bespoke Beat 2 Shoreline Defence / Moat Channel & Wet-Sand Scrub Chore
// Right Answer: Pack a castle battlement, dig a moat channeling surf at rivals, or shoo a nipping beach crab!
// Wrong Answer: Scrub across wet sand mounds to mend the castle base (scrub gesture).
// Strictly ZERO canvas text, ZERO SVG, ZERO Unicode emojis, ZERO pure black/white hex literals.

import { clamp01, createSparkPool, createToyCanvas, el, mountScrubChore, onTap } from "../../ui/toy-kit.js?v=3";

const ACTIONS = [
  { id: "battlement", label: "Pack Battlement (+Wall)", col: "#f2c14e", cue: "sand_pack", x01: 0.25 },
  { id: "moat", label: "Dig Moat (Surf Rival!)", col: "#3f8fc9", cue: "tide_crash", x01: 0.52 },
  { id: "shoo_crab", label: "Shoo Beach Crab", col: "#e05368", cue: "crab_snap", x01: 0.78 }
];

export function mountToy(host, ctx) {
  const { submit, audio, durationMs } = ctx;
  const started = typeof performance !== "undefined" ? performance.now() : Date.now();
  let picked = "";
  let sent = false;
  const sparks = createSparkPool();

  const stage = createToyCanvas(host, {
    aspect: 0.42,
    draw(c, w, h, t, dt) {
      // Sunlit sea & warm sandy shore
      c.fillStyle = "#2b6cb0";
      c.fillRect(0, 0, w, h * 0.42);
      c.fillStyle = "#e8c47c";
      c.fillRect(0, h * 0.42, w, h * 0.58);

      // Rolling foam wave crest
      const foamY = h * (0.4 + Math.sin(t * 2.6) * 0.04);
      c.fillStyle = "rgba(226, 242, 252, 0.75)";
      c.fillRect(0, foamY, w, 7);

      // Left: Sandcastle keep battlements
      const kx = w * 0.25;
      c.fillStyle = "#d6a354";
      c.fillRect(kx - 28, h * 0.48, 56, 38);
      for (let i = 0; i < 3; i += 1) {
        c.fillRect(kx - 26 + i * 20, h * 0.4, 12, 10);
      }

      // Middle: Curved moat trench
      c.strokeStyle = picked === "moat" ? "#38bdf8" : "#8c6b38";
      c.lineWidth = 8;
      c.beginPath();
      c.arc(w * 0.52, h * 0.66, 24, Math.PI * 0.1, Math.PI * 0.9);
      c.stroke();

      // Right: Scuttling red crab
      const crabX = w * 0.78 + Math.sin(t * 5) * 8;
      const crabY = h * 0.64;
      c.fillStyle = "#e05368";
      c.beginPath();
      c.ellipse(crabX, crabY, 15, 10, 0, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = "#b91c1c";
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(crabX - 14, crabY - 4);
      c.lineTo(crabX - 22, crabY - 12);
      c.moveTo(crabX + 14, crabY - 4);
      c.lineTo(crabX + 22, crabY - 12);
      c.stroke();

      sparks.step(c, dt);
    }
  });

  const pick = (act) => {
    if (sent) return;
    sent = true;
    picked = act.id;
    const elapsed = (typeof performance !== "undefined" ? performance.now() : Date.now()) - started;
    const prec = clamp01(1 - (elapsed / Math.max(1400, durationMs)) * 0.7);
    sparks.burst(act.x01 * stage.state.w, stage.state.h * 0.58, act.col, 24);
    audio?.play?.(act.cue);
    btns.forEach((b) => b.classList.toggle("is-picked", b.dataset.id === act.id));
    submit({ choice: act.id, precision: prec });
  };

  const offCanvas = onTap(stage.canvas, (e) => {
    const p = stage.toLocal(e);
    const x01 = clamp01(p.x / Math.max(1, stage.state.w));
    pick(x01 < 0.38 ? ACTIONS[0] : x01 < 0.66 ? ACTIONS[1] : ACTIONS[2]);
  });

  const row = el("div", "live-toy-choice-row");
  const offs = [];
  const btns = ACTIONS.map((act) => {
    const b = el("button", "live-toy-choice-btn", act.label);
    b.type = "button";
    b.dataset.id = act.id;
    b.style.setProperty("--toy-btn-color", act.col);
    offs.push(onTap(b, () => pick(act)));
    row.appendChild(b);
    return b;
  });
  host.appendChild(row);

  return {
    destroy: () => {
      offCanvas();
      offs.forEach((f) => f());
      stage.destroy();
    },
    timeout: () => pick(ACTIONS[0])
  };
}

export function mountChore(host, ctx) {
  return mountScrubChore(host, ctx, {
    label: "SCOOP WET SAND",
    patchColor: "rgba(214, 163, 84, 0.45)",
    scrubCue: "sand_pack",
    doneCue: "correct_chime"
  });
}
