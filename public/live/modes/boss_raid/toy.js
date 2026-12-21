// Mode 9: Boss Raid: Shield & Strike — Bespoke Beat 2 Weak-Spot Limb Break Toy & Mana Spark Chore
// Right Answer: Tap the roaming Weak-Spot Rune on the boss silhouette, raise Dome Shield, or Revive the party.
// Wrong Answer: Tap 3 drifting arcane mana sparks to recharge the raid barrier.
// Strictly ZERO canvas text, ZERO SVG, ZERO Unicode emojis, ZERO pure black/white hex literals.

import { clamp01, createSparkPool, createToyCanvas, el, onTap } from "../../ui/toy-kit.js?v=2";

export function mountToy(host, ctx) {
  const { submit, audio, snapshot } = ctx;
  const ms = snapshot?.room?.mode_state || {};
  let runeX01 = 0.5;
  let runeY01 = 0.45;
  let sent = false;
  const sparks = createSparkPool();

  host.appendChild(
    el(
      "div",
      "live-toy-counter",
      `${(ms.boss_name || "RAID BOSS").toUpperCase()} // PARTY HP: ${ms.room_hp ?? 300} / ${ms.room_max_hp ?? 300}`
    )
  );

  const stage = createToyCanvas(host, {
    aspect: 0.42,
    draw(c, w, h, t, dt) {
      c.fillStyle = "#180d18";
      c.fillRect(0, 0, w, h);

      // Boss winged silhouette
      const cx = w * 0.5;
      const cy = h * 0.54;
      c.fillStyle = "#3d1828";
      c.beginPath();
      c.moveTo(cx, cy - 36);
      c.lineTo(cx + 84, cy - 18);
      c.lineTo(cx + 52, cy + 32);
      c.lineTo(cx - 52, cy + 32);
      c.lineTo(cx - 84, cy - 18);
      c.closePath();
      c.fill();
      c.strokeStyle = "#d9264e";
      c.lineWidth = 2;
      c.stroke();

      // Roaming Weak-Spot Rune across limbs
      runeX01 = 0.5 + 0.26 * Math.cos(t * 2.3);
      runeY01 = 0.48 + 0.16 * Math.sin(t * 3.1);
      const rx = runeX01 * w;
      const ry = runeY01 * h;
      c.strokeStyle = "#fae27a";
      c.lineWidth = 3;
      c.beginPath();
      c.arc(rx, ry, 18 + Math.sin(t * 7) * 3, 0, Math.PI * 2);
      c.stroke();
      c.fillStyle = "rgba(247, 198, 49, 0.35)";
      c.fill();
      sparks.step(c, dt);
    }
  });

  const fire = (choice, prec = 0.85) => {
    if (sent) return;
    sent = true;
    const col = choice === "revive" ? "#5be0a6" : choice === "dome_shield" ? "#5ec8f8" : "#fae27a";
    sparks.burst(runeX01 * stage.state.w, runeY01 * stage.state.h, col, 26);
    audio?.play?.(choice === "dome_shield" ? "shield_block" : choice === "revive" ? "correct_chime" : "sword_impact", { crit: true });
    submit({ choice, precision: clamp01(prec) });
  };

  const offRune = onTap(stage.canvas, (e) => {
    const p = stage.toLocal(e);
    const dist = Math.hypot(p.x - runeX01 * stage.state.w, p.y - runeY01 * stage.state.h);
    const prec = clamp01(1 - dist / 95);
    fire("weak_spot", Math.max(0.45, prec));
  });

  const row = el("div", "live-toy-choice-row");
  const offs = [];
  [
    { id: "weak_spot", label: "Strike Weak-Spot Rune", col: "#d9264e" },
    { id: "dome_shield", label: "Raise Dome Shield", col: "#3c84f5" },
    { id: "revive", label: "Revive & Heal Party", col: "#1fb879" }
  ].forEach((m) => {
    const b = el("button", "live-toy-choice-btn", m.label);
    b.type = "button";
    b.style.setProperty("--toy-btn-color", m.col);
    offs.push(onTap(b, () => { b.classList.add("is-picked"); fire(m.id, 0.88); }));
    row.appendChild(b);
  });
  host.appendChild(row);

  return {
    destroy: () => { offRune(); offs.forEach((f) => f()); stage.destroy(); },
    timeout: () => fire("weak_spot", 0.35)
  };
}

export function mountChore(host, ctx) {
  const { submit, audio } = ctx;
  const motes = [
    { x01: 0.24, y01: 0.5, ph: 0, alive: true },
    { x01: 0.5, y01: 0.38, ph: 2, alive: true },
    { x01: 0.76, y01: 0.56, ph: 4, alive: true }
  ];
  let gathered = 0;
  let sent = false;
  const sparks = createSparkPool();
  const counter = el("div", "live-toy-counter", "GATHER MANA SPARKS: 0 / 3");
  host.appendChild(counter);

  const stage = createToyCanvas(host, {
    aspect: 0.38,
    draw(c, w, h, t, dt) {
      c.fillStyle = "#161024";
      c.fillRect(0, 0, w, h);
      for (const m of motes) {
        if (!m.alive) continue;
        const mx = m.x01 * w;
        const my = m.y01 * h + Math.sin(t * 3.2 + m.ph) * 8;
        c.fillStyle = "#7ee8fa";
        c.beginPath();
        c.moveTo(mx, my - 18);
        c.lineTo(mx + 14, my);
        c.lineTo(mx, my + 18);
        c.lineTo(mx - 14, my);
        c.closePath();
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
    for (const m of motes) {
      const mx = m.x01 * stage.state.w;
      const my = m.y01 * stage.state.h;
      if (m.alive && Math.hypot(p.x - mx, p.y - my) < 42) {
        m.alive = false;
        gathered += 1;
        counter.textContent = `GATHER MANA SPARKS: ${gathered} / 3`;
        sparks.burst(mx, my, "#7ee8fa", 18);
        audio?.play?.("glass_chime");
        if (gathered >= 3) {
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
