// Mode 40: Skyline Stack — Bespoke Beat 2 Swinging Crane Single-Tap Balanced Floor Drop & Cross-Brace Slider Chore
// Right Answer: Tap RELEASE as the swinging crane crosses the centre line; off-centre drops genuinely sway the tower
// (distinct from mega_claw's 2-axis gantry, clockwork_vault's dial and spin_top_royale's pull-charge).
// Wrong Answer: Slide the steel cross-brace tensioner into the glow band (slider gesture).
// ZERO canvas text, ZERO SVG, ZERO Unicode emojis, ZERO pure black/white hex literals.

import { clamp01, createSparkPool, createToyCanvas, el, mountSliderChore, onTap } from "../../ui/toy-kit.js?v=3";

export function mountToy(host, ctx) {
  const { submit, audio, snapshot } = ctx;
  const myTeam = snapshot?.my_player?.team_id === "B" ? "B" : "A";
  const ms = snapshot?.room?.mode_state || {};
  const floors = Math.max(1, Math.min(12, Number(myTeam === "B" ? ms.floors_b : ms.floors_a) || 1));
  const baseSway = Number(myTeam === "B" ? ms.sway_b : ms.sway_a) || 0;
  let swing01 = 0;
  let dropY = -1;
  let dropX = 0;
  let towerSway = baseSway;
  let sent = false;
  const sparks = createSparkPool();

  const hud = el("div", "live-toy-counter", `TOWER: ${floors} FLOORS // RELEASE ON THE CENTRE LINE!`);
  host.appendChild(hud);

  const stage = createToyCanvas(host, {
    aspect: 0.56,
    draw(c, w, h, t, dt) {
      const sky = c.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#1e3a8a");
      sky.addColorStop(1, "#f59e8b");
      c.fillStyle = sky;
      c.fillRect(0, 0, w, h);
      const cx = w * 0.5;
      if (!sent) swing01 = Math.sin(t * 2.2);
      towerSway *= Math.max(0, 1 - dt * 0.8);

      // Centre guide line
      c.setLineDash([5, 6]);
      c.strokeStyle = "rgba(250, 226, 122, 0.7)";
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(cx, 30);
      c.lineTo(cx, h);
      c.stroke();
      c.setLineDash([]);

      // Tower floors (lean with sway)
      const fh = Math.min(16, (h * 0.5) / Math.max(4, floors + 1));
      const baseY = h - 8;
      const lean = (towerSway / 18) * 0.12 + Math.sin(t * 1.6) * 0.004 * Math.abs(towerSway);
      for (let i = 0; i < floors; i += 1) {
        const y = baseY - (i + 1) * fh;
        const x = cx + Math.sin(lean) * (baseY - y);
        c.fillStyle = i % 2 ? "#64748b" : "#94a3b8";
        c.fillRect(x - 34, y, 68, fh - 2);
        c.fillStyle = "#fde68a";
        for (let k = -24; k <= 20; k += 11) c.fillRect(x + k, y + 3, 5, Math.max(2, fh - 8));
      }

      // Crane jib + swinging hook
      c.fillStyle = "#f59e0b";
      c.fillRect(20, 16, w - 40, 6);
      const hookX = cx + swing01 * (w * 0.32);
      c.strokeStyle = "#334155";
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(hookX, 22);
      c.lineTo(hookX, 46);
      c.stroke();
      if (!sent) {
        c.fillStyle = "#cbd5e1";
        c.fillRect(hookX - 34, 46, 68, fh);
      } else if (dropY >= 0) {
        const topY = baseY - (floors + 1) * fh;
        dropY = Math.min(topY, dropY + dt * 340);
        c.fillStyle = "#cbd5e1";
        c.fillRect(dropX - 34, dropY, 68, fh);
      }
      sparks.step(c, dt);
    }
  });

  const release = () => {
    if (sent) return;
    sent = true;
    const offset = swing01;
    const prec = clamp01(1 - Math.abs(offset) * 1.3);
    dropX = stage.state.w * 0.5 + offset * (stage.state.w * 0.32);
    dropY = 46;
    towerSway = Math.max(-18, Math.min(18, towerSway + offset * 9));
    sparks.burst(dropX, stage.state.h * 0.5, prec >= 0.75 ? "#fae27a" : "#94a3b8", 24);
    audio?.play?.("crane_release");
    audio?.play?.(prec >= 0.75 ? "steel_thud" : "cable_creak");
    hud.textContent = prec >= 0.75 ? "CENTRED DROP! +2 FLOORS" : "OFF-CENTRE: THE TOWER SWAYS!";
    btn.disabled = true;
    submit({ choice: "timing", precision: Math.max(0.25, prec), offset: Number(offset.toFixed(2)) });
  };

  const btn = el("button", "live-toy-fire-btn", "RELEASE FLOOR!");
  btn.type = "button";
  const offBtn = onTap(btn, release);
  const offCvs = onTap(stage.canvas, release);
  host.appendChild(btn);

  return {
    destroy: () => {
      offBtn();
      offCvs();
      stage.destroy();
    },
    timeout: release
  };
}

export function mountChore(host, ctx) {
  return mountSliderChore(host, ctx, {
    label: "TENSION CROSS-BRACE",
    target01: 0.62,
    doneCue: "cable_creak"
  });
}
