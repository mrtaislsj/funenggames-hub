// Mode 45: Hivemind Outlier — Bespoke Beat 2 "Follow the Crowd" vs. "Brave Solo Pick" Dial & Crowd Scanner Slider Chore
// Right Answer: Choose Follow the Crowd (+100 if you match the top pick) or Brave Solo Pick (+300 if under 10% chose it).
// Kid-friendly P.3/P.4 copy only (internal ids stay "conform"/"outlier" and are never shown to students).
// Wrong Answer: Slide the scanner bar to peek at the class trend (slider gesture).
// ZERO canvas text, ZERO SVG, ZERO Unicode emojis, ZERO pure black/white hex literals.

import { clamp01, createSparkPool, createToyCanvas, el, mountSliderChore, onTap } from "../../ui/toy-kit.js?v=3";

const STYLES = [
  { id: "conform", label: "Follow the Crowd (+100 top pick)", col: "#38bdf8" },
  { id: "outlier", label: "Brave Solo Pick (+300 rare pick)", col: "#f59e0b" }
];

export function mountToy(host, ctx) {
  const { submit, audio, snapshot, durationMs } = ctx;
  const started = typeof performance !== "undefined" ? performance.now() : Date.now();
  const counts = Array.isArray(snapshot?.room?.mode_state?.choice_counts) ? snapshot.room.mode_state.choice_counts : [3, 2, 1, 1];
  const total = Math.max(1, counts.reduce((a, b) => a + (Number(b) || 0), 0));
  let pickedIdx = -1;
  let sent = false;
  const sparks = createSparkPool();

  host.appendChild(el("div", "live-toy-counter", "ARE YOU WITH THE HIVE... OR A BRAVE SOLO THINKER?"));

  const stage = createToyCanvas(host, {
    aspect: 0.4,
    draw(c, w, h, t, dt) {
      c.fillStyle = "#0f1028";
      c.fillRect(0, 0, w, h);
      // Holographic poll bars
      const cols = ["#38bdf8", "#f43f5e", "#4ade80", "#fae27a"];
      const bw = (w - 60) / 4;
      for (let i = 0; i < 4; i += 1) {
        const ratio = (Number(counts[i]) || 0) / total;
        const bh = Math.max(6, ratio * (h - 40)) * (0.92 + Math.sin(t * 3 + i) * 0.04);
        c.fillStyle = cols[i];
        c.globalAlpha = 0.75;
        c.fillRect(30 + i * bw + 6, h - 16 - bh, bw - 12, bh);
        c.globalAlpha = 1;
      }
      // Hive swarm dots drifting toward the leader, one solo dot breaking away
      for (let i = 0; i < 18; i += 1) {
        const a = t * 1.2 + i * 0.35;
        const solo = i === 0;
        const px = solo ? w * 0.85 + Math.sin(t * 2) * 10 : w * 0.3 + Math.cos(a) * (20 + (i % 5) * 6);
        const py = solo ? h * 0.25 : h * 0.3 + Math.sin(a) * 14;
        c.fillStyle = solo ? (pickedIdx === 1 ? "#f59e0b" : "#fde68a") : pickedIdx === 0 ? "#38bdf8" : "#93c5fd";
        c.beginPath();
        c.arc(px, py, solo ? 5 : 3, 0, Math.PI * 2);
        c.fill();
      }
      sparks.step(c, dt);
    }
  });

  const pick = (idx) => {
    if (sent) return;
    sent = true;
    pickedIdx = idx;
    const elapsed = (typeof performance !== "undefined" ? performance.now() : Date.now()) - started;
    sparks.burst(idx === 1 ? stage.state.w * 0.85 : stage.state.w * 0.3, stage.state.h * 0.3, STYLES[idx].col, 24);
    audio?.play?.(idx === 1 ? "solo_jackpot" : "holo_hum");
    btns.forEach((b, i) => b.classList.toggle("is-picked", i === idx));
    submit({ choice: STYLES[idx].id, precision: clamp01(1 - (elapsed / Math.max(1400, durationMs)) * 0.6) });
  };

  const row = el("div", "live-toy-choice-row");
  const offs = [];
  const btns = STYLES.map((st, idx) => {
    const b = el("button", "live-toy-choice-btn", st.label);
    b.type = "button";
    b.style.setProperty("--toy-btn-color", st.col);
    offs.push(onTap(b, () => pick(idx)));
    row.appendChild(b);
    return b;
  });
  host.appendChild(row);

  return {
    destroy: () => {
      offs.forEach((f) => f());
      stage.destroy();
    },
    timeout: () => pick(0)
  };
}

export function mountChore(host, ctx) {
  return mountSliderChore(host, ctx, {
    label: "TUNE CROWD SCANNER",
    target01: 0.68,
    doneCue: "poll_swell"
  });
}
