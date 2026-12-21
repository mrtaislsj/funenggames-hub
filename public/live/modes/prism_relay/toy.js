// Mode 18: Prism Relay — Bespoke Beat 2 Crystal Mirror-Angle Routing & Lens Dust Scrub Chore
// Right Answer: Rotate your faceted crystal mirror (-45 / 0 / +45 deg) to bounce the chromatic beam into the lit target gem.
// Wrong Answer: Scrub foggy dust smudges off the optical prism glass (scrub gesture).
// Strictly ZERO canvas text, ZERO SVG, ZERO Unicode emojis, ZERO pure black/white hex literals.

import { bindDrag, clamp01, createSparkPool, createToyCanvas, el, mountScrubChore, onTap } from "../../ui/toy-kit.js?v=3";

const ANGLES = [
  { id: "tilt_left", deg: -45, label: "Tilt -45 deg", gemY: 0.24, col: "#f43f5e" },
  { id: "flat", deg: 0, label: "Flat 0 deg", gemY: 0.5, col: "#fae27a" },
  { id: "tilt_right", deg: 45, label: "Tilt +45 deg", gemY: 0.76, col: "#38bdf8" }
];

export function mountToy(host, ctx) {
  const { submit, audio, snapshot } = ctx;
  const roundIdx = Number(snapshot?.room?.current_index) || 0;
  const hotIdx = roundIdx % 3;
  let selIdx = 1;
  let sent = false;
  const sparks = createSparkPool();

  const hud = el("div", "live-toy-counter", "DRAG MIRROR OR TAP ANGLE TO BOUNCE THE BEAM INTO THE PULSING GEM");
  host.appendChild(hud);

  const stage = createToyCanvas(host, {
    aspect: 0.44,
    draw(c, w, h, t, dt) {
      const bg = c.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, "#0b1022");
      bg.addColorStop(1, "#1a1433");
      c.fillStyle = bg;
      c.fillRect(0, 0, w, h);

      const mx = w * 0.44;
      const my = h * 0.5;
      const cur = ANGLES[selIdx];

      // Incoming white-gold emitter ray
      c.strokeStyle = "#fae27a";
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(18, my);
      c.lineTo(mx, my);
      c.stroke();

      // Outgoing chromatic dispersion rays toward chosen gem
      const gx = w - 42;
      const gy = cur.gemY * h;
      const chroma = ["#f43f5e", "#4ade80", "#38bdf8"];
      for (let i = 0; i < 3; i += 1) {
        c.strokeStyle = chroma[i];
        c.lineWidth = 2.6;
        c.beginPath();
        c.moveTo(mx, my);
        c.lineTo(gx, gy + (i - 1) * 5);
        c.stroke();
      }

      // Rotating crystal mirror slab
      c.save();
      c.translate(mx, my);
      c.rotate((cur.deg * Math.PI) / 180);
      c.fillStyle = "#7dd3fc";
      c.fillRect(-6, -26, 12, 52);
      c.strokeStyle = "#e2e8f0";
      c.lineWidth = 2;
      c.strokeRect(-6, -26, 12, 52);
      c.restore();

      // 3 Target Gems on right observatory wall
      for (let i = 0; i < 3; i += 1) {
        const opt = ANGLES[i];
        const y = opt.gemY * h;
        const isHot = i === hotIdx;
        const pulse = isHot ? 1 + Math.sin(t * 6) * 0.16 : 0.85;
        const r = 14 * pulse;
        if (isHot) {
          c.strokeStyle = "rgba(250, 226, 122, 0.72)";
          c.lineWidth = 2.5;
          c.beginPath();
          c.arc(gx, y, r + 6, 0, Math.PI * 2);
          c.stroke();
        }
        c.fillStyle = opt.col;
        c.beginPath();
        c.moveTo(gx, y - r);
        c.lineTo(gx + r, y);
        c.lineTo(gx, y + r);
        c.lineTo(gx - r, y);
        c.closePath();
        c.fill();
      }
      sparks.step(c, dt);
    }
  });

  const lockAngle = (idx) => {
    if (sent) return;
    selIdx = Math.max(0, Math.min(2, idx));
    sent = true;
    const picked = ANGLES[selIdx];
    const matched = selIdx === hotIdx;
    const prec = matched ? 0.96 : 0.58;
    sparks.burst(stage.state.w - 42, picked.gemY * stage.state.h, picked.col, 24);
    audio?.play?.(matched ? "prism_chime" : "laser_zap");
    btns.forEach((b, i) => b.classList.toggle("is-picked", i === selIdx));
    submit({ choice: picked.id, precision: clamp01(prec) });
  };

  const aimDrag = (e) => {
    if (sent) return;
    const p = stage.toLocal(e);
    const y01 = clamp01(p.y / Math.max(1, stage.state.h));
    const nextIdx = y01 < 0.36 ? 0 : y01 > 0.64 ? 2 : 1;
    if (nextIdx !== selIdx) {
      selIdx = nextIdx;
      audio?.play?.("glass_chime");
    }
  };
  const offDrag = bindDrag(stage.canvas, {
    onStart: aimDrag,
    onMove: aimDrag,
    onEnd: () => lockAngle(selIdx)
  });

  const row = el("div", "live-toy-choice-row");
  const offs = [];
  const btns = ANGLES.map((opt, idx) => {
    const b = el("button", "live-toy-choice-btn", idx === hotIdx ? `${opt.label} (Gem Target)` : opt.label);
    b.type = "button";
    b.style.setProperty("--toy-btn-color", opt.col);
    offs.push(onTap(b, () => lockAngle(idx)));
    row.appendChild(b);
    return b;
  });
  host.appendChild(row);

  return {
    destroy: () => {
      offDrag();
      offs.forEach((f) => f());
      stage.destroy();
    },
    timeout: () => lockAngle(selIdx)
  };
}

export function mountChore(host, ctx) {
  return mountScrubChore(host, ctx, {
    label: "CLEAN PRISM LENS",
    patchColor: "rgba(186, 230, 253, 0.36)",
    scrubCue: "glass_chime",
    doneCue: "prism_chime"
  });
}
