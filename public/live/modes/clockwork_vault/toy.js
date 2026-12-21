// Mode 28: Clockwork Vault — Bespoke Beat 2 Drag-to-Rotate Tumbler Dial (Audio + Visual Flash) & Pinion Crank Chore
// Right Answer: Drag-rotate the brass tumbler dial until the notch aligns with the emerald deadbolt mark (audible + visual click flash!).
// Wrong Answer: Turn the brass oil pinion crank to quiet the vault security alarm (crank gesture).
// Strictly ZERO canvas text, ZERO SVG, ZERO Unicode emojis, ZERO pure black/white hex literals.

import { bindDrag, clamp01, createSparkPool, createToyCanvas, el, mountCrankChore, onTap } from "../../ui/toy-kit.js?v=3";

export function mountToy(host, ctx) {
  const { submit, audio, snapshot } = ctx;
  const rIdx = Number(snapshot?.room?.current_index) || 0;
  const targetAngle = -Math.PI * 0.5 + ((rIdx * 1.9 + 1.1) % (Math.PI * 1.4)) - Math.PI * 0.7;
  let dialAngle = targetAngle + 1.65;
  let alignedNow = false;
  let flashAlpha = 0;
  let pulseRing = 0;
  let lastRatchetBucket = 0;
  let sent = false;
  const sparks = createSparkPool();

  const hud = el("div", "live-toy-counter", "ROTATE BRASS DIAL TO THE EMERALD MARK, THEN LOCK!");
  host.appendChild(hud);

  const angleDist = (a, b) => {
    let d = (a - b) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return Math.abs(d);
  };

  const stage = createToyCanvas(host, {
    aspect: 0.48,
    draw(c, w, h, t, dt) {
      c.fillStyle = "#141118";
      c.fillRect(0, 0, w, h);

      // Visual deadbolt alignment flash overlay for muted iPads
      if (flashAlpha > 0.01) {
        c.fillStyle = `rgba(52, 211, 153, ${flashAlpha * 0.34})`;
        c.fillRect(0, 0, w, h);
        flashAlpha = Math.max(0, flashAlpha - dt * 2.4);
      }

      const cx = w * 0.5;
      const cy = h * 0.52;
      const r = Math.min(Math.max(54, w - 72), h) * 0.35;
      const err = angleDist(dialAngle, targetAngle);
      const isClose = err <= 0.24;

      if (isClose && !alignedNow) {
        alignedNow = true;
        flashAlpha = 1;
        pulseRing = 0.01;
        hud.textContent = "EMERALD CLICK - DEADBOLT ALIGNED!";
        sparks.burst(cx + Math.cos(targetAngle) * r, cy + Math.sin(targetAngle) * r, "#34d399", 22);
        audio?.play?.("vault_click");
      } else if (!isClose && alignedNow) {
        alignedNow = false;
        hud.textContent = "ROTATE BRASS DIAL TO THE EMERALD MARK, THEN LOCK!";
      }

      if (pulseRing > 0) {
        pulseRing = Math.min(1.4, pulseRing + dt * 2.8);
        c.strokeStyle = `rgba(74, 222, 128, ${Math.max(0, 1.2 - pulseRing)})`;
        c.lineWidth = 4;
        c.beginPath();
        c.arc(cx, cy, r + pulseRing * 28, 0, Math.PI * 2);
        c.stroke();
        if (pulseRing >= 1.38) pulseRing = 0;
      }

      // Outer steel vault bezel
      c.strokeStyle = isClose ? "#34d399" : "#64748b";
      c.lineWidth = isClose ? 7 : 5;
      c.beginPath();
      c.arc(cx, cy, r + 10, 0, Math.PI * 2);
      c.stroke();

      // Target emerald deadbolt notch on outer bezel
      const tx = cx + Math.cos(targetAngle) * (r + 10);
      const ty = cy + Math.sin(targetAngle) * (r + 10);
      c.fillStyle = "#34d399";
      c.beginPath();
      c.arc(tx, ty, 8 + Math.sin(t * 7) * 1.5, 0, Math.PI * 2);
      c.fill();

      // Rotating brushed-brass tumbler wheel
      c.save();
      c.translate(cx, cy);
      c.rotate(dialAngle);
      c.fillStyle = "#b47b2a";
      c.beginPath();
      c.arc(0, 0, r, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = "#fae27a";
      c.lineWidth = 3;
      c.stroke();

      // Gear teeth ticks
      for (let i = 0; i < 12; i += 1) {
        const a = (i / 12) * Math.PI * 2;
        c.beginPath();
        c.moveTo(Math.cos(a) * (r * 0.72), Math.sin(a) * (r * 0.72));
        c.lineTo(Math.cos(a) * (r * 0.94), Math.sin(a) * (r * 0.94));
        c.stroke();
      }

      // Dial alignment pointer pin
      c.fillStyle = isClose ? "#4ade80" : "#fef08a";
      c.beginPath();
      c.arc(r * 0.84, 0, 8, 0, Math.PI * 2);
      c.fill();
      c.restore();

      sparks.step(c, dt);
    }
  });

  const lockBolt = () => {
    if (sent) return;
    sent = true;
    const err = angleDist(dialAngle, targetAngle);
    const prec = clamp01(1 - err / 1.4);
    flashAlpha = 1;
    pulseRing = 0.02;
    sparks.burst(stage.state.w * 0.5, stage.state.h * 0.52, prec >= 0.72 ? "#34d399" : "#fae27a", 28);
    audio?.play?.(prec >= 0.72 ? "bolt_slide" : "gear_grind");
    lockBtn.disabled = true;
    submit({ choice: "timing", precision: Math.max(0.32, prec) });
  };

  const spinTo = (e) => {
    if (sent) return;
    const p = stage.toLocal(e);
    const cx = stage.state.w * 0.5;
    const cy = stage.state.h * 0.52;
    dialAngle = Math.atan2(p.y - cy, p.x - cx);
    const bucket = Math.round(dialAngle * 5);
    if (bucket !== lastRatchetBucket) {
      lastRatchetBucket = bucket;
      if (!alignedNow) audio?.play?.("vault_ratchet");
    }
  };

  const offDrag = bindDrag(stage.canvas, {
    onStart: spinTo,
    onMove: spinTo,
    onEnd: () => {
      if (angleDist(dialAngle, targetAngle) <= 0.24) lockBolt();
    }
  });

  const lockBtn = el("button", "live-toy-fire-btn", "LOCK BRASS TUMBLER!");
  lockBtn.type = "button";
  const offBtn = onTap(lockBtn, lockBolt);
  host.appendChild(lockBtn);

  return {
    destroy: () => {
      offDrag();
      offBtn();
      stage.destroy();
    },
    timeout: lockBolt
  };
}

export function mountChore(host, ctx) {
  return mountCrankChore(host, ctx, {
    label: "OIL BRASS PINION",
    turns: 1.3,
    wheelColor: "#d99b26"
  });
}
