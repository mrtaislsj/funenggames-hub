// Mode 3: Trebuchet Siege — Bespoke Beat 2 Ballistic Arc Toy & Stack Masonry Recovery Chore
// Right Answer: Drag counterpoise sling elevation arc and pick target (Wall / Tower / Catapult).
// Wrong Answer: Tap 3 fallen ashlar stones to hoist them back into your keep wall.
// Strictly ZERO canvas text, ZERO SVG, ZERO Unicode emojis, ZERO pure black/white hex literals.

import { bindDrag, clamp01, createSparkPool, createToyCanvas, el, onTap, shade } from "../../ui/toy-kit.js?v=2";

const TARGET_ARC = Object.freeze({ wall: 0.42, tower: 0.68, catapult: 0.84 });

export function mountToy(host, ctx) {
  const { submit, audio } = ctx;
  let target = "wall";
  let arc01 = 0.45;
  let fired = false;
  const sparks = createSparkPool();

  const targetRow = el("div", "live-toy-choice-row");
  const offs = [];
  const defs = [
    { id: "wall", label: "Target: Keep Wall" },
    { id: "tower", label: "Target: High Tower" },
    { id: "catapult", label: "Target: Rival Catapult (Stall)" }
  ];
  const btns = defs.map((d, i) => {
    const b = el("button", `live-toy-choice-btn ${d.id === target ? "is-picked" : ""}`, d.label);
    b.type = "button";
    b.style.setProperty("--toy-btn-color", i === 2 ? "#f78e2c" : "#d9264e");
    offs.push(
      onTap(b, () => {
        if (fired) return;
        target = d.id;
        btns.forEach((x, idx) => x.classList.toggle("is-picked", defs[idx].id === target));
        audio?.play?.("winch_ratchet");
      })
    );
    targetRow.appendChild(b);
    return b;
  });
  host.appendChild(targetRow);

  const stage = createToyCanvas(host, {
    aspect: 0.44,
    draw(c, w, h, t, dt) {
      // Golden-hour gouache sky & hills
      const sky = c.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#3b3054");
      sky.addColorStop(0.65, "#9c5644");
      sky.addColorStop(1, "#4e6b48");
      c.fillStyle = sky;
      c.fillRect(0, 0, w, h);

      // Left trebuchet frame
      const tx = 48;
      const ty = h * 0.78;
      c.strokeStyle = "#5e3c24";
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(tx - 18, ty + 14);
      c.lineTo(tx, ty - 24);
      c.lineTo(tx + 18, ty + 14);
      c.stroke();

      const armAng = -0.35 - arc01 * 0.95;
      c.strokeStyle = "#c98a4b";
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(tx - Math.cos(armAng) * 14, ty - 22 - Math.sin(armAng) * 14);
      c.lineTo(tx + Math.cos(armAng) * 32, ty - 22 + Math.sin(armAng) * 32);
      c.stroke();

      // Right rival castle silhouette (Wall, Tower, Catapult)
      const kx = w - 82;
      const marks = {
        wall: { x: kx, y: h * 0.72 },
        tower: { x: kx + 22, y: h * 0.46 },
        catapult: { x: kx + 44, y: h * 0.74 }
      };
      c.fillStyle = "#6e6578";
      c.fillRect(kx - 14, h * 0.58, 28, h * 0.28);
      c.fillRect(kx + 12, h * 0.34, 22, h * 0.52);
      c.fillStyle = "#8c5535";
      c.fillRect(kx + 36, h * 0.68, 20, 16);

      // Highlight selected target ring
      const goal = marks[target];
      c.strokeStyle = "#fae27a";
      c.lineWidth = 2.5;
      c.beginPath();
      c.arc(goal.x, goal.y, 13 + Math.sin(t * 6) * 2, 0, Math.PI * 2);
      c.stroke();

      // Dotted ballistic trajectory preview
      const ideal = TARGET_ARC[target] || 0.5;
      const landX = tx + (kx + 56 - tx) * clamp01(0.35 + arc01 * 0.78);
      const peakY = h * (0.62 - arc01 * 0.52);
      c.fillStyle = Math.abs(arc01 - ideal) < 0.13 ? "#fae27a" : "#f78e2c";
      for (let s = 1; s <= 11; s += 1) {
        const u = s / 12;
        const px = (1 - u) * tx + u * landX;
        const py = (1 - u) * (1 - u) * (ty - 24) + 2 * (1 - u) * u * peakY + u * u * goal.y;
        c.beginPath();
        c.arc(px, py, 3, 0, Math.PI * 2);
        c.fill();
      }
      sparks.step(c, dt);
    }
  });

  const adjustArc = (e) => {
    if (fired) return;
    const p = stage.toLocal(e);
    arc01 = clamp01(0.15 + (p.x / Math.max(1, stage.state.w)) * 0.85);
  };
  const offDrag = bindDrag(stage.canvas, { onStart: adjustArc, onMove: adjustArc });

  const launchBtn = el("button", "live-toy-fire-btn", "DRAG ARC & LOOSE BOULDER!");
  launchBtn.type = "button";
  host.appendChild(launchBtn);

  const loose = () => {
    if (fired) return;
    fired = true;
    const ideal = TARGET_ARC[target] || 0.5;
    const prec = clamp01(1 - Math.abs(arc01 - ideal) * 2.2);
    sparks.burst(stage.state.w - 66, stage.state.h * 0.56, "#f78e2c", 26);
    audio?.play?.("boulder_launch");
    launchBtn.disabled = true;
    submit({ choice: target, precision: prec });
  };
  const offBtn = onTap(launchBtn, loose);

  return {
    destroy: () => { offDrag(); offBtn(); offs.forEach((f) => f()); stage.destroy(); },
    timeout: loose
  };
}

export function mountChore(host, ctx) {
  const { submit, audio } = ctx;
  const stones = [
    { x01: 0.24, y01: 0.74, placed: false },
    { x01: 0.5, y01: 0.78, placed: false },
    { x01: 0.76, y01: 0.72, placed: false }
  ];
  let count = 0;
  let sent = false;
  const sparks = createSparkPool();
  const counter = el("div", "live-toy-counter", "STACK MASONRY: 0 / 3 STONES PLACED");
  host.appendChild(counter);

  const stage = createToyCanvas(host, {
    aspect: 0.4,
    draw(c, w, h, _t, dt) {
      c.fillStyle = "#332a3d";
      c.fillRect(0, 0, w, h);
      // Breached battlement slots at top
      for (let i = 0; i < 3; i += 1) {
        const sx = w * (0.28 + i * 0.22);
        c.fillStyle = stones[i].placed ? "#9ca3b5" : "rgba(148, 163, 184, 0.2)";
        c.fillRect(sx - 24, 22, 48, 26);
        c.strokeStyle = shade("#fae27a", stones[i].placed ? 0.2 : -0.35);
        c.lineWidth = 2;
        c.strokeRect(sx - 24, 22, 48, 26);
      }
      // Fallen rubble stones below
      for (const st of stones) {
        if (st.placed) continue;
        const rx = st.x01 * w;
        const ry = st.y01 * h;
        c.fillStyle = "#8d95a8";
        c.fillRect(rx - 22, ry - 13, 44, 26);
        c.strokeStyle = "#fae27a";
        c.lineWidth = 2;
        c.strokeRect(rx - 22, ry - 13, 44, 26);
      }
      sparks.step(c, dt);
    }
  });

  const offTap = onTap(stage.canvas, (e) => {
    if (sent) return;
    const p = stage.toLocal(e);
    for (let i = 0; i < stones.length; i += 1) {
      const st = stones[i];
      if (st.placed) continue;
      const rx = st.x01 * stage.state.w;
      const ry = st.y01 * stage.state.h;
      if (Math.hypot(p.x - rx, p.y - ry) < 42) {
        st.placed = true;
        count += 1;
        counter.textContent = `STACK MASONRY: ${count} / 3 STONES PLACED`;
        sparks.burst(stage.state.w * (0.28 + i * 0.22), 34, "#fae27a", 16);
        audio?.play?.("wood_clack");
        if (count >= 3) {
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
