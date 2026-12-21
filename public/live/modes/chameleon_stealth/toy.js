// Mode 34: Chameleon Stealth — Bespoke Beat 2 Gallery Wallpaper Pattern Match & Calm Breath Hold Chore
// Right Answer: Match the live gallery wallpaper pattern (Stripes / Dots / Damask / Checks) before the Owl searchlight sweeps!
// Wrong Answer: Press and hold steady to calm your stealth breath ripple (hold gesture).
// Strictly ZERO canvas text, ZERO SVG, ZERO Unicode emojis, ZERO pure black/white hex literals.

import { clamp01, createSparkPool, createToyCanvas, el, mountHoldChore, onTap } from "../../ui/toy-kit.js?v=3";

const PATTERNS = [
  { id: "stripe", label: "Stripes", col: "#38bdf8" },
  { id: "dots", label: "Dots", col: "#f59e0b" },
  { id: "damask", label: "Damask", col: "#c084fc" },
  { id: "check", label: "Checks", col: "#4ade80" }
];

function paintPatternSwatch(c, kind, x, y, w, h, fg) {
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.fillStyle = "#1e1b38";
  c.fillRect(x, y, w, h);
  c.fillStyle = fg;
  c.strokeStyle = fg;
  c.lineWidth = 3;
  if (kind === "stripe") {
    for (let sx = x + 6; sx < x + w; sx += 12) {
      c.fillRect(sx, y, 5, h);
    }
  } else if (kind === "dots") {
    for (let sy = y + 10; sy < y + h; sy += 16) {
      for (let sx = x + 10; sx < x + w; sx += 16) {
        c.beginPath();
        c.arc(sx, sy, 4, 0, Math.PI * 2);
        c.fill();
      }
    }
  } else if (kind === "damask") {
    for (let sy = y + 14; sy < y + h; sy += 22) {
      for (let sx = x + 14; sx < x + w; sx += 22) {
        c.beginPath();
        c.moveTo(sx, sy - 7);
        c.lineTo(sx + 7, sy);
        c.lineTo(sx, sy + 7);
        c.lineTo(sx - 7, sy);
        c.closePath();
        c.stroke();
      }
    }
  } else {
    const cell = 12;
    for (let r = 0; r * cell < h; r += 1) {
      for (let cl = 0; cl * cell < w; cl += 1) {
        if ((r + cl) % 2 === 0) c.fillRect(x + cl * cell, y + r * cell, cell, cell);
      }
    }
  }
  c.restore();
}

export function mountToy(host, ctx) {
  const { submit, audio, snapshot, durationMs } = ctx;
  const started = typeof performance !== "undefined" ? performance.now() : Date.now();
  const patIdx = (Number(snapshot?.room?.mode_state?.pattern_id) || Number(snapshot?.room?.current_index) || 0) % 4;
  const target = PATTERNS[patIdx];
  let previewId = "";
  let sent = false;
  const sparks = createSparkPool();

  const stage = createToyCanvas(host, {
    aspect: 0.4,
    draw(c, w, h, t, dt) {
      // Gallery wall painted with the target pattern
      paintPatternSwatch(c, target.id, 0, 0, w, h, "rgba(148, 163, 184, 0.34)");

      // Chameleon silhouette in centre morphing to chosen preview
      const cx = w * 0.5;
      const cy = h * 0.54;
      paintPatternSwatch(c, previewId || target.id, cx - 34, cy - 18, 68, 36, target.col);
      c.strokeStyle = "#fae27a";
      c.lineWidth = 2.5;
      c.strokeRect(cx - 34, cy - 18, 68, 36);

      // Sweeping Mechanical Owl amber searchlight cone
      const beamX = w * (0.5 + Math.sin(t * 2.1) * 0.38);
      c.fillStyle = "rgba(250, 204, 21, 0.22)";
      c.beginPath();
      c.arc(beamX, cy, 34, 0, Math.PI * 2);
      c.fill();

      sparks.step(c, dt);
    }
  });

  const lockCamo = (pat) => {
    if (sent) return;
    sent = true;
    previewId = pat.id;
    const exact = pat.id === target.id;
    const elapsed = (typeof performance !== "undefined" ? performance.now() : Date.now()) - started;
    const speedPrec = clamp01(1 - (elapsed / Math.max(1400, durationMs)) * 0.6);
    const prec = exact ? clamp01(0.75 + speedPrec * 0.25) : 0.38;
    sparks.burst(stage.state.w * 0.5, stage.state.h * 0.54, pat.col, 24);
    audio?.play?.(exact ? "swatch_shimmer" : "owl_hoot");
    btns.forEach((b) => b.classList.toggle("is-picked", b.dataset.id === pat.id));
    submit({ choice: pat.id, precision: prec });
  };

  const row = el("div", "live-toy-choice-row");
  const offs = [];
  const btns = PATTERNS.map((pat) => {
    const b = el("button", "live-toy-choice-btn", pat.label);
    b.type = "button";
    b.dataset.id = pat.id;
    b.style.setProperty("--toy-btn-color", pat.col);
    offs.push(onTap(b, () => lockCamo(pat)));
    row.appendChild(b);
    return b;
  });
  host.appendChild(row);

  return {
    destroy: () => {
      offs.forEach((f) => f());
      stage.destroy();
    },
    timeout: () => lockCamo(PATTERNS[0])
  };
}

export function mountChore(host, ctx) {
  return mountHoldChore(host, ctx, {
    label: "HOLD BREATH STILL",
    buttonLabel: "HOLD STEADY TO SHRINK ALERT RIPPLE",
    holdSec: 1.25,
    tickCue: "stealth_pluck",
    doneCue: "swatch_shimmer"
  });
}
