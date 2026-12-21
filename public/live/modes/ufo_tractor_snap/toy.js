// Mode 12: UFO Tractor Snap — Bespoke Beat 2 Live Moving Crosshair Tether Snip & Battery Hold Chore
// Right Answer: Track 3 swaying tractor-beam tether cables with a live moving/draggable laser crosshair
// and tap SNIP right as the reticle crosses a cable (ZERO static lane buttons!).
// Wrong Answer: Press and hold the rooftop capacitor pad to charge the laser battery (hold gesture).
// Strictly ZERO canvas text, ZERO SVG, ZERO Unicode emojis, ZERO pure black/white hex literals.

import { bindDrag, clamp01, createSparkPool, createToyCanvas, el, mountHoldChore, onTap } from "../../ui/toy-kit.js?v=2";

export function mountToy(host, ctx) {
  const { submit, audio } = ctx;
  let aimX01 = 0.5;
  let aimY01 = 0.52;
  let manualAim = false;
  let cableXs = [0.28, 0.5, 0.72];
  let snippedIdx = -1;
  let sent = false;
  const sparks = createSparkPool();

  const stage = createToyCanvas(host, {
    aspect: 0.48,
    draw(c, w, h, t, dt) {
      // Midnight rooftop sky
      const sky = c.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#0b1224");
      sky.addColorStop(1, "#13283c");
      c.fillStyle = sky;
      c.fillRect(0, 0, w, h);

      // Emerald tractor beam cone from saucer
      const cone = c.createLinearGradient(w * 0.5, 16, w * 0.5, h);
      cone.addColorStop(0, "rgba(91, 224, 166, 0.34)");
      cone.addColorStop(1, "rgba(20, 194, 232, 0.08)");
      c.fillStyle = cone;
      c.beginPath();
      c.moveTo(w * 0.36, 18);
      c.lineTo(w * 0.64, 18);
      c.lineTo(w * 0.88, h);
      c.lineTo(w * 0.12, h);
      c.closePath();
      c.fill();

      // Chrome saucer rim at top
      c.fillStyle = "#64748b";
      c.beginPath();
      c.ellipse(w * 0.5, 18, 66, 11, 0, 0, Math.PI * 2);
      c.fill();

      // 3 asynchronously swaying glowing tether cables hauling classmate pods
      cableXs = [
        0.27 + Math.sin(t * 2.3) * 0.09,
        0.5 + Math.cos(t * 2.8) * 0.1,
        0.73 + Math.sin(t * 2.1 + 1.7) * 0.09
      ];
      for (let i = 0; i < 3; i += 1) {
        const bx = cableXs[i] * w;
        const cut = snippedIdx === i;
        c.strokeStyle = cut ? "#f78e2c" : "#5be0a6";
        c.lineWidth = cut ? 2 : 3.5;
        c.beginPath();
        c.moveTo(w * (0.42 + i * 0.08), 24);
        if (cut) {
          c.lineTo(bx, h * 0.44);
        } else {
          c.quadraticCurveTo(bx + Math.sin(t * 4 + i) * 10, h * 0.5, bx, h * 0.8);
        }
        c.stroke();

        // Classmate pod
        const py = cut ? h * 0.88 : h * 0.78;
        c.fillStyle = "#38bdf8";
        c.fillRect(bx - 11, py - 9, 22, 18);
      }

      // Live sweeping (or finger-steered) laser crosshair
      if (!manualAim && !sent) {
        aimX01 = 0.5 + 0.36 * Math.sin(t * 2.55);
        aimY01 = 0.5 + 0.12 * Math.cos(t * 3.4);
      }
      const rx = aimX01 * w;
      const ry = aimY01 * h;
      const minD = Math.min(...cableXs.map((cx01) => Math.abs(cx01 - aimX01)));
      const locked = minD < 0.065;

      c.strokeStyle = locked ? "#fae27a" : "#f43f5e";
      c.lineWidth = locked ? 3.5 : 2.5;
      c.beginPath();
      c.arc(rx, ry, 18, 0, Math.PI * 2);
      c.moveTo(rx - 26, ry);
      c.lineTo(rx + 26, ry);
      c.moveTo(rx, ry - 26);
      c.lineTo(rx, ry + 26);
      c.stroke();
      sparks.step(c, dt);
    }
  });

  const snipNow = () => {
    if (sent) return;
    sent = true;
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < cableXs.length; i += 1) {
      const d = Math.abs(cableXs[i] - aimX01);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    const prec = clamp01(1 - bestDist * 7.5);
    snippedIdx = prec > 0.3 ? bestIdx : -1;
    sparks.burst(aimX01 * stage.state.w, aimY01 * stage.state.h, "#5be0a6", 28);
    audio?.play?.(prec > 0.45 ? "tractor_snap" : "laser_zap");
    snipBtn.disabled = true;
    submit({ choice: "aim", cable_idx: bestIdx + 1, precision: Math.max(0.3, prec) });
  };

  const trackAt = (e) => {
    if (sent) return;
    manualAim = true;
    const p = stage.toLocal(e);
    aimX01 = clamp01(p.x / Math.max(1, stage.state.w));
    aimY01 = clamp01(p.y / Math.max(1, stage.state.h));
  };
  const offDrag = bindDrag(stage.canvas, { onStart: trackAt, onMove: trackAt, onEnd: snipNow });

  const snipBtn = el("button", "live-toy-fire-btn", "SNIP SWAYING TETHER CABLE!");
  snipBtn.type = "button";
  const offBtn = onTap(snipBtn, snipNow);
  host.appendChild(snipBtn);

  return {
    destroy: () => { offDrag(); offBtn(); stage.destroy(); },
    timeout: snipNow
  };
}

export function mountChore(host, ctx) {
  return mountHoldChore(host, ctx, {
    label: "TURRET CAPACITOR CHARGE",
    buttonLabel: "HOLD CAPACITOR PAD TO CHARGE",
    holdSec: 1.25,
    tickCue: "charge_sweep"
  });
}
