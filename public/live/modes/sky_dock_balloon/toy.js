// Mode 17: Sky-Dock Balloon Race — Bespoke Beat 2 Wind-Band Burner Hold + Sandbag Surge & Silk Patch Slider Chore
// Right Answer: Hold BURNER to float your silk balloon into the Golden Tailwind band (avoiding top storm lightning),
// OR tap DROP SANDBAG for an instant Jetstream surge!
// Wrong Answer: Slide the stitched canvas patch across the silk envelope tear (slider gesture).
// Strictly ZERO canvas text, ZERO SVG, ZERO Unicode emojis, ZERO pure black/white hex literals.

import { bindDrag, clamp01, createSparkPool, createToyCanvas, el, mountSliderChore, onTap } from "../../ui/toy-kit.js?v=2";

export function mountToy(host, ctx) {
  const { submit, audio } = ctx;
  let alt01 = 0.22; // 0 = low calm, 0.62 = Golden Tailwind sweet band, 0.92 = Storm Lightning
  let burning = false;
  let sent = false;
  const sparks = createSparkPool();

  const counter = el("div", "live-toy-counter", "HOLD BURNER INTO GOLDEN TAILWIND — RELEASE TO LOCK!");
  host.appendChild(counter);

  const stage = createToyCanvas(host, {
    aspect: 0.44,
    draw(c, w, h, t, dt) {
      // Sunset cloud sea gradient
      const sky = c.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#2a1f3d");
      sky.addColorStop(0.32, "#c97a3e");
      sky.addColorStop(1, "#e8b478");
      c.fillStyle = sky;
      c.fillRect(0, 0, w, h);

      // Top Storm Lightning band (danger!)
      c.fillStyle = "rgba(72, 56, 112, 0.52)";
      c.fillRect(0, 0, w, h * 0.2);

      // Golden Tailwind sweet band (alt01 ~ 0.52..0.76)
      const bandTop = h * 0.24;
      const bandH = h * 0.26;
      c.fillStyle = "rgba(250, 226, 122, 0.34)";
      c.fillRect(0, bandTop, w, bandH);
      c.strokeStyle = "#fae27a";
      c.lineWidth = 2;
      for (let i = 0; i < 4; i += 1) {
        const wx = ((i * 90 + t * 75) % (w + 60)) - 30;
        c.beginPath();
        c.moveTo(wx, bandTop + 10 + i * 7);
        c.lineTo(wx + 36, bandTop + 10 + i * 7);
        c.stroke();
      }

      if (!sent) {
        alt01 = clamp01(alt01 + (burning ? dt * 0.68 : -dt * 0.14));
      }
      const bx = w * 0.5;
      const by = h * (0.86 - alt01 * 0.74);

      // Silk hot-air balloon & burner flame
      c.fillStyle = "#e05368";
      c.beginPath();
      c.arc(bx, by, 18, 0, Math.PI * 2);
      c.fill();
      if (burning) {
        c.fillStyle = "#fae27a";
        c.beginPath();
        c.arc(bx, by + 19, 6, 0, Math.PI * 2);
        c.fill();
      }
      c.fillStyle = "#6e482b";
      c.fillRect(bx - 7, by + 23, 14, 9);
      sparks.step(c, dt);
    }
  });

  const lockBurner = () => {
    if (sent) return;
    sent = true;
    burning = false;
    // Ideal altitude is 0.64 (centre of Golden Tailwind); >0.84 hits storm lightning
    const prec = alt01 > 0.86 ? 0.15 : clamp01(1 - Math.abs(alt01 - 0.64) * 2.3);
    sparks.burst(stage.state.w * 0.5, stage.state.h * (0.86 - alt01 * 0.74), prec > 0.3 ? "#fae27a" : "#94a3b8", 24);
    audio?.play?.(alt01 > 0.86 ? "thunder_crack" : "burner_whoosh");
    submit({ choice: "burner", precision: prec });
  };

  const row = el("div", "live-toy-choice-row");
  const burnBtn = el("button", "live-toy-fire-btn", "HOLD BURNER (RELEASE IN GOLD BAND)");
  burnBtn.type = "button";
  const bagBtn = el("button", "live-toy-choice-btn", "Drop / Bank Sandbag Surge");
  bagBtn.type = "button";
  bagBtn.style.setProperty("--toy-btn-color", "#f5b673");
  row.append(burnBtn, bagBtn);
  host.appendChild(row);

  const offBurn = bindDrag(burnBtn, {
    onStart: () => { if (!sent) { burning = true; audio?.play?.("burner_whoosh"); } },
    onEnd: () => { if (burning) lockBurner(); }
  });
  const offBag = onTap(bagBtn, () => {
    if (sent) return;
    sent = true;
    bagBtn.classList.add("is-picked");
    sparks.burst(stage.state.w * 0.5, stage.state.h * 0.4, "#f5b673", 22);
    audio?.play?.("kite_twang");
    submit({ choice: "sandbag", precision: 0.9 });
  });

  return {
    destroy: () => { offBurn(); offBag(); stage.destroy(); },
    timeout: lockBurner
  };
}

export function mountChore(host, ctx) {
  return mountSliderChore(host, ctx, {
    label: "STITCH SILK TEAR",
    target01: 0.75,
    doneCue: "kite_twang"
  });
}
