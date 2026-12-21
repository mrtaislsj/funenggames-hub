// Mode 5: Gravity Pegboard — Bespoke Beat 2 Live Pachinko Slot Dropper & Bumper Voltage Slider Chore
// Right Answer: Slide your glowing comet orb across Slots 1-5 above a brass pegboard chasing a moving x3 Fever Cup.
// Wrong Answer: Slide the brass voltage fader into the resonance band to re-light dimmed bumpers.
// Strictly ZERO canvas text, ZERO SVG, ZERO Unicode emojis, ZERO pure black/white hex literals.

import { bindDrag, clamp01, createSparkPool, createToyCanvas, el, mountSliderChore, onTap } from "../../ui/toy-kit.js?v=2";

export function mountToy(host, ctx) {
  const { submit, audio } = ctx;
  let slotX01 = 0.5;
  let feverX01 = 0.5;
  let dropped = false;
  let orbY = 0.14;
  const sparks = createSparkPool();

  const stage = createToyCanvas(host, {
    aspect: 0.48,
    draw(c, w, h, t, dt) {
      const bg = c.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, "#17112b");
      bg.addColorStop(1, "#2a163d");
      c.fillStyle = bg;
      c.fillRect(0, 0, w, h);

      feverX01 = 0.5 + 0.36 * Math.sin(t * 1.85);

      // 5 Top drop slots
      for (let s = 0; s < 5; s += 1) {
        const sx = (w / 5) * (s + 0.5);
        c.strokeStyle = "rgba(247, 198, 49, 0.4)";
        c.lineWidth = 2;
        c.strokeRect(sx - 18, 8, 36, 18);
      }

      // Staggered brass pachinko pegs
      c.fillStyle = "#d9a94c";
      for (let row = 0; row < 4; row += 1) {
        const cols = row % 2 ? 6 : 5;
        for (let cl = 0; cl < cols; cl += 1) {
          const px = (w / (cols + 1)) * (cl + 1);
          const py = h * (0.3 + row * 0.13);
          c.beginPath();
          c.arc(px, py, 4, 0, Math.PI * 2);
          c.fill();
        }
      }

      // Moving Golden x3 Fever Cup at bottom
      const fx = feverX01 * w;
      c.fillStyle = "rgba(247, 198, 49, 0.28)";
      c.fillRect(fx - 28, h - 24, 56, 18);
      c.strokeStyle = "#fae27a";
      c.lineWidth = 3;
      c.strokeRect(fx - 28, h - 24, 56, 18);

      // Glowing comet orb
      if (dropped && orbY < 0.86) {
        orbY = Math.min(0.86, orbY + dt * 2.4);
      }
      const ox = slotX01 * w + (dropped ? Math.sin(orbY * 18) * 8 : 0);
      const oy = orbY * h;
      c.fillStyle = "#fae27a";
      c.beginPath();
      c.arc(ox, oy, 11, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = "#e84a5f";
      c.lineWidth = 2.5;
      c.stroke();
      sparks.step(c, dt);
    }
  });

  const slideAt = (e) => {
    if (dropped) return;
    slotX01 = clamp01(stage.toLocal(e).x / Math.max(1, stage.state.w));
  };
  const releaseOrb = () => {
    if (dropped) return;
    dropped = true;
    const slotNum = Math.min(5, Math.max(1, Math.floor(slotX01 * 5) + 1));
    const prec = clamp01(1 - Math.abs(slotX01 - feverX01) * 1.7);
    sparks.burst(slotX01 * stage.state.w, stage.state.h * 0.55, "#fae27a", 24);
    audio?.play?.(prec > 0.65 ? "coin_cascade" : "peg_chime");
    dropBtn.disabled = true;
    submit({ choice: `slot_${slotNum}`, precision: prec });
  };

  const offDrag = bindDrag(stage.canvas, { onStart: slideAt, onMove: slideAt, onEnd: releaseOrb });
  const dropBtn = el("button", "live-toy-fire-btn", "SLIDE ORB & DROP INTO FEVER CUP!");
  dropBtn.type = "button";
  const offBtn = onTap(dropBtn, releaseOrb);
  host.appendChild(dropBtn);

  return {
    destroy: () => { offDrag(); offBtn(); stage.destroy(); },
    timeout: releaseOrb
  };
}

export function mountChore(host, ctx) {
  return mountSliderChore(host, ctx, {
    label: "BUMPER VOLTAGE TUNER",
    target01: 0.72,
    doneCue: "bumper_bell"
  });
}
