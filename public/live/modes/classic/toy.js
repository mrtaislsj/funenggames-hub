// Mode 1: Classic Live Stage — Bespoke Beat 2 iPad Toy & Spotlight Polish Recovery Chore
// Right Answer: Aim the velvet-marquee Fresnel spotlight across Top-3 Crown pedestals to snatch a streak bounty.
// Wrong Answer: Tap 3 dimmed Fresnel stage lamps to relight their golden cones.
// Strictly ZERO canvas text, ZERO SVG, ZERO Unicode emojis, ZERO pure black/white hex literals.

import { formatClassroomNameplate } from "../../engines/readability-plane.js?v=2";
import { bindDrag, clamp01, createSparkPool, createToyCanvas, el, onTap, rgba, shade } from "../../ui/toy-kit.js?v=2";

function drawCrownShape(c, cx, cy, r, fill, trim) {
  c.fillStyle = fill;
  c.strokeStyle = trim;
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(cx - r, cy + r * 0.55);
  c.lineTo(cx - r * 0.88, cy - r * 0.45);
  c.lineTo(cx - r * 0.35, cy + r * 0.05);
  c.lineTo(cx, cy - r * 0.72);
  c.lineTo(cx + r * 0.35, cy + r * 0.05);
  c.lineTo(cx + r * 0.88, cy - r * 0.45);
  c.lineTo(cx + r, cy + r * 0.55);
  c.closePath();
  c.fill();
  c.stroke();
}

export function mountToy(host, ctx) {
  const { submit, audio, snapshot } = ctx;
  const players = Array.isArray(snapshot?.players) ? snapshot.players : [];
  const top3 = [0, 1, 2].map((i) => players[i] || null);
  const ids = ["crown_1", "crown_2", "crown_3"];
  let beamX01 = 0.5;
  let picked = -1;
  let sent = false;
  const sparks = createSparkPool();

  // Native-DPR DOM nameplate strip above canvas
  const rosterRow = el("div", "live-toy-sequence-strip");
  top3.forEach((p, idx) => {
    const tag = p ? `#${idx + 1} ${formatClassroomNameplate(p)}` : `Crown #${idx + 1} Pedestal`;
    rosterRow.appendChild(el("span", "live-toy-seq-chip", tag));
  });
  host.appendChild(rosterRow);

  const stage = createToyCanvas(host, {
    aspect: 0.44,
    draw(c, w, h, t, dt) {
      // Velvet marquee backdrop
      const bg = c.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, "#1c132b");
      bg.addColorStop(1, "#33163b");
      c.fillStyle = bg;
      c.fillRect(0, 0, w, h);

      // Pleated curtain folds
      for (let i = 0; i < 12; i += 1) {
        const fx = (w / 12) * i;
        c.fillStyle = i % 2 ? "rgba(128, 32, 68, 0.24)" : "rgba(72, 20, 48, 0.22)";
        c.fillRect(fx, 0, w / 12 - 1, h * 0.78);
      }

      // Sweeping spotlight cone
      const aimX = beamX01 * w;
      const cone = c.createLinearGradient(w * 0.5, 0, aimX, h);
      cone.addColorStop(0, "rgba(250, 224, 118, 0.42)");
      cone.addColorStop(1, "rgba(250, 224, 118, 0.06)");
      c.fillStyle = cone;
      c.beginPath();
      c.moveTo(w * 0.5 - 10, 0);
      c.lineTo(w * 0.5 + 10, 0);
      c.lineTo(aimX + 44, h);
      c.lineTo(aimX - 44, h);
      c.closePath();
      c.fill();

      // 3 Championship risers + golden bounty crowns
      const heights = [0.34, 0.46, 0.28];
      const order = [1, 0, 2]; // Crown #2 left, Crown #1 centre, Crown #3 right
      for (let col = 0; col < 3; col += 1) {
        const crownIdx = order[col];
        const cx = (w / 4) * (col + 1);
        const rh = h * heights[col];
        const topY = h - rh;
        const active = picked === crownIdx || Math.abs(aimX - cx) < w * 0.13;

        c.fillStyle = active ? "#c9963b" : "#4a3556";
        c.fillRect(cx - 28, topY, 56, rh);
        c.strokeStyle = active ? "#fae27a" : "#7b5e8a";
        c.lineWidth = 2;
        c.strokeRect(cx - 28, topY, 56, rh);

        const bob = Math.sin(t * 3.4 + crownIdx) * 3;
        drawCrownShape(
          c,
          cx,
          topY - 18 + bob,
          active ? 19 : 15,
          active ? "#fae27a" : "#d4a64a",
          "#6e4918"
        );
      }
      sparks.step(c, dt);
    }
  });

  const lockCrown = (idx, prec = 0.85) => {
    if (sent) return;
    sent = true;
    picked = idx;
    const cols = [1, 0, 2];
    const colPos = cols.indexOf(idx);
    beamX01 = (colPos + 1) / 4;
    sparks.burst(beamX01 * stage.state.w, stage.state.h * 0.42, "#fae27a", 24);
    audio?.play?.("spotlight_on");
    submit({ choice: ids[idx] || "crown_1", precision: clamp01(prec) });
  };

  const moveSpot = (e) => {
    if (sent) return;
    beamX01 = clamp01(stage.toLocal(e).x / Math.max(1, stage.state.w));
  };
  const offDrag = bindDrag(stage.canvas, {
    onStart: moveSpot,
    onMove: moveSpot,
    onEnd: () => {
      if (sent) return;
      const order = [1, 0, 2];
      const col = Math.min(2, Math.max(0, Math.round(beamX01 * 4) - 1));
      const centre01 = (col + 1) / 4;
      const prec = clamp01(1 - Math.abs(beamX01 - centre01) * 4);
      lockCrown(order[col], 0.45 + prec * 0.55);
    }
  });

  const btnRow = el("div", "live-toy-choice-row");
  const offs = [];
  ["Crown #1 (Leader)", "Crown #2", "Crown #3"].forEach((lbl, idx) => {
    const b = el("button", "live-toy-choice-btn", lbl);
    b.type = "button";
    b.style.setProperty("--toy-btn-color", idx === 0 ? "#f7c631" : "#3c84f5");
    offs.push(onTap(b, () => { b.classList.add("is-picked"); lockCrown(idx, 0.88); }));
    btnRow.appendChild(b);
  });
  host.appendChild(btnRow);

  return {
    destroy: () => { offDrag(); offs.forEach((f) => f()); stage.destroy(); },
    timeout: () => lockCrown(0, 0.25)
  };
}

export function mountChore(host, ctx) {
  const { submit, audio, palette } = ctx;
  const lamps = [
    { x01: 0.22, lit: false },
    { x01: 0.5, lit: false },
    { x01: 0.78, lit: false }
  ];
  let litCount = 0;
  let sent = false;
  const sparks = createSparkPool();
  const counter = el("div", "live-toy-counter", "SPOTLIGHT POLISH: 0 / 3 LAMPS LIT");
  host.appendChild(counter);

  const stage = createToyCanvas(host, {
    aspect: 0.4,
    draw(c, w, h, t, dt) {
      c.fillStyle = "#161326";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#2d2642";
      c.fillRect(14, 14, w - 28, 8);
      for (let i = 0; i < lamps.length; i += 1) {
        const lx = lamps[i].x01 * w;
        if (lamps[i].lit) {
          const cone = c.createLinearGradient(lx, 26, lx, h);
          cone.addColorStop(0, "rgba(250, 226, 122, 0.55)");
          cone.addColorStop(1, "rgba(250, 226, 122, 0.05)");
          c.fillStyle = cone;
          c.beginPath();
          c.moveTo(lx - 10, 28);
          c.lineTo(lx + 10, 28);
          c.lineTo(lx + 40, h);
          c.lineTo(lx - 40, h);
          c.closePath();
          c.fill();
        }
        const pulse = lamps[i].lit ? 1 : 1 + Math.sin(t * 5 + i) * 0.08;
        c.fillStyle = lamps[i].lit ? "#fae27a" : rgba(palette.primary, 0.45);
        c.beginPath();
        c.arc(lx, 36, 18 * pulse, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = shade(palette.accent, -0.35);
        c.lineWidth = 2.5;
        c.stroke();
      }
      sparks.step(c, dt);
    }
  });

  const offTap = onTap(stage.canvas, (e) => {
    if (sent) return;
    const p = stage.toLocal(e);
    for (const lamp of lamps) {
      const lx = lamp.x01 * stage.state.w;
      if (!lamp.lit && Math.hypot(p.x - lx, p.y - 42) < 44) {
        lamp.lit = true;
        litCount += 1;
        counter.textContent = `SPOTLIGHT POLISH: ${litCount} / 3 LAMPS LIT`;
        sparks.burst(lx, 36, "#fae27a", 18);
        audio?.play?.("spotlight_on");
        if (litCount >= 3) {
          sent = true;
          audio?.play?.("correct_chime");
          submit({ taps: 3, completed: true, progress: 1, gesture: "tap" });
        }
        break;
      }
    }
  });

  return { destroy: () => { offTap(); stage.destroy(); }, timeout: () => {} };
}
