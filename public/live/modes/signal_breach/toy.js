// Mode 39: Signal Breach — Bespoke Beat 2 3-Glyph Voice Cipher Memory Keypad & Glitch Static Scrub Chore
// Right Answer (2-step with gentler window): memorise the 3 glyphs flashed from the projector call-out,
// then punch them in order on the symbol keypad (distinct from origami_fold's on-sheet crease swipes).
// Wrong Answer: Scrub glitch static off the firewall port (scrub gesture).
// Glyph names live on native-DPR DOM. ZERO canvas text, ZERO SVG, ZERO emojis, ZERO pure black/white.

import { clamp01, createSparkPool, createToyCanvas, drawGlyph, el, mountScrubChore, onTap } from "../../ui/toy-kit.js?v=3";

const KEYS = [
  { id: "delta", label: "Delta", glyph: 0, col: "#f43f5e" },
  { id: "ring", label: "Ring", glyph: 3, col: "#38bdf8" },
  { id: "diamond", label: "Diamond", glyph: 1, col: "#fae27a" },
  { id: "cross", label: "Cross", glyph: 5, col: "#4ade80" },
  { id: "hex", label: "Hex", glyph: 4, col: "#c084fc" }
];

export function mountToy(host, ctx) {
  const { submit, audio, snapshot } = ctx;
  const rawTarget = Array.isArray(snapshot?.room?.mode_state?.cipher_target) ? snapshot.room.mode_state.cipher_target : ["DELTA", "DIAMOND", "HEX"];
  const target = rawTarget.map((g) => String(g).toLowerCase()).map((g) => (KEYS.some((k) => k.id === g) ? g : "ring")).slice(0, 3);
  const entered = [];
  let showTarget = true;
  let sent = false;
  const sparks = createSparkPool();

  const strip = el("div", "live-toy-sequence-strip");
  const chips = target.map((g) => {
    const ch = el("span", "live-toy-seq-chip", (KEYS.find((k) => k.id === g) || KEYS[0]).label);
    strip.appendChild(ch);
    return ch;
  });
  host.appendChild(strip);
  const hud = el("div", "live-toy-counter", "MEMORISE THE 3 GLYPHS...");
  host.appendChild(hud);

  const hideTimer = setTimeout(() => {
    showTarget = false;
    chips.forEach((ch, i) => {
      ch.textContent = `Glyph ${i + 1}`;
    });
    hud.textContent = "NOW PUNCH THEM IN ORDER!";
  }, 1600);

  const stage = createToyCanvas(host, {
    aspect: 0.36,
    draw(c, w, h, t, dt) {
      c.fillStyle = "#07111f";
      c.fillRect(0, 0, w, h);
      // Firewall scanline grid
      c.strokeStyle = "rgba(94, 200, 248, 0.16)";
      c.lineWidth = 1;
      for (let y = 6; y < h; y += 8) {
        c.beginPath();
        c.moveTo(0, y + Math.sin(t * 3 + y) * 1.5);
        c.lineTo(w, y);
        c.stroke();
      }
      for (let i = 0; i < 3; i += 1) {
        const cx = (w / 4) * (i + 1);
        const cy = h * 0.5;
        const done = entered[i];
        const key = KEYS.find((k) => k.id === (showTarget ? target[i] : done)) || null;
        c.strokeStyle = done ? (done === target[i] ? "#4ade80" : "#f87171") : "rgba(158, 242, 255, 0.5)";
        c.lineWidth = 2.5;
        c.strokeRect(cx - 26, cy - 26, 52, 52);
        if (key) drawGlyph(c, key.glyph, cx, cy, 16, key.col, "#1e293b");
      }
      sparks.step(c, dt);
    }
  });

  const finish = (fromTimeout = false) => {
    if (sent) return;
    sent = true;
    const seq = entered.length ? entered.slice(0, 3) : fromTimeout ? [target[0]] : [];
    let exact = 0;
    seq.forEach((g, i) => {
      if (g === target[i]) exact += 1;
    });
    audio?.play?.(exact >= 3 ? "firewall_seal" : "static_glitch");
    submit({ choice: seq[0] || target[0], sequence: seq, precision: clamp01(0.3 + exact * 0.23) });
  };

  const press = (key) => {
    if (sent || entered.length >= 3) return;
    if (showTarget) {
      showTarget = false;
      hud.textContent = "NOW PUNCH THEM IN ORDER!";
    }
    const i = entered.length;
    entered.push(key.id);
    const ok = key.id === target[i];
    chips[i].textContent = key.label;
    chips[i].classList.add(ok ? "is-ok" : "is-miss");
    sparks.burst((stage.state.w / 4) * (i + 1), stage.state.h * 0.5, ok ? "#4ade80" : "#f87171", 14);
    audio?.play?.("cipher_beep");
    if (entered.length >= 3) finish(false);
  };

  const row = el("div", "live-toy-choice-row");
  const offs = KEYS.map((key) => {
    const b = el("button", "live-toy-choice-btn", key.label);
    b.type = "button";
    b.style.setProperty("--toy-btn-color", key.col);
    row.appendChild(b);
    return onTap(b, () => press(key));
  });
  host.appendChild(row);

  return {
    destroy: () => {
      clearTimeout(hideTimer);
      offs.forEach((f) => f());
      stage.destroy();
    },
    timeout: () => finish(true)
  };
}

export function mountChore(host, ctx) {
  return mountScrubChore(host, ctx, {
    label: "SCRUB GLITCH STATIC",
    patchColor: "rgba(192, 132, 252, 0.4)",
    scrubCue: "static_glitch",
    doneCue: "firewall_seal"
  });
}
