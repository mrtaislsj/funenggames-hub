// Mode 7: Mecha Hangar Clash — Bespoke Beat 2 Part Draft + Duel Parry Ring & 3-Rivet Weld Chore
// Right Answer: Draft a custom module (Sword / Shield / Missile Pod / Thruster) and hit the duel parry ring.
// Wrong Answer: Tap 3 glowing armour seam rivets with the welding torch.
// Strictly ZERO canvas text, ZERO SVG, ZERO Unicode emojis, ZERO pure black/white hex literals.

import { clamp01, createSparkPool, createToyCanvas, el, onTap } from "../../ui/toy-kit.js?v=2";

export function mountToy(host, ctx) {
  const { submit, audio } = ctx;
  let gear = "sword";
  let ringPhase = 0;
  let sent = false;
  const sparks = createSparkPool();

  const row = el("div", "live-toy-choice-row");
  const offs = [];
  const parts = [
    { id: "sword", label: "Plasma Sword", col: "#f78e2c" },
    { id: "shield", label: "Aegis Shield", col: "#3c84f5" },
    { id: "missile", label: "Missile Pod", col: "#e84a5f" },
    { id: "thruster", label: "Jump Thruster", col: "#5be0a6" }
  ];
  const btns = parts.map((p) => {
    const b = el("button", `live-toy-choice-btn ${p.id === gear ? "is-picked" : ""}`, p.label);
    b.type = "button";
    b.style.setProperty("--toy-btn-color", p.col);
    offs.push(
      onTap(b, () => {
        if (sent) return;
        gear = p.id;
        btns.forEach((x, idx) => x.classList.toggle("is-picked", parts[idx].id === gear));
        audio?.play?.("servo_whir");
      })
    );
    row.appendChild(b);
    return b;
  });
  host.appendChild(row);

  const stage = createToyCanvas(host, {
    aspect: 0.42,
    draw(c, w, h, t, dt) {
      c.fillStyle = "#101a2e";
      c.fillRect(0, 0, w, h);

      // Blueprint grid lines
      c.strokeStyle = "rgba(60, 132, 245, 0.16)";
      c.lineWidth = 1;
      for (let x = 24; x < w; x += 28) {
        c.beginPath();
        c.moveTo(x, 0);
        c.lineTo(x, h);
        c.stroke();
      }

      // Articulated mech silhouette on left
      const mx = w * 0.34;
      const my = h * 0.52;
      c.fillStyle = "#2b4268";
      c.fillRect(mx - 22, my - 24, 44, 38); // torso
      c.fillRect(mx - 12, my - 38, 24, 12); // head visor
      c.fillRect(mx - 20, my + 16, 14, 24); // left leg
      c.fillRect(mx + 6, my + 16, 14, 24);  // right leg

      // Highlighted drafted module on mech frame
      c.fillStyle = "#f78e2c";
      if (gear === "sword") c.fillRect(mx + 24, my - 32, 10, 46);
      else if (gear === "shield") c.fillRect(mx - 38, my - 22, 14, 38);
      else if (gear === "missile") {
        c.fillRect(mx - 28, my - 40, 14, 14);
        c.fillRect(mx + 14, my - 40, 14, 14);
      } else {
        c.fillStyle = "#5be0a6";
        c.fillRect(mx - 16, my + 40, 32, 10);
      }

      // Right side: Duel Parry / Dock locking ring
      ringPhase = (t * 1.25) % 1;
      const rx = w * 0.74;
      const ry = h * 0.52;
      const baseR = Math.min(w, h) * 0.24;
      c.strokeStyle = "rgba(91, 224, 166, 0.5)";
      c.lineWidth = 4;
      c.beginPath();
      c.arc(rx, ry, baseR, 0, Math.PI * 2);
      c.stroke();

      const shrinkR = baseR * (1.85 - ringPhase * 1.2);
      c.strokeStyle = Math.abs(shrinkR - baseR) < baseR * 0.24 ? "#fae27a" : "#f78e2c";
      c.lineWidth = 3;
      c.beginPath();
      c.arc(rx, ry, Math.max(8, shrinkR), 0, Math.PI * 2);
      c.stroke();
      sparks.step(c, dt);
    }
  });

  const dockBtn = el("button", "live-toy-fire-btn", "LOCK MODULE & PARRY RING!");
  dockBtn.type = "button";
  host.appendChild(dockBtn);

  const lockGear = () => {
    if (sent) return;
    sent = true;
    const prec = clamp01(1 - Math.abs((1.85 - ringPhase * 1.2) - 1) * 1.7);
    sparks.burst(stage.state.w * 0.34, stage.state.h * 0.52, "#fae27a", 26);
    audio?.play?.("mecha_dock");
    dockBtn.disabled = true;
    submit({ choice: gear, precision: Math.max(0.35, prec) });
  };

  const offBtn = onTap(dockBtn, lockGear);
  const offCvs = onTap(stage.canvas, lockGear);
  return {
    destroy: () => { offBtn(); offCvs(); offs.forEach((f) => f()); stage.destroy(); },
    timeout: lockGear
  };
}

export function mountChore(host, ctx) {
  const { submit, audio } = ctx;
  const rivets = [
    { x01: 0.25, y01: 0.42, welded: false },
    { x01: 0.5, y01: 0.58, welded: false },
    { x01: 0.75, y01: 0.44, welded: false }
  ];
  let count = 0;
  let sent = false;
  const sparks = createSparkPool();
  const counter = el("div", "live-toy-counter", "WELD ARMOUR PATCH: 0 / 3 RIVETS SEALED");
  host.appendChild(counter);

  const stage = createToyCanvas(host, {
    aspect: 0.38,
    draw(c, w, h, t, dt) {
      c.fillStyle = "#1c2638";
      c.fillRect(0, 0, w, h);
      // Cracked steel seam line
      c.strokeStyle = "#f78e2c";
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(w * 0.16, h * 0.4);
      c.lineTo(w * 0.5, h * 0.6);
      c.lineTo(w * 0.84, h * 0.42);
      c.stroke();

      for (let i = 0; i < rivets.length; i += 1) {
        const rv = rivets[i];
        const rx = rv.x01 * w;
        const ry = rv.y01 * h;
        const pulse = rv.welded ? 1 : 1 + Math.sin(t * 6 + i) * 0.12;
        c.fillStyle = rv.welded ? "#5be0a6" : "#e84a5f";
        c.beginPath();
        c.arc(rx, ry, 16 * pulse, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = "#fae27a";
        c.lineWidth = 2;
        c.stroke();
      }
      sparks.step(c, dt);
    }
  });

  const offTap = onTap(stage.canvas, (e) => {
    if (sent) return;
    const p = stage.toLocal(e);
    for (const rv of rivets) {
      const rx = rv.x01 * stage.state.w;
      const ry = rv.y01 * stage.state.h;
      if (!rv.welded && Math.hypot(p.x - rx, p.y - ry) < 42) {
        rv.welded = true;
        count += 1;
        counter.textContent = `WELD ARMOUR PATCH: ${count} / 3 RIVETS SEALED`;
        sparks.burst(rx, ry, "#fae27a", 22);
        audio?.play?.("weld_spark");
        if (count >= 3) {
          sent = true;
          audio?.play?.("mecha_dock");
          submit({ taps: 3, completed: true, progress: 1, gesture: "tap" });
        }
        break;
      }
    }
  });

  return { destroy: () => { offTap(); stage.destroy(); }, timeout: () => {} };
}
