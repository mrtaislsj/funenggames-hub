// Mode 38: Neon Turf — Bespoke Beat 2 Adjacency Hex Claim (Othello Surround Flip) & Fortify Border Hold Chore
// Right Answer: Claim one of the glowing hexes (1/6/7/10/11/16); flanking rival tiles flips the whole cluster.
// Final 3: the central Core Nexus hexes (6/7/10/11) also charge your team's nexus.
// Wrong Answer: Press and hold the border shield pylon to fortify a friendly hex (hold gesture).
// Hex numbers live on native-DPR DOM buttons. ZERO canvas text, ZERO SVG, ZERO emojis, ZERO pure black/white.

import { clamp01, createSparkPool, createToyCanvas, el, mountHoldChore, onTap } from "../../ui/toy-kit.js?v=3";

const CLAIMABLE = [1, 6, 7, 10, 11, 16];
const NEXUS = [6, 7, 10, 11];
const TEAM_COL = { A: "#ff4d8d", B: "#14c2e8", C: "#fad02c", D: "#4ade80" };

export function mountToy(host, ctx) {
  const { submit, audio, snapshot, durationMs } = ctx;
  const started = typeof performance !== "undefined" ? performance.now() : Date.now();
  const grid = Array.isArray(snapshot?.room?.mode_state?.turf_grid) ? snapshot.room.mode_state.turf_grid : new Array(16).fill("");
  const myTeam = snapshot?.my_player?.team_id || "A";
  const swing = Boolean(snapshot?.room?.mode_state?.beats?.swing_active);
  let hoverHex = 0;
  let sent = false;
  const sparks = createSparkPool();

  const hud = el("div", "live-toy-counter", swing ? "FINAL 3: CORE NEXUS HEXES 6 / 7 / 10 / 11 CHARGE YOUR TEAM!" : "CLAIM A GLOWING HEX TO SURROUND RIVAL TILES!");
  host.appendChild(hud);

  const cellRect = (i, w, h) => {
    const size = Math.min((w - 40) / 4, (h - 20) / 4);
    const ox = (w - size * 4) / 2;
    const oy = (h - size * 4) / 2;
    return { x: ox + (i % 4) * size, y: oy + Math.floor(i / 4) * size, s: size };
  };

  const stage = createToyCanvas(host, {
    aspect: 0.5,
    draw(c, w, h, t, dt) {
      c.fillStyle = "#0b0a22";
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 16; i += 1) {
        const r = cellRect(i, w, h);
        const owner = grid[i];
        const hexNo = i + 1;
        const claimable = CLAIMABLE.includes(hexNo);
        c.fillStyle = owner ? TEAM_COL[owner] || "#8cf2ff" : "#1b1a3f";
        c.globalAlpha = owner ? 0.85 : 1;
        c.fillRect(r.x + 3, r.y + 3, r.s - 6, r.s - 6);
        c.globalAlpha = 1;
        if (claimable && !sent) {
          const pulse = 0.5 + Math.sin(t * 5 + i) * 0.3;
          c.strokeStyle = swing && NEXUS.includes(hexNo) ? `rgba(250, 208, 44, ${pulse})` : `rgba(140, 242, 255, ${pulse})`;
          c.lineWidth = hoverHex === hexNo ? 4 : 2;
          c.strokeRect(r.x + 4, r.y + 4, r.s - 8, r.s - 8);
        }
        if (sent && hoverHex === hexNo) {
          c.fillStyle = TEAM_COL[myTeam] || "#ff4d8d";
          c.fillRect(r.x + 6, r.y + 6, r.s - 12, r.s - 12);
        }
      }
      sparks.step(c, dt);
    }
  });

  const claim = (hexNo) => {
    if (sent) return;
    sent = true;
    hoverHex = hexNo;
    const elapsed = (typeof performance !== "undefined" ? performance.now() : Date.now()) - started;
    const r = cellRect(hexNo - 1, stage.state.w, stage.state.h);
    sparks.burst(r.x + r.s / 2, r.y + r.s / 2, TEAM_COL[myTeam] || "#ff4d8d", 26);
    audio?.play?.(swing && NEXUS.includes(hexNo) ? "nexus_charge" : "hex_claim_thud");
    btns.forEach((b) => b.classList.toggle("is-picked", Number(b.dataset.hex) === hexNo));
    submit({ choice: `hex_${hexNo}`, precision: clamp01(1 - (elapsed / Math.max(1400, durationMs)) * 0.6) });
  };

  const offCvs = onTap(stage.canvas, (e) => {
    const p = stage.toLocal(e);
    let best = CLAIMABLE[0];
    let bestD = Infinity;
    for (const hx of CLAIMABLE) {
      const r = cellRect(hx - 1, stage.state.w, stage.state.h);
      const d = Math.hypot(r.x + r.s / 2 - p.x, r.y + r.s / 2 - p.y);
      if (d < bestD) {
        bestD = d;
        best = hx;
      }
    }
    claim(best);
  });

  const row = el("div", "live-toy-choice-row");
  const offs = [];
  const btns = CLAIMABLE.map((hx) => {
    const owner = grid[hx - 1];
    const b = el("button", "live-toy-choice-btn", `Hex ${hx}${owner ? ` (Team ${owner})` : ""}`);
    b.type = "button";
    b.dataset.hex = String(hx);
    b.style.setProperty("--toy-btn-color", swing && NEXUS.includes(hx) ? "#fad02c" : "#8cf2ff");
    offs.push(onTap(b, () => claim(hx)));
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
    timeout: () => claim(CLAIMABLE.find((hx) => !grid[hx - 1]) || CLAIMABLE[0])
  };
}

export function mountChore(host, ctx) {
  return mountHoldChore(host, ctx, {
    label: "FORTIFY BORDER SHIELD",
    buttonLabel: "HOLD BORDER PYLON TO FORTIFY",
    holdSec: 1.25,
    tickCue: "hex_claim_thud",
    doneCue: "tile_capture"
  });
}
