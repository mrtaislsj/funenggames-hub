// Mode 42: Meteor Rush — Bespoke Beat 2 Starship Lane Boost & Crystal Gem Snatch (dodge red debris) + Warp Fuel Hold Chore
// Right Answer: Tap streaking crystal gems as your starship boosts down the lane; tapping red debris costs a gem.
// Wrong Answer: Press and hold the warp fuel injector to refill thrusters (hold gesture).
// ZERO canvas text, ZERO SVG, ZERO Unicode emojis, ZERO pure black/white hex literals.

import { clamp01, createSparkPool, createToyCanvas, el, mountHoldChore, onTap } from "../../ui/toy-kit.js?v=3";

export function mountToy(host, ctx) {
  const { submit, audio, durationMs } = ctx;
  const playMs = Math.max(2500, Math.min(4200, (Number(durationMs) || 4500) - 600));
  const objs = [];
  let gems = 0;
  let spawnT = 0;
  let sent = false;
  const sparks = createSparkPool();
  const counter = el("div", "live-toy-counter", "GEMS SNATCHED: 0");
  host.appendChild(counter);

  const stage = createToyCanvas(host, {
    aspect: 0.5,
    draw(c, w, h, t, dt) {
      c.fillStyle = "#070b1e";
      c.fillRect(0, 0, w, h);
      // Parallax star streaks
      c.fillStyle = "rgba(226, 232, 240, 0.6)";
      for (let i = 0; i < 24; i += 1) {
        const sx = (i * 73) % w;
        const sy = (i * 41 + t * (60 + (i % 4) * 40)) % h;
        c.fillRect(sx, sy, 1.5, 6);
      }
      spawnT -= dt;
      if (!sent && spawnT <= 0) {
        spawnT = 0.34;
        const debris = Math.random() < 0.28;
        objs.push({ x: 24 + Math.random() * (w - 48), y: -12, vy: 110 + Math.random() * 70, r: debris ? 13 : 11, debris, alive: true });
      }
      for (const o of objs) {
        if (!o.alive) continue;
        o.y += o.vy * dt;
        if (o.y > h + 20) o.alive = false;
        if (o.debris) {
          c.fillStyle = "#ef4444";
          c.beginPath();
          c.arc(o.x, o.y, o.r, 0, Math.PI * 2);
          c.fill();
        } else {
          c.fillStyle = "#67e8f9";
          c.beginPath();
          c.moveTo(o.x, o.y - o.r);
          c.lineTo(o.x + o.r * 0.8, o.y);
          c.lineTo(o.x, o.y + o.r);
          c.lineTo(o.x - o.r * 0.8, o.y);
          c.closePath();
          c.fill();
        }
      }
      for (let i = objs.length - 1; i >= 0; i -= 1) if (!objs[i].alive) objs.splice(i, 1);
      // Starship
      const shipX = w * 0.5 + Math.sin(t * 2) * w * 0.2;
      c.fillStyle = "#e2e8f0";
      c.beginPath();
      c.moveTo(shipX, h - 40);
      c.lineTo(shipX + 14, h - 14);
      c.lineTo(shipX - 14, h - 14);
      c.closePath();
      c.fill();
      c.fillStyle = "#f97316";
      c.fillRect(shipX - 4, h - 14, 8, 6 + Math.sin(t * 30) * 3);
      sparks.step(c, dt);
    }
  });

  const offTap = onTap(stage.canvas, (e) => {
    if (sent) return;
    const p = stage.toLocal(e);
    for (const o of objs) {
      if (o.alive && Math.hypot(o.x - p.x, o.y - p.y) < o.r + 14) {
        o.alive = false;
        if (o.debris) {
          gems = Math.max(0, gems - 1);
          sparks.burst(o.x, o.y, "#ef4444", 12);
          audio?.play?.("debris_scrape");
        } else {
          gems += 1;
          sparks.burst(o.x, o.y, "#67e8f9", 14);
          audio?.play?.("gem_snatch");
        }
        counter.textContent = `GEMS SNATCHED: ${gems}`;
        break;
      }
    }
  });

  const finish = () => {
    if (sent) return;
    sent = true;
    audio?.play?.("thruster_whoosh");
    submit({ choice: "rapid", gems, precision: clamp01(gems / 8) });
  };
  const timer = setTimeout(finish, playMs);

  return {
    destroy: () => {
      clearTimeout(timer);
      offTap();
      stage.destroy();
    },
    timeout: finish
  };
}

export function mountChore(host, ctx) {
  return mountHoldChore(host, ctx, {
    label: "WARP FUEL VALVE",
    buttonLabel: "HOLD WARP FUEL INJECTOR",
    holdSec: 1.3,
    tickCue: "thruster_whoosh",
    doneCue: "turbo_sweep"
  });
}
