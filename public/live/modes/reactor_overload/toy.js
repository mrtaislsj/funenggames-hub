// Mode 6: Reactor Overload — Bespoke Beat 2 Thermal SURGE / VENT / ZAP Console & Cryo-Coolant Hold Chore
// Right Answer: Balance plasma core charge vs. thermal meltdown heat, or ZAP the rival reactor.
// Wrong Answer: Press and hold the cryo-coolant valve to bleed heat safely (hold gesture).
// Strictly ZERO canvas text, ZERO SVG, ZERO Unicode emojis, ZERO pure black/white hex literals.

import { clamp01, createSparkPool, createToyCanvas, el, mountHoldChore, onTap } from "../../ui/toy-kit.js?v=2";

export function mountToy(host, ctx) {
  const { submit, audio, snapshot, durationMs } = ctx;
  const started = typeof performance !== "undefined" ? performance.now() : Date.now();
  const myTeam = snapshot?.my_player?.team_id || "A";
  const core = snapshot?.room?.mode_state?.cores?.[myTeam] || { charge: 40, heat: 35 };
  const charge01 = clamp01((Number(core.charge) || 40) / 100);
  const heat01 = clamp01((Number(core.heat) || 35) / 100);
  let picked = "";
  let sent = false;
  const sparks = createSparkPool();

  const statusChip = el(
    "div",
    "live-toy-counter",
    `CORE CHARGE: ${Math.round(charge01 * 100)}% // CORE HEAT: ${Math.round(heat01 * 100)} DEG`
  );
  host.appendChild(statusChip);

  const stage = createToyCanvas(host, {
    aspect: 0.4,
    draw(c, w, h, t, dt) {
      c.fillStyle = "#0e1526";
      c.fillRect(0, 0, w, h);

      // Central magnetic plasma torus
      const cx = w * 0.5;
      const cy = h * 0.52;
      const pulse = 1 + Math.sin(t * 5) * 0.08;
      const rad = Math.min(w, h) * 0.28 * pulse;
      const g = c.createRadialGradient(cx, cy, 4, cx, cy, rad * 1.35);
      g.addColorStop(0, picked === "vent" ? "#7ee8fa" : "#fae27a");
      g.addColorStop(0.55, heat01 > 0.72 ? "#e84a5f" : "#f78e2c");
      g.addColorStop(1, "rgba(20, 194, 232, 0)");
      c.fillStyle = g;
      c.beginPath();
      c.arc(cx, cy, rad * 1.35, 0, Math.PI * 2);
      c.fill();

      // Left Charge bar
      c.fillStyle = "rgba(20, 194, 232, 0.22)";
      c.fillRect(24, 18, 22, h - 36);
      const chH = (h - 40) * charge01;
      c.fillStyle = "#14c2e8";
      c.fillRect(26, h - 20 - chH, 18, chH);

      // Right Thermal Heat bar
      c.fillStyle = "rgba(232, 74, 95, 0.22)";
      c.fillRect(w - 46, 18, 22, h - 36);
      const htH = (h - 40) * heat01;
      c.fillStyle = heat01 > 0.72 ? "#e84a5f" : "#f78e2c";
      c.fillRect(w - 44, h - 20 - htH, 18, htH);
      sparks.step(c, dt);
    }
  });

  const fire = (choice) => {
    if (sent) return;
    sent = true;
    picked = choice;
    const nowTs = typeof performance !== "undefined" ? performance.now() : Date.now();
    const speedPrec = clamp01(1 - (nowTs - started) / Math.max(1200, durationMs));
    const smartBonus = (heat01 >= 0.75 && choice === "vent") || (heat01 < 0.65 && choice === "surge") ? 0.25 : 0.1;
    const prec = clamp01(speedPrec * 0.75 + smartBonus);
    const col = choice === "vent" ? "#7ee8fa" : choice === "zap" ? "#e84a5f" : "#f78e2c";
    sparks.burst(stage.state.w * 0.5, stage.state.h * 0.52, col, 26);
    audio?.play?.(choice === "vent" ? "steam_hiss" : choice === "zap" ? "laser_zap" : "reactor_surge");
    submit({ choice, precision: prec });
  };

  const row = el("div", "live-toy-choice-row");
  const offs = [];
  [
    { id: "surge", label: "SURGE (+Charge / +Heat)", col: "#f78e2c" },
    { id: "vent", label: "VENT (Cool Core Safely)", col: "#14c2e8" },
    { id: "zap", label: "ZAP (Heat Rival Core!)", col: "#e84a5f" }
  ].forEach((opt) => {
    const b = el("button", "live-toy-choice-btn", opt.label);
    b.type = "button";
    b.style.setProperty("--toy-btn-color", opt.col);
    offs.push(onTap(b, () => { b.classList.add("is-picked"); fire(opt.id); }));
    row.appendChild(b);
  });
  host.appendChild(row);

  return {
    destroy: () => { offs.forEach((f) => f()); stage.destroy(); },
    timeout: () => fire(heat01 >= 0.78 ? "vent" : "surge")
  };
}

export function mountChore(host, ctx) {
  return mountHoldChore(host, ctx, {
    label: "CRYO-COOLANT VALVE",
    buttonLabel: "PRESS & HOLD COOLANT VALVE",
    holdSec: 1.3,
    tickCue: "steam_hiss"
  });
}
