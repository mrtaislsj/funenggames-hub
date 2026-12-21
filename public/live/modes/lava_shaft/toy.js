// Mode 11: Lava Shaft Escape — Bespoke Beat 2 Winch Hold-Burst + Classmate Rescue Rope & Frost Vent Hold Chore
// Right Answer: Press-and-hold the Winch Drum to haul the lift platform up, OR target a real lagging classmate
// with a Rescue Rope (distinct from Abyssal Flare's 3-button allocation).
// Wrong Answer: Press and hold the liquid-nitrogen Frost Vent to cool cable rungs (hold gesture).
// Strictly ZERO canvas text, ZERO SVG, ZERO Unicode emojis, ZERO pure black/white hex literals.

import { formatClassroomNameplate } from "../../engines/readability-plane.js?v=2";
import { bindDrag, clamp01, createSparkPool, createToyCanvas, el, mountHoldChore, onTap } from "../../ui/toy-kit.js?v=2";

export function mountToy(host, ctx) {
  const { submit, audio, snapshot } = ctx;
  const players = Array.isArray(snapshot?.players) ? snapshot.players : [];
  const myName = String(snapshot?.my_player?.display_name || "").toLowerCase();
  const lagging = [...players]
    .filter((p) => String(p.display_name || "").toLowerCase() !== myName)
    .sort((a, b) => (Number(a.score) || 0) - (Number(b.score) || 0))
    .slice(0, 2);

  let winchCharge = 0;
  let cranking = false;
  let rescuedIdx = -1;
  let sent = false;
  const sparks = createSparkPool();

  const counter = el("div", "live-toy-counter", "HOLD WINCH DRUM TO HAUL LIFT — OR TOSS RESCUE ROPE!");
  host.appendChild(counter);

  const stage = createToyCanvas(host, {
    aspect: 0.44,
    draw(c, w, h, t, dt) {
      // Volcanic shaft & surging magma floor
      const bg = c.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, "#1c1018");
      bg.addColorStop(0.75, "#3d1414");
      bg.addColorStop(1, "#e85d24");
      c.fillStyle = bg;
      c.fillRect(0, 0, w, h);

      if (!sent && cranking) {
        winchCharge = clamp01(winchCharge + dt * 1.15);
        counter.textContent = `WINCH HAUL POWER: ${Math.round(winchCharge * 100)}%`;
        if (winchCharge >= 1) {
          finishWinch();
        }
      }

      // Lift cage rising with winchCharge
      const liftY = h * (0.58 - winchCharge * 0.34);
      c.strokeStyle = "#94a3b8";
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(w * 0.35, 0);
      c.lineTo(w * 0.35, liftY);
      c.stroke();
      c.fillStyle = "#334155";
      c.fillRect(w * 0.35 - 32, liftY, 64, 24);
      c.strokeStyle = "#fae27a";
      c.strokeRect(w * 0.35 - 32, liftY, 64, 24);

      // Lagging classmate harness nodes on right shaft wall
      for (let i = 0; i < 2; i += 1) {
        const hx = w * (0.7 + i * 0.16);
        const hy = h * (0.68 - (rescuedIdx === i ? 0.24 : 0)) + Math.sin(t * 3 + i) * 3;
        c.strokeStyle = rescuedIdx === i ? "#fae27a" : "rgba(250, 226, 122, 0.45)";
        c.lineWidth = rescuedIdx === i ? 3.5 : 1.8;
        c.beginPath();
        c.moveTo(w * 0.35 + 24, liftY + 12);
        c.lineTo(hx, hy);
        c.stroke();
        c.fillStyle = rescuedIdx === i ? "#5be0a6" : "#f78e2c";
        c.beginPath();
        c.arc(hx, hy, 13, 0, Math.PI * 2);
        c.fill();
      }
      sparks.step(c, dt);
    }
  });

  const finishWinch = () => {
    if (sent) return;
    sent = true;
    cranking = false;
    sparks.burst(stage.state.w * 0.35, stage.state.h * 0.32, "#fae27a", 24);
    audio?.play?.("winch_ratchet");
    submit({ choice: "winch", precision: Math.max(0.45, winchCharge) });
  };

  const rescueFriend = (friendObj, idx) => {
    if (sent) return;
    sent = true;
    rescuedIdx = idx;
    const label = friendObj ? formatClassroomNameplate(friendObj) : `Squadmate #${idx + 1}`;
    sparks.burst(stage.state.w * (0.7 + idx * 0.16), stage.state.h * 0.48, "#5be0a6", 26);
    audio?.play?.("grapple_zip");
    submit({ choice: "rescue_rope", target_player: label, precision: 0.94 });
  };

  const winchBtn = el("button", "live-toy-fire-btn", "HOLD TO CRANK LIFT WINCH!");
  winchBtn.type = "button";
  host.appendChild(winchBtn);

  const offHold = bindDrag(winchBtn, {
    onStart: () => { if (!sent) { cranking = true; audio?.play?.("winch_ratchet"); } },
    onEnd: () => {
      if (cranking && winchCharge >= 0.35) finishWinch();
      cranking = false;
    }
  });

  const row = el("div", "live-toy-choice-row");
  const offs = [];
  [0, 1].forEach((idx) => {
    const p = lagging[idx] || null;
    const name = p ? formatClassroomNameplate(p) : `Squadmate #${idx + 1}`;
    const b = el("button", "live-toy-choice-btn", `Toss Rope: ${name}`);
    b.type = "button";
    b.style.setProperty("--toy-btn-color", "#5be0a6");
    offs.push(onTap(b, () => { b.classList.add("is-picked"); rescueFriend(p, idx); }));
    row.appendChild(b);
  });
  const doorBtn = el("button", "live-toy-choice-btn", "Seal Airlock Door");
  doorBtn.type = "button";
  doorBtn.style.setProperty("--toy-btn-color", "#f78e2c");
  offs.push(
    onTap(doorBtn, () => {
      if (sent) return;
      sent = true;
      doorBtn.classList.add("is-picked");
      audio?.play?.("blast_door_slam");
      submit({ choice: "blast_door", precision: 0.86 });
    })
  );
  row.appendChild(doorBtn);
  host.appendChild(row);

  return {
    destroy: () => { offHold(); offs.forEach((f) => f()); stage.destroy(); },
    timeout: finishWinch
  };
}

export function mountChore(host, ctx) {
  return mountHoldChore(host, ctx, {
    label: "FROST VENT COOLING",
    buttonLabel: "HOLD LIQUID-FROST VENT",
    holdSec: 1.3,
    tickCue: "steam_hiss"
  });
}
