// Mode 22: Torch Relay Track — Bespoke Beat 2 Handoff Zone Timing & Stadium Pennant Rhythm Chore
// Right Answer: Tap PASS TORCH right as your sprinter crosses the glowing emerald handoff zone for slipstream burst!
// Wrong Answer: Hit the stadium cheer rhythm downbeat to boost runner stamina (rhythm gesture).
// Strictly ZERO canvas text, ZERO SVG, ZERO Unicode emojis, ZERO pure black/white hex literals.

import { clamp01, createSparkPool, createToyCanvas, el, mountRhythmChore, onTap } from "../../ui/toy-kit.js?v=3";

export function mountToy(host, ctx) {
  const { submit, audio } = ctx;
  let runner01 = 0.08;
  let dir = 1;
  let sent = false;
  const zoneStart = 0.58;
  const zoneEnd = 0.8;
  const zoneMid = (zoneStart + zoneEnd) * 0.5;
  const sparks = createSparkPool();

  const stage = createToyCanvas(host, {
    aspect: 0.38,
    draw(c, w, h, t, dt) {
      c.fillStyle = "#10162b";
      c.fillRect(0, 0, w, h);

      if (!sent) {
        runner01 += dir * dt * 0.92;
        if (runner01 >= 0.94) {
          runner01 = 0.94;
          dir = -1;
        } else if (runner01 <= 0.08) {
          runner01 = 0.08;
          dir = 1;
        }
      }

      const trackY = h * 0.56;
      const pad = 24;
      const trackW = w - pad * 2;

      // Tartan relay lane
      c.fillStyle = "#7c2d12";
      c.fillRect(pad, trackY - 14, trackW, 28);
      c.strokeStyle = "rgba(248, 250, 252, 0.35)";
      c.lineWidth = 1.5;
      c.strokeRect(pad, trackY - 14, trackW, 28);

      // Glowing emerald handoff zone
      const zx = pad + trackW * zoneStart;
      const zw = trackW * (zoneEnd - zoneStart);
      c.fillStyle = "rgba(74, 222, 128, 0.34)";
      c.fillRect(zx, trackY - 18, zw, 36);
      c.strokeStyle = "#4ade80";
      c.lineWidth = 2.5;
      c.strokeRect(zx, trackY - 18, zw, 36);

      // Waiting anchor teammate inside handoff zone
      const anchorX = pad + trackW * 0.74;
      c.fillStyle = "#38bdf8";
      c.beginPath();
      c.arc(anchorX, trackY, 9, 0, Math.PI * 2);
      c.fill();

      // Incoming torchbearer + blazing flame plume
      const rx = pad + trackW * runner01;
      c.fillStyle = "#f97316";
      c.beginPath();
      c.arc(rx, trackY, 11, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#fae27a";
      c.beginPath();
      c.arc(rx + 6, trackY - 12 + Math.sin(t * 14) * 2, 6, 0, Math.PI * 2);
      c.fill();

      sparks.step(c, dt);
    }
  });

  const passNow = () => {
    if (sent) return;
    sent = true;
    const dist = Math.abs(runner01 - zoneMid);
    const inZone = runner01 >= zoneStart && runner01 <= zoneEnd;
    const prec = inZone ? clamp01(1 - dist / 0.16) : clamp01(0.45 - dist * 0.5);
    const rx = 24 + (stage.state.w - 48) * runner01;
    sparks.burst(rx, stage.state.h * 0.52, inZone ? "#4ade80" : "#f97316", 26);
    audio?.play?.(inZone ? "flame_surge" : "baton_whoosh");
    btn.disabled = true;
    submit({ choice: "timing", precision: Math.max(0.28, prec) });
  };

  const btn = el("button", "live-toy-fire-btn", "PASS TORCH IN GREEN ZONE!");
  btn.type = "button";
  const offBtn = onTap(btn, passNow);
  const offCvs = onTap(stage.canvas, passNow);
  host.appendChild(btn);

  return {
    destroy: () => {
      offBtn();
      offCvs();
      stage.destroy();
    },
    timeout: passNow
  };
}

export function mountChore(host, ctx) {
  return mountRhythmChore(host, ctx, {
    label: "STADIUM PENNANT CHEER",
    buttonLabel: "HIT CHEER BEAT!",
    beatCue: "stadium_cheer",
    doneCue: "combo_chime"
  });
}
