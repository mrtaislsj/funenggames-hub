// Mode 48: Blind Auction — Bespoke Beat 2 Sealed Mystery Crate Bid + Gavel Snipe & Wax-Seal Peek Slider Chore
// Right Answer: Slide a sealed bid chip (+10 / +50 / +100 / All-In) onto the crate before the gavel drops.
// Bids are capped at your real current score (never negative); a 0-score student still gets a +10 starter chip.
// Wrong Answer: Slide the magnifying loupe across the wax seal to peek at the crate tier (slider gesture).
// Chip amounts live on native-DPR DOM. ZERO canvas text, ZERO SVG, ZERO emojis, ZERO pure black/white.

import { clamp01, createSparkPool, createToyCanvas, el, mountSliderChore, onTap } from "../../ui/toy-kit.js?v=3";

export function capBidPreview(choice, score) {
  const real = Math.max(0, Math.floor(Number(score) || 0));
  const ceiling = Math.max(10, real);
  const ask = choice === "all_in" ? ceiling : choice === "bid_100" ? 100 : choice === "bid_50" ? 50 : 10;
  return Math.max(10, Math.min(ask, ceiling));
}

export function mountToy(host, ctx) {
  const { submit, audio, snapshot, durationMs } = ctx;
  const started = typeof performance !== "undefined" ? performance.now() : Date.now();
  const ms = snapshot?.room?.mode_state || {};
  const myScore = Number(snapshot?.my_player?.score) || 0;
  const tier = Math.max(1, Math.min(3, Number(ms.crate_tier) || 1));
  let chipY = -1;
  let sent = false;
  const sparks = createSparkPool();

  host.appendChild(el("div", "live-toy-counter", `MYSTERY CRATE TIER ${tier} // TOP BID: ${Number(ms.top_bid) || 0} // YOUR SCORE: ${myScore}`));

  const stage = createToyCanvas(host, {
    aspect: 0.4,
    draw(c, w, h, t, dt) {
      c.fillStyle = "#111827";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "rgba(250, 226, 122, 0.12)";
      c.beginPath();
      c.moveTo(w * 0.5, 0);
      c.lineTo(w * 0.3, h);
      c.lineTo(w * 0.7, h);
      c.closePath();
      c.fill();
      // Mystery crate with wax seal
      const cx = w * 0.5;
      const cy = h * 0.6;
      c.fillStyle = "#78350f";
      c.fillRect(cx - 44, cy - 30, 88, 54);
      c.strokeStyle = "#b45309";
      c.lineWidth = 3;
      c.strokeRect(cx - 44, cy - 30, 88, 54);
      c.beginPath();
      c.moveTo(cx - 44, cy - 30);
      c.lineTo(cx + 44, cy + 24);
      c.stroke();
      c.fillStyle = "#b91c1c";
      c.beginPath();
      c.arc(cx, cy - 3, 9 + Math.sin(t * 3) * 0.8, 0, Math.PI * 2);
      c.fill();
      // Sliding bid chip
      if (chipY >= 0) {
        chipY = Math.min(cy - 40, chipY + dt * 260);
        c.fillStyle = "#fad02c";
        c.beginPath();
        c.ellipse(cx, chipY, 16, 6, 0, 0, Math.PI * 2);
        c.fill();
      }
      sparks.step(c, dt);
    }
  });

  const bid = (choice) => {
    if (sent) return;
    sent = true;
    chipY = 4;
    const elapsed = (typeof performance !== "undefined" ? performance.now() : Date.now()) - started;
    sparks.burst(stage.state.w * 0.5, stage.state.h * 0.4, "#fad02c", 22);
    audio?.play?.("bid_chip_clink");
    audio?.play?.("gavel_slam");
    btns.forEach((b) => b.classList.toggle("is-picked", b.dataset.id === choice));
    submit({ choice, precision: clamp01(1 - (elapsed / Math.max(1400, durationMs)) * 0.6) });
  };

  const row = el("div", "live-toy-choice-row");
  const offs = [];
  const btns = [
    { id: "bid_10", label: `+${capBidPreview("bid_10", myScore)}` },
    { id: "bid_50", label: `+${capBidPreview("bid_50", myScore)}` },
    { id: "bid_100", label: `+${capBidPreview("bid_100", myScore)}` },
    { id: "all_in", label: `All-In (${capBidPreview("all_in", myScore)})` }
  ].map((opt) => {
    const b = el("button", "live-toy-choice-btn", opt.label);
    b.type = "button";
    b.dataset.id = opt.id;
    b.style.setProperty("--toy-btn-color", opt.id === "all_in" ? "#f43f5e" : "#fad02c");
    offs.push(onTap(b, () => bid(opt.id)));
    row.appendChild(b);
    return b;
  });
  host.appendChild(row);

  return {
    destroy: () => {
      offs.forEach((f) => f());
      stage.destroy();
    },
    timeout: () => bid("bid_10")
  };
}

export function mountChore(host, ctx) {
  return mountSliderChore(host, ctx, {
    label: "WAX-SEAL PEEK",
    target01: 0.7,
    doneCue: "wax_seal_crack"
  });
}
