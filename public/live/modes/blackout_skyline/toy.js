// Mode 30: Blackout Skyline — Bespoke Beat 2 6-District Power-Grid Switchboard & Tripped Fuse Hold Chore
// Right Answer: Route substation power into Hospital, Rail, Tower, Harbour, Park, or Spire!
// Wrong Answer: Press and hold the tripped substation breaker fuse to clear the fault (hold gesture).
// Strictly ZERO canvas text, ZERO SVG, ZERO Unicode emojis, ZERO pure black/white hex literals.

import { clamp01, createSparkPool, createToyCanvas, el, mountHoldChore, onTap } from "../../ui/toy-kit.js?v=3";

const DISTRICTS = [
  { id: "hospital", label: "Hospital", h01: 0.56, col: "#38bdf8" },
  { id: "rail", label: "Rail", h01: 0.44, col: "#f59e0b" },
  { id: "tower", label: "Tower", h01: 0.72, col: "#a78bfa" },
  { id: "harbour", label: "Harbour", h01: 0.48, col: "#2dd4bf" },
  { id: "park", label: "Park", h01: 0.38, col: "#4ade80" },
  { id: "spire", label: "Spire", h01: 0.82, col: "#fae27a" }
];

export function mountToy(host, ctx) {
  const { submit, audio, snapshot, durationMs } = ctx;
  const started = typeof performance !== "undefined" ? performance.now() : Date.now();
  const litMap = snapshot?.room?.mode_state?.lit_map || {};
  let activeId = "";
  let sent = false;
  const sparks = createSparkPool();

  const stage = createToyCanvas(host, {
    aspect: 0.42,
    draw(c, w, h, t, dt) {
      c.fillStyle = "#090e1c";
      c.fillRect(0, 0, w, h);

      const pad = 20;
      const colW = (w - pad * 2) / 6;

      for (let i = 0; i < 6; i += 1) {
        const d = DISTRICTS[i];
        const bx = pad + i * colW + 4;
        const bw = colW - 8;
        const bh = d.h01 * (h - 28);
        const by = h - 14 - bh;
        const isLit = Boolean(litMap[d.id]) || activeId === d.id;

        c.fillStyle = isLit ? "#1e293b" : "#111827";
        c.fillRect(bx, by, bw, bh);
        c.strokeStyle = isLit ? d.col : "#334155";
        c.lineWidth = isLit ? 2.5 : 1.5;
        c.strokeRect(bx, by, bw, bh);

        // Glowing skyscraper windows when energised
        if (isLit) {
          c.fillStyle = d.col;
          for (let wy = by + 8; wy < h - 22; wy += 11) {
            c.fillRect(bx + 5, wy, 5, 5);
            if (bw > 22) c.fillRect(bx + bw - 10, wy, 5, 5);
          }
        } else {
          // Pulsing dark target beacon
          c.fillStyle = `rgba(250, 226, 122, ${0.35 + Math.sin(t * 5 + i) * 0.2})`;
          c.beginPath();
          c.arc(bx + bw * 0.5, by - 7, 4, 0, Math.PI * 2);
          c.fill();
        }
      }
      sparks.step(c, dt);
    }
  });

  const routeDistrict = (d) => {
    if (sent) return;
    sent = true;
    activeId = d.id;
    const isUnlit = !litMap[d.id];
    const elapsed = (typeof performance !== "undefined" ? performance.now() : Date.now()) - started;
    const speedPrec = clamp01(1 - (elapsed / Math.max(1400, durationMs)) * 0.65);
    const prec = clamp01(speedPrec * 0.8 + (isUnlit ? 0.2 : 0.05));
    const idx = DISTRICTS.indexOf(d);
    const cx = 20 + (idx + 0.5) * ((stage.state.w - 40) / 6);
    sparks.burst(cx, stage.state.h * 0.45, d.col, 24);
    audio?.play?.(isUnlit ? "grid_surge" : "breaker_snap");
    btns.forEach((b) => b.classList.toggle("is-picked", b.dataset.id === d.id));
    submit({ choice: d.id, precision: prec });
  };

  const offCvs = onTap(stage.canvas, (e) => {
    const p = stage.toLocal(e);
    const idx = Math.max(0, Math.min(5, Math.floor(((p.x - 20) / Math.max(1, stage.state.w - 40)) * 6)));
    routeDistrict(DISTRICTS[idx]);
  });

  const row = el("div", "live-toy-choice-row");
  const offs = [];
  const btns = DISTRICTS.map((d) => {
    const b = el("button", "live-toy-choice-btn", litMap[d.id] ? `${d.label} (Lit)` : d.label);
    b.type = "button";
    b.dataset.id = d.id;
    b.style.setProperty("--toy-btn-color", d.col);
    offs.push(onTap(b, () => routeDistrict(d)));
    row.appendChild(b);
    return b;
  });
  host.appendChild(row);

  return {
    destroy: () => {
      offCvs();
      offs.forEach((f) => f());
      stage.destroy();
    },
    timeout: () => {
      const firstDark = DISTRICTS.find((d) => !litMap[d.id]) || DISTRICTS[0];
      routeDistrict(firstDark);
    }
  };
}

export function mountChore(host, ctx) {
  return mountHoldChore(host, ctx, {
    label: "RESET TRIPPED FUSE",
    buttonLabel: "HOLD SUBSTATION BREAKER TO RESET",
    holdSec: 1.25,
    tickCue: "power_hum",
    doneCue: "breaker_snap"
  });
}
