// Mode 13: Orbital Meteor Defence — Bespoke Beat 2 Sector A/B/C Focus-Fire Radar & Static Scrub Chore
// Right Answer: Coordinate railgun locks on Sector A, B, or C (3+ locks crack the giant Splitter Meteor!).
// Wrong Answer: Scrub across the jammed orbital radar scope to clear static interference (scrub gesture).
// Strictly ZERO canvas text, ZERO SVG, ZERO Unicode emojis, ZERO pure black/white hex literals.

import { clamp01, createSparkPool, createToyCanvas, el, mountScrubChore, onTap } from "../../ui/toy-kit.js?v=2";

const SECTORS = Object.freeze([
  { id: "sector_a", label: "Sector A (Port)", x01: 0.22, col: "#14c2e8" },
  { id: "sector_b", label: "Sector B (Zenith)", x01: 0.5, col: "#f02e7e" },
  { id: "sector_c", label: "Sector C (Starboard)", x01: 0.78, col: "#fae27a" }
]);

export function mountToy(host, ctx) {
  const { submit, audio, snapshot, durationMs } = ctx;
  const started = typeof performance !== "undefined" ? performance.now() : Date.now();
  const ms = snapshot?.room?.mode_state || {};
  const splitter = ms.splitter_sector || SECTORS[(Number(snapshot?.room?.current_index) || 0) % 3].id;
  const locks = ms.sector_locks || {};
  const splitterMeta = SECTORS.find((s) => s.id === splitter) || SECTORS[1];
  let lockedId = "";
  let sent = false;
  const sparks = createSparkPool();

  host.appendChild(
    el(
      "div",
      "live-toy-counter",
      `SPLITTER METEOR IN ${splitterMeta.label.toUpperCase()} (${locks[splitter] || 0}/3 FOCUS LOCKS)`
    )
  );

  const stage = createToyCanvas(host, {
    aspect: 0.42,
    draw(c, w, h, t, dt) {
      c.fillStyle = "#081021";
      c.fillRect(0, 0, w, h);

      // Curved planetary shield arc at bottom
      c.strokeStyle = "#14c2e8";
      c.lineWidth = 3;
      c.beginPath();
      c.arc(w * 0.5, h * 1.45, h * 0.78, Math.PI * 1.18, Math.PI * 1.82);
      c.stroke();

      // 3 Orbital sectors & incoming asteroids
      for (let i = 0; i < SECTORS.length; i += 1) {
        const sec = SECTORS[i];
        const sx = sec.x01 * w;
        const sy = h * 0.42 + Math.sin(t * 2.5 + i) * 5;
        const isSplit = sec.id === splitter;
        const r = isSplit ? 23 : 14;

        c.strokeStyle = "rgba(20, 194, 232, 0.22)";
        c.lineWidth = 1.5;
        c.strokeRect(sx - w * 0.13, 12, w * 0.26, h * 0.66);

        c.fillStyle = isSplit ? "#a84464" : "#64748b";
        c.beginPath();
        c.arc(sx, sy, r, 0, Math.PI * 2);
        c.fill();
        if (isSplit || lockedId === sec.id) {
          c.strokeStyle = lockedId === sec.id ? "#5be0a6" : "#f02e7e";
          c.lineWidth = 3;
          c.beginPath();
          c.arc(sx, sy, r + 6 + Math.sin(t * 6) * 2, 0, Math.PI * 2);
          c.stroke();
        }
      }
      sparks.step(c, dt);
    }
  });

  const lockSector = (sec) => {
    if (sent) return;
    sent = true;
    lockedId = sec.id;
    const nowTs = typeof performance !== "undefined" ? performance.now() : Date.now();
    const speed = clamp01(1 - (nowTs - started) / Math.max(1200, durationMs));
    const focusBonus = sec.id === splitter ? 0.3 : 0.1;
    sparks.burst(sec.x01 * stage.state.w, stage.state.h * 0.42, sec.col, 26);
    audio?.play?.("railgun_volley");
    submit({ choice: sec.id, precision: clamp01(speed * 0.7 + focusBonus) });
  };

  const offTap = onTap(stage.canvas, (e) => {
    const idx = Math.min(2, Math.max(0, Math.floor((stage.toLocal(e).x / Math.max(1, stage.state.w)) * 3)));
    lockSector(SECTORS[idx]);
  });

  const row = el("div", "live-toy-choice-row");
  const offs = [];
  SECTORS.forEach((sec) => {
    const cnt = Number(locks[sec.id]) || 0;
    const b = el("button", "live-toy-choice-btn", `${sec.label} [${cnt} locks]`);
    b.type = "button";
    b.style.setProperty("--toy-btn-color", sec.col);
    offs.push(onTap(b, () => { b.classList.add("is-picked"); lockSector(sec); }));
    row.appendChild(b);
  });
  host.appendChild(row);

  return {
    destroy: () => { offTap(); offs.forEach((f) => f()); stage.destroy(); },
    timeout: () => lockSector(splitterMeta)
  };
}

export function mountChore(host, ctx) {
  return mountScrubChore(host, ctx, {
    label: "SCRUB RADAR STATIC",
    patchColor: "rgba(240, 46, 126, 0.42)",
    scrubCue: "sonar_ping",
    drawUnder(c, w, h) {
      c.strokeStyle = "rgba(20, 194, 232, 0.4)";
      c.lineWidth = 2;
      c.beginPath();
      c.arc(w * 0.5, h * 0.5, Math.min(w, h) * 0.36, 0, Math.PI * 2);
      c.moveTo(w * 0.5 - 50, h * 0.5);
      c.lineTo(w * 0.5 + 50, h * 0.5);
      c.stroke();
    }
  });
}
