// Mode 33: Ant Picnic Heist — Bespoke 2-Step Pheromone Trail + Beat-Timed Heave & Leaf Dew Scrub Chore
// Right Answer (2-Step with graceful auto-lock on timeout):
//   Step 1: Mark Shortcut Log (faster) or Grass Cover (hides from sneaker shadow).
//   Step 2: Tap HEAVE TOGETHER on the colony beat ring to lift the shortcake slice!
// Wrong Answer: Swipe dewdrops off the leaf bridge (scrub gesture).
// Strictly ZERO canvas text, ZERO SVG, ZERO Unicode emojis, ZERO pure black/white hex literals.

import { clamp01, createSparkPool, createToyCanvas, el, mountScrubChore, onTap } from "../../ui/toy-kit.js?v=3";

const TRAILS = [
  { id: "shortcut_log", label: "1. Shortcut Log (Fast Haul)", col: "#f59e0b" },
  { id: "grass_cover", label: "1. Grass Cover (Hide Colony)", col: "#4ade80" }
];

export function mountToy(host, ctx) {
  const { submit, audio } = ctx;
  let trail = "shortcut_log";
  let trailLocked = false;
  let ringPhase = 0;
  let sent = false;
  const sparks = createSparkPool();

  const hud = el("div", "live-toy-counter", "STEP 1: PICK A TRAIL // STEP 2: TAP HEAVE ON THE RING!");
  host.appendChild(hud);

  const stage = createToyCanvas(host, {
    aspect: 0.42,
    draw(c, w, h, t, dt) {
      c.fillStyle = "#163020";
      c.fillRect(0, 0, w, h);

      // Upper log bridge vs lower grass trail
      c.strokeStyle = trail === "shortcut_log" ? "#f59e0b" : "rgba(245, 158, 11, 0.3)";
      c.lineWidth = 8;
      c.beginPath();
      c.moveTo(22, h * 0.32);
      c.lineTo(w - 22, h * 0.32);
      c.stroke();

      c.strokeStyle = trail === "grass_cover" ? "#4ade80" : "rgba(74, 222, 128, 0.3)";
      c.lineWidth = 8;
      c.beginPath();
      c.moveTo(22, h * 0.72);
      c.lineTo(w - 22, h * 0.72);
      c.stroke();

      // Strawberry shortcake slice + colony heave pulse ring
      ringPhase = (t * 1.45) % 1;
      const cx = w * 0.52;
      const cy = trail === "shortcut_log" ? h * 0.32 : h * 0.72;
      c.fillStyle = "#fda4af";
      c.fillRect(cx - 16, cy - 12, 32, 20);
      c.fillStyle = "#e11d48";
      c.beginPath();
      c.arc(cx, cy - 13, 6, 0, Math.PI * 2);
      c.fill();

      // Contracting beat ring around the cake
      const targetR = 24;
      const pulseR = targetR + (1 - ringPhase) * 26;
      c.strokeStyle = ringPhase > 0.72 ? "#fae27a" : "rgba(250, 226, 122, 0.45)";
      c.lineWidth = ringPhase > 0.72 ? 3.5 : 2;
      c.beginPath();
      c.arc(cx, cy, pulseR, 0, Math.PI * 2);
      c.stroke();

      sparks.step(c, dt);
    }
  });

  const heaveNow = (fromTimeout = false) => {
    if (sent) return;
    sent = true;
    const sweet = 1 - Math.min(1, Math.abs(ringPhase - 0.85) * 2.2);
    const prec = fromTimeout ? (trailLocked ? 0.62 : 0.45) : clamp01(0.42 + sweet * 0.58);
    const cy = trail === "shortcut_log" ? stage.state.h * 0.32 : stage.state.h * 0.72;
    sparks.burst(stage.state.w * 0.52, cy, "#fae27a", 26);
    audio?.play?.(sweet > 0.5 ? "crumb_pop" : "march_thump");
    heaveBtn.disabled = true;
    submit({ choice: trail, precision: prec });
  };

  const row = el("div", "live-toy-choice-row");
  const offs = [];
  const btns = TRAILS.map((tr, idx) => {
    const b = el("button", `live-toy-choice-btn ${idx === 0 ? "is-picked" : ""}`, tr.label);
    b.type = "button";
    b.dataset.id = tr.id;
    b.style.setProperty("--toy-btn-color", tr.col);
    offs.push(
      onTap(b, () => {
        if (sent) return;
        trail = tr.id;
        trailLocked = true;
        btns.forEach((x) => x.classList.toggle("is-picked", x.dataset.id === tr.id));
        hud.textContent = "STEP 2: TAP HEAVE AS THE GOLD RING TOUCHES THE CAKE!";
        audio?.play?.("leaf_rustle");
      })
    );
    row.appendChild(b);
    return b;
  });
  host.appendChild(row);

  const heaveBtn = el("button", "live-toy-fire-btn", "2. HEAVE SHORTCAKE TOGETHER!");
  heaveBtn.type = "button";
  const offHeave = onTap(heaveBtn, () => heaveNow(false));
  const offCvs = onTap(stage.canvas, () => heaveNow(false));
  host.appendChild(heaveBtn);

  return {
    destroy: () => {
      offs.forEach((f) => f());
      offHeave();
      offCvs();
      stage.destroy();
    },
    timeout: () => heaveNow(true)
  };
}

export function mountChore(host, ctx) {
  return mountScrubChore(host, ctx, {
    label: "BRUSH LEAF DEWDROPS",
    patchColor: "rgba(125, 211, 252, 0.42)",
    scrubCue: "leaf_rustle",
    doneCue: "crumb_pop"
  });
}
