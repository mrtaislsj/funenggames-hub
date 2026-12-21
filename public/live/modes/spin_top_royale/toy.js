// Mode 37: Spin-Top Royale — Bespoke 2-Step Pull-Charge RPM + Slingshot Angle & Bearing Tip Crank Chore
// Right Answer (2-Step with gentler window & graceful auto-launch on timeout):
//   Pull/hold to charge ripcord RPM while aiming your slingshot angle across the sky-ring, then release to launch!
// Wrong Answer: Spin the gyro bearing tip in a circle to recover RPM (crank gesture).
// Strictly ZERO canvas text, ZERO SVG, ZERO Unicode emojis, ZERO pure black/white hex literals.

import { bindDrag, clamp01, createSparkPool, createToyCanvas, el, mountCrankChore, onTap } from "../../ui/toy-kit.js?v=3";

export function mountToy(host, ctx) {
  const { submit, audio } = ctx;
  let charge01 = 0.45;
  let angleRad = -Math.PI * 0.5;
  let pulling = false;
  let styleId = "ripcord";
  let sent = false;
  const sparks = createSparkPool();

  const hud = el("div", "live-toy-counter", "PULL & DRAG ON RING TO CHARGE RPM + AIM ANGLE, THEN RELEASE!");
  host.appendChild(hud);

  const stage = createToyCanvas(host, {
    aspect: 0.48,
    draw(c, w, h, t, dt) {
      c.fillStyle = "#0b091e";
      c.fillRect(0, 0, w, h);

      if (pulling && !sent) {
        charge01 = clamp01(charge01 + dt * 0.72);
      }

      const cx = w * 0.5;
      const cy = h * 0.54;
      const ringR = Math.min(w, h) * 0.41;

      // Collapsing neon sky-ring bowl
      c.strokeStyle = "#14c2e8";
      c.lineWidth = 3.5;
      c.beginPath();
      c.arc(cx, cy, ringR, 0, Math.PI * 2);
      c.stroke();

      // RPM charge arc around gyro top
      const tx = cx;
      const ty = cy + ringR * 0.36;
      c.strokeStyle = "#fad02c";
      c.lineWidth = 5;
      c.beginPath();
      c.arc(tx, ty, 22, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * charge01);
      c.stroke();

      // Slingshot trajectory vector
      const vLen = 24 + charge01 * 46;
      c.strokeStyle = styleId === "slingshot" ? "#f43f5e" : "#4ade80";
      c.lineWidth = 3.5;
      c.beginPath();
      c.moveTo(tx, ty);
      c.lineTo(tx + Math.cos(angleRad) * vLen, ty + Math.sin(angleRad) * vLen);
      c.stroke();

      // Spinning battle top rotor
      c.save();
      c.translate(tx, ty);
      c.rotate(t * (8 + charge01 * 22));
      c.fillStyle = "#14c2e8";
      c.fillRect(-11, -4, 22, 8);
      c.fillStyle = "#fad02c";
      c.fillRect(-4, -11, 8, 22);
      c.restore();

      sparks.step(c, dt);
    }
  });

  const launch = (pickedStyle, pwr) => {
    if (sent) return;
    sent = true;
    styleId = pickedStyle;
    const prec = clamp01(pwr);
    sparks.burst(stage.state.w * 0.5, stage.state.h * 0.54, "#fad02c", 28);
    audio?.play?.(pickedStyle === "slingshot" ? "top_clash" : "ripcord_zip");
    btns.forEach((b) => b.classList.toggle("is-picked", b.dataset.id === pickedStyle));
    submit({ choice: pickedStyle, precision: Math.max(0.42, prec) });
  };

  const offDrag = bindDrag(stage.canvas, {
    onStart(e) {
      if (sent) return;
      pulling = true;
      audio?.play?.("ripcord_zip");
      const p = stage.toLocal(e);
      angleRad = Math.atan2(p.y - stage.state.h * 0.7, p.x - stage.state.w * 0.5);
    },
    onMove(e) {
      if (sent || !pulling) return;
      const p = stage.toLocal(e);
      angleRad = Math.atan2(p.y - stage.state.h * 0.7, p.x - stage.state.w * 0.5);
      styleId = Math.abs(Math.cos(angleRad)) > 0.55 ? "slingshot" : "ripcord";
    },
    onEnd() {
      if (sent) return;
      pulling = false;
      launch(styleId, Math.max(0.55, charge01));
    }
  });

  const row = el("div", "live-toy-choice-row");
  const offs = [];
  const btns = [
    { id: "ripcord", label: "Ripcord Pull (Max RPM)", col: "#fad02c" },
    { id: "slingshot", label: "Orbit Slingshot (Curve Strike)", col: "#f43f5e" }
  ].map((opt) => {
    const b = el("button", "live-toy-choice-btn", opt.label);
    b.type = "button";
    b.dataset.id = opt.id;
    b.style.setProperty("--toy-btn-color", opt.col);
    offs.push(onTap(b, () => launch(opt.id, Math.max(0.75, charge01))));
    row.appendChild(b);
    return b;
  });
  host.appendChild(row);

  return {
    destroy: () => {
      offDrag();
      offs.forEach((f) => f());
      stage.destroy();
    },
    timeout: () => launch(styleId, charge01)
  };
}

export function mountChore(host, ctx) {
  return mountCrankChore(host, ctx, {
    label: "SPIN BEARING TIP",
    turns: 1.3,
    wheelColor: "#38bdf8"
  });
}
