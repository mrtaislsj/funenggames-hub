// Mode 29: Lighthouse Fogbreak — Bespoke Beat 2 Fresnel Beam Sector Sweep & Sea-Spray Scrub Chore
// Right Answer: Sweep the Fresnel lighthouse beam across Left Reef, Safe Channel, or Right Shoal to guide the cargo vessel!
// Wrong Answer: Scrub salt-spray droplets off the Fresnel glass lens (scrub gesture).
// Strictly ZERO canvas text, ZERO SVG, ZERO Unicode emojis, ZERO pure black/white hex literals.

import { bindDrag, clamp01, createSparkPool, createToyCanvas, el, mountScrubChore, onTap } from "../../ui/toy-kit.js?v=3";

const SECTORS = [
  { id: "left_reef", label: "Left Reef", x01: 0.22, col: "#f97316", cue: "foghorn_drone" },
  { id: "channel", label: "Safe Channel", x01: 0.5, col: "#fae27a", cue: "bell_buoy" },
  { id: "right_shoal", label: "Right Shoal", x01: 0.78, col: "#38bdf8", cue: "charge_sweep" }
];

export function mountToy(host, ctx) {
  const { submit, audio } = ctx;
  let aimIdx = 1;
  let sent = false;
  const sparks = createSparkPool();

  const stage = createToyCanvas(host, {
    aspect: 0.44,
    draw(c, w, h, t, dt) {
      const sea = c.createLinearGradient(0, 0, 0, h);
      sea.addColorStop(0, "#0d1b2a");
      sea.addColorStop(1, "#1b3a4b");
      c.fillStyle = sea;
      c.fillRect(0, 0, w, h);

      const lx = w * 0.5;
      const ly = h - 18;
      const tx = SECTORS[aimIdx].x01 * w;

      // Volumetric Fresnel beam cone
      const cone = c.createLinearGradient(lx, ly, tx, 14);
      cone.addColorStop(0, "rgba(250, 226, 122, 0.55)");
      cone.addColorStop(1, "rgba(250, 226, 122, 0.06)");
      c.fillStyle = cone;
      c.beginPath();
      c.moveTo(lx, ly);
      c.lineTo(tx - 42, 10);
      c.lineTo(tx + 42, 10);
      c.closePath();
      c.fill();

      // Cargo ship silhouette in central harbour channel + reef markers
      for (let i = 0; i < 3; i += 1) {
        const sx = SECTORS[i].x01 * w;
        const sy = h * 0.32 + Math.sin(t * 2.4 + i) * 3;
        c.fillStyle = i === 1 ? "#38bdf8" : "#64748b";
        c.fillRect(sx - 15, sy - 6, 30, 12);
        if (i === 1) {
          c.fillStyle = "#fae27a";
          c.fillRect(sx - 6, sy - 13, 12, 7);
        }
      }

      // Lighthouse lantern cupola at bottom centre
      c.fillStyle = "#e2e8f0";
      c.fillRect(lx - 11, ly - 16, 22, 22);
      c.fillStyle = "#ef4444";
      c.fillRect(lx - 13, ly - 22, 26, 6);

      sparks.step(c, dt);
    }
  });

  const lockBeam = (idx) => {
    if (sent) return;
    sent = true;
    aimIdx = Math.max(0, Math.min(2, idx));
    const sec = SECTORS[aimIdx];
    const prec = aimIdx === 1 ? 0.94 : 0.72;
    sparks.burst(sec.x01 * stage.state.w, stage.state.h * 0.32, sec.col, 24);
    audio?.play?.(sec.cue);
    btns.forEach((b, i) => b.classList.toggle("is-picked", i === aimIdx));
    submit({ choice: sec.id, precision: prec });
  };

  const sweepTo = (e) => {
    if (sent) return;
    const p = stage.toLocal(e);
    const x01 = clamp01(p.x / Math.max(1, stage.state.w));
    aimIdx = x01 < 0.36 ? 0 : x01 > 0.64 ? 2 : 1;
  };
  const offDrag = bindDrag(stage.canvas, {
    onStart: sweepTo,
    onMove: sweepTo,
    onEnd: () => lockBeam(aimIdx)
  });

  const row = el("div", "live-toy-choice-row");
  const offs = [];
  const btns = SECTORS.map((sec, idx) => {
    const b = el("button", "live-toy-choice-btn", sec.label);
    b.type = "button";
    b.style.setProperty("--toy-btn-color", sec.col);
    offs.push(onTap(b, () => lockBeam(idx)));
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
    timeout: () => lockBeam(aimIdx)
  };
}

export function mountChore(host, ctx) {
  return mountScrubChore(host, ctx, {
    label: "WIPE SEA SPRAY",
    patchColor: "rgba(125, 211, 252, 0.38)",
    scrubCue: "wave_wash",
    doneCue: "bell_buoy"
  });
}
